import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SqlTableResult } from '@/types/runner';
import { SqlResultPanel, type SqlSchemaTable } from './SqlResultPanel';

afterEach(() => {
  cleanup();
});

const SAMPLE_SCHEMA: SqlSchemaTable[] = [
  {
    name: 'buecher',
    rowCount: 12,
    columns: [
      { name: 'id', type: 'INTEGER', primaryKey: true },
      { name: 'titel', type: 'TEXT', notNull: true },
      { name: 'erscheinungsjahr', type: 'INTEGER' },
    ],
  },
];

const SAMPLE_TABLES: SqlTableResult[] = [
  {
    columns: ['id', 'titel', 'notiz'],
    rows: [
      [1, 'Clean Code', 'Klassiker'],
      [2, 'Der Pragmatische Programmierer', null],
    ],
  },
];

describe('SqlResultPanel', () => {
  it('rendert Ergebnistabelle mit NULL-Tag, Zeilenanzahl, Laufzeit und SQLite-Hinweis', () => {
    render(
      <SqlResultPanel
        tables={SAMPLE_TABLES}
        schema={SAMPLE_SCHEMA}
        databaseLabel="bibliothek.sql"
        status="success"
        durationMs={4.2}
      />,
    );

    expect(screen.getByText('SQLite-Dialekt (lokal im Browser):')).toBeTruthy();
    expect(screen.getByText('2 Zeilen')).toBeTruthy();
    expect(screen.getByText('4 ms')).toBeTruthy();
    expect(screen.getByText('Clean Code')).toBeTruthy();
    expect(screen.getByText('NULL')).toBeTruthy();
  });

  it('zeigt Schema-Tabellen an und lässt die Schema-Ansicht ein- und ausklappen', () => {
    render(
      <SqlResultPanel
        tables={[]}
        schema={SAMPLE_SCHEMA}
        databaseLabel="bibliothek.sql"
      />,
    );

    expect(screen.getByText('buecher')).toBeTruthy();
    expect(screen.getByText('12 Zeilen')).toBeTruthy();
    expect(screen.getByText('PK')).toBeTruthy();

    const toggleButton = screen.getByRole('button', { name: /Tabellen & Schema/i });
    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(toggleButton);
    expect(toggleButton.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('erscheinungsjahr')).toBeNull();
  });

  it('bindet Ausführen, DB zurücksetzen und den Auto-Schalter korrekt an', () => {
    const onRun = vi.fn();
    const onResetDb = vi.fn();
    const onAutoRunChange = vi.fn();

    render(
      <SqlResultPanel
        tables={[]}
        schema={SAMPLE_SCHEMA}
        databaseLabel="bibliothek.sql"
        onRun={onRun}
        onResetDb={onResetDb}
        autoRun={false}
        onAutoRunChange={onAutoRunChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Ausführen/i }));
    expect(onRun).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /DB zurücksetzen/i }));
    expect(onResetDb).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('switch', { name: /Auto/i }));
    expect(onAutoRunChange).toHaveBeenCalledWith(true);
  });
});
