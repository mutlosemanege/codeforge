import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { progressSnapshotSchema } from '@/content/schemas';
import type { CourseId } from '@/types/content';
import type {
  LessonProgress,
  ProgressSnapshot,
  ProjectDraft,
  ReviewItem,
  ReviewQuality,
  UserProfile,
} from '@/types/progress';
import type { CodeFiles } from '@/types/runner';
import {
  DEFAULT_PROFILE_ID,
  getStorageAdapter,
  type StorageAdapter,
} from './db';
import {
  applyReviewQuality,
  createReviewItem,
  qualityFromAttempt,
  sortDueReviews,
} from './spacedRepetition';

/**
 * Zentraler Lernfortschritts-Store für CodePfad (XP, Streak, Lektionen,
 * SM-2-Wiederholungen, Mini-Projekt-Entwürfe und JSON-Backup).
 *
 * Architektur-Idee für Lernende:
 * Die Geschäftslogik lebt in einem einfachen TypeScript-Store (`createProgressStore`),
 * der völlig unabhängig von React getestet werden kann. Die React-Anbindung
 * (`ProgressProvider` + `useProgress`) nutzt dann `useSyncExternalStore`, um
 * Änderungen sofort und konsistent an alle UI-Komponenten weiterzugeben.
 */

export const DEFAULT_DAILY_GOAL_XP = 50;
export const DEFAULT_TASK_XP = 10;
export const DEFAULT_REVIEW_XP = 10;

/** Erstellt ein neues Standard-Profil beim ersten Start oder nach einem Reset. */
export function createDefaultUserProfile(now: Date = new Date()): UserProfile {
  const isoNow = now.toISOString();
  return {
    id: DEFAULT_PROFILE_ID,
    xp: 0,
    streakDays: 0,
    lastActiveDate: null,
    dailyGoalXp: DEFAULT_DAILY_GOAL_XP,
    todayXp: 0,
    theme: 'dark',
    autoRunPythonSql: false,
    createdAt: isoNow,
    updatedAt: isoNow,
  };
}

/**
 * Formatiert ein Datum in der lokalen Zeitzone als `'YYYY-MM-DD'`.
 * Wichtig: Wir nutzen lokale Kalenderdaten statt UTC, damit eine Lektion um 23:30 Uhr
 * in Deutschland zum richtigen Tag gezählt wird.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Berechnet das vorherige lokale Kalenderdatum (`'YYYY-MM-DD'`), robust gegen Zeitumstellung. */
function getPreviousLocalDateKey(dateKey: string): string {
  const [yearStr, monthStr, dayStr] = dateKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  // 12:00 Uhr mittags verhindert Sprünge bei Sommer-/Winterzeitumstellung.
  const noon = new Date(year, month - 1, day, 12, 0, 0);
  noon.setDate(noon.getDate() - 1);
  return getLocalDateKey(noon);
}

/**
 * Aktualisiert XP, Tages-XP (`todayXp`) und Lernserie (`streakDays`) für eine Aktivität:
 * - Gleicher Tag: Serie bleibt bestehen (oder wird von 0 auf 1 gesetzt), `todayXp` wächst.
 * - Direkter Folgetag: Serie steigt um +1, `todayXp` startet neu.
 * - Lücke > 1 Tag (oder erster Tag): Serie startet bei 1, `todayXp` startet neu.
 */
export function updateDailyActivity(
  profile: UserProfile,
  xpDelta: number,
  now: Date = new Date(),
): UserProfile {
  const safeXp = Math.max(0, Math.round(xpDelta));
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getPreviousLocalDateKey(todayKey);

  let streakDays = profile.streakDays;
  let todayXp = profile.todayXp;

  if (profile.lastActiveDate === todayKey) {
    if (streakDays === 0) {
      streakDays = 1;
    }
    todayXp += safeXp;
  } else if (profile.lastActiveDate === yesterdayKey) {
    streakDays = profile.streakDays + 1;
    todayXp = safeXp;
  } else {
    streakDays = 1;
    todayXp = safeXp;
  }

  return {
    ...profile,
    xp: profile.xp + safeXp,
    streakDays,
    lastActiveDate: todayKey,
    todayXp,
    updatedAt: now.toISOString(),
  };
}

