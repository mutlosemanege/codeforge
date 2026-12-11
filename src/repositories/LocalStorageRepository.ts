import type {
  AppBackupPayload,
  CardProgress,
  DailyActivity,
  Flashcard,
  LanguageId,
  MasteryLevel,
  TestAttempt,
  UserSettings,
} from '../types/domain';
import type { AppRepository, DailyActivityDelta } from './AppRepository';

const VALID_LANGUAGES = new Set<LanguageId>([
  'javascript',
  'html',
  'css',
  'react',
  'typescript',
]);

const VALID_MASTERY_LEVELS = new Set<MasteryLevel>([
  'aspirant',
  'apprentice',
  'adept',
  'specialist',
  'master',
  'grandmaster',
]);

function isValidLanguage(value: unknown): value is LanguageId {
  return typeof value === 'string' && VALID_LANGUAGES.has(value as LanguageId);
}

function normalizeMasteryLevel(value: unknown): MasteryLevel {
  if (typeof value === 'string' && VALID_MASTERY_LEVELS.has(value as MasteryLevel)) {
    return value as MasteryLevel;
  }
  return 'aspirant';
}

function normalizeCard(card: Flashcard): Flashcard {
  return {
    ...card,
    level: normalizeMasteryLevel((card as Partial<Flashcard>).level),
    pitfalls: Array.isArray(card.pitfalls) ? card.pitfalls : [],
    tags: Array.isArray(card.tags) ? card.tags : [],
  };
}

function normalizeTestAttempt(attempt: TestAttempt): TestAttempt {
  const partial = attempt as Partial<TestAttempt>;
  return {
    ...attempt,
    challengeTitle:
      typeof partial.challengeTitle === 'string' ? partial.challengeTitle : '',
    level: normalizeMasteryLevel(partial.level),
    results: Array.isArray(partial.results) ? partial.results : [],
    compileErrors: Array.isArray(partial.compileErrors) ? partial.compileErrors : [],
    runtimeError:
      typeof partial.runtimeError === 'string' ? partial.runtimeError : null,
  };
}

export const LOCAL_USER_ID = 'local-user';

const STORAGE_KEYS = {
  customCards: 'codeforge_v1_custom_cards',
  editedSeedCards: 'codeforge_v1_edited_seed_cards',
  deletedSeedIds: 'codeforge_v1_deleted_seed_ids',
  progress: 'codeforge_v1_progress',
  testAttempts: 'codeforge_v1_test_attempts',
  dailyActivity: 'codeforge_v1_daily_activity',
  settings: 'codeforge_v1_settings',
  colorSchemeBoot: 'codeforge-color-scheme',
} as const;

