/**
 * Zentrale Domänentypen und Spezifikationen für CodeForge.
 */

export type LanguageId = 'javascript' | 'html' | 'css' | 'react' | 'typescript';

export type MasteryLevel =
  | 'aspirant'
  | 'apprentice'
  | 'adept'
  | 'specialist'
  | 'master'
  | 'grandmaster';

export type Rating = 'again' | 'hard' | 'good' | 'easy';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

export interface MasteryLevelDefinition {
  readonly id: MasteryLevel;
  readonly label: string;
  readonly rank: 1 | 2 | 3 | 4 | 5 | 6;
  readonly shortDesc: string;
  readonly minMasteredCards: number;
  readonly minPassedTests: number;
}

export const MASTERY_LEVELS: readonly MasteryLevelDefinition[] = [
  {
    id: 'aspirant',
    label: 'Aspirant',
    rank: 1,
    shortDesc: 'Erste Schritte mit den Grundlagen der Sprache.',
    minMasteredCards: 0,
    minPassedTests: 0,
  },
  {
    id: 'apprentice',
    label: 'Apprentice',
    rank: 2,
    shortDesc: 'Kernkonzepte sicher erkannt und erste Tests bestanden.',
    minMasteredCards: 3,
    minPassedTests: 1,
  },
  {
    id: 'adept',
    label: 'Adept',
    rank: 3,
    shortDesc: 'Wendet Syntax und Muster zuverlässig in Aufgaben an.',
    minMasteredCards: 6,
    minPassedTests: 3,
  },
  {
    id: 'specialist',
    label: 'Specialist',
    rank: 4,
    shortDesc: 'Beherrscht Grenzfälle, Semantik und Fehlerdiagnose.',
    minMasteredCards: 10,
    minPassedTests: 5,
  },
  {
    id: 'master',
    label: 'Master',
    rank: 5,
    shortDesc: 'Hohe Routine in Theorie und Praxis der gesamten Disziplin.',
    minMasteredCards: 14,
    minPassedTests: 8,
  },
  {
    id: 'grandmaster',
    label: 'Grandmaster',
    rank: 6,
    shortDesc: 'Umfassende Meisterschaft über Karten und Code-Challenges.',
    minMasteredCards: 18,
    minPassedTests: 10,
  },
] as const;

export interface LanguageDefinition {
  readonly id: LanguageId;
  readonly label: string;
  readonly shortLabel: string;
  readonly accentColor: string;
  readonly docName: string;
  readonly docUrl: string;
}

export const LANGUAGES: readonly LanguageDefinition[] = [
  {
    id: 'javascript',
    label: 'JavaScript',
    shortLabel: 'JS',
    accentColor: '#eab308',
    docName: 'MDN JavaScript',
    docUrl: 'https://developer.mozilla.org/de/docs/Web/JavaScript',
  },
  {
    id: 'html',
    label: 'HTML5',
    shortLabel: 'HTML',
    accentColor: '#f97316',
    docName: 'MDN HTML',
    docUrl: 'https://developer.mozilla.org/de/docs/Web/HTML',
  },
  {
    id: 'css',
    label: 'CSS3',
    shortLabel: 'CSS',
    accentColor: '#3b82f6',
    docName: 'MDN CSS',
    docUrl: 'https://developer.mozilla.org/de/docs/Web/CSS',
  },
  {
    id: 'react',
    label: 'React 19',
    shortLabel: 'React',
    accentColor: '#06b6d4',
    docName: 'React-Dokumentation',
    docUrl: 'https://react.dev/reference/react',
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    shortLabel: 'TS',
    accentColor: '#6366f1',
    docName: 'TypeScript-Handbuch',
    docUrl: 'https://www.typescriptlang.org/docs/',
  },
] as const;

export interface Flashcard {
  id: string;
  language: LanguageId;
  topic: string;
  title: string;
  prompt: string;
  /** „So liest du es auf Deutsch“ – lautsprachliche/sinngemäße Lesehilfe für Code-Syntax */
  readAloud: string;
  whyItMatters: string;
  syntax: string;
  answer: string;
  codeExample: string;
  pitfalls: string[];
  tags: string[];
  difficulty: 1 | 2 | 3;
  level: MasteryLevel;
  docUrl: string;
  specVersion: string;
  verified: true;
  relatedChallengeId?: string;
  isCustom: boolean;
  user_id: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
}

export interface CardProgress {
  id: string;
  cardId: string;
  language: LanguageId;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueDate: string;
  lastReviewedAt: string | null;
  lapses: number;
  lastRating: Rating | null;
  user_id: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
}