export interface ProgressState {
  hydrated: boolean;
  profile: UserProfile;
  lessons: Record<string, LessonProgress>;
  reviews: ReviewItem[];
  projects: Record<string, ProjectDraft>;
}

export type ProfilePatch = Partial<
  Pick<UserProfile, 'displayName' | 'dailyGoalXp' | 'theme' | 'autoRunPythonSql'>
>;

export interface OpenLessonParams {
  lessonId: string;
  courseId: CourseId;
}

export interface RecordTaskAttemptParams {
  lessonId: string;
  courseId: CourseId;
  taskId: string;
  conceptTag: string;
  passed: boolean;
  hintsUsed?: number;
  xpReward?: number;
}

export interface RecordTaskAttemptResult {
  lessonProgress: LessonProgress;
  reviewItem: ReviewItem | null;
  awardedXp: number;
}

export interface CompleteLessonParams {
  lessonId: string;
  courseId: CourseId;
  bonusXp?: number;
}

export interface CompleteLessonResult {
  lessonProgress: LessonProgress;
  awardedXp: number;
}

export interface RecordReviewResultOutcome {
  reviewItem: ReviewItem | null;
  awardedXp: number;
}

export interface SaveProjectDraftParams {
  projectId: string;
  courseId: CourseId;
  files: CodeFiles;
  completedSteps?: string[];
}

export interface RecordProjectAttemptParams {
  projectId: string;
  courseId: CourseId;
  files: CodeFiles;
  completedSteps: string[];
  solutionUnlockAfterAttempts?: number;
}

export interface ProgressStore {
  getState(): ProgressState;
  subscribe(listener: () => void): () => void;
  hydrate(): Promise<ProgressState>;
  updateProfile(patch: ProfilePatch): Promise<UserProfile>;
  markLessonOpened(params: OpenLessonParams): Promise<LessonProgress>;
  recordTaskAttempt(params: RecordTaskAttemptParams): Promise<RecordTaskAttemptResult>;
  completeLesson(params: CompleteLessonParams): Promise<CompleteLessonResult>;
  recordReviewResult(
    reviewId: string,
    quality: ReviewQuality,
    reviewXp?: number,
  ): Promise<RecordReviewResultOutcome>;
  saveProjectDraft(params: SaveProjectDraftParams): Promise<ProjectDraft>;
  recordProjectAttempt(params: RecordProjectAttemptParams): Promise<ProjectDraft>;
  getDueReviews(now?: Date): ReviewItem[];
  exportSnapshot(): ProgressSnapshot;
  importSnapshot(jsonOrObj: string | unknown): Promise<ProgressState>;
  resetAllProgress(): Promise<ProgressState>;
}

export interface CreateProgressStoreOptions {
  /** Injizierbare Uhr für deterministische Tests (Standard: `() => new Date()`). */
  now?: () => Date;
}

/**
 * Erzeugt eine neue `ProgressStore`-Instanz über dem gewählten `StorageAdapter`.
 */
