import { createElement } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  findLessonById,
  findProjectById,
  getAllLessonsInOrder,
  loadLearningCatalog,
} from '@/content/loader';
import { createInMemoryStorageAdapter } from '@/storage/db';
import {
  ProgressProvider,
  createDefaultUserProfile,
  createProgressStore,
  getLocalDateKey,
  updateDailyActivity,
  useProgress,
} from '@/storage/progressStore';

describe('ProgressStore, Streak, SM-2 & Backup (progressStore.ts)', () => {
  it('berechnet lokale Datumsschlüssel und Streak-Verläufe korrekt (Folgetag, gleicher Tag, Lücke)', () => {
    const day1 = new Date(2026, 11, 1, 10, 0, 0);
    const day1Evening = new Date(2026, 11, 1, 22, 30, 0);
    const day2 = new Date(2026, 11, 2, 9, 15, 0);
    const day5 = new Date(2026, 11, 5, 14, 0, 0);

    expect(getLocalDateKey(day1)).toBe('2026-12-01');

    let profile = createDefaultUserProfile(day1);
    expect(profile.theme).toBe('dark');
    expect(profile.dailyGoalXp).toBe(50);
    expect(profile.autoRunPythonSql).toBe(false);

    // Erster aktiver Tag
    profile = updateDailyActivity(profile, 20, day1);
    expect(profile.streakDays).toBe(1);
    expect(profile.xp).toBe(20);
    expect(profile.todayXp).toBe(20);
    expect(profile.lastActiveDate).toBe('2026-12-01');

    // Zweite Aktivität am selben Tag -> Streak bleibt 1, todayXp summiert sich
    profile = updateDailyActivity(profile, 15, day1Evening);
    expect(profile.streakDays).toBe(1);
    expect(profile.xp).toBe(35);
    expect(profile.todayXp).toBe(35);

    // Direkter Folgetag -> Streak steigt auf 2, todayXp startet neu
    profile = updateDailyActivity(profile, 10, day2);
    expect(profile.streakDays).toBe(2);
    expect(profile.xp).toBe(45);
    expect(profile.todayXp).toBe(10);

    // Lücke von mehr als einem Tag -> Streak fällt auf 1 zurück
    profile = updateDailyActivity(profile, 25, day5);
    expect(profile.streakDays).toBe(1);
    expect(profile.xp).toBe(70);
    expect(profile.todayXp).toBe(25);
  });

  it('verhindert doppelte XP bei wiederholtem Lösen und plant fehlgeschlagene Aufgaben sofort zur Wiederholung ein', async () => {
    const clockTime = new Date('2026-12-03T12:00:00.000Z');
    const adapter = createInMemoryStorageAdapter();
    const store = createProgressStore(adapter, { now: () => clockTime });
    await store.hydrate();

    // 1. Fehlversuch: 0 XP, aber ReviewItem ist SOFORT fällig (nextReviewAt <= now)
    const failOutcome = await store.recordTaskAttempt({
      lessonId: 'html-01',
      courseId: 'html',
      taskId: 't-1',
      conceptTag: 'html:tags',
      passed: false,
      hintsUsed: 1,
      xpReward: 15,
    });

    expect(failOutcome.awardedXp).toBe(0);
    expect(failOutcome.lessonProgress.attemptsByTaskId['t-1']).toBe(1);
    expect(failOutcome.lessonProgress.hintsUsedByTaskId['t-1']).toBe(1);
    expect(failOutcome.reviewItem).not.toBeNull();
    expect(failOutcome.reviewItem!.errorCount).toBe(1);
    expect(Date.parse(failOutcome.reviewItem!.nextReviewAt)).toBeLessThanOrEqual(
      clockTime.getTime(),
    );
    expect(store.getDueReviews(clockTime)).toHaveLength(1);

    // 2. Erfolgreicher Versuch: XP werden einmalig vergeben, ReviewItem nach SM-2 aktualisiert
    const passOutcome = await store.recordTaskAttempt({
      lessonId: 'html-01',
      courseId: 'html',
      taskId: 't-1',
      conceptTag: 'html:tags',
      passed: true,
      hintsUsed: 1,
      xpReward: 15,
    });

    expect(passOutcome.awardedXp).toBe(15);
    expect(passOutcome.lessonProgress.completedTaskIds).toEqual(['t-1']);
    expect(store.getState().profile.xp).toBe(15);
    // Nach Erfolg liegt die nächste Wiederholung in der Zukunft (+1 Tag).
    expect(store.getDueReviews(clockTime)).toHaveLength(0);

    // 3. Nochmaliges Lösen derselben Aufgabe darf KEINE doppelten XP vergeben
    const repeatOutcome = await store.recordTaskAttempt({
      lessonId: 'html-01',
      courseId: 'html',
      taskId: 't-1',
      conceptTag: 'html:tags',
      passed: true,
      hintsUsed: 0,
      xpReward: 15,
    });

    expect(repeatOutcome.awardedXp).toBe(0);
    expect(store.getState().profile.xp).toBe(15);
    expect(repeatOutcome.lessonProgress.completedTaskIds).toEqual(['t-1']);
  });

  it('schließt Lektionen idempotent ab, vergibt Review-XP und schaltet Projekt-Musterlösungen nach Versuchen frei', async () => {
    const now = new Date('2026-12-03T15:00:00.000Z');
    const store = createProgressStore(createInMemoryStorageAdapter(), { now: () => now });
    await store.hydrate();

    // Lektion abschließen (Bonus-XP nur einmal)
    const firstDone = await store.completeLesson({
      lessonId: 'css-01',
      courseId: 'css',
      bonusXp: 25,
    });
    expect(firstDone.awardedXp).toBe(25);
    expect(firstDone.lessonProgress.status).toBe('completed');
    expect(firstDone.lessonProgress.completedAt).toBe(now.toISOString());

    const secondDone = await store.completeLesson({
      lessonId: 'css-01',
      courseId: 'css',
      bonusXp: 25,
    });
    expect(secondDone.awardedXp).toBe(0);
    expect(store.getState().profile.xp).toBe(25);

    // Review-Ergebnis mit quality >= 3 vergibt +10 Review-XP
    await store.recordTaskAttempt({
      lessonId: 'css-01',
      courseId: 'css',
      taskId: 't-2',
      conceptTag: 'css:rules',
      passed: false,
    });
    const reviewOutcome = await store.recordReviewResult('css-01:t-2', 4);
    expect(reviewOutcome.awardedXp).toBe(10);
    expect(reviewOutcome.reviewItem?.repetitions).toBe(1);
    expect(store.getState().profile.xp).toBe(35);

    // Mini-Projekt-Entwurf speichern & Lösung nach 2 Versuchen freischalten
    const saved = await store.saveProjectDraft({
      projectId: 'html-project-profile',
      courseId: 'html',
      files: { 'index.html': '<h1>Entwurf</h1>' },
    });
    expect(saved.attemptCount).toBe(0);
    expect(saved.solutionUnlocked).toBe(false);

    const attempt1 = await store.recordProjectAttempt({
      projectId: 'html-project-profile',
      courseId: 'html',
      files: { 'index.html': '<h1>Versuch 1</h1>' },
      completedSteps: ['step-1'],
      solutionUnlockAfterAttempts: 2,
    });
    expect(attempt1.attemptCount).toBe(1);
    expect(attempt1.solutionUnlocked).toBe(false);
    expect(attempt1.completedSteps).toEqual(['step-1']);

    const attempt2 = await store.recordProjectAttempt({
      projectId: 'html-project-profile',
      courseId: 'html',
      files: { 'index.html': '<h1>Versuch 2</h1>' },
      completedSteps: ['step-2'],
      solutionUnlockAfterAttempts: 2,
    });
    expect(attempt2.attemptCount).toBe(2);
    expect(attempt2.solutionUnlocked).toBe(true);
    expect(attempt2.completedSteps).toEqual(['step-1', 'step-2']);
  });

  it('exportiert, validiert und importiert Snapshots über Zod und setzt Fortschritt sauber zurück', async () => {
    const adapter = createInMemoryStorageAdapter();
    const store = createProgressStore(adapter);
    await store.hydrate();

    await store.updateProfile({ displayName: 'Ada', dailyGoalXp: 75 });
    await store.completeLesson({ lessonId: 'html-01', courseId: 'html', bonusXp: 30 });

    const snapshotJson = JSON.stringify(store.exportSnapshot());

    // Ungültige Importe werden abgewiesen
    await expect(store.importSnapshot('{kein-json')).rejects.toThrow(/gültiges JSON/);
    await expect(store.importSnapshot({ schemaVersion: 99 })).rejects.toThrow(
      /CodePfad-Format/,
    );

    // Reset löscht alles
    await store.resetAllProgress();
    expect(store.getState().profile.xp).toBe(0);
    expect(Object.keys(store.getState().lessons)).toHaveLength(0);

    // Import stellt alles wieder her (inkl. Persistenz im Adapter)
    await store.importSnapshot(snapshotJson);
    expect(store.getState().profile.displayName).toBe('Ada');
    expect(store.getState().profile.xp).toBe(30);
    expect(store.getState().lessons['html-01']?.status).toBe('completed');

    const freshStore = createProgressStore(adapter);
    await freshStore.hydrate();
    expect(freshStore.getState().profile.displayName).toBe('Ada');
    expect(freshStore.getState().profile.xp).toBe(30);
  });

  it('bindet React-Komponenten sauber über ProgressProvider und useProgress an', async () => {
    const store = createProgressStore(createInMemoryStorageAdapter());
    await store.completeLesson({ lessonId: 'html-01', courseId: 'html', bonusXp: 40 });

    function Probe() {
      const { hydrated, profile } = useProgress();
      return createElement(
        'div',
        { 'data-testid': 'probe' },
        `${hydrated ? 'ready' : 'loading'}:${profile.xp}`,
      );
    }

    render(createElement(ProgressProvider, { store, children: createElement(Probe) }));

    await waitFor(() => {
      expect(screen.getByTestId('probe').textContent).toBe('ready:40');
    });
  });
});

