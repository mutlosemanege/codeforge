import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/components/editor/CodeEditor', () => ({
  CodeEditor: ({
    value,
    onChange,
    readOnly,
    ariaLabel,
  }: {
    value: string;
    onChange?: (val: string) => void;
    readOnly?: boolean;
    ariaLabel?: string;
  }) => (
    <textarea
      aria-label={ariaLabel ?? 'Code-Editor'}
      value={value}
      readOnly={readOnly}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
}));

import { App } from '@/App';
import { calculateStreakStats } from '@/domain/streakEngine';
import { LOCAL_USER_ID, LocalStorageRepository } from '@/repositories/LocalStorageRepository';
import type { AppBackupPayload, DailyActivity } from '@/types/domain';

function resetLocalStorageMock(): void {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };

  try {
    if (typeof window.localStorage === 'undefined' || window.localStorage === null) {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        value: mockStorage,
      });
    }
    window.localStorage.clear();
  } catch {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: mockStorage,
    });
  }
}

const samplePathJson = {
  id: 'codepfad-standard',
  title: 'CodePfad Lernpfad',
  description: 'Test-Lernpfad',
  courseOrder: ['html', 'css', 'typescript', 'python', 'sql'],
  bridgeLessonIds: [],
};

const sampleHtmlCourse = {
  id: 'html',
  title: 'HTML – Struktur des Webs',
  shortTitle: 'HTML',
  description: 'HTML Grundlagen',
  accentColor: '#c24d2c',
  icon: 'FileCode2',
  estimatedHours: 3,
  prerequisites: [],
  units: [
    {
      id: 'html-unit-1',
      courseId: 'html',
      order: 1,
      title: 'Erste Tags',
      description: 'Grundlagen',
      conceptTags: ['html:tags'],
      lessons: [
        {
          id: 'html-01-tags',
          unitId: 'html-unit-1',
          courseId: 'html',
          order: 1,
          title: 'Tags und Elemente',
          subtitle: 'Aufbau eines HTML-Elements',
          estimatedMinutes: 5,
          conceptTags: ['html:tags'],
          xpReward: 25,
          sections: [
            {
              id: 'sec-1',
              heading: 'Was ist ein Tag?',
              bodyMarkdown: 'Tags umschließen Inhalte.',
            },
          ],
          tasks: [
            {
              id: 'task-1',
              type: 'multiple-choice',
              title: 'Absatz-Tag',
              prompt: 'Welches Tag erzeugt einen Absatz?',
              conceptTag: 'html:tags',
              hints: ['Steht für Paragraph.'],
              explanation: '<p> erzeugt einen Absatz.',
              options: [
                { id: 'a', label: '<p>' },
                { id: 'b', label: '<h1>' },
              ],
              correctOptionIds: ['a'],
            },
          ],
          summary: 'Alles klar.',
        },
      ],
    },
  ],
  miniProjects: [],
};

describe('Unified Merge – Streak-Sync, Backup-Kompatibilität & App-Navigation', () => {
  beforeEach(() => {
    resetLocalStorageMock();
    window.location.hash = '';
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('zählt pathTasksSolved in streakEngine bei todayUnits, Heatmap, Tagesziel und Streak mit', () => {
    const mkActivity = (
      dateKey: string,
      cardsReviewed: number,
      testsPassed: number,
      pathTasksSolved?: number,
    ): DailyActivity => ({
      id: `activity-${dateKey}`,
      dateKey,
      cardsReviewed,
      cardsAgain: 0,
      testsAttempted: testsPassed,
      testsPassed,
      ...(pathTasksSolved !== undefined ? { pathTasksSolved } : {}),
      studyMinutes: 5,
      user_id: LOCAL_USER_ID,
      created_at: '2026-08-01T12:00:00.000Z',
      updated_at: '2026-08-01T12:00:00.000Z',
      is_deleted: false,
    });

    const activities: Record<string, DailyActivity> = {
      '2026-08-09': mkActivity('2026-08-09', 0, 0, 10),
      '2026-08-10': mkActivity('2026-08-10', 4, 1, 5),
    };

    const stats = calculateStreakStats(activities, 10, '2026-08-10');
    expect(stats.currentStreak).toBe(2);
    expect(stats.longestStreak).toBe(2);
    expect(stats.todayReviewed).toBe(4);
    expect(stats.todayTests).toBe(1);
    expect(stats.todayPathTasks).toBe(5);
    expect(stats.isGoalMetToday).toBe(true);
    expect(stats.heatmapDays[83]?.count).toBe(10);
    expect(stats.heatmapDays[83]?.pathTasksSolved).toBe(5);
    expect(stats.heatmapDays[82]?.goalMet).toBe(true);
  });

  it('persistiert pathTasksSolved in LocalStorageRepository und bleibt abwärtskompatibel bei v1-Backups', async () => {
    const repo = new LocalStorageRepository();
    await repo.incrementDailyActivity('2026-08-10', { pathTasksSolved: 3 });
    await repo.incrementDailyActivity('2026-08-10', { pathTasksSolved: 2, cardsReviewed: 1 });

    const activities = await repo.getDailyActivities();
    expect(activities['2026-08-10']?.pathTasksSolved).toBe(5);
    expect(activities['2026-08-10']?.cardsReviewed).toBe(1);

    const legacyBackup: AppBackupPayload = {
      version: 1,
      exportedAt: '2026-08-01T12:00:00.000Z',
      customCards: [],
      editedSeedCards: {},
      deletedSeedCardIds: [],
      progress: {},
      testAttempts: [],
      dailyActivity: {
        '2026-08-08': {
          id: 'activity-2026-08-08',
          dateKey: '2026-08-08',
          cardsReviewed: 6,
          cardsAgain: 0,
          testsAttempted: 1,
          testsPassed: 1,
          studyMinutes: 4,
          user_id: LOCAL_USER_ID,
          created_at: '2026-08-08T12:00:00.000Z',
          updated_at: '2026-08-08T12:00:00.000Z',
          is_deleted: false,
        },
      },
      settings: await repo.getSettings(),
    };

    await repo.importBackup(legacyBackup);
    const restored = await repo.getDailyActivities();
    const stats = calculateStreakStats(restored, 7, '2026-08-08');
    expect(stats.currentStreak).toBe(1);
    expect(stats.todayPathTasks).toBe(0);
    expect(stats.isGoalMetToday).toBe(true);
  });

  it('rendert Dashboard mit Lernpfad-Übersicht und schaltet nahtlos zwischen Lernpfad und Karteikarten um', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/content/learning-path.json')) {
        return new Response(JSON.stringify(samplePathJson), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url.endsWith('/content/courses/html/course.json')) {
        return new Response(JSON.stringify(sampleHtmlCourse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response('Not found', { status: 404 });
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Weiter im Lernpfad: Tags und Elemente/i)).toBeTruthy();
    });
    expect(screen.getByText(/0 \/ 1 Lektionen/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Zum Lernpfad/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'HTML – Struktur des Webs' })).toBeTruthy();
    });

    expect(screen.getByRole('button', { name: /Karteikarten üben/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Live-Code-Tests/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Karteikarten üben/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Antwort zeigen/i })).toBeTruthy();
    });
    expect(window.location.hash).toBe('#/study');
  });
});
