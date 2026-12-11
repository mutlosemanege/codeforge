import type { CourseId } from './content';
import type { CodeFiles } from './runner';

/**
 * Typdefinitionen für den lokal gespeicherten Lernfortschritt (IndexedDB via `idb`).
 * Alle Daten bleiben zu 100 % auf dem Gerät der lernenden Person.
 */

/** Bevorzugtes Farbschema der Anwendung. */
export type ThemePreference = 'light' | 'dark' | 'system';

/**
 * Persönliches Profil und Einstellungen der lernenden Person.
 * Enthält Motivations-Kennzahlen (XP, Serie/Streak, Tagesziel) und App-Präferenzen.
 */
export interface UserProfile {
  /** Feste Profil-ID für lokale Einzelnutzer-Speicherung (z. B. `'default'`). */
  id: string;
  /** Optionaler Anzeigename für die Begrüßung. */
  displayName?: string;
  /** Gesamt gesammelte Erfahrungspunkte (XP). */
  xp: number;
  /** Anzahl aufeinanderfolgender Tage mit Lernaktivität. */
  streakDays: number;
  /** Letztes aktives Datum im Format `'YYYY-MM-DD'` (lokale Zeit) oder `null` beim ersten Start. */
  lastActiveDate: string | null;
  /** Tägliches XP-Lernziel (z. B. 50 XP). */
  dailyGoalXp: number;
  /** Heute bereits gesammelte XP (wird beim Tageswechsel zurückgesetzt). */
  todayXp: number;
  /** Gewähltes Hell-/Dunkel-Theme. */
  theme: ThemePreference;
  /**
   * Steuert, ob Python- und SQL-Code beim Tippen automatisch ausgeführt werden sollen.
   * Standardmäßig `false`, damit längere Skripte bewusst per „Ausführen“ gestartet werden.
   */
  autoRunPythonSql: boolean;
  /** Erstellungszeitpunkt als ISO-8601-String. */
  createdAt: string;
  /** Letzte Aktualisierung als ISO-8601-String. */
  updatedAt: string;
}

/** Bearbeitungsstatus einer einzelnen Lektion. */
export type LessonStatus = 'not-started' | 'in-progress' | 'completed';

/** Fortschritt für genau eine Lektion (inkl. abgeschlossener Aufgaben und genutzter Tipps). */
export interface LessonProgress {
  lessonId: string;
  courseId: CourseId;
  status: LessonStatus;
  /** IDs aller bereits erfolgreich gelösten Aufgaben dieser Lektion. */
  completedTaskIds: string[];
  /** Anzahl der Versuche pro Aufgabe (`taskId -> count`). */
  attemptsByTaskId: Record<string, number>;
  /** Anzahl der aufgedeckten Hinweise pro Aufgabe (`taskId -> count`). */
  hintsUsedByTaskId: Record<string, number>;
  /** In dieser Lektion bereits gutgeschriebene XP (verhindert doppeltes XP-Farmen). */
  earnedXp: number;
  /** Zeitpunkt des ersten Öffnens (ISO-8601). */
  startedAt: string;
  /** Zeitpunkt des Abschlusses (ISO-8601) oder `null`, falls noch offen. */
  completedAt: string | null;
  /** Letzter Zugriff (ISO-8601) für „Weiterlernen“-Ansicht. */
  lastAccessedAt: string;
}

/**
 * Bewertungsstufe für den SM-2-Algorithmus (Spaced Repetition):
 * 0 = komplett vergessen, 3 = mit Mühe richtig, 5 = sofort und sicher gewusst.
 */
export type ReviewQuality = 0 | 1 | 2 | 3 | 4 | 5;

/**
 * Ein Wiederholungs-Eintrag nach dem SM-2-Verfahren (SuperMemo 2).
 *
 * Warum SM-2?
 * Konzepte, die Fehler verursacht haben, werden in optimal wachsenden Abständen
 * erneut abgefragt – genau kurz bevor man sie wieder vergessen würde.
 */
export interface ReviewItem {
  /** Eindeutige ID, z. B. `${lessonId}:${taskId}`. */
  id: string;
  /** Konzept-Tag aus der zugehörigen Aufgabe (z. B. `'py:lists'`). */
  conceptTag: string;
  courseId: CourseId;
  lessonId: string;
  taskId: string;
  /** Leichtheitsfaktor (SM-2 Ease Factor): startet bei `2.5`, Minimum `1.3`. */
  easeFactor: number;
  /** Aktuelles Wiederholungsintervall in Tagen (z. B. 1, 6, 15, ...). */
  intervalDays: number;
  /** Anzahl direkt aufeinanderfolgender erfolgreicher Wiederholungen. */
  repetitions: number;
  /** Nächster fälliger Wiederholungszeitpunkt (ISO-8601). */
  nextReviewAt: string;
  /** Zeitpunkt der letzten Wiederholung (ISO-8601) oder `null`. */
  lastReviewedAt: string | null;
  /** Gesamtzahl bisheriger Fehlversuche bei diesem Konzept/dieser Aufgabe. */
  errorCount: number;
}

/** Gespeicherter Arbeitsstand eines Mini-Projekts (inkl. aller bearbeiteten Dateien). */
export interface ProjectDraft {
  projectId: string;
  courseId: CourseId;
  /** Aktueller Code-Stand aller Projektdateien. */
  files: CodeFiles;
  /** Wie oft die Tests im Projekt bereits ausgeführt wurden. */
  attemptCount: number;
  /** `true`, sobald die Musterlösung freigeschaltet wurde. */
  solutionUnlocked: boolean;
  /** IDs aller erfolgreich abgeschlossenen Projekt-Schritte (`ProjectStep.id`). */
  completedSteps: string[];
  /** Letzte Speicherung (ISO-8601). */
  updatedAt: string;
}

/**
 * Vollständiges Backup-Format für lokalen JSON-Export und -Import des Lernfortschritts.
 */
export interface ProgressSnapshot {
  schemaVersion: 1;
  exportedAt: string;
  profile: UserProfile;
  lessons: Record<string, LessonProgress>;
  reviews: ReviewItem[];
  projects: Record<string, ProjectDraft>;
}