describe('Content Loader & Zod Schemas (loader.ts)', () => {
  it('lädt modulare Kurse (lessonFiles & miniProjectFiles) und markiert fehlende Kurse als coming-soon', async () => {
    const fixtures: Record<string, unknown> = {
      '/content/learning-path.json': {
        id: 'codepfad-standard',
        title: 'CodePfad Lernpfad',
        description: 'Testpfad',
        courseOrder: ['html', 'typescript'],
        bridgeLessonIds: [],
      },
      '/content/courses/html/course.json': {
        id: 'html',
        title: 'HTML Grundlagen',
        shortTitle: 'HTML',
        description: 'Struktur für das Web.',
        accentColor: '#c24d2c',
        icon: 'FileCode2',
        estimatedHours: 3,
        prerequisites: [],
        units: [
          {
            id: 'html-u1',
            courseId: 'html',
            order: 1,
            title: 'Erste Tags',
            description: 'Grundlagen',
            conceptTags: ['html:tags'],
            lessonFiles: ['lessons/html-01.json'],
            miniProjectId: 'html-p1',
          },
        ],
        miniProjectFiles: ['project/html-p1.json'],
      },
      '/content/courses/html/lessons/html-01.json': {
        id: 'html-01',
        unitId: 'html-u1',
        courseId: 'html',
        order: 1,
        title: 'Dein erstes Tag',
        estimatedMinutes: 4,
        conceptTags: ['html:tags'],
        xpReward: 25,
        sections: [
          {
            id: 's1',
            heading: 'Was ist ein Tag?',
            bodyMarkdown: 'Tags umschließen Inhalte.',
          },
        ],
        tasks: [],
      },
      '/content/courses/html/project/html-p1.json': {
        id: 'html-p1',
        courseId: 'html',
        unitId: 'html-u1',
        title: 'Mini-Profil',
        description: 'Erste eigene Seite',
        difficulty: 'beginner',
        estimatedMinutes: 15,
        conceptTags: ['html:tags'],
        starterFiles: { 'index.html': '' },
        solutionFiles: { 'index.html': '<h1>Hallo</h1>' },
        steps: [
          {
            id: 'step-1',
            order: 1,
            title: 'Überschrift',
            instruction: 'Füge eine h1 hinzu.',
            hints: ['Nutze <h1>...</h1>.'],
            assertions: [
              {
                id: 'a1',
                kind: 'dom-exists',
                description: 'h1 existiert',
                selector: 'h1',
              },
            ],
          },
        ],
        xpReward: 50,
        solutionUnlockAfterAttempts: 1,
      },
    };

    const mockFetch: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url in fixtures) {
        return new Response(JSON.stringify(fixtures[url]), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      // Simuliert Vite-SPA-Fallback mit 200 OK und HTML-Antwort für kommende Kurse
      return new Response('<!doctype html><html><body>Fallback</body></html>', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      });
    };

    const catalog = await loadLearningCatalog({ fetchImpl: mockFetch });

    expect(catalog.learningPath.courseOrder).toEqual(['html', 'typescript']);
    expect(catalog.courses).toHaveLength(2);
    expect(catalog.courses[0]?.status).toBe('available');
    expect(catalog.courses[1]?.status).toBe('coming-soon');
    expect(catalog.availableCourses).toHaveLength(1);

    expect(findLessonById(catalog, 'html-01')?.lesson.title).toBe('Dein erstes Tag');
    expect(findProjectById(catalog, 'html-p1')?.project.title).toBe('Mini-Profil');
    expect(getAllLessonsInOrder(catalog)).toHaveLength(1);
    expect(getAllLessonsInOrder(catalog, 'css')).toHaveLength(0);
  });
});
