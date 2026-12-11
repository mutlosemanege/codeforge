import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';
import { transform } from 'sucrase';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BrandMark } from '../components/BrandMark';
import { CompanionMascot, type CompanionMood } from '../components/CompanionMascot';
import { IdeCodeBlock } from '../components/IdeCodeBlock';
import { Layout } from '../components/Layout';
import { StatusModalDialog, type StatusModalMode } from '../components/StatusModalDialog';
import { ALL_CHALLENGES, getChallengeById, getChallengesByLanguage } from '../data/challenges';
import { SEED_CARDS, getSeedCardsByLanguage } from '../data/cards';
import { buildGermanTestSummary, translateErrorToGerman } from '../domain/feedbackEngine';
import { calculateLanguageRank, isCardMastered } from '../domain/rankEngine';
import {
  createInitialProgress,
  formatIntervalGerman,
  isCardDue,
  reviewCard,
  sortStudyQueue,
} from '../domain/spacedRepetition';
import { calculateStreakStats, getLocalDateKey, parseLocalDateKey } from '../domain/streakEngine';
import { LOCAL_USER_ID, LocalStorageRepository } from '../repositories/LocalStorageRepository';
import { checkTypeScriptCode } from '../sandbox/tsTypeChecker';
import {
  LANGUAGES,
  MASTERY_LEVELS,
  type CardProgress,
  type DailyActivity,
  type Flashcard,
  type LanguageId,
  type MasteryLevel,
  type TestAttempt,
} from '../types/domain';

const EXPECTED_LEVEL_COUNTS: Record<MasteryLevel, number> = {
  aspirant: 10,
  apprentice: 10,
  adept: 10,
  specialist: 8,
  master: 7,
  grandmaster: 5,
};

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (
  ...args: string[]
) => (...fnArgs: unknown[]) => Promise<void>;

interface HarnessTestResult {
  id: string;
  name: string;
  passed: boolean;
  message?: string;
}

function isSameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  return typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b);
}

function deepEqual(a: unknown, b: unknown, seen = new WeakMap<object, object>()): boolean {
  if (isSameValue(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (a instanceof RegExp && b instanceof RegExp) {
    return a.source === b.source && a.flags === b.flags;
  }

  if (seen.get(a) === b) return true;
  seen.set(a, b);

  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((item, idx) => deepEqual(item, b[idx], seen));
  }

  if (a instanceof Set && b instanceof Set) {
    if (a.size !== b.size) return false;
    for (const v of a) {
      if (!b.has(v)) return false;
    }
    return true;
  }

  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) return false;
    for (const [k, v] of a) {
      if (!b.has(k) || !deepEqual(v, b.get(k), seen)) return false;
    }
    return true;
  }

  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keysA = Object.keys(objA);
  const keysB = Object.keys(objB);
  if (keysA.length !== keysB.length) return false;
  return keysA.every(
    (key) => Object.prototype.hasOwnProperty.call(objB, key) && deepEqual(objA[key], objB[key], seen),
  );
}

