import initSqlJs, { type Database, type SqlJsStatic, type SqlValue } from 'sql.js';
import { translateSqlError } from '@/engine/errorTranslator/sql';
import type { TestAssertion } from '@/types/content';
import type {
  ConsoleEntry,
  RunResult,
  SqlTableResult,
  TestResult,
} from '@/types/runner';

/**
 * Lokaler SQLite-Runner auf Basis von `sql.js` (WebAssembly, 100 % lokal, 0 % CDN).
 *
 * Im Browser wird `sql-wasm.wasm` über `/sqljs/sql-wasm.wasm` geladen (ausgeliefert
 * durch unser Vite-Plugin aus `node_modules/sql.js/dist/sql-wasm.wasm` bzw. `dist/sqljs/`).
 * In Vitest/Node wird dieselbe lokale `.wasm`-Datei direkt aus `node_modules/` gelesen.
 */

export const SQL_WASM_BROWSER_URL = '/sqljs/sql-wasm.wasm';

/** Eine einzelne Spaltendefinition aus `PRAGMA table_info(...)`. */
export interface SqlSchemaColumn {
  name: string;
  type: string;
  notNull: boolean;
  primaryKey: boolean;
  defaultValue: string | null;
}

/** Metadaten einer Tabelle in der aktuellen SQLite-Datenbank. */
export interface SqlSchemaTable {
  name: string;
  rowCount: number;
  columns: SqlSchemaColumn[];
}

/** Gekapselter Zugriff auf eine geöffnete In-Memory-SQLite-Datenbank. */
export interface SqlDatabaseHandle {
  /** Interne `sql.js`-Instanz (nur für Runner-Interna gedacht). */
  readonly raw: Database;
  /** Gibt `true` zurück, sobald `closeSqlDatabase()` aufgerufen wurde. */
  readonly isClosed: () => boolean;
  /** Schließt die Datenbank und gibt den WASM-Speicher frei. */
  close: () => void;
}

let sqlJsPromise: Promise<SqlJsStatic> | null = null;

/** Erkennt zuverlässig eine Node-/Vitest-Umgebung (inkl. jsdom). */
function isNodeRuntime(): boolean {
  return (
    typeof process !== 'undefined' &&
    typeof process.versions === 'object' &&
    typeof process.versions.node === 'string'
  );
}

/** Initialisiert `sql.js` genau einmal und teilt die geladene WASM-Engine. */
async function loadSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = (async () => {
      const factory =
        typeof initSqlJs === 'function'
          ? initSqlJs
          : (initSqlJs as unknown as { default: typeof initSqlJs }).default;

      if (isNodeRuntime()) {
        // Dynamischer Import über Variablennamen, damit Vite im Browser-Build
        // `node:fs` und `node:path` nicht statisch mitbündelt.
        const fsModuleName = 'node:fs';
        const pathModuleName = 'node:path';
        const fsMod = (await import(/* @vite-ignore */ fsModuleName)) as typeof import('node:fs');
        const pathMod = (await import(/* @vite-ignore */ pathModuleName)) as typeof import('node:path');
        const wasmPath = pathMod.resolve(
          process.cwd(),
          'node_modules/sql.js/dist/sql-wasm.wasm',
        );
        const wasmBuffer = fsMod.readFileSync(wasmPath);
        const wasmBinary = wasmBuffer.buffer.slice(
          wasmBuffer.byteOffset,
          wasmBuffer.byteOffset + wasmBuffer.byteLength,
        );
        return factory({ wasmBinary });
      }

      return factory({
        locateFile: () => SQL_WASM_BROWSER_URL,
      });
    })().catch((error: unknown) => {
      // Cache zurücksetzen, damit ein späterer Versuch sauber neu starten kann.
      sqlJsPromise = null;
      throw error;
    });
  }

  return sqlJsPromise;
}

/**
 * Erzeugt eine neue, isolierte In-Memory-SQLite-Datenbank und führt optional
 * ein Seed-Skript (z. B. `bibliothek.sql` oder `shop.sql`) aus.
 */
export async function createSqlDatabase(seedSql = ''): Promise<SqlDatabaseHandle> {
  const SQL = await loadSqlJs();
  const db = new SQL.Database();
  let closed = false;

  try {
    if (seedSql.trim().length > 0) {
      db.run(seedSql);
    }
  } catch (error) {
    db.close();
    closed = true;
    throw error;
  }

  return {
    raw: db,
    isClosed: () => closed,
    close: () => {
      if (!closed) {
        db.close();
        closed = true;
      }
    },
  };
}

/** Schließt eine geöffnete SQLite-Datenbank idempotent und gibt Speicher frei. */
export function closeSqlDatabase(db: SqlDatabaseHandle | null | undefined): void {
  if (!db) {
    return;
  }
  db.close();
}