export function createProgressStore(
  adapter: StorageAdapter = getStorageAdapter(),
  options: CreateProgressStoreOptions = {},
): ProgressStore {
  const getNow = options.now ?? (() => new Date());
  const listeners = new Set<() => void>();

  let state: ProgressState = {
    hydrated: false,
    profile: createDefaultUserProfile(getNow()),
    lessons: {},
    reviews: [],
    projects: {},
  };

  function emit(nextState: ProgressState): void {
    state = nextState;
    for (const listener of listeners) {
      listener();
    }
  }

  function ensureLessonRecord(
    lessonId: string,
    courseId: CourseId,
    isoNow: string,
  ): LessonProgress {
    const existing = state.lessons[lessonId];
    if (existing) {
      return existing;
    }
    return {
      lessonId,
      courseId,
      status: 'in-progress',
      completedTaskIds: [],
      attemptsByTaskId: {},
      hintsUsedByTaskId: {},
      earnedXp: 0,
      startedAt: isoNow,
      completedAt: null,
      lastAccessedAt: isoNow,
    };
  }

  async function hydrate(): Promise<ProgressState> {
    const now = getNow();
    const [storedProfile, storedLessons, storedReviews, storedProjects] =
      await Promise.all([
        adapter.getProfile(DEFAULT_PROFILE_ID),
        adapter.getAllLessonProgress(),
        adapter.getAllReviewItems(),
        adapter.getAllProjectDrafts(),
      ]);

    const profile = storedProfile ?? createDefaultUserProfile(now);
    if (!storedProfile) {
      await adapter.saveProfile(profile);
    }

    // Falls heute ein neuer Tag angebrochen ist, zeigen wir `todayXp: 0` an,
    // ohne die gespeicherte `streakDays` vorzeitig zu löschen.
    const todayKey = getLocalDateKey(now);
    const hydratedProfile: UserProfile =
      profile.lastActiveDate && profile.lastActiveDate !== todayKey && profile.todayXp !== 0
        ? { ...profile, todayXp: 0 }
        : profile;

    const lessons: Record<string, LessonProgress> = {};
    for (const lesson of storedLessons) {
      lessons[lesson.lessonId] = lesson;
    }

    const projects: Record<string, ProjectDraft> = {};
    for (const project of storedProjects) {
      projects[project.projectId] = project;
    }

    const nextState: ProgressState = {
      hydrated: true,
      profile: hydratedProfile,
      lessons,
      reviews: storedReviews,
      projects,
    };
    emit(nextState);
    return nextState;
  }

  async function updateProfile(patch: ProfilePatch): Promise<UserProfile> {
    const now = getNow();
    const nextProfile: UserProfile = {
      ...state.profile,
      ...patch,
      updatedAt: now.toISOString(),
    };
    await adapter.saveProfile(nextProfile);
    emit({ ...state, profile: nextProfile });
    return nextProfile;
  }

  async function markLessonOpened(params: OpenLessonParams): Promise<LessonProgress> {
    const now = getNow();
    const isoNow = now.toISOString();
    const base = ensureLessonRecord(params.lessonId, params.courseId, isoNow);
    const nextLesson: LessonProgress = {
      ...base,
      status: base.status === 'not-started' ? 'in-progress' : base.status,
      lastAccessedAt: isoNow,
    };

    await adapter.saveLessonProgress(nextLesson);
    emit({
      ...state,
      lessons: {
        ...state.lessons,
        [nextLesson.lessonId]: nextLesson,
      },
    });
    return nextLesson;
  }

  async function recordTaskAttempt(
    params: RecordTaskAttemptParams,
  ): Promise<RecordTaskAttemptResult> {
    const now = getNow();
    const isoNow = now.toISOString();
    const hintsUsed = Math.max(0, params.hintsUsed ?? 0);

    const baseLesson = ensureLessonRecord(params.lessonId, params.courseId, isoNow);
    const nextAttemptCount = (baseLesson.attemptsByTaskId[params.taskId] ?? 0) + 1;
    const prevHints = baseLesson.hintsUsedByTaskId[params.taskId] ?? 0;
    const alreadyCompleted = baseLesson.completedTaskIds.includes(params.taskId);

    const awardedXp =
      params.passed && !alreadyCompleted
        ? Math.max(0, params.xpReward ?? DEFAULT_TASK_XP)
        : 0;

    const completedTaskIds =
      params.passed && !alreadyCompleted
        ? [...baseLesson.completedTaskIds, params.taskId]
        : baseLesson.completedTaskIds;

    const nextLesson: LessonProgress = {
      ...baseLesson,
      status: baseLesson.status === 'completed' ? 'completed' : 'in-progress',
      completedTaskIds,
      attemptsByTaskId: {
        ...baseLesson.attemptsByTaskId,
        [params.taskId]: nextAttemptCount,
      },
      hintsUsedByTaskId: {
        ...baseLesson.hintsUsedByTaskId,
        [params.taskId]: Math.max(prevHints, hintsUsed),
      },
      earnedXp: baseLesson.earnedXp + awardedXp,
      lastAccessedAt: isoNow,
    };

    // SM-2-Wiederholung pflegen:
    // - Bei einem Fehlversuch landet das Konzept IMMER sofort fällig (`nextReviewAt <= now`)
    //   in der „Wiederholen“-Warteschlange.
    // - Bei Erfolg nach früheren Fehlern wird der vorhandene Eintrag regulär nach SM-2 aktualisiert.
    const reviewId = `${params.lessonId}:${params.taskId}`;
    const existingReview = state.reviews.find((item) => item.id === reviewId) ?? null;
    let updatedReview: ReviewItem | null = existingReview;
    let nextReviews = state.reviews;

    if (!params.passed) {
      const seed =
        existingReview ??
        createReviewItem({
          id: reviewId,
          conceptTag: params.conceptTag,
          courseId: params.courseId,
          lessonId: params.lessonId,
          taskId: params.taskId,
          now,
        });
      const quality = qualityFromAttempt({
        passed: false,
        attemptCount: nextAttemptCount,
        hintsUsed,
      });
      const sm2Updated = applyReviewQuality(seed, quality, now);
      // Sofort fällig halten, damit schwache Themen direkt im Bereich „Wiederholen“ erscheinen.
      updatedReview = {
        ...sm2Updated,
        nextReviewAt: isoNow,
      };
      nextReviews = existingReview
        ? state.reviews.map((item) => (item.id === reviewId ? updatedReview! : item))
        : [...state.reviews, updatedReview];
    } else if (existingReview) {
      const quality = qualityFromAttempt({
        passed: true,
        attemptCount: nextAttemptCount,
        hintsUsed,
      });
      updatedReview = applyReviewQuality(existingReview, quality, now);
      nextReviews = state.reviews.map((item) =>
        item.id === reviewId ? updatedReview! : item,
      );
    }

    const nextProfile = updateDailyActivity(state.profile, awardedXp, now);

    await Promise.all([
      adapter.saveProfile(nextProfile),
      adapter.saveLessonProgress(nextLesson),
      updatedReview ? adapter.saveReviewItem(updatedReview) : Promise.resolve(),
    ]);

    emit({
      ...state,
      profile: nextProfile,
      lessons: {
        ...state.lessons,
        [nextLesson.lessonId]: nextLesson,
      },
      reviews: nextReviews,
    });

    return {
      lessonProgress: nextLesson,
      reviewItem: updatedReview,
      awardedXp,
    };
  }

  async function completeLesson(
    params: CompleteLessonParams,
  ): Promise<CompleteLessonResult> {
    const now = getNow();
    const isoNow = now.toISOString();
    const baseLesson = ensureLessonRecord(params.lessonId, params.courseId, isoNow);
    const alreadyDone = baseLesson.status === 'completed';

    const awardedXp = alreadyDone ? 0 : Math.max(0, params.bonusXp ?? 0);
    const nextLesson: LessonProgress = {
      ...baseLesson,
      status: 'completed',
      earnedXp: baseLesson.earnedXp + awardedXp,
      completedAt: baseLesson.completedAt ?? isoNow,
      lastAccessedAt: isoNow,
    };

    const nextProfile =
      awardedXp > 0 || state.profile.lastActiveDate !== getLocalDateKey(now)
        ? updateDailyActivity(state.profile, awardedXp, now)
        : state.profile;

    await Promise.all([
      adapter.saveLessonProgress(nextLesson),
      nextProfile !== state.profile ? adapter.saveProfile(nextProfile) : Promise.resolve(),
    ]);

    emit({
      ...state,
      profile: nextProfile,
      lessons: {
        ...state.lessons,
        [nextLesson.lessonId]: nextLesson,
      },
    });

    return {
      lessonProgress: nextLesson,
      awardedXp,
    };
  }

  async function recordReviewResult(
    reviewId: string,
    quality: ReviewQuality,
    reviewXp: number = DEFAULT_REVIEW_XP,
  ): Promise<RecordReviewResultOutcome> {
    const existing = state.reviews.find((item) => item.id === reviewId);
    if (!existing) {
      return { reviewItem: null, awardedXp: 0 };
    }

    const now = getNow();
    const updated = applyReviewQuality(existing, quality, now);
    const awardedXp = quality >= 3 ? Math.max(0, reviewXp) : 0;
    const nextProfile = updateDailyActivity(state.profile, awardedXp, now);

    await Promise.all([
      adapter.saveReviewItem(updated),
      adapter.saveProfile(nextProfile),
    ]);

    emit({
      ...state,
      profile: nextProfile,
      reviews: state.reviews.map((item) => (item.id === reviewId ? updated : item)),
    });

    return {
      reviewItem: updated,
      awardedXp,
    };
  }

  async function saveProjectDraft(params: SaveProjectDraftParams): Promise<ProjectDraft> {
    const now = getNow();
    const existing = state.projects[params.projectId];
    const nextDraft: ProjectDraft = {
      projectId: params.projectId,
      courseId: params.courseId,
      files: { ...params.files },
      attemptCount: existing?.attemptCount ?? 0,
      solutionUnlocked: existing?.solutionUnlocked ?? false,
      completedSteps: params.completedSteps
        ? Array.from(new Set(params.completedSteps))
        : (existing?.completedSteps ?? []),
      updatedAt: now.toISOString(),
    };

    await adapter.saveProjectDraft(nextDraft);
    emit({
      ...state,
      projects: {
        ...state.projects,
        [nextDraft.projectId]: nextDraft,
      },
    });
    return nextDraft;
  }

  async function recordProjectAttempt(
    params: RecordProjectAttemptParams,
  ): Promise<ProjectDraft> {
    const now = getNow();
    const existing = state.projects[params.projectId];
    const attemptCount = (existing?.attemptCount ?? 0) + 1;
    const unlockThreshold = params.solutionUnlockAfterAttempts ?? 1;
    const solutionUnlocked =
      (existing?.solutionUnlocked ?? false) || attemptCount >= unlockThreshold;
    const completedSteps = Array.from(
      new Set([...(existing?.completedSteps ?? []), ...params.completedSteps]),
    );

    const nextDraft: ProjectDraft = {
      projectId: params.projectId,
      courseId: params.courseId,
      files: { ...params.files },
      attemptCount,
      solutionUnlocked,
      completedSteps,
      updatedAt: now.toISOString(),
    };

    await adapter.saveProjectDraft(nextDraft);
    emit({
      ...state,
      projects: {
        ...state.projects,
        [nextDraft.projectId]: nextDraft,
      },
    });
    return nextDraft;
  }

  function getDueReviews(now: Date = getNow()): ReviewItem[] {
    return sortDueReviews(state.reviews, now);
  }

  function exportSnapshot(): ProgressSnapshot {
    return {
      schemaVersion: 1,
      exportedAt: getNow().toISOString(),
      profile: { ...state.profile },
      lessons: { ...state.lessons },
      reviews: state.reviews.map((item) => ({ ...item })),
      projects: { ...state.projects },
    };
  }

  async function importSnapshot(jsonOrObj: string | unknown): Promise<ProgressState> {
    let raw: unknown;
    if (typeof jsonOrObj === 'string') {
      try {
        raw = JSON.parse(jsonOrObj) as unknown;
      } catch {
        throw new Error('Die ausgewählte Backup-Datei enthält kein gültiges JSON.');
      }
    } else {
      raw = jsonOrObj;
    }

    const parsed = progressSnapshotSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error(
        `Die Backup-Datei passt nicht zum CodePfad-Format: ${parsed.error.issues[0]?.message ?? 'Unbekannter Fehler'}`,
      );
    }

    const snapshot = parsed.data;
    await adapter.clearAll();
    await Promise.all([
      adapter.saveProfile(snapshot.profile),
      ...Object.values(snapshot.lessons).map((lesson) => adapter.saveLessonProgress(lesson)),
      ...snapshot.reviews.map((review) => adapter.saveReviewItem(review)),
      ...Object.values(snapshot.projects).map((project) => adapter.saveProjectDraft(project)),
    ]);

    const nextState: ProgressState = {
      hydrated: true,
      profile: snapshot.profile,
      lessons: snapshot.lessons,
      reviews: snapshot.reviews,
      projects: snapshot.projects,
    };
    emit(nextState);
    return nextState;
  }

  async function resetAllProgress(): Promise<ProgressState> {
    const now = getNow();
    const freshProfile = createDefaultUserProfile(now);
    await adapter.clearAll();
    await adapter.saveProfile(freshProfile);

    const nextState: ProgressState = {
      hydrated: true,
      profile: freshProfile,
      lessons: {},
      reviews: [],
      projects: {},
    };
    emit(nextState);
    return nextState;
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    hydrate,
    updateProfile,
    markLessonOpened,
    recordTaskAttempt,
    completeLesson,
    recordReviewResult,
    saveProjectDraft,
    recordProjectAttempt,
    getDueReviews,
    exportSnapshot,
    importSnapshot,
    resetAllProgress,
  };
}

