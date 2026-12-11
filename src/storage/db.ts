import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  LessonProgress,
  ProjectDraft,
  ReviewItem,
  UserProfile,
} from '@/types/progress';

/**
 * Lokale Speicherschicht für CodePfad auf Basis von IndexedDB (`idb`).
 *
 * Warum IndexedDB statt nur `localStorage`?
 * `localStorage` speichert nur kleine Strings synchron und blockiert bei großen
 * Datenmengen die Oberfläche. IndexedDB speichert strukturierte Objekte asynchron
 * und zuverlässig lokal im Browser – ideal für Projekt-Entwürfe, Lektionsstände
 * und SM-2-Wiederholungen.
 *
 * Zusätzlich stellen wir einen In-Memory-Fallback bereit, damit Unit-Tests in
 * Vitest/jsdom oder sehr restriktive Browser-Kontexte ohne Fehler laufen.
 */

export const CODEPFAD_DB_NAME = 'codepfad-db';
export const CODEPFAD_DB_VERSION = 1;
export const DEFAULT_PROFILE_ID = 'default';

/** Typisiertes Schema für die vier Object-Stores in IndexedDB. */
interface CodePfadDbSchema extends DBSchema {
  profile: {
    key: string;
    value: UserProfile;
  };
  lessons: {
    key: string;
    value: LessonProgress;
  };
  reviews: {
    key: string;
    value: ReviewItem;
  };
  projects: {
    key: string;
    value: ProjectDraft;
  };
}

/**
 * Einheitliche Schnittstelle für die Speicherung von Lernfortschritt.
 * So merkt der Rest der App nicht, ob im Hintergrund IndexedDB oder der
 * In-Memory-Adapter (z. B. in Tests) arbeitet.
 */
export interface StorageAdapter {
  getProfile(id?: string): Promise<UserProfile | null>;
  saveProfile(profile: UserProfile): Promise<void>;

  getAllLessonProgress(): Promise<LessonProgress[]>;
  getLessonProgress(lessonId: string): Promise<LessonProgress | null>;
  saveLessonProgress(progress: LessonProgress): Promise<void>;

  getAllReviewItems(): Promise<ReviewItem[]>;
  getReviewItem(id: string): Promise<ReviewItem | null>;
  saveReviewItem(item: ReviewItem): Promise<void>;
  deleteReviewItem(id: string): Promise<void>;

  getAllProjectDrafts(): Promise<ProjectDraft[]>;
  getProjectDraft(projectId: string): Promise<ProjectDraft | null>;
  saveProjectDraft(draft: ProjectDraft): Promise<void>;

  clearAll(): Promise<void>;
}

/** Sichere tiefe Kopie für den In-Memory-Adapter, damit Referenzen nicht ungewollt geteilt werden. */
function cloneValue<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Erzeugt einen reinen Arbeitsspeicher-Adapter.
 * Perfekt für deterministische Tests oder wenn IndexedDB im Browser blockiert ist.
 */
export function createInMemoryStorageAdapter(): StorageAdapter {
  const profiles = new Map<string, UserProfile>();
  const lessons = new Map<string, LessonProgress>();
  const reviews = new Map<string, ReviewItem>();
  const projects = new Map<string, ProjectDraft>();

  return {
    async getProfile(id = DEFAULT_PROFILE_ID) {
      const entry = profiles.get(id);
      return entry ? cloneValue(entry) : null;
    },
    async saveProfile(profile) {
      profiles.set(profile.id, cloneValue(profile));
    },

    async getAllLessonProgress() {
      return Array.from(lessons.values(), (entry) => cloneValue(entry));
    },
    async getLessonProgress(lessonId) {
      const entry = lessons.get(lessonId);
      return entry ? cloneValue(entry) : null;
    },
    async saveLessonProgress(progress) {
      lessons.set(progress.lessonId, cloneValue(progress));
    },

    async getAllReviewItems() {
      return Array.from(reviews.values(), (entry) => cloneValue(entry));
    },
    async getReviewItem(id) {
      const entry = reviews.get(id);
      return entry ? cloneValue(entry) : null;
    },
    async saveReviewItem(item) {
      reviews.set(item.id, cloneValue(item));
    },
    async deleteReviewItem(id) {
      reviews.delete(id);
    },

    async getAllProjectDrafts() {
      return Array.from(projects.values(), (entry) => cloneValue(entry));
    },
    async getProjectDraft(projectId) {
      const entry = projects.get(projectId);
      return entry ? cloneValue(entry) : null;
    },
    async saveProjectDraft(draft) {
      projects.set(draft.projectId, cloneValue(draft));
    },

    async clearAll() {
      profiles.clear();
      lessons.clear();
      reviews.clear();
      projects.clear();
    },
  };
}

/**
 * Öffnet die lokale IndexedDB (`codepfad-db`, Version 1) und legt beim ersten Start
 * automatisch alle vier Stores (`profile`, `lessons`, `reviews`, `projects`) an.
 */
