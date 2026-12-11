/**
 * Verbundener vertikaler Lernpfad für CodePfad (inspiriert von geführten Level-Pfaden,
 * gestaltet im ruhigen macOS-Arbeitsbereich-Stil).
 *
 * Wichtige Prinzipien:
 * - Die Kurs-Reihenfolge kommt strikt aus `catalog.learningPath.courseOrder`
 *   (`public/content/learning-path.json`).
 * - Keine künstlichen Sperren: Lernende sehen jederzeit ihren nächsten empfohlenen
 *   Schritt, können aber auch frei in jede andere Lektion springen.
 * - Schwache Themen aus der SM-2-Wiederholung erscheinen ruhig oben als Banner,
 *   sobald mindestens ein Eintrag fällig ist.
 */

import {
  ArrowRight,
  Brain,
  Check,
  Clock,
  Code2,
  Database,
  FileCode2,
  FileType2,
  Flame,
  FolderKanban,
  Palette,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import type { CourseId, DifficultyLevel, Lesson, MiniProject } from '@/types/content';
import type { LanguageId } from '@/types/domain';
import { getAllLessonsInOrder, type CourseCatalogEntry, type LoadedCatalog } from '@/content/loader';
import { useProgress } from '@/storage/progressStore';

export interface CoursePathViewProps {
  /** Geladener Lernkatalog inklusive konfigurierter `courseOrder`. */
  catalog: LoadedCatalog;
  /** Aktuell ausgewählter Kurs im Kurs-Umschalter. */
  selectedCourseId: CourseId;
  /** Wechselt den angezeigten Kurs. */
  onSelectCourse: (courseId: CourseId) => void;
  /** Öffnet eine ausgewählte Lektion. */
  onOpenLesson: (lessonId: string) => void;
  /** Öffnet ein Mini-Projekt. */
  onOpenProject: (projectId: string) => void;
  /** Öffnet den Spaced-Repetition-Bereich („Wiederholen“). */
  onOpenReview: () => void;
  /** Springt direkt zu passenden CodeForge-Karteikarten. */
  onOpenFlashcards?: (language: LanguageId) => void;
  /** Springt direkt zu passenden CodeForge-Live-Tests. */
  onOpenCodeTests?: (language: LanguageId) => void;
  /** Öffnet den freien 5-Sprachen-Playground. */
  onOpenPlayground?: () => void;
}

function toCodeForgeLanguage(courseId: CourseId): LanguageId | null {
  if (courseId === 'html' || courseId === 'css' || courseId === 'typescript') {
    return courseId;
  }
  return null;
}

function getCourseIcon(courseId: CourseId) {
  switch (courseId) {
    case 'html':
      return FileCode2;
    case 'css':
      return Palette;
    case 'typescript':
      return FileType2;
    case 'python':
      return Terminal;
    case 'sql':
      return Database;
  }
}

function formatDifficulty(level: DifficultyLevel): string {
  switch (level) {
    case 'beginner':
      return 'Einsteiger';
    case 'intermediate':
      return 'Mittel';
    case 'advanced':
      return 'Fortgeschritten';
  }
}

export function CoursePathView({
  catalog,
  selectedCourseId,
  onSelectCourse,
  onOpenLesson,
  onOpenProject,
  onOpenReview,
  onOpenFlashcards,
  onOpenCodeTests,
  onOpenPlayground,
}: CoursePathViewProps) {
  const { profile, lessons: lessonProgressMap, dueReviews, projects: projectDrafts } =
    useProgress();

  // Alle Kurse streng in der konfigurierten Reihenfolge aus `learning-path.json`
  const orderedCourses: CourseCatalogEntry[] = catalog.learningPath.courseOrder
    .map((id) => catalog.courses.find((entry) => entry.id === id))
    .filter((entry): entry is CourseCatalogEntry => entry !== undefined);

  const selectedCourse =
    orderedCourses.find((entry) => entry.id === selectedCourseId) ??
    orderedCourses[0] ??
    null;

  // Nächste empfohlene Lektion im aktuell gewählten Kurs (oder im gesamten Pfad)
  const allLessonsOrdered = getAllLessonsInOrder(catalog);
  const selectedCourseLessons =
    selectedCourse?.status === 'available'
      ? getAllLessonsInOrder(catalog, selectedCourse.id)
      : [];

  const nextLessonInSelected =
    selectedCourseLessons.find(
      (item) => lessonProgressMap[item.lesson.id]?.status !== 'completed',
    ) ?? null;

  const nextGlobalLesson =
    allLessonsOrdered.find(
      (item) => lessonProgressMap[item.lesson.id]?.status !== 'completed',
    ) ?? allLessonsOrdered[0] ?? null;

  const continueTarget = nextLessonInSelected ?? nextGlobalLesson;
  const continueProject: MiniProject | null =
    !nextLessonInSelected &&
    selectedCourse?.status === 'available' &&
    selectedCourse.manifest.miniProjects.length > 0
      ? selectedCourse.manifest.miniProjects[0]
      : null;

  const dailyGoalXp = Math.max(1, profile.dailyGoalXp);
  const dailyPercent = Math.min(100, Math.round((profile.todayXp / dailyGoalXp) * 100));
  const dailyGoalReached = profile.todayXp >= dailyGoalXp;

  return (
    <div className="flex flex-col gap-6">
      {/* Obere Übersicht: Weiterlernen + Tagesziel */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Weiterlernen-Karte */}
        <section
          aria-label="Weiterlernen"
          className="flex flex-col justify-between gap-4 rounded-[12px] border p-6 md:col-span-2"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-col gap-2">
            <span
              className="text-xs font-medium"
              style={{ color: 'var(--text-muted)' }}
            >
              Weiterlernen
            </span>

            {continueProject ? (
              <>
                <h2
                  className="m-0 text-lg font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {continueProject.title}
                </h2>
                <p
                  className="m-0 text-sm leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Alle Lektionen dieses Kurses sind abgeschlossen. Wende dein Wissen jetzt im
                  Mini-Projekt an.
                </p>
              </>
            ) : continueTarget ? (
              <>
                <h2
                  className="m-0 text-lg font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {continueTarget.lesson.title}
                </h2>
                <p
                  className="m-0 text-sm leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {continueTarget.course.shortTitle} · Einheit {continueTarget.unit.order}:{' '}
                  {continueTarget.unit.title}
                </p>
              </>
            ) : (
              <p
                className="m-0 text-sm"
                style={{ color: 'var(--text-secondary)' }}
              >
                Wähle unten einen verfügbaren Kurs aus, um zu starten.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {continueProject ? (
              <>
                <span
                  className="inline-flex items-center gap-2 font-mono text-xs tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Clock className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>{continueProject.estimatedMinutes} Min.</span>
                  <span>·</span>
                  <span>+{continueProject.xpReward} XP</span>
                </span>
                <button
                  type="button"
                  onClick={() => onOpenProject(continueProject.id)}
                  className="inline-flex h-10 items-center gap-2 rounded-[8px] px-4 text-sm font-medium transition-[opacity] duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: '#ffffff',
                    transitionTimingFunction: 'var(--ease-apple)',
                  }}
                >
                  <span>Mini-Projekt öffnen</span>
                  <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </>
            ) : continueTarget ? (
              <>
                <span
                  className="inline-flex items-center gap-2 font-mono text-xs tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Clock className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>{continueTarget.lesson.estimatedMinutes} Min.</span>
                  <span>·</span>
                  <span>{continueTarget.lesson.tasks.length} Aufgaben</span>
                  <span>·</span>
                  <span>+{continueTarget.lesson.xpReward} XP</span>
                </span>
                <button
                  type="button"
                  onClick={() => onOpenLesson(continueTarget.lesson.id)}
                  className="inline-flex h-10 items-center gap-2 rounded-[8px] px-4 text-sm font-medium transition-[opacity] duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: '#ffffff',
                    transitionTimingFunction: 'var(--ease-apple)',
                  }}
                >
                  <span>
                    {lessonProgressMap[continueTarget.lesson.id]
                      ? 'Lektion fortsetzen'
                      : 'Lektion starten'}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>
        </section>

        {/* Tagesziel-Karte */}
        <section
          aria-label="Tagesziel"
          className="flex flex-col justify-between gap-4 rounded-[12px] border p-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-xs font-medium"
              style={{ color: 'var(--text-muted)' }}
            >
              Tagesziel
            </span>
            <span
              className="font-mono text-xs font-medium tabular-nums"
              style={{
                color: dailyGoalReached ? 'var(--success)' : 'var(--text-primary)',
              }}
            >
              {profile.todayXp} / {dailyGoalXp} XP
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <div
              className="h-2 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--bg-elevated)' }}
              role="progressbar"
              aria-valuenow={profile.todayXp}
              aria-valuemin={0}
              aria-valuemax={dailyGoalXp}
              aria-label="Fortschritt beim Tagesziel"
            >
              <div
                className="h-full rounded-full transition-[width] duration-300"
                style={{
                  width: `${dailyPercent}%`,
                  backgroundColor: dailyGoalReached
                    ? 'var(--success)'
                    : 'var(--accent-primary)',
                  transitionTimingFunction: 'var(--ease-apple)',
                }}
              />
            </div>
            <p className="m-0 text-xs" style={{ color: 'var(--text-muted)' }}>
              {dailyGoalReached
                ? 'Tagesziel für heute erreicht.'
                : `Noch ${Math.max(0, dailyGoalXp - profile.todayXp)} XP bis zum heutigen Ziel.`}
            </p>
          </div>

          <div
            className="flex items-center justify-between border-t pt-3 font-mono text-xs tabular-nums"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <span className="inline-flex items-center gap-1">
              <Flame
                className="h-4 w-4 shrink-0"
                strokeWidth={1.5}
                style={{
                  color: profile.streakDays > 0 ? 'var(--warning)' : 'var(--text-muted)',
                }}
                aria-hidden="true"
              />
              <span>
                {profile.streakDays} {profile.streakDays === 1 ? 'Tag' : 'Tage'} Serie
              </span>
            </span>
            <span>{profile.xp} XP gesamt</span>
          </div>
        </section>
      </div>

      {/* Schwache Themen wiederholen – nur sichtbar, wenn SM-2-Einträge fällig sind */}
      {dueReviews.length > 0 && (
        <section
          aria-label="Schwache Themen wiederholen"
          className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border px-4 py-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-3">
            <span
              className="h-[6px] w-[6px] shrink-0 rounded-full"
              style={{ backgroundColor: 'var(--warning)' }}
              aria-hidden="true"
            />
            <div>
              <p
                className="m-0 text-sm font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                Schwache Themen wiederholen
              </p>
              <p
                className="m-0 text-xs tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                {dueReviews.length === 1
                  ? '1 Thema ist heute zur Wiederholung fällig.'
                  : `${dueReviews.length} Themen sind heute zur Wiederholung fällig.`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenReview}
            className="inline-flex h-8 items-center gap-2 rounded-[8px] border px-3 text-xs font-medium transition-[background-color,opacity] duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-1"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
              transitionTimingFunction: 'var(--ease-apple)',
            }}
          >
            <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>Jetzt wiederholen</span>
          </button>
        </section>
      )}

      {/* Kurs-Auswahl streng nach `catalog.learningPath.courseOrder` */}
      <section aria-label="Kurse im Lernpfad" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            className="m-0 text-sm font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {catalog.learningPath.title}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenPlayground && (
              <button
                type="button"
                onClick={onOpenPlayground}
                className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-3 text-xs font-medium transition-[opacity] duration-150 hover:opacity-90"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <Code2 className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>Playground öffnen</span>
              </button>
            )}
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Reihenfolge aus{' '}
              <code
                className="rounded-[6px] border px-1 font-mono text-xs"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                learning-path.json
              </code>
            </span>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Kurs auswählen"
          className="grid grid-cols-2 gap-1 rounded-[12px] border p-1 sm:grid-cols-3 lg:grid-flow-col lg:auto-cols-fr"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {orderedCourses.map((entry, index) => {
            const Icon = getCourseIcon(entry.id);
            const isSelected = selectedCourse?.id === entry.id;
            const courseLessons =
              entry.status === 'available'
                ? entry.manifest.units.flatMap((unit) => unit.lessons)
                : [];
            const completedCount = courseLessons.filter(
              (lesson) => lessonProgressMap[lesson.id]?.status === 'completed',
            ).length;

            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectCourse(entry.id)}
                className="inline-flex h-8 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-[8px] px-2 text-xs font-medium transition-[color,background-color,box-shadow,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1"
                style={
                  isSelected
                    ? {
                        backgroundColor: 'var(--bg-raised)',
                        color: 'var(--text-primary)',
                        boxShadow: 'var(--shadow-control)',
                        transitionTimingFunction: 'var(--ease-apple)',
                      }
                    : {
                        color:
                          entry.status === 'available'
                            ? 'var(--text-secondary)'
                            : 'var(--text-muted)',
                        transitionTimingFunction: 'var(--ease-apple)',
                      }
                }
              >
                <span
                  className="font-mono text-xs tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {index + 1}
                </span>
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>{entry.shortTitle}</span>
                {entry.status === 'available' ? (
                  <span
                    className="font-mono text-xs tabular-nums"
                    style={{
                      color:
                        completedCount === courseLessons.length && courseLessons.length > 0
                          ? 'var(--success)'
                          : 'var(--text-muted)',
                    }}
                  >
                    {completedCount}/{courseLessons.length}
                  </span>
                ) : (
                  <span
                    className="rounded-[6px] border px-1 font-mono text-[11px]"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Demnächst
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Ausgewählter Kurs: Coming-Soon-Vorschau oder verbundener vertikaler Lernpfad */}
      {selectedCourse && selectedCourse.status === 'coming-soon' && (
        <section
          className="flex flex-col gap-3 rounded-[12px] border p-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3
              className="m-0 text-base font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {selectedCourse.title}
            </h3>
            <span
              className="rounded-[6px] border px-2 py-1 font-mono text-xs"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              Demnächst
            </span>
          </div>
          <p
            className="m-0 text-sm leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            {selectedCourse.description}
          </p>
          <div
            className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>Geplanter Umfang: ca. {selectedCourse.estimatedHours} Std.</span>
            {selectedCourse.prerequisites.length > 0 && (
              <span>
                Baut auf:{' '}
                {selectedCourse.prerequisites.map((id) => id.toUpperCase()).join(', ')}
              </span>
            )}
          </div>
        </section>
      )}

      {selectedCourse && selectedCourse.status === 'available' && (
        <CourseManifestPath
          course={selectedCourse.manifest}
          lessonProgressMap={lessonProgressMap}
          projectDrafts={projectDrafts}
          activeLessonId={nextLessonInSelected?.lesson.id ?? null}
          onOpenLesson={onOpenLesson}
          onOpenProject={onOpenProject}
          onOpenFlashcards={onOpenFlashcards}
          onOpenCodeTests={onOpenCodeTests}
        />
      )}
    </div>
  );
}

interface CourseManifestPathProps {
  course: Extract<CourseCatalogEntry, { status: 'available' }>['manifest'];
  lessonProgressMap: ReturnType<typeof useProgress>['lessons'];
  projectDrafts: ReturnType<typeof useProgress>['projects'];
  activeLessonId: string | null;
  onOpenLesson: (lessonId: string) => void;
  onOpenProject: (projectId: string) => void;
  onOpenFlashcards?: (language: LanguageId) => void;
  onOpenCodeTests?: (language: LanguageId) => void;
}

function CourseManifestPath({
  course,
  lessonProgressMap,
  projectDrafts,
  activeLessonId,
  onOpenLesson,
  onOpenProject,
  onOpenFlashcards,
  onOpenCodeTests,
}: CourseManifestPathProps) {
  const forgeLang = toCodeForgeLanguage(course.id);
  const allLessons = course.units.flatMap((unit) => unit.lessons);
  const completedLessonsCount = allLessons.filter(
    (lesson) => lessonProgressMap[lesson.id]?.status === 'completed',
  ).length;
  const coursePercent =
    allLessons.length > 0
      ? Math.round((completedLessonsCount / allLessons.length) * 100)
      : 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Kurs-Kopfzeile mit Gesamtfortschritt */}
      <div
        className="flex flex-col gap-3 rounded-[12px] border p-6"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h3
              className="m-0 text-base font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {course.title}
            </h3>
            <p
              className="m-0 text-sm leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              {course.description}
            </p>
          </div>
          <div
            className="flex shrink-0 flex-col items-end gap-1 font-mono text-xs tabular-nums"
            style={{ color: 'var(--text-muted)' }}
          >
            <span style={{ color: 'var(--text-primary)' }}>
              {completedLessonsCount} / {allLessons.length} Lektionen ({coursePercent} %)
            </span>
            <span>ca. {course.estimatedHours} Std.</span>
          </div>
        </div>

        <div
          className="h-2 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--bg-elevated)' }}
          role="progressbar"
          aria-valuenow={completedLessonsCount}
          aria-valuemin={0}
          aria-valuemax={Math.max(1, allLessons.length)}
          aria-label={`Fortschritt im Kurs ${course.shortTitle}`}
        >
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{
              width: `${coursePercent}%`,
              backgroundColor:
                coursePercent === 100 ? 'var(--success)' : 'var(--accent-primary)',
              transitionTimingFunction: 'var(--ease-apple)',
            }}
          />
        </div>

        {forgeLang && (onOpenFlashcards || onOpenCodeTests) && (
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Passend zu {course.shortTitle} in CodeForge vertiefen:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {onOpenFlashcards && (
                <button
                  type="button"
                  onClick={() => onOpenFlashcards(forgeLang)}
                  className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-3 text-xs font-medium transition-[opacity] duration-150 hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Brain className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>Karteikarten üben</span>
                </button>
              )}
              {onOpenCodeTests && (
                <button
                  type="button"
                  onClick={() => onOpenCodeTests(forgeLang)}
                  className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-3 text-xs font-medium transition-[opacity] duration-150 hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Terminal className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>Live-Code-Tests</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Einheiten und verbundener vertikaler Lektionspfad */}
      {course.units.map((unit) => {
        const unitCompleted = unit.lessons.filter(
          (lesson) => lessonProgressMap[lesson.id]?.status === 'completed',
        ).length;

        return (
          <section key={unit.id} className="flex flex-col gap-3">
            <header className="flex flex-wrap items-baseline justify-between gap-2 px-1">
              <div className="flex flex-col gap-1">
                <h4
                  className="m-0 text-sm font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Einheit {unit.order} · {unit.title}
                </h4>
                <p className="m-0 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {unit.description}
                </p>
              </div>
              <span
                className="font-mono text-xs tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                {unitCompleted}/{unit.lessons.length} abgeschlossen
              </span>
            </header>

            <ol className="relative m-0 flex list-none flex-col gap-3 p-0">
              {/* Vertikale Verbindungslinie hinter den Knoten */}
              {unit.lessons.length > 1 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-8 left-8 top-8 w-px"
                  style={{ backgroundColor: 'var(--border-default)' }}
                />
              )}

              {unit.lessons.map((lesson: Lesson, lessonIndex) => {
                const progress = lessonProgressMap[lesson.id];
                const isCompleted = progress?.status === 'completed';
                const isActive = lesson.id === activeLessonId;
                const completedTasksCount = progress?.completedTaskIds.length ?? 0;

                return (
                  <li key={lesson.id} className="relative">
                    <button
                      type="button"
                      onClick={() => onOpenLesson(lesson.id)}
                      className="flex w-full items-center gap-4 rounded-[12px] border p-4 text-left transition-[border-color,background-color] duration-150 hover:border-[var(--border-default)] focus-visible:outline-2 focus-visible:outline-offset-2"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: isActive
                          ? 'var(--accent-primary)'
                          : 'var(--border-subtle)',
                        transitionTimingFunction: 'var(--ease-apple)',
                      }}
                    >
                      {/* Knoten-Indikator auf der vertikalen Pfadlinie */}
                      <span
                        className="relative z-10 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold tabular-nums"
                        style={
                          isCompleted
                            ? {
                                backgroundColor: 'var(--success-soft)',
                                borderColor: 'var(--success)',
                                color: 'var(--success)',
                              }
                            : isActive
                              ? {
                                  backgroundColor: 'var(--accent-primary)',
                                  borderColor: 'var(--accent-primary)',
                                  color: '#ffffff',
                                }
                              : {
                                  backgroundColor: 'var(--bg-elevated)',
                                  borderColor: 'var(--border-default)',
                                  color: 'var(--text-secondary)',
                                }
                        }
                        aria-hidden="true"
                      >
                        {isCompleted ? (
                          <Check className="h-4 w-4" strokeWidth={1.5} />
                        ) : isActive ? (
                          <Play className="h-4 w-4" strokeWidth={1.5} />
                        ) : (
                          <span>{lessonIndex + 1}</span>
                        )}
                      </span>

                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="text-sm font-semibold"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {lesson.title}
                          </span>
                          {isActive && (
                            <span
                              className="rounded-[6px] px-2 py-0 font-mono text-xs font-medium"
                              style={{
                                backgroundColor: 'var(--accent-soft)',
                                color: 'var(--accent-primary)',
                              }}
                            >
                              Nächster Schritt
                            </span>
                          )}
                        </div>
                        {lesson.subtitle && (
                          <span
                            className="text-xs leading-relaxed"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {lesson.subtitle}
                          </span>
                        )}
                      </div>

                      <div
                        className="hidden shrink-0 flex-col items-end gap-1 font-mono text-xs tabular-nums sm:flex"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span>
                          {lesson.estimatedMinutes} Min. · +{lesson.xpReward} XP
                        </span>
                        <span>
                          {completedTasksCount}/{lesson.tasks.length} Aufgaben
                        </span>
                      </div>

                      <ArrowRight
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.5}
                        style={{ color: 'var(--text-muted)' }}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      {/* Meilenstein: Mini-Projekte am Ende des Kurses */}
      {course.miniProjects.length > 0 && (
        <section className="flex flex-col gap-3">
          <header className="px-1">
            <h4
              className="m-0 text-sm font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Kurs-Meilenstein · Mini-Projekt
            </h4>
            <p className="m-0 mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Baue ein kleines echtes Projekt Schritt für Schritt mit automatischer Prüfung.
            </p>
          </header>

          <div className="flex flex-col gap-3">
            {course.miniProjects.map((project) => {
              const draft = projectDrafts[project.id];
              const completedSteps = draft?.completedSteps.length ?? 0;
              const totalSteps = project.steps.length;
              const isDone = totalSteps > 0 && completedSteps >= totalSteps;

              return (
                <div
                  key={project.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border p-4"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: isDone ? 'var(--success)' : 'var(--border-default)',
                  }}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-4">
                    <span
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border"
                      style={
                        isDone
                          ? {
                              backgroundColor: 'var(--success-soft)',
                              borderColor: 'var(--success)',
                              color: 'var(--success)',
                            }
                          : {
                              backgroundColor: 'var(--accent-soft)',
                              borderColor: 'var(--accent-primary)',
                              color: 'var(--accent-primary)',
                            }
                      }
                      aria-hidden="true"
                    >
                      {isDone ? (
                        <Check className="h-4 w-4" strokeWidth={1.5} />
                      ) : (
                        <FolderKanban className="h-4 w-4" strokeWidth={1.5} />
                      )}
                    </span>

                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="text-sm font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {project.title}
                        </span>
                        <span
                          className="rounded-[6px] border px-2 font-mono text-xs"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          {formatDifficulty(project.difficulty)}
                        </span>
                      </div>
                      <p
                        className="m-0 text-xs leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {project.description}
                      </p>
                      <span
                        className="font-mono text-xs tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {completedSteps}/{totalSteps} Schritte · {project.estimatedMinutes} Min. · +
                        {project.xpReward} XP
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenProject(project.id)}
                    className="inline-flex h-8 shrink-0 items-center gap-2 rounded-[8px] px-3 text-xs font-medium transition-[opacity] duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: '#ffffff',
                      transitionTimingFunction: 'var(--ease-apple)',
                    }}
                  >
                    <span>
                      {completedSteps > 0 ? 'Weiterarbeiten' : 'Projekt starten'}
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

export default CoursePathView;
