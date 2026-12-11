/**
 * Typdefinitionen für die lokalen Code-Runner (HTML/CSS/Web, TypeScript, Python, SQL).
 *
 * Ein Runner nimmt virtuelle Projektdateien entgegen, führt sie sicher im Browser aus
 * (z. B. in einer Sandboxed-Iframe oder einem Web Worker) und liefert ein standardisiertes
 * `RunResult` zurück.
 */

/**
 * Alle Sprachen bzw. Laufzeit-Modi, die ein Runner ausführen kann.
 * `'web'` kombiniert HTML, CSS und optionales JavaScript/TypeScript in einer Vorschau.
 */
export type RunnerLanguage = 'html' | 'css' | 'typescript' | 'python' | 'sql' | 'web';

/**
 * Virtuelle Dateien eines Lern-Projekts oder einer Aufgabe.
 * Schlüssel ist der Dateiname (z. B. `'index.html'`, `'styles.css'`, `'main.py'`),
 * Wert ist der zugehörige Quelltext.
 */
export type CodeFiles = Record<string, string>;

/** Schweregrad bzw. Kanal einer Konsolenausgabe. */
export type ConsoleLevel = 'log' | 'info' | 'warn' | 'error' | 'stdin' | 'stdout' | 'system';

/** Eine einzelne Zeile oder Nachricht in der integrierten Konsole. */
export interface ConsoleEntry {
  /** Eindeutige ID für stabile Listen-Keys in React. */
  id: string;
  level: ConsoleLevel;
  text: string;
  /** Zeitstempel in Millisekunden (Unix-Epoch, z. B. `Date.now()`). */
  timestamp: number;
}

/** Schweregrad einer Fehlermeldung oder Warnung im Editor. */
export type DiagnosticSeverity = 'error' | 'warning' | 'info';

/**
 * Eine strukturierte Diagnose-Meldung aus Compiler, Parser oder Laufzeit.
 *
 * Didaktisches Kernprinzip von CodePfad:
 * Wir zeigen nicht nur die kryptische Original-Fehlermeldung, sondern immer auch
 * eine verständliche deutsche Erklärung und (wenn möglich) einen konkreten Tipp.
 */
export interface DiagnosticItem {
  severity: DiagnosticSeverity;
  /** Betroffene virtuelle Datei, falls bekannt (z. B. `'main.ts'`). */
  file?: string;
  /** 1-basierte Zeilennummer für Markierungen im Monaco-Editor. */
  line?: number;
  /** 1-basierte Spaltennummer für Markierungen im Monaco-Editor. */
  column?: number;
  /** Optionaler Fehlercode (z. B. `2322` bei TypeScript oder `'SyntaxError'` bei Python). */
  code?: string | number;
  /** Unveränderte Originalmeldung der Engine (hilft beim schrittweisen Lesen echter Fehler). */
  originalMessage: string;
  /** Anfängerfreundliche deutsche Erklärung, was das Problem bedeutet. */
  germanExplanation: string;
  /** Konkreter Hinweis, wie man den Fehler beheben kann. */
  hint?: string;
}

/** Ergebnis einer einzelnen Test-Prüfung (`TestAssertion`) nach dem Ausführen. */
export interface TestResult {
  /** Verweist auf `TestAssertion.id`. */
  assertionId: string;
  /** Verständliche Beschreibung, was geprüft wurde (z. B. `"Gibt 'Hallo Welt' aus"`). */
  description: string;
  passed: boolean;
  /** Erwarteter Wert in lesbarer Textform (für Vorher/Nachher-Vergleiche bei Fehlern). */
  expected?: string;
  /** Tatsächlich ermittelter Wert in lesbarer Textform. */
  actual?: string;
  /** Zusätzliche Detailmeldung zum Testergebnis. */
  message?: string;
  /** Didaktischer Tipp, falls der Test fehlgeschlagen ist. */
  hint?: string;
}

/** Tabellarisches Ergebnis einer SQL-Abfrage (z. B. `SELECT ...`). */
export interface SqlTableResult {
  columns: string[];
  rows: (string | number | boolean | null)[][];
}

/** Aktueller Ausführungszustand eines Runners. */
export type RunStatus = 'idle' | 'running' | 'success' | 'error' | 'timeout';

/**
 * Einheitliches Gesamtergebnis eines Code-Durchlaufs.
 * Unabhängig davon, ob HTML, TypeScript, Python oder SQL lief, wertet die UI
 * immer genau diese Struktur aus.
 */
export interface RunResult {
  status: RunStatus;
  language: RunnerLanguage;
  /** Ausführungsdauer in Millisekunden. */
  durationMs: number;
  /** Gesammelte Konsolenausgaben in zeitlicher Reihenfolge. */
  console: ConsoleEntry[];
  /** Übersetzte Compiler- und Laufzeitdiagnosen. */
  diagnostics: DiagnosticItem[];
  /** Ergebnisse aller automatisierten Lern-Tests. */
  testResults: TestResult[];
  /** `true`, wenn alle vorhandenen Tests bestanden wurden (und kein Laufzeitfehler auftrat). */
  allTestsPassed: boolean;
  /** Fertiges HTML-Dokument für die sichere Web-Vorschau (nur bei HTML/CSS/Web). */
  previewHtml?: string;
  /** Ergebnistabellen bei SQL-Abfragen (eine Abfrage kann mehrere Resultsets liefern). */
  sqlTables?: SqlTableResult[];
}
