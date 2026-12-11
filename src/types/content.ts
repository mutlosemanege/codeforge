import type { CodeFiles } from './runner';

/**
 * Typdefinitionen für alle Lerninhalte von CodePfad:
 * Lernpfade, Kurse, Einheiten, Lektionen, alle 7 Aufgabentypen,
 * Brückenlektionen zwischen Sprachen, Mini-Projekte und Test-Assertions.
 */

/** Die fünf Kernsprachen von CodePfad. */
export type CourseId = 'html' | 'css' | 'typescript' | 'python' | 'sql';

/** Schwierigkeitsgrad für Lektionen oder Mini-Projekte. */
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

/**
 * Beschreibt den empfohlenen Lernpfad durch alle Kurse
 * inklusive der Brückenlektionen, die Konzepte zwischen Sprachen verknüpfen.
 */
export interface LearningPathConfig {
  id: string;
  title: string;
  description: string;
  /** Empfohlene Reihenfolge der Kurse für komplette Einsteiger. */
  courseOrder: CourseId[];
  /** IDs der Brückenlektionen, die zwischen aufeinanderfolgenden Kursen liegen. */
  bridgeLessonIds: string[];
}

/**
 * Automatische Prüfregel für Code-Aufgaben und Projekt-Schritte.
 *
 * Als „Discriminated Union“ über das Feld `kind` modelliert:
 * TypeScript weiß in jedem `switch (assertion.kind)` genau, welche Felder existieren.
 */
interface BaseAssertion {
  id: string;
  /** Kurzbeschreibung für die Checkliste in der UI (z. B. `"Überschrift <h1> vorhanden"`). */
  description: string;
  /** Hilfreicher deutscher Hinweis, falls diese Prüfung fehlschlägt. */
  failureHint?: string;
}

export interface StdoutContainsAssertion extends BaseAssertion {
  kind: 'stdout-contains';
  expected: string;
  caseInsensitive?: boolean;
}

export interface StdoutEqualsAssertion extends BaseAssertion {
  kind: 'stdout-equals';
  expected: string;
  trim?: boolean;
  caseInsensitive?: boolean;
}

export interface ExpressionEqualsAssertion extends BaseAssertion {
  kind: 'expression-equals';
  /** Ausdruck oder Funktionsaufruf, der im Runner ausgewertet wird (z. B. `"add(2, 3)"`). */
  expression: string;
  expected: unknown;
}

export interface DomExistsAssertion extends BaseAssertion {
  kind: 'dom-exists';
  selector: string;
  minCount?: number;
}

export interface DomTextContainsAssertion extends BaseAssertion {
  kind: 'dom-text-contains';
  selector: string;
  expected: string;
  caseInsensitive?: boolean;
}

export interface DomAttributeAssertion extends BaseAssertion {
  kind: 'dom-attribute';
  selector: string;
  attribute: string;
  expected: string;
}

export interface CssComputedStyleAssertion extends BaseAssertion {
  kind: 'css-computed-style';
  selector: string;
  /** CSS-Eigenschaft in kebab-case (z. B. `'background-color'` oder `'display'`). */
  property: string;
  expected: string;
}

export interface SqlRowCountAssertion extends BaseAssertion {
  kind: 'sql-row-count';
  expectedCount: number;
}

export interface SqlColumnsAssertion extends BaseAssertion {
  kind: 'sql-columns';
  expectedColumns: string[];
}

export interface SqlContainsRowAssertion extends BaseAssertion {
  kind: 'sql-contains-row';
  expectedRow: Record<string, string | number | boolean | null>;
}

export interface CodeMatchesAssertion extends BaseAssertion {
  kind: 'code-matches';
  /** Ziel-Dateiname; wenn leer, wird die primäre Editor-Datei geprüft. */
  file?: string;
  /** Regulärer Ausdruck (als String gespeichert, damit Inhalte JSON-serialisierbar bleiben). */
  pattern: string;
  flags?: string;
  /** Wenn `true`, darf das Muster NICHT vorkommen (z. B. um verbotene Abkürzungen auszuschließen). */
  negate?: boolean;
}

export interface CustomScriptAssertion extends BaseAssertion {
  kind: 'custom-script';
  /** Kleines Prüf-Skript, das im jeweiligen Sprach-Runner ausgeführt wird. */
  script: string;
}

export type TestAssertion =
  | StdoutContainsAssertion
  | StdoutEqualsAssertion
  | ExpressionEqualsAssertion
  | DomExistsAssertion
  | DomTextContainsAssertion
  | DomAttributeAssertion
  | CssComputedStyleAssertion
  | SqlRowCountAssertion
  | SqlColumnsAssertion
  | SqlContainsRowAssertion
  | CodeMatchesAssertion
  | CustomScriptAssertion;

/* -------------------------------------------------------------------------- */
/* Aufgabentypen (Discriminated Union über `type`)                             */
/* -------------------------------------------------------------------------- */

