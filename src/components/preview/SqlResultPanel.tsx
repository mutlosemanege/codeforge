/**
 * Ergebnistabellen- und Schema-Ansicht für lokale SQL-Abfragen (SQLite via `sql.js`).
 *
 * Gestaltet im ruhigen macOS-Terminal- und Apple-Web-App-Stil:
 * - Bündige `48 px`-Kopfleiste (`h-12`) mit Zeilenanzahl, Laufzeit (`ms`),
 *   optionalem `Auto`-Schalter, `DB zurücksetzen` und `Ausführen · ⌘↩`.
 * - Ruhiger SQLite-Dialekt-Hinweis für Lernende (z. B. `||` statt `CONCAT`).
 * - Scrollbare Ergebnistabellen mit fixierter Kopfzeile, `tabular-nums` und ruhigem `NULL`-Tag.
 * - Einklappbare `Tabellen & Schema`-Übersicht zum Nachschlagen aller Tabellen und Spalten.
 */

import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Database,
  Info,
  Play,
  RotateCcw,
  Table2,
} from 'lucide-react';
import type { RunStatus, SqlTableResult } from '@/types/runner';

/** Beschreibt eine einzelne Tabellenspalte im SQLite-Schema. */
export interface SqlSchemaColumn {
  name: string;
  type: string;
  notNull?: boolean;
  primaryKey?: boolean;
}

/** Beschreibt eine Tabelle inklusive Spalten und optionaler Zeilenanzahl. */
export interface SqlSchemaTable {
  name: string;
  columns: SqlSchemaColumn[];
  rowCount?: number;
}

export interface SqlResultPanelProps {
  /** Ergebnistabellen der zuletzt ausgeführten SQL-Abfrage. */
  tables: SqlTableResult[];
  /** Aktuelles Schema der geladenen Beispieldatenbank. */
  schema: SqlSchemaTable[];
  /** Lesbarer Name der aktiven Datenbank (z. B. `"bibliothek.sql"`). */
  databaseLabel: string;
  /** Ausführungsstatus des SQL-Runners (Standard: `'idle'`). */
  status?: RunStatus;
  /** Ausführungsdauer in Millisekunden. */
  durationMs?: number;
  /** Führt die aktuelle SQL-Abfrage aus. */
  onRun?: () => void;
  /** Setzt die lokale In-Memory-Datenbank auf ihren Ausgangszustand zurück. */
  onResetDb?: () => void;
  /** Zeigt den aktiven Ausführungszustand an. */
  isRunning?: boolean;
  /** Zustand des optionalen Auto-Ausführen-Schalters (Standard: `false`). */
  autoRun?: boolean;
  /** Wenn gesetzt, zeigt in der Kopfleiste einen ruhigen `Auto`-Schalter. */
  onAutoRunChange?: (enabled: boolean) => void;
  /** Platzhaltertext, wenn noch kein Abfrageergebnis vorliegt. */
  emptyMessage?: string;
  /** Optionale zusätzliche CSS-Klassen für den äußeren Container. */
  className?: string;
}

function getStatusDotColor(status: RunStatus, running: boolean): string {
  if (running || status === 'running' || status === 'timeout') {
    return 'var(--warning)';
  }
  if (status === 'error') {
    return 'var(--danger)';
  }
  if (status === 'success') {
    return 'var(--success)';
  }
  return 'var(--text-muted)';
}

function formatRowCountLabel(count: number): string {
  return count === 1 ? '1 Zeile' : `${count} Zeilen`;
}

