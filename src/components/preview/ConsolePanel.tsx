/**
 * Wiederverwendbare Terminal-Konsole für CodePfad im ruhigen macOS-Terminal-Stil.
 *
 * Wird für TypeScript-, Python- und SQL-Ausgaben genutzt (Phase c–e) und zeigt:
 * - Eine bündige `48 px`-Kopfleiste (`h-12`) mit Statuspunkt, Zähler, Laufzeit (`ms`),
 *   optionalem Statustext, `Auto`-Schalter, `Stopp`-Button, `Ausführen · ⌘↩`-Button und `Leeren`-Button.
 * - Einen ruhigen Timeout-Hinweis, wenn der Watchdog eine vermutete Endlosschleife
 *   nach 5 Sekunden sicher beendet hat.
 * - Eine sauber lesbare Monospace-Ausgabeliste mit eindeutigen Präfixen (`›`, `ℹ`, `⚠`, `✕`)
 *   und automatischem Mitscrollen bei neuen Zeilen.
 * - Eine optionale Inline-Eingabezeile am unteren Rand für Python `input(...)`.
 */

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Clock, Play, Square, Terminal, Trash2 } from 'lucide-react';
import type { ConsoleEntry, ConsoleLevel, RunStatus } from '@/types/runner';

export interface ConsolePanelProps {
  /** Gesammelte Konsolenausgaben in zeitlicher Reihenfolge. */
  entries: ConsoleEntry[];
  /** Aktueller Ausführungsstatus des Runners (Standard: `'idle'`). */
  status?: RunStatus;
  /** Optionale Ausführungsdauer in Millisekunden (wird als ruhiger Mono-Keycap angezeigt). */
  durationMs?: number;
  /** Optionaler kurzer Statustext in der Kopfleiste (z. B. `"Python wird geladen…"`). */
  statusText?: string;
  /** Wenn ungleich `null`/`undefined`, zeigt unten die Inline-Eingabezeile für `input()`. */
  pendingInputPrompt?: string | null;
  /** Wird beim Absenden der Inline-Eingabezeile (Enter oder Button) aufgerufen. */
  onSubmitInput?: (value: string) => void;
  /** Optionaler Callback zum Starten des Codes (blendet `Ausführen · ⌘↩` ein). */
  onRun?: () => void;
  /** Optionaler Abbruch-Callback (blendet während `isRunning` einen `Stopp`-Button ein). */
  onCancel?: () => void;
  /** Optionaler Callback zum Leeren der Konsole (blendet `Leeren` ein). */
  onClear?: () => void;
  /** Zeigt den aktiven Laufzustand an (zusätzlich zu `status === 'running'`). */
  isRunning?: boolean;
  /** Zustand des optionalen Auto-Ausführen-Schalters (Standard: `false`). */
  autoRun?: boolean;
  /** Wenn gesetzt, zeigt in der Kopfleiste einen ruhigen `Auto`-Schalter. */
  onAutoRunChange?: (enabled: boolean) => void;
  /** Ruhiger Platzhaltertext, wenn noch keine Ausgaben vorliegen. */
  emptyMessage?: string;
  /** Titel in der Kopfleiste (Standard: `'Konsole'`). */
  title?: string;
  /** Optionale zusätzliche CSS-Klassen für den äußeren Container. */
  className?: string;
}

interface LevelPresentation {
  prefix: string;
  label: string;
  textColor: string;
  prefixColor: string;
  rowBackground: string;
}