function openCodePfadDatabase(
  dbName = CODEPFAD_DB_NAME,
): Promise<IDBPDatabase<CodePfadDbSchema>> {
  return openDB<CodePfadDbSchema>(dbName, CODEPFAD_DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('profile')) {
        db.createObjectStore('profile', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('lessons')) {
        db.createObjectStore('lessons', { keyPath: 'lessonId' });
      }
      if (!db.objectStoreNames.contains('reviews')) {
        db.createObjectStore('reviews', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('projects')) {
        db.createObjectStore('projects', { keyPath: 'projectId' });
      }
    },
  });
}

/**
 * Erzeugt einen IndexedDB-Adapter mit automatischem Fallback auf In-Memory,
 * falls IndexedDB im aktuellen Kontext nicht geöffnet werden kann (z. B. privater Modus).
 */
export function createIndexedDbStorage(dbName = CODEPFAD_DB_NAME): StorageAdapter {
  let dbPromise: Promise<IDBPDatabase<CodePfadDbSchema>> | null = null;
  let fallbackAdapter: StorageAdapter | null = null;

  async function resolveDb(): Promise<IDBPDatabase<CodePfadDbSchema> | null> {
    if (fallbackAdapter) {
      return null;
    }
    if (typeof indexedDB === 'undefined') {
      fallbackAdapter = createInMemoryStorageAdapter();
      return null;
    }
    try {
      if (!dbPromise) {
        dbPromise = openCodePfadDatabase(dbName);
      }
      return await dbPromise;
    } catch {
      fallbackAdapter = createInMemoryStorageAdapter();
      return null;
    }
  }

  return {
    async getProfile(id = DEFAULT_PROFILE_ID) {
      const db = await resolveDb();
      if (!db) return fallbackAdapter!.getProfile(id);
      return (await db.get('profile', id)) ?? null;
    },
    async saveProfile(profile) {
      const db = await resolveDb();
      if (!db) return fallbackAdapter!.saveProfile(profile);
      await db.put('profile', profile);
    },

    async getAllLessonProgress() {
      const db = await resolveDb();
      if (!db) return fallbackAdapter!.getAllLessonProgress();
      return db.getAll('lessons');
    },
    async getLessonProgress(lessonId) {
      const db = await resolveDb();
      if (!db) return fallbackAdapter!.getLessonProgress(lessonId);
      return (await db.get('lessons', lessonId)) ?? null;
    },
    async saveLessonProgress(progress) {
      const db = await resolveDb();
      if (!db) return fallbackAdapter!.saveLessonProgress(progress);
      await db.put('lessons', progress);
    },

    async getAllReviewItems() {
      const db = await resolveDb();
      if (!db) return fallbackAdapter!.getAllReviewItems();
      return db.getAll('reviews');
    },
    async getReviewItem(id) {
      const db = await resolveDb();
      if (!db) return fallbackAdapter!.getReviewItem(id);
      return (await db.get('reviews', id)) ?? null;
    },
    async saveReviewItem(item) {
      const db = await resolveDb();
      if (!db) return fallbackAdapter!.saveReviewItem(item);
      await db.put('reviews', item);
    },
    async deleteReviewItem(id) {
      const db = await resolveDb();
      if (!db) return fallbackAdapter!.deleteReviewItem(id);
      await db.delete('reviews', id);
    },

    async getAllProjectDrafts() {
      const db = await resolveDb();
      if (!db) return fallbackAdapter!.getAllProjectDrafts();
      return db.getAll('projects');
    },
    async getProjectDraft(projectId) {
      const db = await resolveDb();
      if (!db) return fallbackAdapter!.getProjectDraft(projectId);
      return (await db.get('projects', projectId)) ?? null;
    },
    async saveProjectDraft(draft) {
      const db = await resolveDb();
      if (!db) return fallbackAdapter!.saveProjectDraft(draft);
      await db.put('projects', draft);
    },

    async clearAll() {
      const db = await resolveDb();
      if (!db) return fallbackAdapter!.clearAll();
      const tx = db.transaction(['profile', 'lessons', 'reviews', 'projects'], 'readwrite');
      await Promise.all([
        tx.objectStore('profile').clear(),
        tx.objectStore('lessons').clear(),
        tx.objectStore('reviews').clear(),
        tx.objectStore('projects').clear(),
        tx.done,
      ]);
    },
  };
}

let cachedDefaultAdapter: StorageAdapter | null = null;

/**
 * Liefert die gemeinsam genutzte Standard-Speicherinstanz der App:
 * IndexedDB im Browser, automatisch In-Memory falls IndexedDB nicht existiert.
 */
export function getStorageAdapter(): StorageAdapter {
  if (!cachedDefaultAdapter) {
    cachedDefaultAdapter =
      typeof indexedDB !== 'undefined'
        ? createIndexedDbStorage()
        : createInMemoryStorageAdapter();
  }
  return cachedDefaultAdapter;
}

/** Setzt die zwischengespeicherte Standard-Instanz zurück (hilfreich in Tests). */
export function resetDefaultStorageAdapter(): void {
  cachedDefaultAdapter = null;
}