/** Schützt einen SQLite-Bezeichner sicher durch doppelte Anführungszeichen. */
function quoteIdentifier(identifier: string): string {
  return `"${identifier.replace(/"/g, '""')}"`;
}

/** Normalisiert einzelne Zellenwerte aus `sql.js` in unser `SqlTableResult`-Format. */
function normalizeSqlCell(value: SqlValue): string | number | boolean | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (value instanceof Uint8Array) {
    return `<BLOB ${value.byteLength} Bytes>`;
  }
  return value;
}

/**
 * Liest alle Benutzertabellen, Spaltentypen und Zeilenanzahlen der Datenbank aus.
 * Ideal für die „Tabellen & Schema“-Ansicht neben dem SQL-Editor.
 */
export function getSqlSchema(db: SqlDatabaseHandle): SqlSchemaTable[] {
  if (db.isClosed()) {
    return [];
  }

  const tablesQuery = db.raw.exec(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name ASC;",
  );

  const tableNames =
    tablesQuery[0]?.values
      .map((row) => row[0])
      .filter((name): name is string => typeof name === 'string') ?? [];

  return tableNames.map((tableName) => {
    const quoted = quoteIdentifier(tableName);
    const pragmaResult = db.raw.exec(`PRAGMA table_info(${quoted});`);
    const columns: SqlSchemaColumn[] =
      pragmaResult[0]?.values.map((row) => ({
        name: String(row[1] ?? ''),
        type: String(row[2] ?? 'TEXT').toUpperCase() || 'TEXT',
        notNull: Number(row[3] ?? 0) === 1,
        defaultValue: row[4] === null || row[4] === undefined ? null : String(row[4]),
        primaryKey: Number(row[5] ?? 0) > 0,
      })) ?? [];

    const countResult = db.raw.exec(`SELECT COUNT(*) FROM ${quoted};`);
    const rowCount = Number(countResult[0]?.values[0]?.[0] ?? 0);

    return {
      name: tableName,
      rowCount,
      columns,
    };
  });
}

function valuesMatch(
  actual: string | number | boolean | null,
  expected: string | number | boolean | null,
): boolean {
  if (actual === expected) {
    return true;
  }
  if (typeof actual === 'number' && typeof expected === 'number') {
    return Math.abs(actual - expected) < 1e-9;
  }
  return false;
}

function evaluateSqlAssertion(
  assertion: TestAssertion,
  sql: string,
  tables: SqlTableResult[],
): TestResult {
  // Wenn mehrere Statements ausgeführt wurden, prüfen wir die letzte Ergebnistabelle.
  const primaryTable = tables.length > 0 ? tables[tables.length - 1] : null;

  if (assertion.kind === 'sql-row-count') {
    const actualCount = primaryTable ? primaryTable.rows.length : 0;
    const passed = primaryTable !== null && actualCount === assertion.expectedCount;
    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed,
      expected: `${assertion.expectedCount} ${assertion.expectedCount === 1 ? 'Zeile' : 'Zeilen'}`,
      actual: primaryTable
        ? `${actualCount} ${actualCount === 1 ? 'Zeile' : 'Zeilen'}`
        : 'Keine Ergebnistabelle',
      ...(!passed && assertion.failureHint ? { hint: assertion.failureHint } : {}),
    };
  }

  if (assertion.kind === 'sql-columns') {
    const actualColumns = primaryTable?.columns ?? [];
    const expectedNorm = assertion.expectedColumns.map((col) => col.toLowerCase());
    const actualNorm = actualColumns.map((col) => col.toLowerCase());
    const passed =
      primaryTable !== null &&
      expectedNorm.length === actualNorm.length &&
      expectedNorm.every((col, index) => col === actualNorm[index]);

    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed,
      expected: assertion.expectedColumns.join(', '),
      actual: actualColumns.length > 0 ? actualColumns.join(', ') : '(keine Spalten)',
      ...(!passed && assertion.failureHint ? { hint: assertion.failureHint } : {}),
    };
  }

  if (assertion.kind === 'sql-contains-row') {
    if (!primaryTable) {
      return {
        assertionId: assertion.id,
        description: assertion.description,
        passed: false,
        expected: JSON.stringify(assertion.expectedRow),
        actual: 'Keine Ergebnistabelle',
        ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
      };
    }

    const colIndexByLower = new Map<string, number>();
    primaryTable.columns.forEach((col, index) => {
      colIndexByLower.set(col.toLowerCase(), index);
    });

    const expectedEntries = Object.entries(assertion.expectedRow);
    const hasMatch = primaryTable.rows.some((row) =>
      expectedEntries.every(([colName, expectedVal]) => {
        const colIdx = colIndexByLower.get(colName.toLowerCase());
        if (colIdx === undefined) {
          return false;
        }
        return valuesMatch(row[colIdx] ?? null, expectedVal);
      }),
    );

    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed: hasMatch,
      expected: JSON.stringify(assertion.expectedRow),
      actual: hasMatch ? 'Gefunden' : `${primaryTable.rows.length} Zeilen ohne Treffer`,
      ...(!hasMatch && assertion.failureHint ? { hint: assertion.failureHint } : {}),
    };
  }

  if (assertion.kind === 'code-matches') {
    const regex = new RegExp(assertion.pattern, assertion.flags ?? 'i');
    const matched = regex.test(sql);
    const passed = assertion.negate ? !matched : matched;
    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed,
      ...(!passed && assertion.failureHint ? { hint: assertion.failureHint } : {}),
    };
  }

  return {
    assertionId: assertion.id,
    description: assertion.description,
    passed: false,
    message: `Prüftyp „${assertion.kind}“ wird vom SQL-Runner nicht unterstützt.`,
    ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
  };
}