function getLevelPresentation(level: ConsoleLevel): LevelPresentation {
  switch (level) {
    case 'error':
      return {
        prefix: '✕',
        label: 'Fehler',
        textColor: 'var(--danger)',
        prefixColor: 'var(--danger)',
        rowBackground: 'var(--danger-soft)',
      };
    case 'warn':
      return {
        prefix: '⚠',
        label: 'Warnung',
        textColor: 'var(--warning)',
        prefixColor: 'var(--warning)',
        rowBackground: 'var(--warning-soft)',
      };
    case 'info':
      return {
        prefix: 'ℹ',
        label: 'Info',
        textColor: 'var(--accent-primary)',
        prefixColor: 'var(--accent-primary)',
        rowBackground: 'transparent',
      };
    case 'stdin':
      return {
        prefix: '‹',
        label: 'Eingabe',
        textColor: 'var(--text-primary)',
        prefixColor: 'var(--text-muted)',
        rowBackground: 'transparent',
      };
    case 'system':
      return {
        prefix: '·',
        label: 'System',
        textColor: 'var(--text-muted)',
        prefixColor: 'var(--text-muted)',
        rowBackground: 'transparent',
      };
    case 'stdout':
    case 'log':
    default:
      return {
        prefix: '›',
        label: 'Ausgabe',
        textColor: 'var(--text-secondary)',
        prefixColor: 'var(--text-muted)',
        rowBackground: 'transparent',
      };
  }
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

function getStatusAriaLabel(
  status: RunStatus,
  running: boolean,
  statusText?: string,
): string {
  if (statusText && statusText.trim().length > 0) {
    return statusText;
  }
  if (running || status === 'running') {
    return 'Code wird ausgeführt';
  }
  if (status === 'timeout') {
    return 'Ausführung nach Zeitüberschreitung gestoppt';
  }
  if (status === 'error') {
    return 'Ausführung mit Fehler beendet';
  }
  if (status === 'success') {
    return 'Ausführung erfolgreich abgeschlossen';
  }
  return 'Konsole bereit';
}

export function ConsolePanel({
  entries,
  status = 'idle',
  durationMs,
  statusText,
  pendingInputPrompt = null,
  onSubmitInput,
  onRun,
  onCancel,
  onClear,
  isRunning = false,
  autoRun = false,
  onAutoRunChange,
  emptyMessage = 'Noch keine Konsolenausgabe – klicke auf Ausführen',
  title = 'Konsole',
  className = '',
}: ConsolePanelProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [inputValue, setInputValue] = useState('');

  const runningActive = isRunning || status === 'running';
  const isInputPending = pendingInputPrompt !== null && pendingInputPrompt !== undefined;

  // Scrollt bei neuen Ausgaben oder anstehender Eingabeaufforderung weich ans Ende.
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || (entries.length === 0 && !isInputPending)) {
      return;
    }

    if (typeof container.scrollTo === 'function') {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth',
      });
    } else {
      container.scrollTop = container.scrollHeight;
    }
  }, [entries.length, isInputPending]);

  // Fokussiert das Terminal-Eingabefeld automatisch, sobald Python auf `input()` wartet.
  useEffect(() => {
    if (isInputPending) {
      setInputValue('');
      inputRef.current?.focus();
    }
  }, [isInputPending, pendingInputPrompt]);

  const handleInputSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isInputPending || !onSubmitInput) {
      return;
    }
    const valueToSend = inputValue;
    setInputValue('');
    onSubmitInput(valueToSend);
  };

  const showDuration =
    typeof durationMs === 'number' && Number.isFinite(durationMs) && durationMs >= 0;
  const formattedDuration = showDuration ? `${Math.round(durationMs)} ms` : null;

  return (
    <section
      aria-label={title}
      className={`flex h-full min-h-0 flex-col overflow-hidden rounded-[12px] border ${className}`}
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Kopfleiste: exakt 48 px (`h-12`) – bündig zu `HtmlCssPreview` und Editor-Leiste */}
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
          aria-label={getStatusAriaLabel(status, runningActive, statusText)}
        >
          <span
            className="h-[6px] w-[6px] shrink-0 rounded-full transition-[background-color] duration-150"
            style={{
              backgroundColor: getStatusDotColor(status, runningActive),
              transitionTimingFunction: 'var(--ease-apple)',
            }}
            aria-hidden="true"
          />
          <Terminal
            className="h-4 w-4 shrink-0"
            strokeWidth={1.5}
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <span
            className="truncate text-sm font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            {title}
          </span>

          {statusText && (
            <span
              className="truncate text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              {statusText}
            </span>
          )}

          {entries.length > 0 && (
            <span
              className="font-mono text-xs tabular-nums"
              style={{ color: 'var(--text-muted)' }}
              aria-label={`${entries.length} ${entries.length === 1 ? 'Zeile' : 'Zeilen'}`}
            >
              {entries.length}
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
              title="Code beim Tippen automatisch ausführen"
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

          {onClear && (
            <button
              type="button"
              onClick={onClear}
              disabled={entries.length === 0}
              className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-2 text-xs font-medium transition-[color,background-color,border-color,opacity] duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
                transitionTimingFunction: 'var(--ease-apple)',
              }}
              title="Konsolenausgaben leeren"
            >
              <Trash2 className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden sm:inline">Leeren</span>
            </button>
          )}

          {runningActive && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-2 text-xs font-medium transition-[opacity] duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-1"
              style={{
                backgroundColor: 'var(--danger-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--danger)',
                transitionTimingFunction: 'var(--ease-apple)',
              }}
              title="Laufende Ausführung abbrechen"
            >
              <Square className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Stopp</span>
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
              title="Code ausführen (⌘↩)"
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

      {/* Ruhiger Timeout-Hinweis bei vermuteter Endlosschleife */}
      {status === 'timeout' && (
        <div
          role="alert"
          className="flex items-start gap-2 border-b px-4 py-3 text-xs"
          style={{
            backgroundColor: 'var(--warning-soft)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--warning)',
          }}
        >
          <Clock className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <p className="m-0 leading-relaxed font-medium">
            Ausführung nach 5 Sekunden gestoppt – prüfe, ob eine Schleife endlos läuft
          </p>
        </div>
      )}

      {/* Scrollbarer Monospace-Ausgabebereich */}
      <div
        ref={scrollContainerRef}
        className="min-h-0 flex-1 overflow-y-auto p-4 font-mono text-xs tabular-nums"
      >
        {entries.length === 0 ? (
          <p
            className="m-0 leading-relaxed"
            style={{ color: 'var(--text-muted)' }}
          >
            {emptyMessage}
          </p>
        ) : (
          <ul
            className="m-0 flex list-none flex-col gap-1 p-0"
            aria-label="Konsolenausgaben"
          >
            {entries.map((entry) => {
              const presentation = getLevelPresentation(entry.level);
              return (
                <li
                  key={entry.id}
                  data-level={entry.level}
                  className="flex items-start gap-2 rounded-[6px] px-2 py-1 leading-relaxed"
                  style={{
                    backgroundColor: presentation.rowBackground,
                    color: presentation.textColor,
                  }}
                >
                  <span
                    className="inline-block w-4 shrink-0 select-none text-center font-semibold"
                    style={{ color: presentation.prefixColor }}
                    aria-label={presentation.label}
                  >
                    {presentation.prefix}
                  </span>
                  <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">
                    {entry.text}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Inline macOS Terminal-Eingabezeile für Python `input()` */}
      {isInputPending && (
        <form
          onSubmit={handleInputSubmit}
          aria-label="Eingabe für laufendes Programm"
          className="flex shrink-0 flex-wrap items-center gap-2 border-t px-4 py-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <label
            htmlFor="console-stdin-input"
            className="font-mono text-xs font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            {pendingInputPrompt.trim().length > 0 ? pendingInputPrompt : 'Eingabe:'}
          </label>
          <input
            id="console-stdin-input"
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            placeholder="Antwort eintippen…"
            autoComplete="off"
            className="h-8 min-w-[160px] flex-1 rounded-[8px] border px-3 font-mono text-xs focus-visible:outline-2 focus-visible:outline-offset-1"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-primary)',
            }}
          />
          <button
            type="submit"
            className="inline-flex h-8 items-center gap-1 rounded-[8px] px-3 text-xs font-medium text-white transition-[opacity] duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: 'var(--accent-primary)',
              transitionTimingFunction: 'var(--ease-apple)',
            }}
          >
            <span>Senden</span>
            <kbd className="rounded-[4px] bg-white/15 px-1 font-mono text-[11px]">
              ↩
            </kbd>
          </button>
        </form>
      )}
    </section>
  );
}

export default ConsolePanel;