/* -------------------------------------------------------------------------- */
/* React-Anbindung (`ProgressProvider` + `useProgress`)                       */
/* -------------------------------------------------------------------------- */

const ProgressContext = createContext<ProgressStore | null>(null);

export interface ProgressProviderProps {
  /** Optionaler eigener Store (z. B. mit In-Memory-Adapter in Tests). */
  store?: ProgressStore;
  children: ReactNode;
}

/**
 * Stellt den `ProgressStore` im gesamten React-Baum bereit und lädt gespeicherte
 * Daten aus IndexedDB automatisch beim ersten Rendern.
 */
export function ProgressProvider({ store, children }: ProgressProviderProps) {
  const activeStore = useMemo(() => store ?? createProgressStore(), [store]);

  useEffect(() => {
    void activeStore.hydrate();
  }, [activeStore]);

  return createElement(ProgressContext.Provider, { value: activeStore }, children);
}

export interface UseProgressValue extends ProgressState {
  /** Alle aktuell fälligen SM-2-Wiederholungen (sortiert: überfälligste zuerst). */
  dueReviews: ReviewItem[];
  store: ProgressStore;
  updateProfile: ProgressStore['updateProfile'];
  markLessonOpened: ProgressStore['markLessonOpened'];
  recordTaskAttempt: ProgressStore['recordTaskAttempt'];
  completeLesson: ProgressStore['completeLesson'];
  recordReviewResult: ProgressStore['recordReviewResult'];
  saveProjectDraft: ProgressStore['saveProjectDraft'];
  recordProjectAttempt: ProgressStore['recordProjectAttempt'];
  exportSnapshot: ProgressStore['exportSnapshot'];
  importSnapshot: ProgressStore['importSnapshot'];
  resetAllProgress: ProgressStore['resetAllProgress'];
}

/**
 * React-Hook für lesenden und schreibenden Zugriff auf den Lernfortschritt.
 */
export function useProgress(): UseProgressValue {
  const store = useContext(ProgressContext);
  if (!store) {
    throw new Error('useProgress() muss innerhalb von <ProgressProvider> verwendet werden.');
  }

  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const dueReviews = useMemo(() => store.getDueReviews(), [store, state.reviews]);

  return useMemo(
    () => ({
      ...state,
      dueReviews,
      store,
      updateProfile: store.updateProfile,
      markLessonOpened: store.markLessonOpened,
      recordTaskAttempt: store.recordTaskAttempt,
      completeLesson: store.completeLesson,
      recordReviewResult: store.recordReviewResult,
      saveProjectDraft: store.saveProjectDraft,
      recordProjectAttempt: store.recordProjectAttempt,
      exportSnapshot: store.exportSnapshot,
      importSnapshot: store.importSnapshot,
      resetAllProgress: store.resetAllProgress,
    }),
    [state, dueReviews, store],
  );
}
