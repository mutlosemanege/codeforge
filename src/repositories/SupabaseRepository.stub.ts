import type {
  AppBackupPayload,
  CardProgress,
  DailyActivity,
  Flashcard,
  TestAttempt,
  UserSettings,
} from '../types/domain';
import type { AppRepository, DailyActivityDelta } from './AppRepository';

export interface SupabaseConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

const NOT_CONFIGURED_MESSAGE =
  'Die Supabase-Cloud-Synchronisierung ist in dieser lokalen Version noch nicht aktiviert. Bitte verwende den lokalen Speicher (LocalStorageRepository).';

/**
 * Platzhalter-Repository für das spätere Supabase-Upgrade (`supabase/schema.sql`).
 * Implementiert dieselbe asynchrone Schnittstelle wie `LocalStorageRepository`,
 * sodass die UI ohne Umbau auf Cloud-Sync umgestellt werden kann.
 */
export class SupabaseRepositoryStub implements AppRepository {
  public readonly config: SupabaseConfig;

  constructor(config: SupabaseConfig) {
    this.config = config;
  }

  private notImplemented(): never {
    throw new Error(NOT_CONFIGURED_MESSAGE);
  }

  async getCards(_seedCards?: readonly Flashcard[]): Promise<Flashcard[]> {
    return this.notImplemented();
  }

  async saveCard(_card: Flashcard): Promise<Flashcard> {
    return this.notImplemented();
  }

  async deleteCard(_cardId: string): Promise<void> {
    return this.notImplemented();
  }

  async restoreSeedCard(_cardId: string): Promise<void> {
    return this.notImplemented();
  }

  async getProgressMap(): Promise<Record<string, CardProgress>> {
    return this.notImplemented();
  }

  async saveProgress(_progress: CardProgress): Promise<CardProgress> {
    return this.notImplemented();
  }

  async saveProgressMap(_progressMap: Record<string, CardProgress>): Promise<void> {
    return this.notImplemented();
  }

  async getTestAttempts(_challengeId?: string): Promise<TestAttempt[]> {
    return this.notImplemented();
  }

  async saveTestAttempt(_attempt: TestAttempt): Promise<TestAttempt> {
    return this.notImplemented();
  }

  async getDailyActivities(): Promise<Record<string, DailyActivity>> {
    return this.notImplemented();
  }

  async incrementDailyActivity(
    _dateKey: string,
    _delta: DailyActivityDelta,
  ): Promise<DailyActivity> {
    return this.notImplemented();
  }

  async getSettings(): Promise<UserSettings> {
    return this.notImplemented();
  }

  async saveSettings(_settings: UserSettings): Promise<UserSettings> {
    return this.notImplemented();
  }

  async exportBackup(): Promise<AppBackupPayload> {
    return this.notImplemented();
  }

  async importBackup(_payload: AppBackupPayload): Promise<void> {
    return this.notImplemented();
  }

  async resetProgress(): Promise<void> {
    return this.notImplemented();
  }
}
