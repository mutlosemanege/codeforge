import type { DailyActivity } from '../types/domain';

export interface HeatmapDay {
  dateKey: string;
  count: number;
  cardsReviewed: number;
  testsPassed: number;
  pathTasksSolved?: number;
  goalMet: boolean;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  todayReviewed: number;
  todayTests: number;
  todayPathTasks?: number;
  isGoalMetToday: boolean;
  heatmapDays: HeatmapDay[];
}

const HEATMAP_DAY_COUNT = 84; // 12 Wochen à 7 Tage

/**
 * Formatiert ein Datum strikt in der lokalen Zeitzone als `YYYY-MM-DD`
 * (ohne UTC-Verschiebung durch `toISOString()`).
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parst einen lokalen `YYYY-MM-DD`-Schlüssel sicher auf 12:00 Uhr Ortszeit,
 * um Sommer-/Winterzeit-Sprünge um Mitternacht zu vermeiden.
 */
export function parseLocalDateKey(dateKey: string): Date {
  const parts = dateKey.split('-');
  const year = Number(parts[0] ?? 1970);
  const month = Number(parts[1] ?? 1);
  const day = Number(parts[2] ?? 1);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const date = parseLocalDateKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return getLocalDateKey(date);
}

function getActivityUnits(activity: DailyActivity | undefined): number {
  if (!activity || activity.is_deleted) {
    return 0;
  }
  return activity.cardsReviewed + activity.testsPassed + (activity.pathTasksSolved ?? 0);
}

function computeIntensityLevel(count: number, dailyGoal: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) {
    return 0;
  }
  const ratio = count / Math.max(1, dailyGoal);
  if (ratio < 0.5) {
    return 1;
  }
  if (ratio < 1) {
    return 2;
  }
  if (ratio < 1.5) {
    return 3;
  }
  return 4;
}

/**
 * Berechnet aktuelle Serie, längste Serie, heutige Statistik und die 84-Tage-Heatmap.
 * Ein Tagesziel gilt als erfüllt, wenn `cardsReviewed + testsPassed + pathTasksSolved >= dailyGoal`.
 */
export function calculateStreakStats(
  activities: Record<string, DailyActivity>,
  dailyGoal: number,
  todayKey: string = getLocalDateKey(),
): StreakStats {
  const safeGoal = Math.max(1, Math.round(dailyGoal));
  const todayActivity = activities[todayKey];
  const todayReviewed = todayActivity?.cardsReviewed ?? 0;
  const todayTests = todayActivity?.testsPassed ?? 0;
  const todayPathTasks = todayActivity?.pathTasksSolved ?? 0;
  const isGoalMetToday = getActivityUnits(todayActivity) >= safeGoal;

  // Aktuelle Serie: Läuft ab heute (falls Tagesziel heute erfüllt) oder ab gestern,
  // damit eine bestehende Serie tagsüber vor Erreichen des Ziels nicht auf 0 fällt.
  let currentStreak = 0;
  let cursorKey = isGoalMetToday ? todayKey : shiftDateKey(todayKey, -1);

  while (getActivityUnits(activities[cursorKey]) >= safeGoal) {
    currentStreak += 1;
    cursorKey = shiftDateKey(cursorKey, -1);
  }

  // Längste Serie über alle gespeicherten Kalendertage
  const goalMetKeys = Object.entries(activities)
    .filter(([, entry]) => getActivityUnits(entry) >= safeGoal)
    .map(([key]) => key)
    .sort();

  let longestStreak = 0;
  let runningStreak = 0;
  let previousKey: string | null = null;

  for (const key of goalMetKeys) {
    if (previousKey !== null && shiftDateKey(previousKey, 1) === key) {
      runningStreak += 1;
    } else {
      runningStreak = 1;
    }
    if (runningStreak > longestStreak) {
      longestStreak = runningStreak;
    }
    previousKey = key;
  }

  longestStreak = Math.max(longestStreak, currentStreak);

  // 84-Tage-Heatmap (älteste -> neueste, endend mit todayKey)
  const heatmapDays: HeatmapDay[] = [];
  for (let offset = HEATMAP_DAY_COUNT - 1; offset >= 0; offset -= 1) {
    const dateKey = shiftDateKey(todayKey, -offset);
    const entry = activities[dateKey];
    const cardsReviewed = entry?.cardsReviewed ?? 0;
    const testsPassed = entry?.testsPassed ?? 0;
    const pathTasksSolved = entry?.pathTasksSolved ?? 0;
    const count = getActivityUnits(entry);
    heatmapDays.push({
      dateKey,
      count,
      cardsReviewed,
      testsPassed,
      pathTasksSolved,
      goalMet: count >= safeGoal,
      level: computeIntensityLevel(count, safeGoal),
    });
  }

  return {
    currentStreak,
    longestStreak,
    todayReviewed,
    todayTests,
    todayPathTasks,
    isGoalMetToday,
    heatmapDays,
  };
}
