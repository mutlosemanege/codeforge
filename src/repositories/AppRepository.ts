import type {
  AppBackupPayload,
  CardProgress,
  DailyActivity,
  Flashcard,
  TestAttempt,
  UserSettings,
} from '../types/domain';

export interface DailyActivityDelta {
  cardsReviewed?: number;
  cardsAgain?: number;
  testsAttempted?: number;
  testsPassed?: number;
  pathTasksSolved?: number;
  studyMinutes?: number;
}

/**
 * Einheitliche asynchrone Datenzugriffs-Schnittstelle für CodeForge.
 * Ermöglicht den späteren nahtlosen Wechsel von LocalStorage auf Supabase.
 */
export interface AppRepository {
  /** Lädt alle aktiven Karten (Seed-Karten inkl. lokaler Änderungen + eigene Karten). */
  getCards(seedCards?: readonly Flashcard[]): Promise<Flashcard[]>;

  /** Speichert eine neue eigene Karte oder aktualisiert eine bestehende (eigene oder Seed-)Karte. */
  saveCard(card: Flashcard): Promise<Flashcard>;

  /** Löscht eine eigene Karte (Soft-Delete) oder blendet eine Seed-Karte aus. */
  deleteCard(cardId: string): Promise<void>;

  /** Stellt eine gelöschte oder bearbeitete Seed-Karte wieder auf den Originalzustand zurück. */
  restoreSeedCard(cardId: string): Promise<void>;

  /** Lädt die Lernfortschritte aller Karten als Map (cardId -> CardProgress). */
  getProgressMap(): Promise<Record<string, CardProgress>>;

  /** Speichert den Lernfortschritt einer einzelnen Karte. */
  saveProgress(progress: CardProgress): Promise<CardProgress>;

  /** Speichert mehrere Lernfortschritte gebündelt. */
  saveProgressMap(progressMap: Record<string, CardProgress>): Promise<void>;

  /** Lädt gespeicherte Code-Test-Versuche (optional gefiltert nach challengeId). */
  getTestAttempts(challengeId?: string): Promise<TestAttempt[]>;

  /** Speichert einen neuen Code-Test-Versuch. */
  saveTestAttempt(attempt: TestAttempt): Promise<TestAttempt>;

  /** Lädt alle täglichen Aktivitätseinträge als Map (dateKey -> DailyActivity). */
  getDailyActivities(): Promise<Record<string, DailyActivity>>;

  /** Erhöht die Aktivitätszähler für einen lokalen Kalendertag (YYYY-MM-DD). */
  incrementDailyActivity(dateKey: string, delta: DailyActivityDelta): Promise<DailyActivity>;

  /** Lädt die Benutzereinstellungen (mit sinnvollen Standardwerten). */
  getSettings(): Promise<UserSettings>;

  /** Speichert die Benutzereinstellungen. */
  saveSettings(settings: UserSettings): Promise<UserSettings>;

  /** Exportiert den gesamten lokalen Lernstand als portables JSON-Backup. */
  exportBackup(): Promise<AppBackupPayload>;

  /** Importiert ein zuvor exportiertes JSON-Backup und validiert die Struktur. */
  importBackup(payload: AppBackupPayload): Promise<void>;

  /** Setzt Lernfortschritt, Test-Versuche und Tagesaktivitäten zurück (behält eigene Karten & Einstellungen). */
  resetProgress(): Promise<void>;
}