/** Gemeinsame Basisfelder jeder Aufgabe innerhalb einer Lektion. */
interface BaseTask {
  id: string;
  title: string;
  /** Klare Aufgabenstellung in einfachem Deutsch (unterstützt Markdown). */
  prompt: string;
  /** Konzept-Tag für Spaced Repetition (z. B. `'ts:arrays'`, `'py:for-loop'`, `'sql:where'`). */
  conceptTag: string;
  /** Gestufte Hilfestellungen vom sanften Anstoß bis zum konkreten Tipp. */
  hints: string[];
  /** Kurze Erklärung, die nach dem Lösen das „Warum“ festigt. */
  explanation: string;
  /** Optionale XP-Belohnung pro Aufgabe (Standardwert kommt sonst aus der Lektion). */
  xpReward?: number;
}

/** 1. Ausgabe vorhersagen: Code lesen und verstehen, bevor man ihn ausführt. */
export interface PredictOutputTask extends BaseTask {
  type: 'predict-output';
  language: CourseId;
  code: string;
  /** Optional vorgegebene Antwortmöglichkeiten; ohne `options` tippt der Lernende frei ein. */
  options?: string[];
  expectedOutput: string;
  acceptCaseInsensitive?: boolean;
}

/** Ein einzelner Code-Baustein für Parsons-Aufgaben (Zeilen sortieren). */
export interface ParsonsBlock {
  id: string;
  code: string;
  /** Erwartete Einrückungsebene (0, 1, 2, ...), wichtig vor allem für Python. */
  indentLevel?: number;
  /** Markiert absichtliche Ablenkungs-Bausteine, die nicht in die Lösung gehören. */
  isDistractor?: boolean;
}

/** 2. Parsons-Puzzle: Code-Bausteine in die richtige Reihenfolge (und Einrückung) bringen. */
export interface ParsonsTask extends BaseTask {
  type: 'parsons';
  language: CourseId;
  blocks: ParsonsBlock[];
  /** Richtige Reihenfolge der Baustein-IDs (ohne Distraktoren). */
  solutionOrder: string[];
  /** Aktiviert die Prüfung von Einrückungsebenen (Standard: `true` bei Python). */
  checkIndentation?: boolean;
}

/** 3. Debugging-Aufgabe: Einen vorhandenen Fehler im Code finden und beheben. */
export interface DebugTask extends BaseTask {
  type: 'debug';
  language: CourseId;
  starterFiles: CodeFiles;
  solutionFiles: CodeFiles;
  /** Kurze Beschreibung des beobachteten Fehlverhaltens. */
  bugDescription?: string;
  assertions: TestAssertion[];
  editableFiles?: string[];
  previewMode?: 'web' | 'console' | 'table' | 'none';
}

/** Eine einzelne Antwortoption für Multiple-Choice-Aufgaben. */
export interface MultipleChoiceOption {
  id: string;
  label: string;
  /** Spezifisches Feedback, warum genau diese Option richtig oder falsch ist. */
  feedback?: string;
}

/** 4. Verständnisfrage mit einer oder mehreren richtigen Antwortmöglichkeiten. */
export interface MultipleChoiceTask extends BaseTask {
  type: 'multiple-choice';
  codeSnippet?: {
    language: CourseId;
    code: string;
  };
  options: MultipleChoiceOption[];
  correctOptionIds: string[];
  allowMultiple?: boolean;
}

/** Eine auszufüllende Lücke innerhalb einer Fill-Blank-Aufgabe. */
export interface FillBlankSlot {
  /** Entspricht dem Platzhalter `{{id}}` im `codeTemplate`. */
  id: string;
  /** Alle als korrekt akzeptierten Antworten (z. B. `['===', '==']`). */
  acceptedAnswers: string[];
  placeholder?: string;
  caseSensitive?: boolean;
}

/** 5. Lückentext im Code: Schlüsselwörter, Operatoren oder Syntax gezielt ergänzen. */
export interface FillBlankTask extends BaseTask {
  type: 'fill-blank';
  language: CourseId;
  /** Code-Vorlage mit Platzhaltern der Form `{{blankId}}`. */
  codeTemplate: string;
  blanks: FillBlankSlot[];
}

/** 6. Freies Programmieren: Eine neue Lösung im Editor schreiben. */
export interface CodeWriteTask extends BaseTask {
  type: 'code-write';
  language: CourseId;
  starterFiles: CodeFiles;
  solutionFiles: CodeFiles;
  assertions: TestAssertion[];
  editableFiles?: string[];
  previewMode?: 'web' | 'console' | 'table' | 'none';
}

/** 7. Bestehenden Code erweitern: Auf fertiger Basis ein neues Feature hinzufügen. */
export interface CodeExtendTask extends BaseTask {
  type: 'code-extend';
  language: CourseId;
  starterFiles: CodeFiles;
  solutionFiles: CodeFiles;
  /** Optionaler Fokusbereich im Editor, auf den sich die Erweiterung bezieht. */
  focusRegion?: {
    file: string;
    startLine: number;
    endLine: number;
  };
  assertions: TestAssertion[];
  editableFiles?: string[];
  previewMode?: 'web' | 'console' | 'table' | 'none';
}

