import type {
  BridgeLesson,
  CourseId,
  CourseManifest,
  LearningPathConfig,
  Lesson,
  MiniProject,
  Unit,
} from '@/types/content';
import {
  bridgeLessonSchema,
  courseManifestSchema,
  courseManifestSourceSchema,
  learningPathConfigSchema,
  lessonSchema,
  miniProjectSchema,
  type CourseManifestSource,
} from './schemas';

/**
 * Lokaler Content-Loader für CodePfad.
 *
 * Lädt `learning-path.json` sowie alle modularen Kurs-Manifeste (`course.json`),
 * ihre einzelnen Lektions-Dateien (`lessonFiles`) und Mini-Projekte (`miniProjectFiles`)
 * aus `public/content/` und prüft jede Datei streng mit Zod.
 *
 * Kurse, deren JSON-Dateien noch nicht existieren (z. B. TypeScript, Python, SQL
 * in Phase b), werden nicht als Fehler behandelt, sondern sauber als
 * `status: 'coming-soon'` in der gewünschten `courseOrder` eingereiht.
 */

export type CourseAvailabilityStatus = 'available' | 'coming-soon';

interface BaseCourseCatalogEntry {
  id: CourseId;
  title: string;
  shortTitle: string;
  description: string;
  accentColor: string;
  icon: string;
  estimatedHours: number;
  prerequisites: CourseId[];
}

export interface AvailableCourseCatalogEntry extends BaseCourseCatalogEntry {
  status: 'available';
  manifest: CourseManifest;
}

export interface ComingSoonCourseCatalogEntry extends BaseCourseCatalogEntry {
  status: 'coming-soon';
  manifest: null;
}

export type CourseCatalogEntry =
  | AvailableCourseCatalogEntry
  | ComingSoonCourseCatalogEntry;

export interface LoadedCatalog {
  learningPath: LearningPathConfig;
  /** Alle Kurse in der Reihenfolge von `learningPath.courseOrder`. */
  courses: CourseCatalogEntry[];
  /** Nur die bereits vollständig geladenen Kurse. */
  availableCourses: CourseManifest[];
  /** Geladene Brückenlektionen zwischen zwei Sprachen. */
  bridgeLessons: BridgeLesson[];
}

export interface LoadCatalogOptions {
  /** Basis-URL-Präfix (Standard: `''`, sodass `/content/...` geladen wird). */
  baseUrl?: string;
  /** Injizierbare `fetch`-Funktion für Unit-Tests ohne echtes Netzwerk. */
  fetchImpl?: typeof fetch;
}

/**
 * Ruhige Platzhalter-Metadaten für Kurse, die im Lernpfad bereits vorgesehen sind,
 * aber in einer späteren Ausbaustufe ergänzt werden.
 */
export const COMING_SOON_COURSE_METADATA: Record<CourseId, BaseCourseCatalogEntry> = {
  html: {
    id: 'html',
    title: 'HTML – Struktur des Webs',
    shortTitle: 'HTML',
    description: 'Lerne Tags, Überschriften, Listen, Links, Bilder, Tabellen und semantische Seitenstruktur.',
    accentColor: '#c24d2c',
    icon: 'FileCode2',
    estimatedHours: 3,
    prerequisites: [],
  },
  css: {
    id: 'css',
    title: 'CSS – Gestaltung & Layout',
    shortTitle: 'CSS',
    description: 'Gestalte Webseiten mit Farben, Typografie, Box-Modell, Flexbox, Grid und responsiven Layouts.',
    accentColor: '#0a84ff',
    icon: 'Palette',
    estimatedHours: 4,
    prerequisites: ['html'],
  },
  typescript: {
    id: 'typescript',
    title: 'TypeScript – Interaktive Logik',
    shortTitle: 'TypeScript',
    description: 'Schreibe typsicheren JavaScript-Code mit Variablen, Funktionen, Bedingungen, Schleifen und DOM-Interaktion.',
    accentColor: '#3178c6',
    icon: 'FileType2',
    estimatedHours: 5,
    prerequisites: ['html', 'css'],
  },
  python: {
    id: 'python',
    title: 'Python – Programmieren verstehen',
    shortTitle: 'Python',
    description: 'Entdecke klare Syntax, Datenstrukturen, Funktionen und kleine Programme direkt im Browser.',
    accentColor: '#30d158',
    icon: 'Terminal',
    estimatedHours: 5,
    prerequisites: ['typescript'],
  },
  sql: {
    id: 'sql',
    title: 'SQL – Daten gezielt abfragen',
    shortTitle: 'SQL',
    description: 'Arbeite mit Tabellen, Filtern, Gruppierungen und Verknüpfungen auf echten lokalen Datenbanken.',
    accentColor: '#ff9f0a',
    icon: 'Database',
    estimatedHours: 4,
    prerequisites: ['python'],
  },
};