/**
 * Einheitlicher `testScript`-Vertrag für die Code-Sandbox (`CodeChallenge.testScript`):
 *
 * Alle `testScript`-Skripte laufen als asynchroner Test-Body im jeweiligen Sandbox-Kontext
 * und melden jeden Einzeltest über `test(id, name, async () => { ... })`.
 *
 * 1. JavaScript (`language === 'javascript'`) & TypeScript (`language === 'typescript'`):
 *    - Der User-Code wird im Sandbox-Scope ausgeführt (Top-Level-`export`-Schlüsselwörter werden
 *      vorher automatisch in lokale Deklarationen umgewandelt; TS wird vorab mit TypeScript
 *      typgeprüft und mit Sucrase/TS nach JS transpiliert).
 *    - Verfügbare Test-Helfer im `testScript`:
 *      - `test(id: string, name: string, fn: () => void | Promise<void>)`
 *      - `assertEqual(actual, expected, msg?)`
 *      - `assertDeepEqual(actual, expected, msg?)`
 *      - `assertTrue(cond, msg?)`
 *      - `assertThrows(fn, msg?)`
 *
 * 2. HTML (`language === 'html'`):
 *    - Das User-HTML wird in `<div id="sandbox-root">` gerendert.
 *    - Verfügbare Bindings im `testScript`:
 *      - `root`: `document.getElementById('sandbox-root')` (das Container-Element)
 *      - `test`, `assertEqual`, `assertDeepEqual`, `assertTrue`
 *
 * 3. CSS (`language === 'css'`):
 *    - `challenge.htmlFixture` wird in `<div id="sandbox-root">` gerendert, das User-CSS
 *      wird in `<style id="user-style">` injiziert.
 *    - Verfügbare Bindings im `testScript`:
 *      - `root`: `document.getElementById('sandbox-root')`
 *      - `getComputedStyle(el)`: berechnete Styles im Sandbox-Dokument
 *      - `getBoundingClientRect(el)`: Layout-Box (`el.getBoundingClientRect()`)
 *      - `test`, `assertEqual`, `assertTrue`
 *
 * 4. React (`language === 'react'`):
 *    - Der User exportiert (`export default ...` / `export function ...`) oder definiert eine
 *      React-Komponente. Hooks (`useState`, `useEffect`, `useMemo`, `useRef`, `useCallback`, ...)
 *      sowie `React` stehen global/als Shim zur Verfügung.
 *    - Die Sandbox mountet die Komponente in `#sandbox-root` und wartet auf den initialen Render (`flush()`).
 *    - Verfügbare Bindings im `testScript`:
 *      - `root`: `document.getElementById('sandbox-root')`
 *      - `fireEvent.click(el)`
 *      - `fireEvent.input(el, value)`
 *      - `waitFrame()`: wartet auf den nächsten Render-/Animation-Frame
 *      - `test`, `assertEqual`, `assertTrue`
 */
export interface CodeChallenge {
  id: string;
  language: LanguageId;
  title: string;
  description: string;
  instructions: string[];
  starterCode: string;
  solutionCode: string;
  hints: string[];
  difficulty: 1 | 2 | 3;
  level: MasteryLevel;
  topic: string;
  htmlFixture?: string;
  testScript: string;
  typeCheckSnippets?: {
    valid?: string[];
    invalid?: string[];
  };
  relatedCardIds?: string[];
  docUrl: string;
  specVersion: string;
  verified: true;
}

export interface TestCaseResult {
  id: string;
  name: string;
  passed: boolean;
  message?: string;
  expected?: string;
  actual?: string;
  durationMs?: number;
}

export interface SandboxExecutionResult {
  passed: boolean;
  results: TestCaseResult[];
  compileErrors: string[];
  runtimeError: string | null;
  logs: string[];
  durationMs: number;
  germanSummary?: string;
}

export interface TestAttempt {
  id: string;
  challengeId: string;
  challengeTitle: string;
  language: LanguageId;
  level: MasteryLevel;
  passed: boolean;
  passedCount: number;
  totalCount: number;
  submittedCode: string;
  results: TestCaseResult[];
  compileErrors: string[];
  runtimeError: string | null;
  durationMs: number;
  attemptedAt: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
}

export interface DailyActivity {
  id: string;
  dateKey: string;
  cardsReviewed: number;
  cardsAgain: number;
  testsAttempted: number;
  testsPassed: number;
  pathTasksSolved?: number;
  studyMinutes: number;
  user_id: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
}

export interface UserSettings {
  id: string;
  colorScheme: ColorSchemePreference;
  dailyGoal: number;
  preferredLanguage: LanguageId;
  showReadAloud: boolean;
  showHintsAutomatically: boolean;
  user_id: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
}

export interface AppBackupPayload {
  version: 1;
  exportedAt: string;
  customCards: Flashcard[];
  editedSeedCards: Record<string, Flashcard>;
  deletedSeedCardIds: string[];
  progress: Record<string, CardProgress>;
  testAttempts: TestAttempt[];
  dailyActivity: Record<string, DailyActivity>;
  settings: UserSettings;
}