export function SqlResultPanel({
  tables,
  schema,
  databaseLabel,
  status = 'idle',
  durationMs,
  onRun,
  onResetDb,
  isRunning = false,
  autoRun = false,
  onAutoRunChange,
  emptyMessage = 'Noch kein Abfrageergebnis – klicke auf Ausführen',
  className = '',
}: SqlResultPanelProps) {
  const [isSchemaOpen, setIsSchemaOpen] = useState(true);

  const runningActive = isRunning || status === 'running';
  const totalRows = tables.reduce((sum, table) => sum + table.rows.length, 0);
  const showDuration =
    typeof durationMs === 'number' && Number.isFinite(durationMs) && durationMs >= 0;
  const formattedDuration = showDuration ? `${Math.round(durationMs)} ms` : null;

  return (
    <section
      aria-label="SQL-Ergebnis"
      className={`flex h-full min-h-0 flex-col overflow-hidden rounded-[12px] border ${className}`}
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Kopfleiste: exakt 48 px (`h-12`) – bündig zu `HtmlCssPreview` und `ConsolePanel` */}
      <header
        className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          className="flex min-w-0 items-center gap-2"
          role="status"
          aria-live="polite"
        >
          <span
            className="h-[6px] w-[6px] shrink-0 rounded-full transition-[background-color] duration-150"
            style={{
              backgroundColor: getStatusDotColor(status, runningActive),
              transitionTimingFunction: 'var(--ease-apple)',
            }}
            aria-hidden="true"
          />
          <Database
            className="h-4 w-4 shrink-0"
            strokeWidth={1.5}
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <span
            className="truncate text-sm font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            Ergebnis
          </span>

          {tables.length > 0 && (
            <span
              className="font-mono text-xs tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {formatRowCountLabel(totalRows)}
            </span>
          )}

          {formattedDuration && (
            <span
              className="inline-flex h-6 items-center rounded-[6px] border px-2 font-mono text-xs tabular-nums"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              {formattedDuration}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onAutoRunChange && (
            <button
              type="button"
              role="switch"
              aria-checked={autoRun}
              onClick={() => onAutoRunChange(!autoRun)}
              className="inline-flex h-8 items-center gap-2 rounded-[8px] border px-2 text-xs font-medium transition-[color,background-color,border-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1"
              style={{
                backgroundColor: autoRun ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                borderColor: autoRun ? 'var(--accent-primary)' : 'var(--border-subtle)',
                color: autoRun ? 'var(--accent-primary)' : 'var(--text-secondary)',
                transitionTimingFunction: 'var(--ease-apple)',
              }}
              title="Abfrage beim Tippen automatisch ausführen"
            >
              <span
                className="h-[6px] w-[6px] shrink-0 rounded-full"
                style={{
                  backgroundColor: autoRun ? 'var(--accent-primary)' : 'var(--text-muted)',
                }}
                aria-hidden="true"
              />
              <span>Auto</span>
            </button>
          )}

          {onResetDb && (
            <button
              type="button"
              onClick={onResetDb}
              className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-2 text-xs font-medium transition-[opacity] duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-1"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
                transitionTimingFunction: 'var(--ease-apple)',
              }}
              title="Beispieldatenbank auf den Ausgangszustand zurücksetzen"
            >
              <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden lg:inline">DB zurücksetzen</span>
            </button>
          )}

          {onRun && (
            <button
              type="button"
              onClick={onRun}
              disabled={runningActive}
              className="inline-flex h-8 items-center gap-2 rounded-[8px] px-3 text-xs font-medium text-white transition-[opacity] duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: 'var(--accent-primary)',
                transitionTimingFunction: 'var(--ease-apple)',
              }}
              title="SQL-Abfrage ausführen (⌘↩)"
            >
              <Play className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>{runningActive ? 'Läuft…' : 'Ausführen'}</span>
              <kbd className="rounded-[4px] bg-white/15 px-1 font-mono text-[11px]">
                ⌘↩
              </kbd>
            </button>
          )}
        </div>
      </header>

      {/* Ruhiger SQLite-Dialekt-Hinweis für Lernende */}
      <div
        className="flex shrink-0 items-start gap-2 border-b px-4 py-2 text-xs leading-relaxed"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-secondary)',
        }}
      >
        <Info
          className="h-4 w-4 shrink-0"
          strokeWidth={1.5}
          style={{ color: 'var(--text-muted)' }}
          aria-hidden="true"
        />
        <p className="m-0">
          <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
            SQLite-Dialekt (lokal im Browser):
          </span>{' '}
          Textverkettung mit <code className="font-mono">||</code> statt{' '}
          <code className="font-mono">CONCAT</code>, <code className="font-mono">INTEGER PRIMARY KEY</code>{' '}
          für IDs und Datumswerte als Text (<code className="font-mono">&apos;YYYY-MM-DD&apos;</code>).
        </p>
      </div>

      {/* Scrollbare Ergebnistabellen */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {tables.length === 0 ? (
          <p className="m-0 font-mono text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            {status === 'success'
              ? 'Abfrage erfolgreich ausgeführt (keine Ergebniszeilen zurückgegeben)'
              : emptyMessage}
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {tables.map((table, tableIndex) => (
              <div
                key={`sql-result-${tableIndex}`}
                className="overflow-hidden rounded-[10px] border"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {tables.length > 1 && (
                  <div
                    className="flex items-center justify-between border-b px-3 py-2 font-mono text-xs tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <span>Ergebnis {tableIndex + 1}</span>
                    <span>{formatRowCountLabel(table.rows.length)}</span>
                  </div>
                )}

                <div className="max-h-80 overflow-auto">
                  <table className="w-full border-collapse text-left font-mono text-xs tabular-nums">
                    <thead>
                      <tr>
                        {table.columns.map((column, colIndex) => (
                          <th
                            key={`col-${colIndex}-${column}`}
                            scope="col"
                            className="sticky top-0 z-10 whitespace-nowrap border-b px-3 py-2 font-semibold"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={Math.max(1, table.columns.length)}
                            className="px-3 py-3 text-xs"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Keine passenden Zeilen gefunden
                          </td>
                        </tr>
                      ) : (
                        table.rows.map((row, rowIndex) => (
                          <tr
                            key={`row-${rowIndex}`}
                            className="border-b last:border-b-0"
                            style={{ borderColor: 'var(--border-subtle)' }}
                          >
                            {row.map((cell, cellIndex) => (
                              <td
                                key={`cell-${rowIndex}-${cellIndex}`}
                                className="whitespace-nowrap px-3 py-2"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                {cell === null ? (
                                  <span
                                    className="inline-flex rounded-[4px] border px-1 font-mono text-[11px]"
                                    style={{
                                      backgroundColor: 'var(--bg-elevated)',
                                      borderColor: 'var(--border-subtle)',
                                      color: 'var(--text-muted)',
                                    }}
                                  >
                                    NULL
                                  </span>
                                ) : (
                                  String(cell)
                                )}
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Einklappbare Tabellen- & Schema-Übersicht */}
      <div
        className="shrink-0 border-t"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <button
          type="button"
          onClick={() => setIsSchemaOpen((open) => !open)}
          aria-expanded={isSchemaOpen}
          className="flex h-10 w-full items-center justify-between gap-2 px-4 text-left text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
          style={{
            backgroundColor: 'var(--bg-deepest)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Table2
              className="h-4 w-4 shrink-0"
              strokeWidth={1.5}
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <span>Tabellen &amp; Schema</span>
            <span
              className="truncate font-mono text-xs tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {databaseLabel} · {schema.length}{' '}
              {schema.length === 1 ? 'Tabelle' : 'Tabellen'}
            </span>
          </span>
          {isSchemaOpen ? (
            <ChevronDown
              className="h-4 w-4 shrink-0"
              strokeWidth={1.5}
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
          ) : (
            <ChevronUp
              className="h-4 w-4 shrink-0"
              strokeWidth={1.5}
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
          )}
        </button>

        {isSchemaOpen && (
          <div className="max-h-52 overflow-y-auto p-4">
            {schema.length === 0 ? (
              <p className="m-0 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                Keine Tabellen im Schema gefunden
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {schema.map((table) => (
                  <div
                    key={table.name}
                    className="rounded-[10px] border p-3"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span
                        className="truncate font-mono text-xs font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {table.name}
                      </span>
                      {typeof table.rowCount === 'number' && (
                        <span
                          className="shrink-0 font-mono text-xs tabular-nums"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {formatRowCountLabel(table.rowCount)}
                        </span>
                      )}
                    </div>

                    <ul className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-xs">
                      {table.columns.map((column) => (
                        <li
                          key={`${table.name}-${column.name}`}
                          className="flex items-center justify-between gap-2"
                        >
                          <span
                            className="flex min-w-0 items-center gap-1 truncate"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <span className="truncate">{column.name}</span>
                            {column.primaryKey && (
                              <span
                                className="rounded-[4px] border px-1 text-[10px]"
                                style={{
                                  backgroundColor: 'var(--bg-surface)',
                                  borderColor: 'var(--border-subtle)',
                                  color: 'var(--accent-primary)',
                                }}
                              >
                                PK
                              </span>
                            )}
                          </span>
                          <span
                            className="shrink-0 text-[11px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {column.type || 'ANY'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default SqlResultPanel;