/**
 * Führt eine oder mehrere SQL-Anweisungen gegen `db` aus und liefert
 * Ergebnistabellen, übersetzte SQLite-Diagnosen und optionale Test-Ergebnisse zurück.
 */
export function runSqlQuery(
  db: SqlDatabaseHandle,
  sql: string,
  assertions: TestAssertion[] = [],
): RunResult {
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const elapsedMs = () =>
    Math.max(
      0,
      Math.round(
        (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt,
      ),
    );

  if (db.isClosed()) {
    const diag = translateSqlError(new Error('Datenbank ist bereits geschlossen.'));
    return {
      status: 'error',
      language: 'sql',
      durationMs: elapsedMs(),
      console: [
        {
          id: `sql-closed-${Date.now()}`,
          level: 'error',
          text: 'Die lokale SQLite-Datenbank wurde bereits geschlossen. Bitte setze sie zurück.',
          timestamp: Date.now(),
        },
      ],
      diagnostics: [diag],
      testResults: assertions.map((a) => ({
        assertionId: a.id,
        description: a.description,
        passed: false,
        message: 'Datenbank geschlossen',
        ...(a.failureHint ? { hint: a.failureHint } : {}),
      })),
      allTestsPassed: false,
      sqlTables: [],
    };
  }

  const trimmed = sql.trim();
  if (trimmed.length === 0) {
    const testResults = assertions.map((assertion) =>
      evaluateSqlAssertion(assertion, sql, []),
    );
    return {
      status: 'success',
      language: 'sql',
      durationMs: elapsedMs(),
      console: [
        {
          id: `sql-empty-${Date.now()}`,
          level: 'info',
          text: 'Keine SQL-Anweisung eingegeben.',
          timestamp: Date.now(),
        },
      ],
      diagnostics: [],
      testResults,
      allTestsPassed: testResults.every((item) => item.passed),
      sqlTables: [],
    };
  }

  try {
    const execResults = db.raw.exec(trimmed);
    const sqlTables: SqlTableResult[] = execResults.map((result) => ({
      columns: [...result.columns],
      rows: result.values.map((row) => row.map(normalizeSqlCell)),
    }));

    const consoleEntries: ConsoleEntry[] = [];
    if (sqlTables.length === 0) {
      const modified = db.raw.getRowsModified();
      const statusMessage =
        modified > 0
          ? `Anweisung ausgeführt (${modified} ${modified === 1 ? 'Zeile' : 'Zeilen'} geändert).`
          : 'Anweisung erfolgreich ausgeführt (keine Ergebniszeilen).';
      consoleEntries.push({
        id: `sql-dml-${Date.now()}`,
        level: 'info',
        text: statusMessage,
        timestamp: Date.now(),
      });
    }

    const testResults = assertions.map((assertion) =>
      evaluateSqlAssertion(assertion, sql, sqlTables),
    );
    const allTestsPassed = testResults.every((item) => item.passed);

    return {
      status: 'success',
      language: 'sql',
      durationMs: elapsedMs(),
      console: consoleEntries,
      diagnostics: [],
      testResults,
      allTestsPassed,
      sqlTables,
    };
  } catch (error) {
    const diagnostic = translateSqlError(error, 'query.sql');
    return {
      status: 'error',
      language: 'sql',
      durationMs: elapsedMs(),
      console: [
        {
          id: `sql-err-${Date.now()}`,
          level: 'error',
          text: diagnostic.germanExplanation,
          timestamp: Date.now(),
        },
      ],
      diagnostics: [diagnostic],
      testResults: assertions.map((assertion) => ({
        assertionId: assertion.id,
        description: assertion.description,
        passed: false,
        message: diagnostic.germanExplanation,
        ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
      })),
      allTestsPassed: false,
      sqlTables: [],
    };
  }
}
