import type { CardProgress, Flashcard, LanguageId, Rating } from '../types/domain';
import { LOCAL_USER_ID } from '../repositories/LocalStorageRepository';

const DEFAULT_EASE_FACTOR = 2.5;
const MIN_EASE_FACTOR = 1.3;

function roundEase(value: number): number {
  return Math.round(value * 100) / 100;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

/**
 * Erstellt einen initialen SM-2-Lernstand für eine noch nicht gelernte Karte.
 */
export function createInitialProgress(
  cardId: string,
  language: LanguageId,
  now: Date = new Date(),
  userId: string = LOCAL_USER_ID,
): CardProgress {
  const iso = now.toISOString();
  return {
    id: `progress-${cardId}`,
    cardId,
    language,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: DEFAULT_EASE_FACTOR,
    dueDate: iso,
    lastReviewedAt: null,
    lapses: 0,
    lastRating: null,
    user_id: userId,
    created_at: iso,
    updated_at: iso,
    is_deleted: false,
  };
}

/**
 * Berechnet den nächsten SM-2-Lernstand nach einer Bewertung (`again`, `hard`, `good`, `easy`).
 */
export function reviewCard(
  progress: CardProgress,
  rating: Rating,
  now: Date = new Date(),
): CardProgress {
  const iso = now.toISOString();
  let repetitions = progress.repetitions;
  let intervalDays = progress.intervalDays;
  let easeFactor = progress.easeFactor || DEFAULT_EASE_FACTOR;
  let lapses = progress.lapses;

  switch (rating) {
    case 'again': {
      repetitions = 0;
      intervalDays = 0;
      lapses += 1;
      easeFactor = Math.max(MIN_EASE_FACTOR, roundEase(easeFactor - 0.2));
      break;
    }
    case 'hard': {
      if (repetitions === 0) {
        intervalDays = 1;
        repetitions = 1;
      } else if (repetitions === 1) {
        intervalDays = 3;
        repetitions = 2;
      } else {
        intervalDays = Math.max(intervalDays + 1, Math.round(intervalDays * 1.2));
        repetitions += 1;
      }
      easeFactor = Math.max(MIN_EASE_FACTOR, roundEase(easeFactor - 0.14));
      break;
    }
    case 'good': {
      if (repetitions === 0) {
        intervalDays = 1;
        repetitions = 1;
      } else if (repetitions === 1) {
        intervalDays = 6;
        repetitions = 2;
      } else {
        intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
        repetitions += 1;
      }
      break;
    }
    case 'easy': {
      if (repetitions === 0) {
        intervalDays = 4;
        repetitions = 1;
      } else if (repetitions === 1) {
        intervalDays = 8;
        repetitions = 2;
      } else {
        intervalDays = Math.max(1, Math.round(intervalDays * easeFactor * 1.3));
        repetitions += 1;
      }
      easeFactor = Math.max(MIN_EASE_FACTOR, roundEase(easeFactor + 0.1));
      break;
    }
  }

  const dueDate = intervalDays === 0 ? iso : addDays(now, intervalDays).toISOString();

  return {
    ...progress,
    repetitions,
    intervalDays,
    easeFactor,
    dueDate,
    lastReviewedAt: iso,
    lapses,
    lastRating: rating,
    updated_at: iso,
  };
}

/**
 * Prüft, ob eine Karte zum Zeitpunkt `now` zur Wiederholung fällig ist.
 * Ungelernte Karten (`progress === undefined`) gelten immer als fällig.
 */
export function isCardDue(
  progress: CardProgress | undefined,
  now: Date = new Date(),
): boolean {
  if (!progress || progress.is_deleted) {
    return true;
  }
  const dueMs = Date.parse(progress.dueDate);
  if (Number.isNaN(dueMs)) {
    return true;
  }
  return dueMs <= now.getTime();
}

/**
 * Sortiert eine Lernwarteschlange sinnvoll:
 * 1. Überfällige bereits gelernte Karten (ältestes Fälligkeitsdatum zuerst)
 * 2. Neue / noch nie gelernte Karten (aufsteigend nach Schwierigkeit)
 * 3. Später fällige Karten (nächstes Fälligkeitsdatum zuerst)
 */
export function sortStudyQueue(
  cards: readonly Flashcard[],
  progressMap: Record<string, CardProgress>,
  now: Date = new Date(),
): Flashcard[] {
  const nowMs = now.getTime();

  const dueReviewed: Array<{ card: Flashcard; dueMs: number }> = [];
  const unseen: Flashcard[] = [];
  const upcoming: Array<{ card: Flashcard; dueMs: number }> = [];

  for (const card of cards) {
    if (card.is_deleted) {
      continue;
    }
    const progress = progressMap[card.id];
    if (!progress || progress.lastReviewedAt === null) {
      unseen.push(card);
      continue;
    }

    const dueMs = Date.parse(progress.dueDate);
    const normalizedDue = Number.isNaN(dueMs) ? nowMs : dueMs;
    if (normalizedDue <= nowMs) {
      dueReviewed.push({ card, dueMs: normalizedDue });
    } else {
      upcoming.push({ card, dueMs: normalizedDue });
    }
  }

  dueReviewed.sort((a, b) => a.dueMs - b.dueMs || a.card.difficulty - b.card.difficulty);
  unseen.sort((a, b) => a.difficulty - b.difficulty);
  upcoming.sort((a, b) => a.dueMs - b.dueMs || a.card.difficulty - b.card.difficulty);

  return [
    ...dueReviewed.map((entry) => entry.card),
    ...unseen,
    ...upcoming.map((entry) => entry.card),
  ];
}

/**
 * Formatiert ein Wiederholungsintervall für UI-Buttons auf Deutsch.
 */
export function formatIntervalGerman(days: number): string {
  if (days <= 0) {
    return 'Jetzt';
  }
  if (days === 1) {
    return '1 Tag';
  }
  if (days < 30) {
    return `${days} Tage`;
  }
  const months = Math.round(days / 30);
  return months === 1 ? '1 Monat' : `${months} Monate`;
}
