import { Lightbulb } from 'lucide-react';
import type { DiagnosticItem } from '@/types/runner';

export interface DiagnosticsPanelProps {
  /** Liste der übersetzten Diagnose-Hinweise für die aktuelle Datei. */
  diagnostics: DiagnosticItem[];
  /** Überschrift des Panels (Standard: `'Lernhilfe'`). */
  title?: string;
  /** Optionaler Callback beim Klick auf die Zeilen-Tastenkappe (z. B. zum Springen im Editor). */
  onSelectLine?: (line: number, column?: number) => void;
  /** Zusätzliche CSS-Klassen für die Einbettung im Layout. */
  className?: string;
}

/**
 * Anfängerfreundliches „Lernhilfe“-Panel unter oder neben dem Code-Editor.
 *
 * Didaktisches & visuelles Design (macOS Terminal + Apple Web App):
 * - Ruhige neutrale Flächen mit feinen Hairlines statt greller Warnfarben
 * - Klare deutsche Erklärung + konkreter Tipp als primäre Information
 * - Zeilen- und Spaltenangaben als kompakte Mono-Keycaps (`Z. 14 · Sp. 5`)
 * - Die unveränderte technische Originalmeldung lässt sich per `<details>` aufklappen,
 *   damit Lernende schrittweise lernen, echte Compiler-/Browser-Meldungen zu verstehen.
 */
export function DiagnosticsPanel({
  diagnostics,
  title = 'Lernhilfe',
  onSelectLine,
  className = '',
}: DiagnosticsPanelProps) {
  const count = diagnostics.length;

  return (
    <section
      aria-label={title}
      className={`rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 ${className}`}
    >
      {/* Kopfzeile mit ruhigem Titel und dezenter Mono-Anzahl (nur wenn Hinweise vorliegen) */}
      <header className="mb-3 flex items-center justify-between gap-2">
        <h2 className="m-0 text-sm font-medium text-[var(--text-primary)]">{title}</h2>

        {count > 0 && (
          <span
            aria-live="polite"
            className="font-mono text-xs font-normal tabular-nums text-[var(--text-muted)]"
          >
            {count === 1 ? '1 Hinweis' : `${count} Hinweise`}
          </span>
        )}
      </header>

      {/* Ruhiger neutraler Ruhezustand ohne doppelte Grün-Akzente */}
      {count === 0 ? (
        <div
          aria-live="polite"
          className="flex items-center gap-2 py-1 text-sm text-[var(--text-secondary)]"
        >
          <span
            aria-hidden="true"
            className="h-[6px] w-[6px] shrink-0 rounded-full bg-[var(--success)]"
          />
          <p className="m-0 font-normal text-[var(--text-secondary)]">Keine Syntax-Hinweise</p>
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {diagnostics.map((item, index) => {
            const isInfo = item.severity === 'info';
            const lineNumber = item.line;

            const statusDotColor = isInfo
              ? 'bg-[var(--accent-primary)]'
              : 'bg-[var(--warning)]';

            const severityLabel =
              item.severity === 'error'
                ? 'Syntax-Hinweis'
                : item.severity === 'warning'
                  ? 'Verbesserungstipp'
                  : 'Info';

            const lineLabel =
              lineNumber !== undefined
                ? item.column !== undefined
                  ? `Z. ${lineNumber} · Sp. ${item.column}`
                  : `Z. ${lineNumber}`
                : null;

            const itemKey = `${item.file ?? 'file'}-${lineNumber ?? 0}-${item.column ?? 0}-${item.code ?? index}-${index}`;

            return (
              <li
                key={itemKey}
                className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
              >
                {/* Obere Metazeile: ruhiger Statuspunkt, Kategorie (Sentence Case), Keycap & Datei */}
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`h-[6px] w-[6px] shrink-0 rounded-full ${statusDotColor}`}
                  />

                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    {severityLabel}
                  </span>

                  {lineNumber !== undefined &&
                    lineLabel !== null &&
                    (onSelectLine ? (
                      <button
                        type="button"
                        onClick={() => onSelectLine(lineNumber, item.column)}
                        aria-label={
                          item.column !== undefined
                            ? `Zu Zeile ${lineNumber}, Spalte ${item.column} springen`
                            : `Zu Zeile ${lineNumber} springen`
                        }
                        className="inline-flex cursor-pointer items-center rounded-[6px] border border-[var(--border-default)] bg-[var(--bg-raised)] px-2 py-1 font-mono text-xs font-medium tabular-nums text-[var(--text-primary)] shadow-[var(--shadow-control)] transition-[color,background-color,border-color] duration-150 hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                      >
                        {lineLabel}
                      </button>
                    ) : (
                      <span className="inline-flex items-center rounded-[6px] border border-[var(--border-default)] bg-[var(--bg-raised)] px-2 py-1 font-mono text-xs font-medium tabular-nums text-[var(--text-primary)] shadow-[var(--shadow-control)]">
                        {lineLabel}
                      </span>
                    ))}

                  {item.file && (
                    <span className="font-mono text-xs font-normal text-[var(--text-muted)]">
                      {item.file}
                    </span>
                  )}
                </div>

                {/* Verständliche deutsche Erklärung */}
                <p className="m-0 text-sm leading-relaxed font-normal text-[var(--text-primary)]">
                  {item.germanExplanation}
                </p>

                {/* Konkreter Lösungstipp */}
                {item.hint && (
                  <div className="mt-2 flex items-start gap-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-secondary)]">
                    <span className="flex h-5 shrink-0 items-center">
                      <Lightbulb
                        className="h-4 w-4 text-[var(--text-muted)]"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    </span>
                    <p className="m-0 leading-relaxed">
                      <span className="font-medium text-[var(--text-primary)]">Tipp: </span>
                      {item.hint}
                    </p>
                  </div>
                )}

                {/* Aufklappbare technische Originalmeldung zum schrittweisen Mitlernen */}
                <details className="mt-2 text-xs text-[var(--text-muted)]">
                  <summary className="cursor-pointer select-none font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)]">
                    Technische Originalmeldung anzeigen
                  </summary>
                  <div className="mt-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.code !== undefined && (
                      <span className="mr-2 font-medium text-[var(--text-muted)]">
                        [{String(item.code)}]
                      </span>
                    )}
                    <span>{item.originalMessage}</span>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