function createDefaultSettings(): UserSettings {
  const now = new Date().toISOString();
  return {
    id: 'settings-local',
    colorScheme: 'system',
    dailyGoal: 10,
    preferredLanguage: 'javascript',
    showReadAloud: true,
    showHintsAutomatically: false,
    user_id: LOCAL_USER_ID,
    created_at: now,
    updated_at: now,
    is_deleted: false,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Lokale Repository-Implementierung auf Basis von `localStorage`.
 * Alle Zugriffe sind mit `try/catch` abgesichert und besitzen einen In-Memory-Fallback.
 */
export class LocalStorageRepository implements AppRepository {
  private readonly memoryFallback = new Map<string, string>();

  private getStorage(): Storage | null {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        return window.localStorage;
      }
    } catch {
      return null;
    }
    return null;
  }

  private readRaw(key: string): string | null {
    const storage = this.getStorage();
    if (storage) {
      try {
        return storage.getItem(key);
      } catch {
        return this.memoryFallback.get(key) ?? null;
      }
    }
    return this.memoryFallback.get(key) ?? null;
  }

  private writeRaw(key: string, value: string): void {
    this.memoryFallback.set(key, value);
    const storage = this.getStorage();
    if (storage) {
      try {
        storage.setItem(key, value);
      } catch {
        // Speicherlimit oder privater Modus: In-Memory-Fallback bleibt aktiv
      }
    }
  }

  private removeRaw(key: string): void {
    this.memoryFallback.delete(key);
    const storage = this.getStorage();
    if (storage) {
      try {
        storage.removeItem(key);
      } catch {
        // Ignorieren
      }
    }
  }

  private readJson<T>(key: string, fallback: T): T {
    const raw = this.readRaw(key);
    if (!raw) {
      return fallback;
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      return parsed as T;
    } catch {
      return fallback;
    }
  }

  private writeJson<T>(key: string, value: T): void {
    try {
      this.writeRaw(key, JSON.stringify(value));
    } catch {
      // Serialisierungsfehler abfangen
    }
  }

  private syncColorSchemeBootKey(colorScheme: UserSettings['colorScheme']): void {
    if (colorScheme === 'light' || colorScheme === 'dark') {
      this.writeRaw(STORAGE_KEYS.colorSchemeBoot, colorScheme);
    } else {
      this.removeRaw(STORAGE_KEYS.colorSchemeBoot);
    }
  }

  private readCustomCards(): Flashcard[] {
    const data = this.readJson<unknown>(STORAGE_KEYS.customCards, []);
    if (!Array.isArray(data)) {
      return [];
    }
    return data
      .filter(
        (item): item is Flashcard =>
          isRecord(item) && typeof item.id === 'string' && isValidLanguage(item.language),
      )
      .map(normalizeCard);
  }

  private readEditedSeedCards(): Record<string, Flashcard> {
    const data = this.readJson<unknown>(STORAGE_KEYS.editedSeedCards, {});
    if (!isRecord(data)) {
      return {};
    }
    const result: Record<string, Flashcard> = {};
    for (const [key, value] of Object.entries(data)) {
      if (isRecord(value) && typeof value.id === 'string' && isValidLanguage(value.language)) {
        result[key] = normalizeCard(value as unknown as Flashcard);
      }
    }
    return result;
  }

  private readDeletedSeedIds(): string[] {
    const data = this.readJson<unknown>(STORAGE_KEYS.deletedSeedIds, []);
    return Array.isArray(data)
      ? data.filter((item): item is string => typeof item === 'string')
      : [];
  }

  async getCards(seedCards: readonly Flashcard[] = []): Promise<Flashcard[]> {
    const customCards = this.readCustomCards().filter((card) => !card.is_deleted);
    const editedSeeds = this.readEditedSeedCards();
    const deletedSeedSet = new Set(this.readDeletedSeedIds());

    const resolvedSeeds: Flashcard[] = [];
    for (const seed of seedCards) {
      if (deletedSeedSet.has(seed.id)) {
        continue;
      }
      const override = editedSeeds[seed.id];
      if (override && !override.is_deleted) {
        resolvedSeeds.push(override);
      } else {
        resolvedSeeds.push(seed);
      }
    }

    return [...resolvedSeeds, ...customCards];
  }

  async saveCard(card: Flashcard): Promise<Flashcard> {
    const now = new Date().toISOString();
    const normalized: Flashcard = {
      ...card,
      user_id: card.user_id || LOCAL_USER_ID,
      created_at: card.created_at || now,
      updated_at: now,
      is_deleted: false,
    };

    if (normalized.isCustom) {
      const customCards = this.readCustomCards();
      const index = customCards.findIndex((item) => item.id === normalized.id);
      if (index >= 0) {
        customCards[index] = normalized;
      } else {
        customCards.push(normalized);
      }
      this.writeJson(STORAGE_KEYS.customCards, customCards);
      return normalized;
    }

    const editedSeeds = this.readEditedSeedCards();
    editedSeeds[normalized.id] = normalized;
    this.writeJson(STORAGE_KEYS.editedSeedCards, editedSeeds);

    const deletedIds = this.readDeletedSeedIds().filter((id) => id !== normalized.id);
    this.writeJson(STORAGE_KEYS.deletedSeedIds, deletedIds);
    return normalized;
  }

  async deleteCard(cardId: string): Promise<void> {
    const customCards = this.readCustomCards();
    const customIndex = customCards.findIndex((item) => item.id === cardId);

    if (customIndex >= 0) {
      const existing = customCards[customIndex];
      if (existing) {
        customCards[customIndex] = {
          ...existing,
          is_deleted: true,
          updated_at: new Date().toISOString(),
        };
        this.writeJson(STORAGE_KEYS.customCards, customCards);
      }
      return;
    }

    const deletedIds = this.readDeletedSeedIds();
    if (!deletedIds.includes(cardId)) {
      deletedIds.push(cardId);
      this.writeJson(STORAGE_KEYS.deletedSeedIds, deletedIds);
    }

    const editedSeeds = this.readEditedSeedCards();
    if (cardId in editedSeeds) {
      delete editedSeeds[cardId];
      this.writeJson(STORAGE_KEYS.editedSeedCards, editedSeeds);
    }
  }

  async restoreSeedCard(cardId: string): Promise<void> {
    const deletedIds = this.readDeletedSeedIds().filter((id) => id !== cardId);
    this.writeJson(STORAGE_KEYS.deletedSeedIds, deletedIds);

    const editedSeeds = this.readEditedSeedCards();
    if (cardId in editedSeeds) {
      delete editedSeeds[cardId];
      this.writeJson(STORAGE_KEYS.editedSeedCards, editedSeeds);
    }
  }

  async getProgressMap(): Promise<Record<string, CardProgress>> {
    const raw = this.readJson<unknown>(STORAGE_KEYS.progress, {});
    if (!isRecord(raw)) {
      return {};
    }
    const result: Record<string, CardProgress> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (isRecord(value) && value.is_deleted !== true) {
        result[key] = value as unknown as CardProgress;
      }
    }
    return result;
  }

  async saveProgress(progress: CardProgress): Promise<CardProgress> {
    const now = new Date().toISOString();
    const normalized: CardProgress = {
      ...progress,
      user_id: progress.user_id || LOCAL_USER_ID,
      created_at: progress.created_at || now,
      updated_at: now,
    };

    const current = this.readJson<Record<string, CardProgress>>(STORAGE_KEYS.progress, {});
    const safeMap = isRecord(current) ? { ...current } : {};
    safeMap[normalized.cardId] = normalized;
    this.writeJson(STORAGE_KEYS.progress, safeMap);
    return normalized;
  }

  async saveProgressMap(progressMap: Record<string, CardProgress>): Promise<void> {
    this.writeJson(STORAGE_KEYS.progress, progressMap);
  }

  async getTestAttempts(challengeId?: string): Promise<TestAttempt[]> {
    const data = this.readJson<unknown>(STORAGE_KEYS.testAttempts, []);
    if (!Array.isArray(data)) {
      return [];
    }
    const attempts = data
      .filter(
        (attempt): attempt is TestAttempt =>
          isRecord(attempt) &&
          typeof attempt.id === 'string' &&
          typeof attempt.challengeId === 'string' &&
          isValidLanguage(attempt.language) &&
          attempt.is_deleted !== true,
      )
      .map(normalizeTestAttempt);
    if (!challengeId) {
      return attempts;
    }
    return attempts.filter((attempt) => attempt.challengeId === challengeId);
  }

  async saveTestAttempt(attempt: TestAttempt): Promise<TestAttempt> {
    const now = new Date().toISOString();
    const normalized = normalizeTestAttempt({
      ...attempt,
      user_id: attempt.user_id || LOCAL_USER_ID,
      created_at: attempt.created_at || now,
      updated_at: now,
      is_deleted: false,
    });

    const attempts = await this.getTestAttempts();
    attempts.push(normalized);
    this.writeJson(STORAGE_KEYS.testAttempts, attempts);
    return normalized;
  }

  async getDailyActivities(): Promise<Record<string, DailyActivity>> {
    const raw = this.readJson<unknown>(STORAGE_KEYS.dailyActivity, {});
    if (!isRecord(raw)) {
      return {};
    }
    const result: Record<string, DailyActivity> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (isRecord(value) && value.is_deleted !== true) {
        result[key] = value as unknown as DailyActivity;
      }
    }
    return result;
  }

  async incrementDailyActivity(
    dateKey: string,
    delta: DailyActivityDelta,
  ): Promise<DailyActivity> {
    const activities = await this.getDailyActivities();
    const now = new Date().toISOString();
    const existing = activities[dateKey];

    const updated: DailyActivity = existing
      ? {
          ...existing,
          cardsReviewed: existing.cardsReviewed + (delta.cardsReviewed ?? 0),
          cardsAgain: existing.cardsAgain + (delta.cardsAgain ?? 0),
          testsAttempted: existing.testsAttempted + (delta.testsAttempted ?? 0),
          testsPassed: existing.testsPassed + (delta.testsPassed ?? 0),
          pathTasksSolved: (existing.pathTasksSolved ?? 0) + (delta.pathTasksSolved ?? 0),
          studyMinutes: existing.studyMinutes + (delta.studyMinutes ?? 0),
          updated_at: now,
        }
      : {
          id: `activity-${dateKey}`,
          dateKey,
          cardsReviewed: delta.cardsReviewed ?? 0,
          cardsAgain: delta.cardsAgain ?? 0,
          testsAttempted: delta.testsAttempted ?? 0,
          testsPassed: delta.testsPassed ?? 0,
          pathTasksSolved: delta.pathTasksSolved ?? 0,
          studyMinutes: delta.studyMinutes ?? 0,
          user_id: LOCAL_USER_ID,
          created_at: now,
          updated_at: now,
          is_deleted: false,
        };

    activities[dateKey] = updated;
    this.writeJson(STORAGE_KEYS.dailyActivity, activities);
    return updated;
  }

  async getSettings(): Promise<UserSettings> {
    const defaults = createDefaultSettings();
    const raw = this.readJson<unknown>(STORAGE_KEYS.settings, null);
    if (!isRecord(raw)) {
      return defaults;
    }
    return {
      ...defaults,
      ...(raw as Partial<UserSettings>),
    };
  }

  async saveSettings(settings: UserSettings): Promise<UserSettings> {
    const now = new Date().toISOString();
    const normalized: UserSettings = {
      ...settings,
      dailyGoal: Math.max(1, Math.min(200, Math.round(settings.dailyGoal))),
      user_id: settings.user_id || LOCAL_USER_ID,
      created_at: settings.created_at || now,
      updated_at: now,
      is_deleted: false,
    };
    this.writeJson(STORAGE_KEYS.settings, normalized);
    this.syncColorSchemeBootKey(normalized.colorScheme);
    return normalized;
  }

  async exportBackup(): Promise<AppBackupPayload> {
    const [progress, testAttempts, dailyActivity, settings] = await Promise.all([
      this.getProgressMap(),
      this.getTestAttempts(),
      this.getDailyActivities(),
      this.getSettings(),
    ]);

    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      customCards: this.readCustomCards().filter((card) => !card.is_deleted),
      editedSeedCards: this.readEditedSeedCards(),
      deletedSeedCardIds: this.readDeletedSeedIds(),
      progress,
      testAttempts,
      dailyActivity,
      settings,
    };
  }

  async importBackup(payload: AppBackupPayload): Promise<void> {
    if (!isRecord(payload) || payload.version !== 1) {
      throw new Error(
        'Ungültiges Backup-Format: Erwartet wird eine CodeForge-Sicherung (Version 1).',
      );
    }
    if (!Array.isArray(payload.customCards) || !isRecord(payload.progress)) {
      throw new Error(
        'Beschädigte Backup-Datei: Karten oder Lernstände fehlen.',
      );
    }

    const customCards = payload.customCards
      .filter(
        (card): card is Flashcard =>
          isRecord(card) && typeof card.id === 'string' && isValidLanguage(card.language),
      )
      .map(normalizeCard);

    const editedSeedCards: Record<string, Flashcard> = {};
    if (isRecord(payload.editedSeedCards)) {
      for (const [key, value] of Object.entries(payload.editedSeedCards)) {
        if (isRecord(value) && typeof value.id === 'string' && isValidLanguage(value.language)) {
          editedSeedCards[key] = normalizeCard(value as unknown as Flashcard);
        }
      }
    }

    const deletedSeedCardIds = Array.isArray(payload.deletedSeedCardIds)
      ? payload.deletedSeedCardIds.filter((id): id is string => typeof id === 'string')
      : [];

    const progress: Record<string, CardProgress> = {};
    for (const [key, value] of Object.entries(payload.progress)) {
      if (isRecord(value) && typeof value.cardId === 'string' && isValidLanguage(value.language)) {
        progress[key] = value as unknown as CardProgress;
      }
    }

    const testAttempts = Array.isArray(payload.testAttempts)
      ? payload.testAttempts
          .filter(
            (attempt): attempt is TestAttempt =>
              isRecord(attempt) &&
              typeof attempt.id === 'string' &&
              typeof attempt.challengeId === 'string' &&
              isValidLanguage(attempt.language),
          )
          .map(normalizeTestAttempt)
      : [];

    const dailyActivity: Record<string, DailyActivity> = {};
    if (isRecord(payload.dailyActivity)) {
      for (const [key, value] of Object.entries(payload.dailyActivity)) {
        if (isRecord(value) && typeof value.dateKey === 'string') {
          dailyActivity[key] = value as unknown as DailyActivity;
        }
      }
    }

    this.writeJson(STORAGE_KEYS.customCards, customCards);
    this.writeJson(STORAGE_KEYS.editedSeedCards, editedSeedCards);
    this.writeJson(STORAGE_KEYS.deletedSeedIds, deletedSeedCardIds);
    this.writeJson(STORAGE_KEYS.progress, progress);
    this.writeJson(STORAGE_KEYS.testAttempts, testAttempts);
    this.writeJson(STORAGE_KEYS.dailyActivity, dailyActivity);

    if (isRecord(payload.settings)) {
      const defaults = createDefaultSettings();
      await this.saveSettings({
        ...defaults,
        ...(payload.settings as Partial<UserSettings>),
      });
    }
  }

  async resetProgress(): Promise<void> {
    this.writeJson(STORAGE_KEYS.progress, {});
    this.writeJson(STORAGE_KEYS.testAttempts, []);
    this.writeJson(STORAGE_KEYS.dailyActivity, {});
  }
}

export const localRepository = new LocalStorageRepository();