function createSandboxTestHarness() {
  const results: HarnessTestResult[] = [];
  let chain = Promise.resolve();

  const test = (id: string, name: string, fn: () => void | Promise<void>) => {
    const next = chain.then(async () => {
      try {
        await fn();
        results.push({ id: String(id), name: String(name), passed: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        results.push({ id: String(id), name: String(name), passed: false, message });
      }
    });
    chain = next;
    return next;
  };

  const assertEqual = (actual: unknown, expected: unknown, msg?: string) => {
    if (!isSameValue(actual, expected)) {
      throw new Error(
        msg ?? `Erwartet: ${JSON.stringify(expected)}, erhalten: ${JSON.stringify(actual)}`,
      );
    }
  };

  const assertDeepEqual = (actual: unknown, expected: unknown, msg?: string) => {
    if (!deepEqual(actual, expected)) {
      throw new Error(
        msg ?? `Erwartet: ${JSON.stringify(expected)}, erhalten: ${JSON.stringify(actual)}`,
      );
    }
  };

  const assertTrue = (cond: unknown, msg?: string) => {
    if (!cond) {
      throw new Error(msg ?? `Bedingung nicht erfüllt (erwartet: true, erhalten: ${String(cond)})`);
    }
  };

  const assertThrows = (fn: () => void, msg?: string) => {
    let threw = false;
    try {
      fn();
    } catch {
      threw = true;
    }
    if (!threw) {
      throw new Error(msg ?? 'Erwartet wurde ein Fehler (throw), es wurde aber keiner geworfen.');
    }
  };

  return {
    test,
    assertEqual,
    assertDeepEqual,
    assertTrue,
    assertThrows,
    async flushAndAssertAllPassed(challengeId: string) {
      await chain;
      expect(results.length, `${challengeId}: Keine Testfälle ausgeführt`).toBeGreaterThan(0);
      const failures = results.filter((r) => !r.passed);
      if (failures.length > 0) {
        const details = failures.map((f) => `[${f.id}] ${f.name}: ${f.message ?? ''}`).join('\n');
        throw new Error(`Challenge ${challengeId} fehlgeschlagen:\n${details}`);
      }
    },
  };
}

function rewriteTopLevelExports(code: string): {
  code: string;
  defaultExportExpr: string | null;
} {
  let defaultExportExpr: string | null = null;
  let rewritten = code;

  rewritten = rewritten.replace(
    /(^|\n)\s*export\s+default\s+async\s+function\s+([A-Za-z_$][\w$]*)/g,
    (_m, lead: string, name: string) => {
      defaultExportExpr = name;
      return `${lead}async function ${name}`;
    },
  );

  rewritten = rewritten.replace(
    /(^|\n)\s*export\s+default\s+function\s+([A-Za-z_$][\w$]*)/g,
    (_m, lead: string, name: string) => {
      defaultExportExpr = name;
      return `${lead}function ${name}`;
    },
  );

  rewritten = rewritten.replace(
    /(^|\n)\s*export\s+default\s+class\s+([A-Za-z_$][\w$]*)/g,
    (_m, lead: string, name: string) => {
      defaultExportExpr = name;
      return `${lead}class ${name}`;
    },
  );

  rewritten = rewritten.replace(
    /(^|\n)\s*export\s+default\s+/g,
    (_m, lead: string) => {
      defaultExportExpr = '__sandboxDefaultExport';
      return `${lead}const __sandboxDefaultExport = `;
    },
  );

  rewritten = rewritten.replace(
    /(^|\n)\s*export\s+(?=(async\s+function|function|const|let|var|class)\b)/g,
    (_m, lead: string) => lead,
  );

  rewritten = rewritten.replace(
    /(^|\n)\s*export\s*\{([^}]*)\}\s*;?/g,
    (_m, lead: string, inner: string) => {
      const aliases = inner
        .split(',')
        .map((part) => part.trim())
        .map((part) => {
          const aliasMatch = part.match(/^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/);
          if (!aliasMatch) return '';
          return aliasMatch[2] === 'default'
            ? `const __sandboxDefaultExport = ${aliasMatch[1]};`
            : `const ${aliasMatch[2]} = ${aliasMatch[1]};`;
        })
        .filter(Boolean);
      if (aliases.some((a) => a.includes('__sandboxDefaultExport'))) {
        defaultExportExpr = '__sandboxDefaultExport';
      }
      return aliases.length > 0 ? `${lead}${aliases.join(' ')}` : lead;
    },
  );

  return { code: rewritten, defaultExportExpr };
}

function rewriteReactImportsForTest(source: string): string {
  let rewritten = source.replace(
    /^[ \t]*import[ \t]+['"]([^'"]+)['"][ \t]*;?[ \t]*$/gm,
    (_full, pkg: string) => {
      if (pkg === 'react' || pkg === 'react-dom' || pkg === 'react-dom/client') {
        return '';
      }
      throw new Error(`Nicht unterstützter Import in React-Challenge: ${pkg}`);
    },
  );

  rewritten = rewritten.replace(
    /^[ \t]*import[ \t]+([\s\S]*?)[ \t]+from[ \t]+['"]([^'"]+)['"][ \t]*;?/gm,
    (_full, rawClause: string, pkg: string) => {
      const clause = rawClause.trim();
      if (clause.startsWith('type ')) return '';

      let targetVar: string;
      if (pkg === 'react') {
        targetVar = '__React';
      } else if (pkg === 'react-dom/client') {
        targetVar = '__ReactDOMClient';
      } else if (pkg === 'react-dom') {
        targetVar = '__ReactDOM';
      } else {
        throw new Error(`Nicht unterstützter Import in React-Challenge: ${pkg}`);
      }

      const statements: string[] = [];
      const nsMatch = clause.match(/^\*\s+as\s+([A-Za-z_$][\w$]*)$/);
      if (nsMatch) {
        statements.push(`const ${nsMatch[1]} = ${targetVar};`);
      } else {
        const braceStart = clause.indexOf('{');
        const braceEnd = clause.lastIndexOf('}');
        if (braceStart !== -1 && braceEnd > braceStart) {
          const defaultName = clause.slice(0, braceStart).replace(/,\s*$/, '').trim();
          if (defaultName) {
            statements.push(`const ${defaultName} = ${targetVar};`);
          }
          const named = clause
            .slice(braceStart + 1, braceEnd)
            .split(',')
            .map((item) => item.trim())
            .filter((item) => item.length > 0 && !item.startsWith('type '))
            .map((item) => {
              const aliasMatch = item.match(/^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/);
              return aliasMatch ? `${aliasMatch[1]}: ${aliasMatch[2]}` : item;
            });
          if (named.length > 0) {
            statements.push(`const { ${named.join(', ')} } = ${targetVar};`);
          }
        } else {
          statements.push(`const ${clause} = ${targetVar};`);
        }
      }
      return statements.join(' ');
    },
  );

  return rewritten;
}

function findPascalCaseCandidates(code: string): string[] {
  const names = new Set<string>();
  const regex = /\b(?:function|class|const|let|var)\s+([A-Z][A-Za-z0-9_$]*)\b/g;
  let match: RegExpExecArray | null = regex.exec(code);
  while (match !== null) {
    if (match[1]) names.add(match[1]);
    match = regex.exec(code);
  }
  return Array.from(names);
}

async function runJsOrTsSolution(challengeId: string, solutionCode: string, testScript: string) {
  const transpiled = transform(solutionCode, {
    transforms: ['typescript'],
    disableESTransforms: true,
  }).code;
  const { code: executableUserCode } = rewriteTopLevelExports(transpiled);
  const harness = createSandboxTestHarness();

  let fn: (...fnArgs: unknown[]) => Promise<void>;
  try {
    fn = new AsyncFunction(
      'test',
      'assertEqual',
      'assertDeepEqual',
      'assertTrue',
      'assertThrows',
      `${executableUserCode}\n;\n${testScript}`,
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`${challengeId} Compile/Parse-Fehler: ${msg}\n--- CODE ---\n${executableUserCode}`);
  }

  await fn(
    harness.test,
    harness.assertEqual,
    harness.assertDeepEqual,
    harness.assertTrue,
    harness.assertThrows,
  );
  await harness.flushAndAssertAllPassed(challengeId);
}

describe('CodeForge – Curriculum-Vollständigkeit (250 Karten)', () => {
  it('enthält exakt 250 Karten ohne doppelte IDs', () => {
    expect(SEED_CARDS).toHaveLength(250);
    const ids = SEED_CARDS.map((card) => card.id);
    expect(new Set(ids).size).toBe(250);
  });

  it('verteilt exakt 50 Karten je Sprache auf 10/10/10/8/7/5 Ränge', () => {
    for (const lang of LANGUAGES) {
      const langCards = getSeedCardsByLanguage(lang.id);
      expect(langCards, `Sprache ${lang.id}`).toHaveLength(50);

      for (const levelDef of MASTERY_LEVELS) {
        const count = langCards.filter((card) => card.level === levelDef.id).length;
        expect(count, `${lang.id} / ${levelDef.id}`).toBe(EXPECTED_LEVEL_COUNTS[levelDef.id]);
      }
    }
  });

  it('validiert alle Pflichtfelder und referenzierten Challenges auf jeder Karte', () => {
    const challengeIds = new Set(ALL_CHALLENGES.map((c) => c.id));

    for (const card of SEED_CARDS) {
      expect(card.id.trim().length, `${card.id}: id`).toBeGreaterThan(0);
      expect(card.topic.trim().length, `${card.id}: topic`).toBeGreaterThan(0);
      expect(card.title.trim().length, `${card.id}: title`).toBeGreaterThan(0);
      expect(card.prompt.trim().length, `${card.id}: prompt`).toBeGreaterThan(0);
      expect(card.syntax.trim().length, `${card.id}: syntax`).toBeGreaterThan(0);
      expect(card.readAloud.trim().length, `${card.id}: readAloud`).toBeGreaterThan(0);
      expect(card.answer.trim().length, `${card.id}: answer`).toBeGreaterThan(0);
      expect(card.whyItMatters.trim().length, `${card.id}: whyItMatters`).toBeGreaterThan(0);
      expect(card.codeExample.trim().length, `${card.id}: codeExample`).toBeGreaterThan(0);
      expect(card.specVersion.trim().length, `${card.id}: specVersion`).toBeGreaterThan(0);
      expect(card.pitfalls.length, `${card.id}: pitfalls`).toBeGreaterThanOrEqual(2);
      for (const pitfall of card.pitfalls) {
        expect(pitfall.trim().length, `${card.id}: leerer pitfall`).toBeGreaterThan(0);
      }
      expect(card.docUrl.startsWith('https://'), `${card.id}: docUrl=${card.docUrl}`).toBe(true);
      expect(card.verified, `${card.id}: verified`).toBe(true);

      if (card.relatedChallengeId !== undefined) {
        expect(
          challengeIds.has(card.relatedChallengeId),
          `${card.id}: unbekannte relatedChallengeId "${card.relatedChallengeId}"`,
        ).toBe(true);
      }
    }
  });
});

describe('CodeForge – Challenges-Vollständigkeit (30 Challenges)', () => {
  it('enthält exakt 30 Challenges ohne doppelte IDs und je 1 pro Sprache & Rang', () => {
    expect(ALL_CHALLENGES).toHaveLength(30);
    const ids = ALL_CHALLENGES.map((c) => c.id);
    expect(new Set(ids).size).toBe(30);

    for (const lang of LANGUAGES) {
      const langChallenges = getChallengesByLanguage(lang.id);
      expect(langChallenges, `Challenges für ${lang.id}`).toHaveLength(6);

      for (const levelDef of MASTERY_LEVELS) {
        const matches = langChallenges.filter((c) => c.level === levelDef.id);
        expect(matches, `${lang.id} / ${levelDef.id}`).toHaveLength(1);
      }
    }
  });

  it('validiert Pflichtfelder, docUrl, hints und verknüpfte relatedCardIds', () => {
    const cardIds = new Set(SEED_CARDS.map((card) => card.id));

    for (const challenge of ALL_CHALLENGES) {
      expect(getChallengeById(challenge.id)).toBeDefined();
      expect(challenge.title.trim().length, `${challenge.id}: title`).toBeGreaterThan(0);
      expect(challenge.description.trim().length, `${challenge.id}: description`).toBeGreaterThan(0);
      expect(challenge.hints.length, `${challenge.id}: hints`).toBeGreaterThanOrEqual(2);
      expect(challenge.starterCode.trim().length, `${challenge.id}: starterCode`).toBeGreaterThan(0);
      expect(challenge.solutionCode.trim().length, `${challenge.id}: solutionCode`).toBeGreaterThan(0);
      expect(challenge.testScript.trim().length, `${challenge.id}: testScript`).toBeGreaterThan(0);
      expect(
        challenge.docUrl.startsWith('https://'),
        `${challenge.id}: docUrl=${challenge.docUrl}`,
      ).toBe(true);
      expect(challenge.verified, `${challenge.id}: verified`).toBe(true);

      for (const cardId of challenge.relatedCardIds ?? []) {
        expect(
          cardIds.has(cardId),
          `${challenge.id}: unbekannte relatedCardId "${cardId}"`,
        ).toBe(true);
      }
    }
  });
});

describe('CodeForge – Domain-Engines', () => {
  it('spacedRepetition.ts: SM-2 Bewertungen, Intervallwachstum, isCardDue & sortStudyQueue', () => {
    const baseTime = new Date('2026-05-01T10:00:00.000Z');
    const p0 = createInitialProgress('card-1', 'javascript', baseTime);
    expect(p0.repetitions).toBe(0);
    expect(p0.easeFactor).toBe(2.5);
    expect(isCardDue(undefined, baseTime)).toBe(true);
    expect(isCardDue(p0, baseTime)).toBe(true);

    // 'good' Wachstum: 1 -> 6 -> round(6 * 2.5) = 15
    const g1 = reviewCard(p0, 'good', baseTime);
    expect(g1.repetitions).toBe(1);
    expect(g1.intervalDays).toBe(1);
    expect(isCardDue(g1, baseTime)).toBe(false);
    expect(isCardDue(g1, new Date('2026-05-02T10:00:00.000Z'))).toBe(true);

    const g2 = reviewCard(g1, 'good', new Date('2026-05-02T10:00:00.000Z'));
    expect(g2.repetitions).toBe(2);
    expect(g2.intervalDays).toBe(6);

    const g3 = reviewCard(g2, 'good', new Date('2026-05-08T10:00:00.000Z'));
    expect(g3.repetitions).toBe(3);
    expect(g3.intervalDays).toBe(15);

    // 'hard': 1 -> 3 -> max(4, round(3 * 1.2)=4) mit Ease-Reduktion
    const h1 = reviewCard(p0, 'hard', baseTime);
    expect(h1.intervalDays).toBe(1);
    expect(h1.easeFactor).toBe(2.36);
    const h2 = reviewCard(h1, 'hard', baseTime);
    expect(h2.intervalDays).toBe(3);
    const h3 = reviewCard(h2, 'hard', baseTime);
    expect(h3.intervalDays).toBe(4);

    // 'easy': 4 -> 8 -> round(8 * ease * 1.3) mit Ease-Zuwachs
    const e1 = reviewCard(p0, 'easy', baseTime);
    expect(e1.intervalDays).toBe(4);
    expect(e1.easeFactor).toBe(2.6);
    const e2 = reviewCard(e1, 'easy', baseTime);
    expect(e2.intervalDays).toBe(8);
    const e3 = reviewCard(e2, 'easy', baseTime);
    expect(e3.intervalDays).toBeGreaterThan(8);
    expect(e3.easeFactor).toBe(2.8);

    // 'again': setzt repetitions/interval zurück, erhöht lapses, Ease >= 1.3
    const a1 = reviewCard(g3, 'again', baseTime);
    expect(a1.repetitions).toBe(0);
    expect(a1.intervalDays).toBe(0);
    expect(a1.lapses).toBe(1);
    expect(a1.easeFactor).toBe(2.3);
    expect(isCardDue(a1, baseTime)).toBe(true);

    // sortStudyQueue: 1. überfällige gelernte (ältestes zuerst), 2. neue (Schwierigkeit aufsteigend), 3. spätere
    const cardOverdueOld = { ...SEED_CARDS[0]!, id: 'c-due-old', difficulty: 3 as const };
    const cardOverdueNew = { ...SEED_CARDS[0]!, id: 'c-due-new', difficulty: 1 as const };
    const cardUnseenHard = { ...SEED_CARDS[0]!, id: 'c-unseen-hard', difficulty: 3 as const };
    const cardUnseenEasy = { ...SEED_CARDS[0]!, id: 'c-unseen-easy', difficulty: 1 as const };
    const cardUpcoming = { ...SEED_CARDS[0]!, id: 'c-upcoming', difficulty: 1 as const };

    const progressMap: Record<string, CardProgress> = {
      'c-due-old': {
        ...p0,
        cardId: 'c-due-old',
        lastReviewedAt: '2026-04-20T10:00:00.000Z',
        dueDate: '2026-04-25T10:00:00.000Z',
      },
      'c-due-new': {
        ...p0,
        cardId: 'c-due-new',
        lastReviewedAt: '2026-04-28T10:00:00.000Z',
        dueDate: '2026-04-30T10:00:00.000Z',
      },
      'c-upcoming': {
        ...p0,
        cardId: 'c-upcoming',
        lastReviewedAt: '2026-05-01T09:00:00.000Z',
        dueDate: '2026-05-10T10:00:00.000Z',
      },
    };

    const sorted = sortStudyQueue(
      [cardUpcoming, cardUnseenHard, cardOverdueNew, cardUnseenEasy, cardOverdueOld],
      progressMap,
      baseTime,
    );
    expect(sorted.map((c) => c.id)).toEqual([
      'c-due-old',
      'c-due-new',
      'c-unseen-easy',
      'c-unseen-hard',
      'c-upcoming',
    ]);
    expect(formatIntervalGerman(0)).toBe('Jetzt');
    expect(formatIntervalGerman(1)).toBe('1 Tag');
    expect(formatIntervalGerman(6)).toBe('6 Tage');
  });

  it('streakEngine.ts: getLocalDateKey ohne UTC-Shift, Mehrtages-Streak & 84-Tage-Heatmap', () => {
    const lateNightLocal = new Date(2026, 6, 15, 23, 55, 0);
    const earlyMorningLocal = new Date(2026, 6, 15, 0, 5, 0);
    expect(getLocalDateKey(lateNightLocal)).toBe('2026-07-15');
    expect(getLocalDateKey(earlyMorningLocal)).toBe('2026-07-15');
    expect(getLocalDateKey(parseLocalDateKey('2026-03-01'))).toBe('2026-03-01');

    const mkActivity = (dateKey: string, cardsReviewed: number, testsPassed = 0): DailyActivity => ({
      id: `activity-${dateKey}`,
      dateKey,
      cardsReviewed,
      cardsAgain: 0,
      testsAttempted: testsPassed,
      testsPassed,
      studyMinutes: 5,
      user_id: LOCAL_USER_ID,
      created_at: '2026-07-01T12:00:00.000Z',
      updated_at: '2026-07-01T12:00:00.000Z',
      is_deleted: false,
    });

    // Vergangener 5-Tage-Streak + aktueller 3-Tage-Streak (heute noch nicht erfüllt, aber gestern + vorgestern + davor)
    const activities: Record<string, DailyActivity> = {
      '2026-06-01': mkActivity('2026-06-01', 10),
      '2026-06-02': mkActivity('2026-06-02', 12),
      '2026-06-03': mkActivity('2026-06-03', 8, 2),
      '2026-06-04': mkActivity('2026-06-04', 15),
      '2026-06-05': mkActivity('2026-06-05', 10),
      // Lücke, dann gestern + 2 Tage davor
      '2026-07-12': mkActivity('2026-07-12', 10),
      '2026-07-13': mkActivity('2026-07-13', 9, 1),
      '2026-07-14': mkActivity('2026-07-14', 20),
      '2026-07-15': mkActivity('2026-07-15', 3),
    };

    const statsBeforeTodayGoal = calculateStreakStats(activities, 10, '2026-07-15');
    expect(statsBeforeTodayGoal.currentStreak).toBe(3);
    expect(statsBeforeTodayGoal.longestStreak).toBe(5);
    expect(statsBeforeTodayGoal.todayReviewed).toBe(3);
    expect(statsBeforeTodayGoal.isGoalMetToday).toBe(false);
    expect(statsBeforeTodayGoal.heatmapDays).toHaveLength(84);
    expect(statsBeforeTodayGoal.heatmapDays[83]?.dateKey).toBe('2026-07-15');
    expect(statsBeforeTodayGoal.heatmapDays[82]?.goalMet).toBe(true);
    expect(statsBeforeTodayGoal.heatmapDays[82]?.level).toBe(4);

    // Nach Erfüllen des heutigen Ziels wächst currentStreak auf 4
    activities['2026-07-15'] = mkActivity('2026-07-15', 8, 2);
    const statsAfterTodayGoal = calculateStreakStats(activities, 10, '2026-07-15');
    expect(statsAfterTodayGoal.currentStreak).toBe(4);
    expect(statsAfterTodayGoal.isGoalMetToday).toBe(true);
    expect(statsAfterTodayGoal.heatmapDays[83]?.level).toBe(3);
  });

  it('rankEngine.ts: Aufstieg von aspirant bis grandmaster korrekt berechnen', () => {
    const jsCards = getSeedCardsByLanguage('javascript');
    const makeMasteredProgress = (count: number): Record<string, CardProgress> => {
      const map: Record<string, CardProgress> = {};
      for (let i = 0; i < count; i += 1) {
        const card = jsCards[i]!;
        map[card.id] = {
          id: `progress-${card.id}`,
          cardId: card.id,
          language: 'javascript',
          repetitions: 2,
          intervalDays: 6,
          easeFactor: 2.5,
          dueDate: '2026-06-01T00:00:00.000Z',
          lastReviewedAt: '2026-05-01T00:00:00.000Z',
          lapses: 0,
          lastRating: 'good',
          user_id: LOCAL_USER_ID,
          created_at: '2026-05-01T00:00:00.000Z',
          updated_at: '2026-05-01T00:00:00.000Z',
          is_deleted: false,
        };
      }
      return map;
    };

    const makePassedAttempts = (count: number, lang: LanguageId = 'javascript'): TestAttempt[] =>
      Array.from({ length: count }, (_, idx) => ({
        id: `att-${idx}`,
        challengeId: `ch-${idx}`,
        challengeTitle: `Challenge ${idx}`,
        language: lang,
        level: 'aspirant',
        passed: true,
        passedCount: 3,
        totalCount: 3,
        submittedCode: '',
        results: [],
        compileErrors: [],
        runtimeError: null,
        durationMs: 10,
        attemptedAt: '2026-05-01T00:00:00.000Z',
        user_id: LOCAL_USER_ID,
        created_at: '2026-05-01T00:00:00.000Z',
        updated_at: '2026-05-01T00:00:00.000Z',
        is_deleted: false,
      }));

    expect(isCardMastered(undefined)).toBe(false);
    expect(isCardMastered(makeMasteredProgress(1)[jsCards[0]!.id])).toBe(true);

    const stages: Array<{ cards: number; tests: number; expected: MasteryLevel }> = [
      { cards: 0, tests: 0, expected: 'aspirant' },
      { cards: 3, tests: 1, expected: 'apprentice' },
      { cards: 6, tests: 3, expected: 'adept' },
      { cards: 10, tests: 5, expected: 'specialist' },
      { cards: 14, tests: 8, expected: 'master' },
      { cards: 18, tests: 10, expected: 'grandmaster' },
    ];

    for (const stage of stages) {
      const rank = calculateLanguageRank(
        'javascript',
        SEED_CARDS,
        makeMasteredProgress(stage.cards),
        makePassedAttempts(stage.tests),
      );
      expect(rank.currentRank, `${stage.cards} cards / ${stage.tests} tests`).toBe(stage.expected);
    }

    // Mehrfache bestandene Versuche derselben Challenge zählen nur einmal
    const duplicateAttempts = [
      ...makePassedAttempts(1),
      { ...makePassedAttempts(1)[0]!, id: 'att-dup' },
    ];
    const rankWithDup = calculateLanguageRank(
      'javascript',
      SEED_CARDS,
      makeMasteredProgress(6),
      duplicateAttempts,
    );
    expect(rankWithDup.passedTests).toBe(1);
    expect(rankWithDup.currentRank).toBe('apprentice');
  });

  it('feedbackEngine.ts: übersetzt ReferenceError, TypeError, SyntaxError, TS2322, TS2345 und TIMEOUT ins Deutsche', () => {
    const cases: Array<{ raw: string; lang: LanguageId; expectedCode: string }> = [
      {
        raw: 'ReferenceError: foo is not defined',
        lang: 'javascript',
        expectedCode: 'ReferenceError',
      },
      {
        raw: 'TypeError: Cannot read properties of undefined (reading "length")',
        lang: 'javascript',
        expectedCode: 'TypeError',
      },
      {
        raw: 'SyntaxError: Unexpected token "}"',
        lang: 'javascript',
        expectedCode: 'SyntaxError',
      },
      {
        raw: "TS2322: Type 'string' is not assignable to type 'number'. (Zeile 4)",
        lang: 'typescript',
        expectedCode: 'TS2322',
      },
      {
        raw: "TS2345: Argument of type 'number' is not assignable to parameter of type 'string'. (Zeile 7)",
        lang: 'typescript',
        expectedCode: 'TS2345',
      },
      {
        raw: 'Zeitüberschreitung nach 3000 ms (Timeout / Endlosschleife)',
        lang: 'javascript',
        expectedCode: 'TIMEOUT',
      },
    ];

    for (const item of cases) {
      const translated = translateErrorToGerman(item.raw, item.lang);
      expect(translated.code).toBe(item.expectedCode);
      expect(translated.headline.length).toBeGreaterThan(5);
      expect(translated.explanation.length).toBeGreaterThan(10);
      expect(translated.tip.length).toBeGreaterThan(10);
    }

    const summary = buildGermanTestSummary(
      [{ id: 't1', name: 'Test 1', passed: true }],
      ["TS2322: Type 'number' is not assignable to type 'string'."],
      null,
      'typescript',
    );
    expect(summary.allPassed).toBe(false);
    expect(summary.errorFeedbacks[0]?.code).toBe('TS2322');

    const partialSingular = buildGermanTestSummary(
      [
        { id: 't1', name: 'Test 1', passed: true },
        { id: 't2', name: 'Test 2', passed: false, message: 'Erwartet: 1, erhalten: 2' },
      ],
      [],
      null,
      'javascript',
    );
    expect(partialSingular.summaryText).toContain('Noch 1 Testfall offen');

    const partialPlural = buildGermanTestSummary(
      [
        { id: 't1', name: 'Test 1', passed: true },
        { id: 't2', name: 'Test 2', passed: false, message: 'Fehler 1' },
        { id: 't3', name: 'Test 3', passed: false, message: 'Fehler 2' },
      ],
      [],
      null,
      'javascript',
    );
    expect(partialPlural.summaryText).toContain('Noch 2 Testfälle offen');
    expect(partialPlural.summaryText).not.toContain('Testfallfälle');
  });
});

function ensureCleanLocalStorage(): void {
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

describe('CodeForge – LocalStorageRepository', () => {
  let repo: LocalStorageRepository;

  beforeEach(() => {
    ensureCleanLocalStorage();
    repo = new LocalStorageRepository();
  });

  it('unterstützt Custom Card CRUD sowie Seed-Card-Edit und Restore', async () => {
    const customCard: Flashcard = {
      id: 'custom-card-1',
      language: 'javascript',
      topic: 'Eigenes Thema',
      title: 'Eigene Karte',
      prompt: 'Was macht Array.prototype.at?',
      readAloud: 'Array punkt at mit Index',
      whyItMatters: 'Erlaubt negative Indizes.',
      syntax: 'arr.at(-1)',
      answer: 'Gibt das Element am Index zurück.',
      codeExample: 'const last = [1, 2, 3].at(-1);',
      pitfalls: ['Rückgabe kann undefined sein.', 'Ältere Browser ohne Polyfill.'],
      tags: ['array'],
      difficulty: 1,
      level: 'aspirant',
      docUrl: 'https://developer.mozilla.org',
      specVersion: 'ES2022',
      verified: true,
      isCustom: true,
      user_id: LOCAL_USER_ID,
      created_at: '',
      updated_at: '',
      is_deleted: false,
    };

    await repo.saveCard(customCard);
    let cards = await repo.getCards(SEED_CARDS);
    expect(cards).toHaveLength(251);
    expect(cards.find((c) => c.id === 'custom-card-1')?.title).toBe('Eigene Karte');

    // Update Custom Card
    await repo.saveCard({ ...customCard, title: 'Aktualisierte Karte' });
    cards = await repo.getCards(SEED_CARDS);
    expect(cards.find((c) => c.id === 'custom-card-1')?.title).toBe('Aktualisierte Karte');

    // Delete Custom Card
    await repo.deleteCard('custom-card-1');
    cards = await repo.getCards(SEED_CARDS);
    expect(cards.find((c) => c.id === 'custom-card-1')).toBeUndefined();
    expect(cards).toHaveLength(250);

    // Edit & Restore Seed Card
    const firstSeed = SEED_CARDS[0]!;
    await repo.saveCard({ ...firstSeed, title: 'Geänderter Seed-Titel' });
    cards = await repo.getCards(SEED_CARDS);
    expect(cards.find((c) => c.id === firstSeed.id)?.title).toBe('Geänderter Seed-Titel');

    await repo.restoreSeedCard(firstSeed.id);
    cards = await repo.getCards(SEED_CARDS);
    expect(cards.find((c) => c.id === firstSeed.id)?.title).toBe(firstSeed.title);

    // Delete & Restore Seed Card
    await repo.deleteCard(firstSeed.id);
    cards = await repo.getCards(SEED_CARDS);
    expect(cards).toHaveLength(249);
    await repo.restoreSeedCard(firstSeed.id);
    cards = await repo.getCards(SEED_CARDS);
    expect(cards).toHaveLength(250);
  });

  it('speichert TestAttempts, incrementDailyActivity und exportBackup/importBackup', async () => {
    const attempt: TestAttempt = {
      id: 'attempt-1',
      challengeId: 'js-ch-aspirant',
      challengeTitle: 'Bestellsumme',
      language: 'javascript',
      level: 'aspirant',
      passed: true,
      passedCount: 3,
      totalCount: 3,
      submittedCode: 'export function formatOrderSummary() {}',
      results: [{ id: '1', name: 'Test 1', passed: true }],
      compileErrors: [],
      runtimeError: null,
      durationMs: 12,
      attemptedAt: '2026-05-01T12:00:00.000Z',
      user_id: LOCAL_USER_ID,
      created_at: '',
      updated_at: '',
      is_deleted: false,
    };

    await repo.saveTestAttempt(attempt);
    expect(await repo.getTestAttempts()).toHaveLength(1);
    expect(await repo.getTestAttempts('js-ch-aspirant')).toHaveLength(1);
    expect(await repo.getTestAttempts('other-id')).toHaveLength(0);

    await repo.incrementDailyActivity('2026-05-01', {
      cardsReviewed: 4,
      testsAttempted: 1,
      testsPassed: 1,
      studyMinutes: 5,
    });
    await repo.incrementDailyActivity('2026-05-01', { cardsReviewed: 3, cardsAgain: 1 });

    const activities = await repo.getDailyActivities();
    expect(activities['2026-05-01']?.cardsReviewed).toBe(7);
    expect(activities['2026-05-01']?.cardsAgain).toBe(1);
    expect(activities['2026-05-01']?.testsPassed).toBe(1);

    const progress = createInitialProgress('js-asp-01', 'javascript');
    await repo.saveProgress(progress);

    const backup = await repo.exportBackup();
    expect(backup.version).toBe(1);
    expect(backup.testAttempts).toHaveLength(1);
    expect(Object.keys(backup.progress)).toContain('js-asp-01');

    window.localStorage.clear();
    const freshRepo = new LocalStorageRepository();
    expect(await freshRepo.getTestAttempts()).toHaveLength(0);

    await freshRepo.importBackup(backup);
    expect(await freshRepo.getTestAttempts()).toHaveLength(1);
    expect((await freshRepo.getDailyActivities())['2026-05-01']?.cardsReviewed).toBe(7);
    expect(Object.keys(await freshRepo.getProgressMap())).toContain('js-asp-01');
  });
});

describe('CodeForge – Echte Kompilierung & Ausführung aller Musterlösungen', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('führt alle 6 JavaScript-Musterlösungen mit Sucrase + AsyncFunction erfolgreich aus', async () => {
    const jsChallenges = getChallengesByLanguage('javascript');
    expect(jsChallenges).toHaveLength(6);

    for (const challenge of jsChallenges) {
      await runJsOrTsSolution(challenge.id, challenge.solutionCode, challenge.testScript);
    }
  });

  it('prüft alle 6 TypeScript-Musterlösungen inkl. typeCheckSnippets und führt sie aus', async () => {
    const tsChallenges = getChallengesByLanguage('typescript');
    expect(tsChallenges).toHaveLength(6);

    for (const challenge of tsChallenges) {
      const validSnippetCount = challenge.typeCheckSnippets?.valid?.length ?? 0;
      const invalidSnippetCount = challenge.typeCheckSnippets?.invalid?.length ?? 0;
      expect(validSnippetCount, `${challenge.id}: valid snippets`).toBeGreaterThan(0);
      expect(invalidSnippetCount, `${challenge.id}: invalid snippets`).toBeGreaterThan(0);

      // 1. solutionCode + valid Snippets fehlerfrei, invalid Snippets lösen TS-Fehler aus
      const checkValid = await checkTypeScriptCode(challenge.solutionCode, challenge, 'typescript');
      expect(
        checkValid.passed,
        `${challenge.id} TypeCheck fehlgeschlagen: ${checkValid.diagnostics.join(' | ')}`,
      ).toBe(true);
      expect(checkValid.diagnostics).toHaveLength(0);

      // 2. Einzelprüfung aller invalid Snippets: jeder muss >= 1 Fehler erzeugen
      for (let i = 0; i < invalidSnippetCount; i += 1) {
        const snippet = challenge.typeCheckSnippets?.invalid?.[i];
        if (!snippet || !snippet.trim()) continue;
        const singleCheck = await checkTypeScriptCode(
          `${challenge.solutionCode}\n\n${snippet}`,
          undefined,
          'typescript',
        );
        expect(
          singleCheck.diagnostics.length,
          `${challenge.id}: invalid snippet #${i + 1} hätte scheitern müssen`,
        ).toBeGreaterThanOrEqual(1);
      }

      // 3. Laufzeittest via Sucrase + AsyncFunction
      await runJsOrTsSolution(challenge.id, challenge.solutionCode, challenge.testScript);
    }
  }, 20000);

  it('führt alle 6 HTML-Musterlösungen im JSDOM-Umfeld erfolgreich aus', async () => {
    const htmlChallenges = getChallengesByLanguage('html');
    expect(htmlChallenges).toHaveLength(6);

    for (const challenge of htmlChallenges) {
      const root = document.createElement('div');
      root.id = 'sandbox-root';
      root.innerHTML = challenge.solutionCode;
      document.body.appendChild(root);

      const harness = createSandboxTestHarness();
      const fn = new AsyncFunction(
        'root',
        'test',
        'assertEqual',
        'assertDeepEqual',
        'assertTrue',
        'assertThrows',
        challenge.testScript,
      );

      await fn(
        root,
        harness.test,
        harness.assertEqual,
        harness.assertDeepEqual,
        harness.assertTrue,
        harness.assertThrows,
      );
      await harness.flushAndAssertAllPassed(challenge.id);
      document.body.innerHTML = '';
    }
  });

  it('rendert alle 6 React-Musterlösungen mit Sucrase + React 19 in JSDOM und besteht alle Tests', async () => {
    const reactChallenges = getChallengesByLanguage('react');
    expect(reactChallenges).toHaveLength(6);

    const reactRuntimeObj = { ...React, default: React };
    const reactDomClientRuntime = {
      ...ReactDOMClient,
      flushSync: ReactDOM.flushSync,
      createPortal: ReactDOM.createPortal,
    };

    const waitFrame = () =>
      new Promise<void>((resolve) => {
        let settled = false;
        const finish = () => {
          if (!settled) {
            settled = true;
            resolve();
          }
        };
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => setTimeout(finish, 0));
        }
        setTimeout(finish, 32);
      });

    const fireEvent = {
      click(el: Element | null) {
        if (!el) throw new Error('fireEvent.click: Element ist null/undefined.');
        if (el instanceof HTMLElement) {
          el.click();
        } else {
          el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        }
      },
      input(el: Element | null, value: unknown) {
        if (!el) throw new Error('fireEvent.input: Element ist null/undefined.');
        const strVal = value === undefined || value === null ? '' : String(value);
        const proto =
          el instanceof HTMLTextAreaElement
            ? HTMLTextAreaElement.prototype
            : el instanceof HTMLSelectElement
              ? HTMLSelectElement.prototype
              : HTMLInputElement.prototype;
        const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
        if (descriptor && typeof descriptor.set === 'function') {
          descriptor.set.call(el, strVal);
        } else {
          (el as HTMLInputElement).value = strVal;
        }
        el.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
        el.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
      },
    };

    for (const challenge of reactChallenges) {
      const root = document.createElement('div');
      root.id = 'sandbox-root';
      document.body.appendChild(root);

      const withoutImports = rewriteReactImportsForTest(challenge.solutionCode);
      const transpiled = transform(withoutImports, {
        transforms: ['typescript', 'jsx'],
        jsxRuntime: 'classic',
        production: true,
      }).code;
      const { code: executableCode, defaultExportExpr } = rewriteTopLevelExports(transpiled);
      const candidates = findPascalCaseCandidates(executableCode);
      const candidateLookups = [
        ...(defaultExportExpr
          ? [`typeof ${defaultExportExpr} !== 'undefined' ? ${defaultExportExpr} : null`]
          : []),
        ...candidates.map((name) => `typeof ${name} !== 'undefined' ? ${name} : null`),
      ];

      const harness = createSandboxTestHarness();
      let mountedRoot: ReactDOMClient.Root | null = null;

      try {
        const fn = new AsyncFunction(
          'React',
          '__React',
          '__ReactDOM',
          '__ReactDOMClient',
          'root',
          'fireEvent',
          'waitFrame',
          'test',
          'assertEqual',
          'assertDeepEqual',
          'assertTrue',
          'assertThrows',
          '__setMountedRoot',
          `
            ${executableCode}
            ;
            const __candidates = [${candidateLookups.join(', ')}];
            const __Component = __candidates.find((c) => typeof c === 'function');
            if (!__Component) {
              throw new Error('Keine React-Komponente gefunden.');
            }
            const __reactRoot = __ReactDOMClient.createRoot(root);
            __setMountedRoot(__reactRoot);
            __ReactDOMClient.flushSync(() => {
              __reactRoot.render(__React.createElement(__Component));
            });
            await waitFrame();
            ${challenge.testScript}
          `,
        );

        await fn(
          React,
          reactRuntimeObj,
          ReactDOM,
          reactDomClientRuntime,
          root,
          fireEvent,
          waitFrame,
          harness.test,
          harness.assertEqual,
          harness.assertDeepEqual,
          harness.assertTrue,
          harness.assertThrows,
          (r: ReactDOMClient.Root) => {
            mountedRoot = r;
          },
        );
        await harness.flushAndAssertAllPassed(challenge.id);
      } finally {
        if (mountedRoot) {
          (mountedRoot as ReactDOMClient.Root).unmount();
        }
        document.body.innerHTML = '';
      }
    }
  }, 20000);

  it('bestätigt, dass der gemergte Lernpfad-Katalog unter public/content/ existiert', async () => {
    const fsModName = 'node:fs';
    const pathModName = 'node:path';
    const urlModName = 'node:url';
    const fs = (await import(/* @vite-ignore */ fsModName)) as {
      existsSync(p: string): boolean;
      statSync(p: string): { isDirectory(): boolean };
    };
    const path = (await import(/* @vite-ignore */ pathModName)) as {
      dirname(p: string): string;
      resolve(...paths: string[]): string;
      join(...paths: string[]): string;
    };
    const url = (await import(/* @vite-ignore */ urlModName)) as {
      fileURLToPath(u: string): string;
    };

    const testDir = path.dirname(url.fileURLToPath(import.meta.url));
    const appRoot = path.resolve(testDir, '..', '..');
    const learningPathJson = path.join(appRoot, 'public', 'content', 'learning-path.json');
    const coursesDir = path.join(appRoot, 'public', 'content', 'courses');

    expect(fs.existsSync(learningPathJson)).toBe(true);
    expect(fs.existsSync(coursesDir)).toBe(true);
    expect(fs.statSync(coursesDir).isDirectory()).toBe(true);
  });
});

