import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  closeSqlDatabase,
  createSqlDatabase,
  getSqlSchema,
  runSqlQuery,
} from '@/runners/sql/sqlRunner';
import type { TestAssertion } from '@/types/content';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const databasesDir = path.resolve(currentDir, '../../../public/content/databases');

describe('Lokaler SQLite-Runner (sqlRunner.ts)', () => {
  it('lädt bibliothek.sql, liest Schema aus und führt SELECT + JOIN sauber aus', async () => {
    const seedSql = fs.readFileSync(path.join(databasesDir, 'bibliothek.sql'), 'utf8');
    const db = await createSqlDatabase(seedSql);

    try {
      const schema = getSqlSchema(db);
      expect(schema.map((t) => t.name)).toEqual([
        'ausleihen',
        'autoren',
        'buecher',
        'mitglieder',
      ]);

      const buecherTable = schema.find((t) => t.name === 'buecher');
      expect(buecherTable?.rowCount).toBe(10);
      expect(buecherTable?.columns.map((c) => c.name)).toContain('titel');

      const result = runSqlQuery(
        db,
        `SELECT b.titel, a.name AS autor
         FROM buecher b
         JOIN autoren a ON b.autor_id = a.id
         WHERE b.genre = 'Fantasy'
         ORDER BY b.erscheinungsjahr ASC;`,
      );

      expect(result.status).toBe('success');
      expect(result.diagnostics).toEqual([]);
      expect(result.sqlTables).toHaveLength(1);
      expect(result.sqlTables?.[0]?.columns).toEqual(['titel', 'autor']);
      expect(result.sqlTables?.[0]?.rows).toHaveLength(4);
      expect(result.sqlTables?.[0]?.rows[0]).toEqual(['Erdsee', 'Ursula K. Le Guin']);
    } finally {
      closeSqlDatabase(db);
    }
  });

  it('lädt shop.sql und unterstützt mehrere Statements sowie DML (INSERT/UPDATE)', async () => {
    const seedSql = fs.readFileSync(path.join(databasesDir, 'shop.sql'), 'utf8');
    const db = await createSqlDatabase(seedSql);

    try {
      const schema = getSqlSchema(db);
      expect(schema.map((t) => t.name)).toEqual([
        'bestellpositionen',
        'bestellungen',
        'kategorien',
        'kunden',
        'produkte',
      ]);

      // Mehrere SELECT-Statements in einem Durchlauf
      const multi = runSqlQuery(
        db,
        'SELECT COUNT(*) AS anzahl FROM kunden; SELECT name FROM kategorien ORDER BY id LIMIT 2;',
      );
      expect(multi.status).toBe('success');
      expect(multi.sqlTables).toHaveLength(2);
      expect(multi.sqlTables?.[0]?.rows[0]?.[0]).toBe(6);
      expect(multi.sqlTables?.[1]?.rows).toEqual([['Tastaturen'], ['Audio']]);

      // DML ohne Ergebnistabelle liefert eine verständliche Statusmeldung
      const dml = runSqlQuery(
        db,
        "INSERT INTO kategorien (id, name, beschreibung) VALUES (5, 'Monitore', 'Bildschirme für den Schreibtisch');",
      );
      expect(dml.status).toBe('success');
      expect(dml.sqlTables).toEqual([]);
      expect(dml.console[0]?.text).toContain('1 Zeile geändert');
    } finally {
      closeSqlDatabase(db);
    }
  });

  it('übersetzt SQLite-Fehler freundlich ins Deutsche und wertet SQL-Assertions korrekt aus', async () => {
    const seedSql = fs.readFileSync(path.join(databasesDir, 'bibliothek.sql'), 'utf8');
    const db = await createSqlDatabase(seedSql);

    try {
      const errorRun = runSqlQuery(db, 'SELECT * FROM unbekannte_tabelle;');
      expect(errorRun.status).toBe('error');
      expect(errorRun.diagnostics).toHaveLength(1);
      expect(errorRun.diagnostics[0]?.code).toBe('SQL_NO_SUCH_TABLE');
      expect(errorRun.diagnostics[0]?.germanExplanation).toContain('unbekannte_tabelle');

      const assertions: TestAssertion[] = [
        {
          id: 'a-cols',
          kind: 'sql-columns',
          description: 'Liefert Spalten titel und seiten',
          expectedColumns: ['titel', 'seiten'],
        },
        {
          id: 'a-count',
          kind: 'sql-row-count',
          description: 'Liefert genau 2 Science-Fiction-Bücher',
          expectedCount: 2,
        },
        {
          id: 'a-row',
          kind: 'sql-contains-row',
          description: 'Enthält Der Marsianer mit 512 Seiten',
          expectedRow: { titel: 'Der Marsianer', seiten: 512 },
        },
        {
          id: 'a-code',
          kind: 'code-matches',
          description: 'Nutzt WHERE',
          pattern: '\\bWHERE\\b',
          flags: 'i',
        },
      ];

      const passing = runSqlQuery(
        db,
        "SELECT titel, seiten FROM buecher WHERE genre = 'Science-Fiction';",
        assertions,
      );
      expect(passing.status).toBe('success');
      expect(passing.allTestsPassed).toBe(true);
      expect(passing.testResults.every((item) => item.passed)).toBe(true);
    } finally {
      closeSqlDatabase(db);
    }
  });
});
