import { describe, expect, it } from 'vitest';
import { translateSqlError } from '@/engine/errorTranslator/sql';

describe('SQL-Fehlerübersetzer (translateSqlError)', () => {
  it('übersetzt "no such table" mit Tabellennamen und Schema-Hinweis', () => {
    const diag = translateSqlError(new Error('no such table: buch'));
    expect(diag.code).toBe('SQL_NO_SUCH_TABLE');
    expect(diag.file).toBe('query.sql');
    expect(diag.germanExplanation).toContain('buch');
    expect(diag.hint).toContain('Tabellen & Schema');
    expect(diag.originalMessage).toBe('no such table: buch');
  });

  it('übersetzt "no such column" inklusive Hinweis auf einfache Anführungszeichen', () => {
    const diag = translateSqlError(new Error('no such column: Berlin'));
    expect(diag.code).toBe('SQL_NO_SUCH_COLUMN');
    expect(diag.germanExplanation).toContain('Berlin');
    expect(diag.hint).toContain('einfache Anführungszeichen');
  });

  it('übersetzt Syntaxfehler ("near ...: syntax error") verständlich', () => {
    const diag = translateSqlError(new Error('near "FORM": syntax error'));
    expect(diag.code).toBe('SQL_SYNTAX_ERROR');
    expect(diag.germanExplanation).toContain('FORM');
    expect(diag.hint).toContain('SELECT');
  });

  it('übersetzt mehrdeutige Spaltennamen bei JOINs', () => {
    const diag = translateSqlError(new Error('ambiguous column name: id'));
    expect(diag.code).toBe('SQL_AMBIGUOUS_COLUMN');
    expect(diag.germanExplanation).toContain('id');
    expect(diag.hint).toContain('tabelle.id');
  });

  it('übersetzt UNIQUE- und NOT-NULL-Constraint-Fehler', () => {
    const uniqueDiag = translateSqlError(new Error('UNIQUE constraint failed: kunden.email'));
    expect(uniqueDiag.code).toBe('SQL_UNIQUE_CONSTRAINT');
    expect(uniqueDiag.germanExplanation).toContain('kunden.email');

    const notNullDiag = translateSqlError(new Error('NOT NULL constraint failed: buecher.titel'));
    expect(notNullDiag.code).toBe('SQL_NOT_NULL_CONSTRAINT');
    expect(notNullDiag.germanExplanation).toContain('buecher.titel');
  });

  it('übersetzt incomplete input, misuse of aggregate und fehlende SQLite-Funktionen wie CONCAT', () => {
    const incomplete = translateSqlError(new Error('incomplete input'));
    expect(incomplete.code).toBe('SQL_INCOMPLETE_INPUT');
    expect(incomplete.hint).toContain('Anführungszeichen');

    const aggregate = translateSqlError(new Error('misuse of aggregate: COUNT()'));
    expect(aggregate.code).toBe('SQL_MISUSE_OF_AGGREGATE');
    expect(aggregate.hint).toContain('HAVING');

    const concatFn = translateSqlError(new Error('no such function: CONCAT'));
    expect(concatFn.code).toBe('SQL_NO_SUCH_FUNCTION');
    expect(concatFn.hint).toContain('||');
  });

  it('liefert für unbekannte SQL-Fehler einen ruhigen Fallback', () => {
    const fallback = translateSqlError('database disk image is malformed', 'custom.sql');
    expect(fallback.code).toBe('SQL_ERROR');
    expect(fallback.file).toBe('custom.sql');
    expect(fallback.originalMessage).toBe('database disk image is malformed');
    expect(fallback.germanExplanation.length).toBeGreaterThan(10);
  });
});