function mountReactElement(element: React.ReactElement): {
  container: HTMLDivElement;
  unmount: () => void;
} {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = ReactDOMClient.createRoot(container);
  ReactDOM.flushSync(() => {
    root.render(element);
  });
  return {
    container,
    unmount: () => {
      root.unmount();
      container.remove();
    },
  };
}

describe('CodeForge – UI-Upgrade Komponenten & Assets', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('validiert public/favicon.svg (#2563eb), index.html (/favicon.svg) und Schriften via tokens.css', async () => {
    const fsModName = 'node:fs';
    const pathModName = 'node:path';
    const urlModName = 'node:url';
    const fs = (await import(/* @vite-ignore */ fsModName)) as {
      existsSync(p: string): boolean;
      readFileSync(p: string, encoding: 'utf-8'): string;
    };
    const path = (await import(/* @vite-ignore */ pathModName)) as {
      dirname(p: string): string;
      resolve(...paths: string[]): string;
      join(...paths: string[]): string;
    };
    const url = (await import(/* @vite-ignore */ urlModName)) as {
      fileURLToPath(u: string): string;
    };

    const testDir = path.dirname(url.fileURLToPath(import.meta.url));
    const appRoot = path.resolve(testDir, '..', '..');

    const faviconPath = path.join(appRoot, 'public', 'favicon.svg');
    expect(fs.existsSync(faviconPath)).toBe(true);
    const faviconContent = fs.readFileSync(faviconPath, 'utf-8');
    expect(faviconContent).toContain('<svg');
    expect(faviconContent).toContain('</svg>');
    expect(faviconContent.toLowerCase()).toContain('#2563eb');

    const parsedSvg = new DOMParser().parseFromString(faviconContent, 'image/svg+xml');
    expect(parsedSvg.querySelector('parsererror')).toBeNull();
    expect(parsedSvg.documentElement.tagName.toLowerCase()).toBe('svg');

    const indexHtmlPath = path.join(appRoot, 'index.html');
    expect(fs.existsSync(indexHtmlPath)).toBe(true);
    const indexHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
    expect(indexHtml).toContain('/favicon.svg');
    expect(indexHtml).toContain('/src/main.tsx');

    const mainTsx = fs.readFileSync(path.join(appRoot, 'src', 'main.tsx'), 'utf-8');
    expect(mainTsx).toContain('./index.css');

    const indexCss = fs.readFileSync(path.join(appRoot, 'src', 'index.css'), 'utf-8');
    expect(indexCss).toContain('./styles/app.css');

    const appCss = fs.readFileSync(path.join(appRoot, 'src', 'styles', 'app.css'), 'utf-8');
    expect(appCss).toContain('./tokens.css');

    const tokensCssPath = path.join(appRoot, 'src', 'styles', 'tokens.css');
    expect(fs.existsSync(tokensCssPath)).toBe(true);
    const tokensCss = fs.readFileSync(tokensCssPath, 'utf-8');
    expect(tokensCss).toContain('Segoe UI Variable');
    expect(tokensCss).toContain('Cascadia Code');
  });

  it('rendert BrandMark als fehlerfreies <svg> mit Kobalt-Akzent', () => {
    const defaultMount = mountReactElement(React.createElement(BrandMark));
    try {
      const svg = defaultMount.container.querySelector('svg.brand-mark');
      expect(svg).not.toBeNull();
      expect(svg?.getAttribute('width')).toBe('32');
      expect(svg?.getAttribute('height')).toBe('32');
      expect(svg?.getAttribute('viewBox')).toBe('0 0 32 32');
      expect(svg?.innerHTML.toLowerCase()).toContain('#2563eb');
      expect(svg?.querySelectorAll('path').length).toBeGreaterThanOrEqual(3);
    } finally {
      defaultMount.unmount();
    }

    const customMount = mountReactElement(React.createElement(BrandMark, { size: 28 }));
    try {
      const svg = customMount.container.querySelector('svg.brand-mark');
      expect(svg).not.toBeNull();
      expect(svg?.getAttribute('width')).toBe('28');
      expect(svg?.getAttribute('height')).toBe('28');
    } finally {
      customMount.unmount();
    }
  });

  it('rendert CompanionMascot in allen 5 Stimmungen mit deutscher Nachricht und compact-Variante', () => {
    const moods: readonly CompanionMood[] = [
      'idle',
      'thinking',
      'celebrating',
      'encouraging',
      'sleepy',
    ];

    for (const mood of moods) {
      const message = `Koda begleitet deine Lernsitzung im Modus ${mood}.`;
      const mounted = mountReactElement(
        React.createElement(CompanionMascot, { mood, message }),
      );
      try {
        const card = mounted.container.querySelector('.companion-card');
        expect(card, `companion-card für ${mood}`).not.toBeNull();
        expect(card?.getAttribute('data-mood')).toBe(mood);
        expect(card?.classList.contains('is-compact')).toBe(false);

        const svg = mounted.container.querySelector('svg.koda-figure');
        expect(svg, `svg.koda-figure für ${mood}`).not.toBeNull();
        expect(svg?.getAttribute('role')).toBe('img');
        const ariaLabel = svg?.getAttribute('aria-label') ?? '';
        expect(ariaLabel.startsWith('Koda ')).toBe(true);

        expect(mounted.container.querySelector('.companion-title')?.textContent).toBe('Koda');
        expect(mounted.container.querySelector('.companion-text')?.textContent).toBe(message);
      } finally {
        mounted.unmount();
      }
    }

    const compactMounted = mountReactElement(
      React.createElement(CompanionMascot, {
        mood: 'encouraging',
        message: 'Nächster Testlauf bringt dich ans Ziel.',
        title: 'Koda Kompakt',
        compact: true,
      }),
    );
    try {
      const card = compactMounted.container.querySelector('.companion-card');
      expect(card).not.toBeNull();
      expect(card?.classList.contains('is-compact')).toBe(true);
      expect(card?.getAttribute('data-mood')).toBe('encouraging');
      expect(compactMounted.container.querySelector('svg.koda-figure')).not.toBeNull();
      expect(compactMounted.container.querySelector('.companion-title')?.textContent).toBe(
        'Koda Kompakt',
      );
      expect(compactMounted.container.querySelector('.companion-text')?.textContent).toBe(
        'Nächster Testlauf bringt dich ans Ziel.',
      );
    } finally {
      compactMounted.unmount();
    }
  });

  it('rendert IdeCodeBlock mit Prism-Syntax-Tokens für alle 5 Sprachen, Dateinamen, Zeilennummern und Kopieren-Button', () => {
    const cases: ReadonlyArray<{
      language: LanguageId;
      filename?: string;
      specLabel?: string;
      expectedFilename: string;
      expectedLines: number;
      code: string;
    }> = [
      {
        language: 'javascript',
        filename: 'groupby.js',
        specLabel: 'ES2024',
        expectedFilename: 'groupby.js',
        expectedLines: 2,
        code: 'const grouped = Object.groupBy(items, (entry) => entry.kind);\nexport default grouped;',
      },
      {
        language: 'html',
        expectedFilename: 'index.html',
        expectedLines: 3,
        code: '<dialog open>\n  <p>Hallo CodeForge</p>\n</dialog>',
      },
      {
        language: 'css',
        expectedFilename: 'styles.css',
        expectedLines: 4,
        code: '.studio-card {\n  display: grid;\n  border-color: #2563eb;\n}',
      },
      {
        language: 'react',
        expectedFilename: 'Component.tsx',
        expectedLines: 4,
        code: 'export function Counter() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount(count + 1)}>{count}</button>;\n}',
      },
      {
        language: 'typescript',
        filename: 'satisfies.ts',
        expectedFilename: 'satisfies.ts',
        expectedLines: 2,
        code: 'type Config = Record<string, string | number>;\nconst cfg = { port: 5173, host: "localhost" } satisfies Config;',
      },
    ];

    for (const sample of cases) {
      const mounted = mountReactElement(
        React.createElement(IdeCodeBlock, {
          code: sample.code,
          language: sample.language,
          filename: sample.filename,
          specLabel: sample.specLabel,
        }),
      );
      try {
        const box = mounted.container.querySelector('.ide-code-box');
        expect(box, `ide-code-box für ${sample.language}`).not.toBeNull();
        expect(mounted.container.querySelector('.ide-code-title')?.textContent).toBe(
          sample.expectedFilename,
        );

        if (sample.specLabel) {
          expect(mounted.container.querySelector('.ide-code-spec')?.textContent).toBe(
            sample.specLabel,
          );
        }

        const lineNumbers = Array.from(mounted.container.querySelectorAll('.ide-line-no')).map(
          (el) => el.textContent?.trim(),
        );
        expect(lineNumbers).toEqual(
          Array.from({ length: sample.expectedLines }, (_, idx) => String(idx + 1)),
        );

        const prismTokens = mounted.container.querySelectorAll('.ide-line-content span.token');
        expect(prismTokens.length, `Prism-Tokens für ${sample.language}`).toBeGreaterThan(0);

        const copyBtn = mounted.container.querySelector('button.ide-copy-btn');
        expect(copyBtn).not.toBeNull();
        expect(copyBtn?.textContent).toContain('Kopieren');
        expect(copyBtn?.getAttribute('aria-label')).toBe(
          `Code aus ${sample.expectedFilename} kopieren`,
        );
      } finally {
        mounted.unmount();
      }
    }

    const compactNoLines = mountReactElement(
      React.createElement(IdeCodeBlock, {
        code: 'const ready = true;',
        language: 'javascript',
        filename: 'groupby.js',
        showLineNumbers: false,
        compact: true,
      }),
    );
    try {
      expect(compactNoLines.container.querySelector('.ide-code-box.is-compact')).not.toBeNull();
      expect(compactNoLines.container.querySelectorAll('.ide-line-no')).toHaveLength(0);
    } finally {
      compactNoLines.unmount();
    }
  });

  it('macht Streak und Heute X/Y im Header klickbar und öffnet StatusModalDialog für beide Ansichten', async () => {
    const activities: Record<string, DailyActivity> = {
      '2026-07-14': {
        id: 'act-1',
        dateKey: '2026-07-14',
        cardsReviewed: 10,
        cardsAgain: 1,
        testsAttempted: 1,
        testsPassed: 1,
        studyMinutes: 8,
        user_id: LOCAL_USER_ID,
        created_at: '2026-07-14T12:00:00.000Z',
        updated_at: '2026-07-14T12:00:00.000Z',
        is_deleted: false,
      },
      '2026-07-15': {
        id: 'act-2',
        dateKey: '2026-07-15',
        cardsReviewed: 4,
        cardsAgain: 1,
        testsAttempted: 1,
        testsPassed: 1,
        studyMinutes: 5,
        user_id: LOCAL_USER_ID,
        created_at: '2026-07-15T12:00:00.000Z',
        updated_at: '2026-07-15T12:00:00.000Z',
        is_deleted: false,
      },
    };
    const stats = calculateStreakStats(activities, 10, '2026-07-15');
    const openedModes: StatusModalMode[] = [];

    const layoutMount = mountReactElement(
      React.createElement(Layout, {
        activeView: 'dashboard',
        onSelectView: () => {},
        streakStats: stats,
        dailyGoal: 10,
        colorScheme: 'dark',
        onChangeColorScheme: () => {},
        liveMessage: '',
        activeStatusModal: null,
        onOpenStatusModal: (mode) => {
          openedModes.push(mode);
        },
        children: React.createElement('div', null, 'Inhalt'),
      }),
    );

    try {
      const headerButtons = Array.from(
        layoutMount.container.querySelectorAll('button.status-pill-btn'),
      ) as HTMLButtonElement[];
      expect(headerButtons).toHaveLength(2);
      expect(headerButtons[0]?.getAttribute('aria-haspopup')).toBe('dialog');
      expect(headerButtons[0]?.textContent).toContain('1 Tag');
      expect(headerButtons[1]?.getAttribute('aria-haspopup')).toBe('dialog');
      expect(headerButtons[1]?.textContent).toContain('Heute: 5/10');

      headerButtons[0]?.click();
      headerButtons[1]?.click();
      expect(openedModes).toEqual(['streak', 'today']);
    } finally {
      layoutMount.unmount();
    }

    const rankByLanguage = Object.fromEntries(
      LANGUAGES.map((lang) => [lang.id, calculateLanguageRank(lang.id, SEED_CARDS, {}, [])]),
    ) as Record<LanguageId, ReturnType<typeof calculateLanguageRank>>;
    const dueCountByLanguage: Record<LanguageId, number> = {
      javascript: 12,
      html: 5,
      css: 3,
      react: 8,
      typescript: 4,
    };

    let currentMode: StatusModalMode = 'streak';
    let updatedGoal = 10;
    let jumpedStudyLang: LanguageId | null = null;

    const modalMount = mountReactElement(
      React.createElement(StatusModalDialog, {
        mode: currentMode,
        onChangeMode: (next) => {
          currentMode = next;
        },
        onClose: () => {},
        streakStats: stats,
        dailyGoal: updatedGoal,
        onUpdateDailyGoal: async (goal) => {
          updatedGoal = goal;
        },
        dailyActivities: activities,
        dueCountByLanguage,
        rankByLanguage,
        testAttempts: [],
        preferredLanguage: 'javascript',
        onStartStudy: (lang) => {
          jumpedStudyLang = lang;
        },
        onStartCodeTest: () => {},
        onReopenChallengeInStudio: () => {},
      }),
    );

    try {
      const dialog = modalMount.container.querySelector('dialog.status-modal-dialog');
      expect(dialog).not.toBeNull();
      expect(dialog?.hasAttribute('open')).toBe(true);
      expect(dialog?.getAttribute('closedby')).toBe('any');
      expect(dialog?.textContent).toContain('Lernserie & Aktivität');
      expect(dialog?.textContent).toContain('12-Wochen-Kalender');

      // Interaktive Tagesauswahl in der Heatmap
      const dayButtons = Array.from(
        modalMount.container.querySelectorAll('button.heatmap-cell-btn'),
      ) as HTMLButtonElement[];
      expect(dayButtons).toHaveLength(84);
      ReactDOM.flushSync(() => {
        dayButtons[82]?.click(); // 2026-07-14 (10 Karten, 1 Test, Tagesziel erreicht)
      });
      const detailText =
        modalMount.container.querySelector('.heatmap-selected-detail')?.textContent ?? '';
      expect(detailText).toContain('10 Karten gelernt');
      expect(detailText).toContain('Tagesziel erreicht');

      // Tab-Wechsel zu Heute (5/10) prüfen
      const todayTab = modalMount.container.querySelector('#status-tab-today') as HTMLButtonElement;
      expect(todayTab).not.toBeNull();
      todayTab.click();
      expect(currentMode).toBe('today');
    } finally {
      modalMount.unmount();
    }

    const todayModalMount = mountReactElement(
      React.createElement(StatusModalDialog, {
        mode: 'today',
        onChangeMode: () => {},
        onClose: () => {},
        streakStats: stats,
        dailyGoal: updatedGoal,
        onUpdateDailyGoal: async (goal) => {
          updatedGoal = goal;
        },
        dailyActivities: activities,
        dueCountByLanguage,
        rankByLanguage,
        testAttempts: [],
        preferredLanguage: 'javascript',
        onStartStudy: (lang) => {
          jumpedStudyLang = lang;
        },
        onStartCodeTest: () => {},
        onReopenChallengeInStudio: () => {},
      }),
    );

    try {
      expect(todayModalMount.container.textContent).toContain('Heutiger Fortschritt');
      expect(todayModalMount.container.textContent).toContain('5 von 10 Einheiten');
      expect(todayModalMount.container.textContent).toContain('12 Karten fällig');

      // Preset-Button 15 / Tag klicken
      const presetBtn = Array.from(
        todayModalMount.container.querySelectorAll('.status-goal-presets button'),
      ).find((el) => el.textContent?.includes('15 / Tag')) as HTMLButtonElement | undefined;
      expect(presetBtn).toBeDefined();
      presetBtn?.click();
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(updatedGoal).toBe(15);

      // Direktstart-Button für JavaScript-Karten
      const studyButtons = Array.from(
        todayModalMount.container.querySelectorAll('.status-language-actions button'),
      ) as HTMLButtonElement[];
      expect(studyButtons.length).toBe(10);
      studyButtons[0]?.click();
      expect(jumpedStudyLang).toBe('javascript');
    } finally {
      todayModalMount.unmount();
    }
  });
});
