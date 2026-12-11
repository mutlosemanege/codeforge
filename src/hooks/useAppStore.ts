import { useCallback, useEffect, useMemo, useState } from 'react';
import { SEED_CARDS } from '../data/cards';
import { ALL_CHALLENGES } from '../data/challenges';
import { calculateLanguageRank, type LanguageRankResult } from '../domain/rankEngine';
import { createInitialProgress, isCardDue, reviewCard } from '../domain/spacedRepetition';
import { calculateStreakStats, getLocalDateKey, type StreakStats } from '../domain/streakEngine';
import { LOCAL_USER_ID, localRepository } from '../repositories/LocalStorageRepository';
import {
  LANGUAGES,
  type AppBackupPayload,
  type CardProgress,
  type CodeChallenge,
  type ColorSchemePreference,
  type DailyActivity,
  type Flashcard,
  type LanguageId,
  type MasteryLevel,
  type Rating,
  type TestAttempt,
  type UserSettings,
} from '../types/domain';

export type AppView =
  | 'dashboard'
  | 'path'
  | 'study'
  | 'tests'
  | 'playground'
  | 'library'
  | 'history';

const DEFAULT_SETTINGS: UserSettings = {
  id: 'settings-local',
  colorScheme: 'system',
  dailyGoal: 10,
  preferredLanguage: 'javascript',
  showReadAloud: true,
  showHintsAutomatically: false,
  user_id: LOCAL_USER_ID,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  is_deleted: false,
};

export function resolveColorScheme(preference: ColorSchemePreference): 'light' | 'dark' {
  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  const prefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefersDark ? 'dark' : 'light';
}

function applyColorSchemeToDocument(preference: ColorSchemePreference): 'light' | 'dark' {
  const resolved = resolveColorScheme(preference);
  if (typeof document === 'undefined') {
    return resolved;
  }

  const meta = document.querySelector('meta[name="color-scheme"]');
  const metaContent =
    preference === 'dark' ? 'dark' : preference === 'light' ? 'light' : 'light dark';
  if (meta) {
    meta.setAttribute('content', metaContent);
  }

  document.documentElement.setAttribute('data-theme', resolved);
  document.documentElement.style.colorScheme = metaContent;
  document.documentElement.classList.toggle('dark', resolved === 'dark');
  return resolved;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const VALID_LANGUAGES = new Set<LanguageId>([
  'javascript',
  'html',
  'css',
  'react',
  'typescript',
]);

const VALID_LEVELS = new Set<MasteryLevel>([
  'aspirant',
  'apprentice',
  'adept',
  'specialist',
  'master',
  'grandmaster',
]);

function normalizeImportedCard(raw: Record<string, unknown>): Flashcard {
  const now = new Date().toISOString();
  const language: LanguageId =
    typeof raw.language === 'string' && VALID_LANGUAGES.has(raw.language as LanguageId)
      ? (raw.language as LanguageId)
      : 'javascript';
  const level: MasteryLevel =
    typeof raw.level === 'string' && VALID_LEVELS.has(raw.level as MasteryLevel)
      ? (raw.level as MasteryLevel)
      : 'aspirant';
  const difficulty =
    raw.difficulty === 1 || raw.difficulty === 2 || raw.difficulty === 3 ? raw.difficulty : 1;

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim().length > 0
        ? raw.id.trim()
        : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    language,
    topic: typeof raw.topic === 'string' && raw.topic.trim() ? raw.topic.trim() : 'Allgemein',
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Eigene Karte',
    prompt: typeof raw.prompt === 'string' ? raw.prompt : '',
    readAloud: typeof raw.readAloud === 'string' ? raw.readAloud : '',
    whyItMatters: typeof raw.whyItMatters === 'string' ? raw.whyItMatters : '',
    syntax: typeof raw.syntax === 'string' ? raw.syntax : '',
    answer: typeof raw.answer === 'string' ? raw.answer : '',
    codeExample: typeof raw.codeExample === 'string' ? raw.codeExample : '',
    pitfalls: Array.isArray(raw.pitfalls)
      ? raw.pitfalls.filter((item): item is string => typeof item === 'string')
      : [],
    tags: Array.isArray(raw.tags)
      ? raw.tags.filter((item): item is string => typeof item === 'string')
      : [],
    difficulty,
    level,
    docUrl:
      typeof raw.docUrl === 'string' && raw.docUrl.trim()
        ? raw.docUrl.trim()
        : 'https://developer.mozilla.org/de/',
    specVersion: typeof raw.specVersion === 'string' ? raw.specVersion : 'Eigene Notiz',
    verified: true,
    relatedChallengeId:
      typeof raw.relatedChallengeId === 'string' ? raw.relatedChallengeId : undefined,
    isCustom: true,
    user_id: typeof raw.user_id === 'string' ? raw.user_id : LOCAL_USER_ID,
    created_at: typeof raw.created_at === 'string' ? raw.created_at : now,
    updated_at: now,
    is_deleted: false,
  };
}