/** Alle sieben unterstützten Aufgabentypen als gemeinsame Union. */
export type Task =
  | PredictOutputTask
  | ParsonsTask
  | DebugTask
  | MultipleChoiceTask
  | FillBlankTask
  | CodeWriteTask
  | CodeExtendTask;

/** Hilfstyp für das Diskriminator-Feld `type` einer Aufgabe. */
export type TaskType = Task['type'];

/* -------------------------------------------------------------------------- */
/* Kurs-, Einheiten-, Lektions-, Brücken- und Projekt-Strukturen              */
/* -------------------------------------------------------------------------- */

/** Ein erklärender Inhaltsblock vor den Übungen einer Lektion. */
export interface LessonSection {
  id: string;
  heading: string;
  /** Erklärender Text in einfachem Deutsch (Markdown). */
  bodyMarkdown: string;
  /** Optionales kurzes Codebeispiel direkt zur Erklärung. */
  codeExample?: {
    language: CourseId;
    code: string;
    caption?: string;
  };
  /** Optionaler Merkkasten („Merke“, „Achtung“ oder „Tipp“). */
  callout?: {
    tone: 'tip' | 'note' | 'warning';
    text: string;
  };
}

/** Eine kompakte Lektion (typisch 5–15 Minuten) mit Erklärung und interaktiven Aufgaben. */
export interface Lesson {
  id: string;
  unitId: string;
  courseId: CourseId;
  /** Reihenfolge innerhalb der Einheit (1-basiert). */
  order: number;
  title: string;
  subtitle?: string;
  estimatedMinutes: number;
  conceptTags: string[];
  xpReward: number;
  /** Strukturierte Lernabschnitte, die das neue Konzept Schritt für Schritt einführen. */
  sections: LessonSection[];
  /** Interaktive Aufgaben in aufsteigender Schwierigkeit (z. B. Lesen -> Sortieren -> Schreiben). */
  tasks: Task[];
  /** Kurze Zusammenfassung der wichtigsten Punkte am Ende der Lektion. */
  summary?: string;
}

/** Eine thematische Einheit (Modul) innerhalb eines Kurses. */
export interface Unit {
  id: string;
  courseId: CourseId;
  order: number;
  title: string;
  description: string;
  conceptTags: string[];
  lessons: Lesson[];
  /** Optionales Abschluss-Mini-Projekt dieser Einheit. */
  miniProjectId?: string;
}

/** Vergleichsbeispiel zweier Programmiersprachen innerhalb einer Brückenlektion. */
export interface LanguageComparisonExample {
  id: string;
  label: string;
  fromCode: string;
  toCode: string;
  explanation: string;
}

/**
 * Brückenlektion zwischen zwei Sprachen (z. B. TypeScript -> Python oder Python -> SQL).
 * Nutzt bereits bekanntes Wissen, um den Umstieg auf die nächste Sprache zu beschleunigen.
 */
export interface BridgeLesson {
  id: string;
  fromCourse: CourseId;
  toCourse: CourseId;
  title: string;
  description: string;
  estimatedMinutes: number;
  conceptTags: string[];
  comparisonExamples: LanguageComparisonExample[];
  tasks: Task[];
  xpReward: number;
}

/** Ein einzelner Meilenstein innerhalb eines geführten Mini-Projekts. */
export interface ProjectStep {
  id: string;
  order: number;
  title: string;
  instruction: string;
  hints: string[];
  assertions: TestAssertion[];
  conceptTag?: string;
}

/**
 * Ein praxisnahes Mini-Projekt mit mehreren Dateien und aufeinander aufbauenden Schritten.
 * Die Musterlösung wird erst nach einigen eigenen Versuchen freigeschaltet.
 */
export interface MiniProject {
  id: string;
  courseId: CourseId;
  unitId?: string;
  title: string;
  description: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  conceptTags: string[];
  starterFiles: CodeFiles;
  solutionFiles: CodeFiles;
  steps: ProjectStep[];
  xpReward: number;
  /** Anzahl der Test-Versuche, nach denen die Musterlösung freigeschaltet werden darf (Standard: 3). */
  solutionUnlockAfterAttempts?: number;
}

/** Vollständiges Manifest eines Kurses inklusive aller Einheiten und Mini-Projekte. */
export interface CourseManifest {
  id: CourseId;
  title: string;
  shortTitle: string;
  description: string;
  /** Akzentfarbe als CSS-Farbwert für Karten und Kurs-Badges. */
  accentColor: string;
  /** Name eines Icons aus `lucide-react` (z. B. `'FileCode'`, `'Palette'`, `'Database'`). */
  icon: string;
  estimatedHours: number;
  prerequisites: CourseId[];
  units: Unit[];
  miniProjects: MiniProject[];
}