/** Verbindet Basis-URL und relativen Pfad sauber ohne doppelte Schrägstriche. */
function joinUrl(baseUrl: string, relativePath: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanRelative = relativePath.replace(/^\/+/, '');
  if (!cleanBase) {
    return `/${cleanRelative}`;
  }
  return `${cleanBase}/${cleanRelative}`;
}

/**
 * Lädt eine JSON-Datei. Gibt `null` zurück, wenn die Datei nicht existiert (404)
 * oder der Dev-Server stattdessen eine HTML-Fallback-Seite (`index.html`) liefert.
 */
async function fetchJsonOptional(
  url: string,
  fetchFn: typeof fetch,
): Promise<unknown | null> {
  const response = await fetchFn(url);
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Konnte Lerninhalt unter "${url}" nicht laden (HTTP ${response.status}).`);
  }

  const contentType = response.headers?.get?.('content-type') ?? '';
  if (contentType.toLowerCase().includes('text/html')) {
    return null;
  }

  const rawText = await response.text();
  const trimmed = rawText.trimStart();
  // Vite-Dev-Server liefert für unbekannte Dateien oft `<!doctype html>` mit Status 200 zurück.
  if (trimmed.startsWith('<!') || trimmed.startsWith('<html')) {
    return null;
  }

  try {
    return JSON.parse(rawText) as unknown;
  } catch (error) {
    throw new Error(
      `Ungültiges JSON in "${url}": ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

/** Lädt eine zwingend erwartete JSON-Datei und wirft bei Fehlen eine klare Fehlermeldung. */
async function fetchJsonRequired(url: string, fetchFn: typeof fetch): Promise<unknown> {
  const data = await fetchJsonOptional(url, fetchFn);
  if (data === null) {
    throw new Error(`Erwartete Inhaltsdatei "${url}" wurde nicht gefunden.`);
  }
  return data;
}

/** Löst ein modulares `course.json` inklusive aller `lessonFiles` und `miniProjectFiles` auf. */
async function resolveCourseManifest(
  courseId: CourseId,
  source: CourseManifestSource,
  baseUrl: string,
  fetchFn: typeof fetch,
): Promise<CourseManifest> {
  const courseBasePath = `content/courses/${courseId}`;

  const resolvedUnits: Unit[] = await Promise.all(
    source.units.map(async (unitSource) => {
      const inlineLessons = unitSource.lessons ?? [];
      const referencedLessons = unitSource.lessonFiles
        ? await Promise.all(
            unitSource.lessonFiles.map(async (lessonFile) => {
              const lessonUrl = joinUrl(baseUrl, `${courseBasePath}/${lessonFile}`);
              const rawLesson = await fetchJsonRequired(lessonUrl, fetchFn);
              return lessonSchema.parse(rawLesson);
            }),
          )
        : [];

      const lessons = [...inlineLessons, ...referencedLessons].sort(
        (a, b) => a.order - b.order,
      );

      return {
        id: unitSource.id,
        courseId: unitSource.courseId,
        order: unitSource.order,
        title: unitSource.title,
        description: unitSource.description,
        conceptTags: unitSource.conceptTags,
        lessons,
        ...(unitSource.miniProjectId ? { miniProjectId: unitSource.miniProjectId } : {}),
      };
    }),
  );

  resolvedUnits.sort((a, b) => a.order - b.order);

  const inlineProjects = source.miniProjects ?? [];
  const referencedProjects = source.miniProjectFiles
    ? await Promise.all(
        source.miniProjectFiles.map(async (projectFile) => {
          const projectUrl = joinUrl(baseUrl, `${courseBasePath}/${projectFile}`);
          const rawProject = await fetchJsonRequired(projectUrl, fetchFn);
          return miniProjectSchema.parse(rawProject);
        }),
      )
    : [];

  return courseManifestSchema.parse({
    id: source.id,
    title: source.title,
    shortTitle: source.shortTitle,
    description: source.description,
    accentColor: source.accentColor,
    icon: source.icon,
    estimatedHours: source.estimatedHours,
    prerequisites: source.prerequisites,
    units: resolvedUnits,
    miniProjects: [...inlineProjects, ...referencedProjects],
  });
}

/**
 * Lädt den kompletten CodePfad-Lernkatalog aus `public/content/`.
 * Akzeptiert entweder einen `baseUrl`-String oder ein Options-Objekt.
 */
export async function loadLearningCatalog(
  baseUrlOrOptions: string | LoadCatalogOptions = '',
): Promise<LoadedCatalog> {
  const options: LoadCatalogOptions =
    typeof baseUrlOrOptions === 'string'
      ? { baseUrl: baseUrlOrOptions }
      : baseUrlOrOptions;

  const baseUrl = options.baseUrl ?? '';
  const fetchFn = options.fetchImpl ?? globalThis.fetch.bind(globalThis);

  const learningPathUrl = joinUrl(baseUrl, 'content/learning-path.json');
  const rawLearningPath = await fetchJsonRequired(learningPathUrl, fetchFn);
  const learningPath = learningPathConfigSchema.parse(rawLearningPath);

  const courses: CourseCatalogEntry[] = await Promise.all(
    learningPath.courseOrder.map(async (courseId): Promise<CourseCatalogEntry> => {
      const courseUrl = joinUrl(baseUrl, `content/courses/${courseId}/course.json`);
      const rawCourse = await fetchJsonOptional(courseUrl, fetchFn);

      if (rawCourse === null) {
        return {
          ...COMING_SOON_COURSE_METADATA[courseId],
          status: 'coming-soon',
          manifest: null,
        };
      }

      const parsedSource = courseManifestSourceSchema.parse(rawCourse);
      const manifest = await resolveCourseManifest(courseId, parsedSource, baseUrl, fetchFn);

      return {
        id: manifest.id,
        status: 'available',
        title: manifest.title,
        shortTitle: manifest.shortTitle,
        description: manifest.description,
        accentColor: manifest.accentColor,
        icon: manifest.icon,
        estimatedHours: manifest.estimatedHours,
        prerequisites: manifest.prerequisites,
        manifest,
      };
    }),
  );

  const bridgeResults = await Promise.all(
    learningPath.bridgeLessonIds.map(async (bridgeId) => {
      const bridgeUrl = joinUrl(baseUrl, `content/bridges/${bridgeId}.json`);
      const rawBridge = await fetchJsonOptional(bridgeUrl, fetchFn);
      if (rawBridge === null) {
        return null;
      }
      return bridgeLessonSchema.parse(rawBridge);
    }),
  );

  const bridgeLessons = bridgeResults.filter((item): item is BridgeLesson => item !== null);
  const availableCourses = courses
    .filter((entry): entry is AvailableCourseCatalogEntry => entry.status === 'available')
    .map((entry) => entry.manifest);

  return {
    learningPath,
    courses,
    availableCourses,
    bridgeLessons,
  };
}

/** Ergebnis einer Lektionssuche im geladenen Katalog. */
export interface FoundLesson {
  course: CourseManifest;
  unit: Unit;
  lesson: Lesson;
}

/** Ergebnis einer Mini-Projekt-Suche im geladenen Katalog. */
export interface FoundProject {
  course: CourseManifest;
  project: MiniProject;
}

/** Findet eine Lektion anhand ihrer ID über alle geladenen Kurse hinweg. */
export function findLessonById(catalog: LoadedCatalog, lessonId: string): FoundLesson | null {
  for (const course of catalog.availableCourses) {
    for (const unit of course.units) {
      const lesson = unit.lessons.find((entry) => entry.id === lessonId);
      if (lesson) {
        return { course, unit, lesson };
      }
    }
  }
  return null;
}

/** Findet ein Mini-Projekt anhand seiner ID über alle geladenen Kurse hinweg. */
export function findProjectById(catalog: LoadedCatalog, projectId: string): FoundProject | null {
  for (const course of catalog.availableCourses) {
    const project = course.miniProjects.find((entry) => entry.id === projectId);
    if (project) {
      return { course, project };
    }
  }
  return null;
}

/**
 * Liefert alle Lektionen in Lernpfad-Reihenfolge (optional gefiltert auf einen Kurs).
 * Ideal für „Nächste Lektion“-Navigation und Gesamtfortschrittsbalken.
 */
export function getAllLessonsInOrder(
  catalog: LoadedCatalog,
  courseId?: CourseId,
): FoundLesson[] {
  const result: FoundLesson[] = [];

  for (const course of catalog.availableCourses) {
    if (courseId && course.id !== courseId) {
      continue;
    }
    const sortedUnits = [...course.units].sort((a, b) => a.order - b.order);
    for (const unit of sortedUnits) {
      const sortedLessons = [...unit.lessons].sort((a, b) => a.order - b.order);
      for (const lesson of sortedLessons) {
        result.push({ course, unit, lesson });
      }
    }
  }

  return result;
}