export interface StudioOverride {
  challengeId: string;
  code?: string;
}

export function useAppStore(initialView: AppView = 'dashboard') {
  const [activeView, setActiveView] = useState<AppView>(initialView);
  const [isLoading, setIsLoading] = useState(true);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, CardProgress>>({});
  const [testAttempts, setTestAttempts] = useState<TestAttempt[]>([]);
  const [dailyActivities, setDailyActivities] = useState<Record<string, DailyActivity>>({});
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    resolveColorScheme(DEFAULT_SETTINGS.colorScheme),
  );
  const [liveMessage, setLiveMessage] = useState('');

  // Navigations-Vorgaben zwischen Views
  const [studyLanguage, setStudyLanguage] = useState<LanguageId | 'all'>('all');
  const [studyLevel, setStudyLevel] = useState<MasteryLevel | 'all'>('all');
  const [studioOverride, setStudioOverride] = useState<StudioOverride | null>(null);

  const announce = useCallback((message: string) => {
    setLiveMessage('');
    requestAnimationFrame(() => {
      setLiveMessage(message);
    });
  }, []);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    try {
      const [loadedCards, loadedProgress, loadedAttempts, loadedActivities, loadedSettings] =
        await Promise.all([
          localRepository.getCards(SEED_CARDS),
          localRepository.getProgressMap(),
          localRepository.getTestAttempts(),
          localRepository.getDailyActivities(),
          localRepository.getSettings(),
        ]);

      setCards(loadedCards);
      setProgressMap(loadedProgress);
      setTestAttempts(
        [...loadedAttempts].sort(
          (a, b) => Date.parse(b.attemptedAt) - Date.parse(a.attemptedAt),
        ),
      );
      setDailyActivities(loadedActivities);
      setSettings(loadedSettings);
      setResolvedTheme(applyColorSchemeToDocument(loadedSettings.colorScheme));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (
      settings.colorScheme !== 'system' ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => setResolvedTheme(applyColorSchemeToDocument('system'));
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, [settings.colorScheme]);

  const streakStats: StreakStats = useMemo(
    () => calculateStreakStats(dailyActivities, settings.dailyGoal, getLocalDateKey()),
    [dailyActivities, settings.dailyGoal],
  );

  const rankByLanguage = useMemo(() => {
    const map = {} as Record<LanguageId, LanguageRankResult>;
    for (const lang of LANGUAGES) {
      map[lang.id] = calculateLanguageRank(lang.id, cards, progressMap, testAttempts);
    }
    return map;
  }, [cards, progressMap, testAttempts]);

  const dueCountByLanguage = useMemo(() => {
    const map: Record<LanguageId, number> = {
      javascript: 0,
      html: 0,
      css: 0,
      react: 0,
      typescript: 0,
    };
    const now = new Date();
    for (const card of cards) {
      if (!card.is_deleted && isCardDue(progressMap[card.id], now)) {
        map[card.language] += 1;
      }
    }
    return map;
  }, [cards, progressMap]);

  const passedChallengeIds = useMemo(() => {
    const set = new Set<string>();
    for (const attempt of testAttempts) {
      if (!attempt.is_deleted && attempt.passed) {
        set.add(attempt.challengeId);
      }
    }
    return set;
  }, [testAttempts]);

  const rateCard = useCallback(
    async (card: Flashcard, rating: Rating): Promise<CardProgress> => {
      const now = new Date();
      const existing =
        progressMap[card.id] ?? createInitialProgress(card.id, card.language, now, LOCAL_USER_ID);
      const updated = reviewCard(existing, rating, now);
      await localRepository.saveProgress(updated);

      const dateKey = getLocalDateKey(now);
      const wasGoalMet = streakStats.isGoalMetToday;
      const updatedActivity = await localRepository.incrementDailyActivity(dateKey, {
        cardsReviewed: 1,
        cardsAgain: rating === 'again' ? 1 : 0,
      });

      setProgressMap((prev) => ({ ...prev, [card.id]: updated }));
      setDailyActivities((prev) => ({ ...prev, [dateKey]: updatedActivity }));

      const unitsNow =
        updatedActivity.cardsReviewed +
        updatedActivity.testsPassed +
        (updatedActivity.pathTasksSolved ?? 0);
      if (!wasGoalMet && unitsNow >= settings.dailyGoal) {
        announce(
          `Tagesziel von ${settings.dailyGoal} Einheiten erreicht! Deine Lernserie wächst weiter.`,
        );
      }

      return updated;
    },
    [progressMap, streakStats.isGoalMetToday, settings.dailyGoal, announce],
  );

  const recordTestAttempt = useCallback(
    async (attempt: TestAttempt): Promise<TestAttempt> => {
      const saved = await localRepository.saveTestAttempt(attempt);
      const dateKey = getLocalDateKey(new Date());
      const wasGoalMet = streakStats.isGoalMetToday;
      const updatedActivity = await localRepository.incrementDailyActivity(dateKey, {
        testsAttempted: 1,
        testsPassed: saved.passed ? 1 : 0,
      });

      setTestAttempts((prev) => [saved, ...prev]);
      setDailyActivities((prev) => ({ ...prev, [dateKey]: updatedActivity }));

      if (saved.passed) {
        const unitsNow =
          updatedActivity.cardsReviewed +
          updatedActivity.testsPassed +
          (updatedActivity.pathTasksSolved ?? 0);
        if (!wasGoalMet && unitsNow >= settings.dailyGoal) {
          announce(
            `Code-Test „${saved.challengeTitle}“ bestanden und Tagesziel erreicht!`,
          );
        } else {
          announce(`Code-Test „${saved.challengeTitle}“ bestanden (${saved.passedCount}/${saved.totalCount}).`);
        }
      } else {
        announce(
          `Testlauf beendet: ${saved.passedCount} von ${saved.totalCount} Prüffällen bestanden.`,
        );
      }

      return saved;
    },
    [streakStats.isGoalMetToday, settings.dailyGoal, announce],
  );

  const recordPathActivity = useCallback(
    async (units = 1): Promise<DailyActivity | null> => {
      const safeUnits = Math.max(0, Math.round(units));
      if (safeUnits === 0) {
        return null;
      }
      const dateKey = getLocalDateKey(new Date());
      const wasGoalMet = streakStats.isGoalMetToday;
      const updatedActivity = await localRepository.incrementDailyActivity(dateKey, {
        pathTasksSolved: safeUnits,
      });

      setDailyActivities((prev) => ({ ...prev, [dateKey]: updatedActivity }));

      const unitsNow =
        updatedActivity.cardsReviewed +
        updatedActivity.testsPassed +
        (updatedActivity.pathTasksSolved ?? 0);
      if (!wasGoalMet && unitsNow >= settings.dailyGoal) {
        announce(
          `Tagesziel von ${settings.dailyGoal} Einheiten im Lernpfad erreicht! Deine Lernserie wächst weiter.`,
        );
      }

      return updatedActivity;
    },
    [streakStats.isGoalMetToday, settings.dailyGoal, announce],
  );

  const saveCard = useCallback(
    async (card: Flashcard): Promise<Flashcard> => {
      const saved = await localRepository.saveCard(card);
      const refreshed = await localRepository.getCards(SEED_CARDS);
      setCards(refreshed);
      announce(`Karte „${saved.title}“ gespeichert.`);
      return saved;
    },
    [announce],
  );

  const deleteCard = useCallback(
    async (cardId: string, cardTitle?: string): Promise<void> => {
      await localRepository.deleteCard(cardId);
      const refreshed = await localRepository.getCards(SEED_CARDS);
      setCards(refreshed);
      announce(`Karte ${cardTitle ? `„${cardTitle}“` : ''} gelöscht.`);
    },
    [announce],
  );

  const updateSettings = useCallback(
    async (partial: Partial<UserSettings>): Promise<UserSettings> => {
      const next: UserSettings = {
        ...settings,
        ...partial,
      };
      const saved = await localRepository.saveSettings(next);
      setSettings(saved);
      setResolvedTheme(applyColorSchemeToDocument(saved.colorScheme));
      return saved;
    },
    [settings],
  );

  const exportBackupJson = useCallback(async (): Promise<string> => {
    const payload = await localRepository.exportBackup();
    return JSON.stringify(payload, null, 2);
  }, []);

  const exportCardsJson = useCallback((): string => {
    return JSON.stringify(cards, null, 2);
  }, [cards]);

  const importJsonData = useCallback(
    async (rawJson: string): Promise<{ kind: 'backup' | 'cards'; count: number }> => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        throw new Error('Die ausgewählte Datei enthält kein gültiges JSON.');
      }

      if (isRecord(parsed) && parsed.version === 1 && Array.isArray(parsed.customCards)) {
        await localRepository.importBackup(parsed as unknown as AppBackupPayload);
        await loadAll();
        announce('Vollständiges Backup erfolgreich importiert.');
        return { kind: 'backup', count: parsed.customCards.length };
      }

      if (Array.isArray(parsed)) {
        const validItems = parsed.filter(
          (item): item is Record<string, unknown> =>
            isRecord(item) &&
            typeof item.title === 'string' &&
            typeof item.prompt === 'string' &&
            typeof item.answer === 'string',
        );
        if (validItems.length === 0) {
          throw new Error(
            'Keine gültigen Karteikarten gefunden. Erwartet werden Felder wie title, prompt und answer.',
          );
        }
        for (const item of validItems) {
          await localRepository.saveCard(normalizeImportedCard(item));
        }
        const refreshed = await localRepository.getCards(SEED_CARDS);
        setCards(refreshed);
        announce(`${validItems.length} Karteikarten importiert.`);
        return { kind: 'cards', count: validItems.length };
      }

      throw new Error(
        'Unbekanntes JSON-Format. Unterstützt werden CodeForge-Backups (Version 1) oder Karten-Arrays.',
      );
    },
    [loadAll, announce],
  );

  const startStudyForLanguage = useCallback(
    (language: LanguageId | 'all', level: MasteryLevel | 'all' = 'all') => {
      setStudyLanguage(language);
      setStudyLevel(level);
      setActiveView('study');
    },
    [],
  );

  const openChallengeInStudio = useCallback((challengeId: string, code?: string) => {
    setStudioOverride({ challengeId, code });
    setActiveView('tests');
  }, []);

  const startRecommendedTestForLanguage = useCallback(
    (language: LanguageId, preferredLevel: MasteryLevel | 'all' = 'all') => {
      const langChallenges = ALL_CHALLENGES.filter(
        (c: CodeChallenge) => c.language === language,
      );
      let chosen: CodeChallenge | undefined;

      if (preferredLevel !== 'all') {
        chosen =
          langChallenges.find(
            (c: CodeChallenge) => c.level === preferredLevel && !passedChallengeIds.has(c.id),
          ) ?? langChallenges.find((c: CodeChallenge) => c.level === preferredLevel);
      }

      if (!chosen) {
        chosen =
          langChallenges.find((c: CodeChallenge) => !passedChallengeIds.has(c.id)) ??
          langChallenges[0];
      }

      if (chosen) {
        setStudioOverride({ challengeId: chosen.id });
      }
      setActiveView('tests');
    },
    [passedChallengeIds],
  );

  return {
    activeView,
    setActiveView,
    isLoading,
    cards,
    challenges: ALL_CHALLENGES,
    progressMap,
    testAttempts,
    dailyActivities,
    settings,
    resolvedTheme,
    streakStats,
    rankByLanguage,
    dueCountByLanguage,
    passedChallengeIds,
    liveMessage,
    announce,
    studyLanguage,
    setStudyLanguage,
    studyLevel,
    setStudyLevel,
    studioOverride,
    clearStudioOverride: useCallback(() => setStudioOverride(null), []),
    rateCard,
    recordTestAttempt,
    recordPathActivity,
    saveCard,
    deleteCard,
    updateSettings,
    exportBackupJson,
    exportCardsJson,
    importJsonData,
    startStudyForLanguage,
    openChallengeInStudio,
    startRecommendedTestForLanguage,
  };
}
