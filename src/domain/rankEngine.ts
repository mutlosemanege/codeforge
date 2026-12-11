import {
  MASTERY_LEVELS,
  type CardProgress,
  type Flashcard,
  type LanguageId,
  type MasteryLevel,
  type MasteryLevelDefinition,
  type TestAttempt,
} from '../types/domain';

export interface LevelStageStat {
  level: MasteryLevelDefinition;
  unlocked: boolean;
  cardProgressPercent: number;
  testProgressPercent: number;
}

export interface LanguageRankResult {
  language: LanguageId;
  currentRank: MasteryLevel;
  levelInfo: MasteryLevelDefinition;
  nextLevelInfo: MasteryLevelDefinition | null;
  progressPercent: number;
  masteredCards: number;
  totalCards: number;
  reviewedCards: number;
  passedTests: number;
  levelStats: LevelStageStat[];
}

/**
 * Eine Karte gilt als „gemeistert“, wenn sie mindestens zweimal erfolgreich
 * wiederholt wurde und das Wiederholungsintervall mindestens 6 Tage beträgt.
 */
export function isCardMastered(progress: CardProgress | undefined): boolean {
  if (!progress || progress.is_deleted) {
    return false;
  }
  return progress.repetitions >= 2 && progress.intervalDays >= 6;
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Berechnet den aktuellen Meisterschaftsrang einer Sprache, den prozentualen
 * Fortschritt zum nächsten Rang sowie Detailwerte für alle 6 Stufen.
 */
export function calculateLanguageRank(
  language: LanguageId,
  cards: readonly Flashcard[],
  progressMap: Record<string, CardProgress>,
  attempts: readonly TestAttempt[],
): LanguageRankResult {
  const languageCards = cards.filter(
    (card) => card.language === language && !card.is_deleted,
  );
  const totalCards = languageCards.length;

  let masteredCards = 0;
  let reviewedCards = 0;

  for (const card of languageCards) {
    const progress = progressMap[card.id];
    if (progress && !progress.is_deleted) {
      if (progress.lastReviewedAt !== null) {
        reviewedCards += 1;
      }
      if (isCardMastered(progress)) {
        masteredCards += 1;
      }
    }
  }

  const passedChallengeIds = new Set<string>();
  for (const attempt of attempts) {
    if (!attempt.is_deleted && attempt.language === language && attempt.passed) {
      passedChallengeIds.add(attempt.challengeId);
    }
  }
  const passedTests = passedChallengeIds.size;

  const levelStats: LevelStageStat[] = MASTERY_LEVELS.map((level) => {
    const unlocked =
      masteredCards >= level.minMasteredCards && passedTests >= level.minPassedTests;
    const cardProgressPercent =
      level.minMasteredCards === 0
        ? 100
        : clampPercent((masteredCards / level.minMasteredCards) * 100);
    const testProgressPercent =
      level.minPassedTests === 0
        ? 100
        : clampPercent((passedTests / level.minPassedTests) * 100);

    return {
      level,
      unlocked,
      cardProgressPercent,
      testProgressPercent,
    };
  });

  // Höchste freigeschaltete Stufe bestimmen
  let currentIndex = 0;
  for (let i = 0; i < levelStats.length; i += 1) {
    const stat = levelStats[i];
    if (stat && stat.unlocked) {
      currentIndex = i;
    }
  }

  const fallbackLevel = MASTERY_LEVELS[0]!;
  const levelInfo = MASTERY_LEVELS[currentIndex] ?? fallbackLevel;
  const nextLevelInfo = MASTERY_LEVELS[currentIndex + 1] ?? null;

  let progressPercent = 100;
  if (nextLevelInfo) {
    const cardSpan = Math.max(
      1,
      nextLevelInfo.minMasteredCards - levelInfo.minMasteredCards,
    );
    const testSpan = Math.max(
      1,
      nextLevelInfo.minPassedTests - levelInfo.minPassedTests,
    );
    const cardRatio = Math.max(
      0,
      Math.min(1, (masteredCards - levelInfo.minMasteredCards) / cardSpan),
    );
    const testRatio = Math.max(
      0,
      Math.min(1, (passedTests - levelInfo.minPassedTests) / testSpan),
    );
    progressPercent = clampPercent(((cardRatio + testRatio) / 2) * 100);
  }

  return {
    language,
    currentRank: levelInfo.id,
    levelInfo,
    nextLevelInfo,
    progressPercent,
    masteredCards,
    totalCards,
    reviewedCards,
    passedTests,
    levelStats,
  };
}
