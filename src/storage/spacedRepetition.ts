import type { CourseId } from '@/types/content';
import type { ReviewItem, ReviewQuality } from '@/types/progress';

/**
 * Reine SM-2-Implementierung (SuperMemo 2) für intelligentes Wiederholen (Spaced Repetition).
 *
 * Grundidee:
 * - Jedes geübte Konzept startet mit dem Leichtheitsfaktor `2.5`.
 * - Wenn du eine Aufgabe sicher löst (`quality >= 3`), wächst der Abstand bis zur
 *   nächsten Wiederholung: 1 Tag -> 6 Tage -> `Math.round(intervall * easeFactor)`.
 * - Wenn eine Aufgabe noch Schwierigkeiten macht (`quality < 3`), beginnt die
 *   Wiederholungsserie wieder bei `repetitions = 0` und `intervalDays = 1`,
 *   damit das Konzept zeitnah gefestigt wird.
 */

export const INITIAL_EASE_FACTOR = 2.5;
export const MIN_EASE_FACTOR = 1.3;
export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface CreateReviewItemParams {
  id?: string;
  conceptTag: string;
  courseId: CourseId;
  lessonId: string;
  taskId: string;
  now?: Date;
}

/** Legt einen neuen SM-2-Wiederholungseintrag mit sinnvollen Startwerten an. */
export function createReviewItem(params: CreateReviewItemParams): ReviewItem {
  const now = params.now ?? new Date();
  const id = params.id ?? `${params.lessonId}:${params.taskId}`;

  return {
    id,
    conceptTag: params.conceptTag,
    courseId: params.courseId,
    lessonId: params.lessonId,
    taskId: params.taskId,
    easeFactor: INITIAL_EASE_FACTOR,
    intervalDays: 0,
    repetitions: 0,
    nextReviewAt: now.toISOString(),
    lastReviewedAt: null,
    errorCount: 0,
  };
}

export interface QualityFromAttemptParams {
  passed: boolean;
  attemptCount: number;
  hintsUsed: number;
}

/**
 * Übersetzt ein konkretes Aufgaben-Ergebnis in eine SM-2-Qualitätsstufe (0–5):
 * - Fehlgeschlagen -> `1` (ab 3 Versuchen) oder `2` (1–2 Versuche)
 * - Bestanden beim 1. Versuch ohne Tipps -> `5`
 * - Bestanden beim 1. Versuch mit Tipps oder beim 2. Versuch -> `4`
 * - Bestanden ab dem 3. Versuch -> `3`
 */
export function qualityFromAttempt(params: QualityFromAttemptParams): ReviewQuality {
  const { passed, attemptCount, hintsUsed } = params;

  if (!passed) {
    return attemptCount >= 3 ? 1 : 2;
  }

  if (attemptCount <= 1 && hintsUsed === 0) {
    return 5;
  }

  if (attemptCount <= 1 || attemptCount === 2) {
    return 4;
  }

  return 3;
}

/**
 * Berechnet den nächsten SM-2-Zustand aus aktuellem Eintrag und Qualitätsstufe.
 * Gibt immer ein neues Objekt zurück (pure function, keine Mutation).
 */
export function applyReviewQuality(
  item: ReviewItem,
  quality: ReviewQuality,
  now: Date = new Date(),
): ReviewItem {
  // Klassische SM-2-Formel für den neuen Leichtheitsfaktor (Ease Factor):
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  const deficit = 5 - quality;
  const rawEaseFactor = item.easeFactor + (0.1 - deficit * (0.08 + deficit * 0.02));
  const easeFactor = Math.max(MIN_EASE_FACTOR, Math.round(rawEaseFactor * 100) / 100);

  let repetitions: number;
  let intervalDays: number;
  let errorCount = item.errorCount;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
    errorCount += 1;
  } else {
    repetitions = item.repetitions + 1;
    if (repetitions === 1) {
      intervalDays = 1;
    } else if (repetitions === 2) {
      intervalDays = 6;
    } else {
      intervalDays = Math.max(1, Math.round(item.intervalDays * easeFactor));
    }
  }

  const nextReviewDate = new Date(now.getTime() + intervalDays * MS_PER_DAY);

  return {
    ...item,
    easeFactor,
    intervalDays,
    repetitions,
    errorCount,
    lastReviewedAt: now.toISOString(),
    nextReviewAt: nextReviewDate.toISOString(),
  };
}

/** Prüft, ob ein Eintrag zum Zeitpunkt `now` zur Wiederholung fällig ist. */
export function isDueForReview(item: ReviewItem, now: Date = new Date()): boolean {
  const dueTimestamp = Date.parse(item.nextReviewAt);
  if (Number.isNaN(dueTimestamp)) {
    return true;
  }
  return dueTimestamp <= now.getTime();
}

/**
 * Filtert auf fällige Wiederholungen und sortiert sie didaktisch sinnvoll:
 * 1. Am längsten überfällige Konzepte zuerst (ältestes `nextReviewAt`).
 * 2. Bei gleichem Zeitpunkt Konzepte mit mehr bisherigen Fehlversuchen zuerst.
 * 3. Stabile Sortierung nach `id`.
 */
export function sortDueReviews(items: ReviewItem[], now: Date = new Date()): ReviewItem[] {
  return items
    .filter((item) => isDueForReview(item, now))
    .sort((a, b) => {
      const timeDiff = Date.parse(a.nextReviewAt) - Date.parse(b.nextReviewAt);
      if (timeDiff !== 0) {
        return timeDiff;
      }
      const errorDiff = b.errorCount - a.errorCount;
      if (errorDiff !== 0) {
        return errorDiff;
      }
      return a.id.localeCompare(b.id);
    });
}
