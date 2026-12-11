import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, Lock, Play, Send } from 'lucide-react';
import type { PredictOutputTask } from '@/types/content';
import type { RunResult } from '@/types/runner';
import { evaluatePredictOutput, type TaskEvaluationResult } from '@/engine/evaluator';
import { runTypeScriptConsole } from '@/runners/typescript/tsRunner';
import { ConsolePanel } from '@/components/preview/ConsolePanel';
import { HtmlCssPreview } from '@/components/preview/HtmlCssPreview';

export interface PredictOutputTaskViewProps {
  task: PredictOutputTask;
  /** Wird nach jeder Auswertung aufgerufen. */
  onEvaluation: (evaluation: TaskEvaluationResult) => void;
  /** Optionales benutzerdefiniertes Button-Label (Standard: `'Vorhersage prüfen'`). */
  submitLabel?: string;
  /** Zeigt den gelösten Zustand beim erneuten Öffnen direkt an. */
  initialSolved?: boolean;
}

/**
 * Aufgabe 1: Ausgabe vorhersagen (`predict-output`).
 * Sperrt erwartete Ausgabe und Live-Vorschau / Live-Ausführung strikt, bis die
 * Lernperson zuerst eine eigene Vermutung abgegeben und geprüft hat.
 */
export function PredictOutputTaskView({
  task,
  onEvaluation,
  submitLabel = 'Vorhersage prüfen',
  initialSolved = false,
}: PredictOutputTaskViewProps) {
  const [answer, setAnswer] = useState<string>(() =>
    initialSolved ? task.expectedOutput : '',
  );
  const [hasSubmitted, setHasSubmitted] = useState<boolean>(initialSolved);
  const [evaluation, setEvaluation] = useState<TaskEvaluationResult | null>(() =>
    initialSolved ? evaluatePredictOutput(task, task.expectedOutput) : null,
  );
  const [liveRunResult, setLiveRunResult] = useState<RunResult | null>(null);
  const [isRunningLive, setIsRunningLive] = useState(false);

  // Bei Aufgabenwechsel Zustand sauber zurücksetzen
  useEffect(() => {
    if (initialSolved) {
      setAnswer(task.expectedOutput);
      setHasSubmitted(true);
      setEvaluation(evaluatePredictOutput(task, task.expectedOutput));
    } else {
      setAnswer('');
      setHasSubmitted(false);
      setEvaluation(null);
    }
    setLiveRunResult(null);
    setIsRunningLive(false);
  }, [task, initialSolved]);

  const hasOptions = Array.isArray(task.options) && task.options.length > 0;
  const canSubmit = answer.trim().length > 0;
  const showHtmlPreview = hasSubmitted && task.language === 'html';
  const showTsLiveRunner = hasSubmitted && task.language === 'typescript';

  function handleSubmit(event?: FormEvent) {
    event?.preventDefault();
    const result = evaluatePredictOutput(task, answer);
    setHasSubmitted(true);
    setEvaluation(result);
    onEvaluation(result);
  }

  async function handleRunLiveTs() {
    setIsRunningLive(true);
    try {
      const result = await runTypeScriptConsole({ 'main.ts': task.code }, []);
      setLiveRunResult(result);
    } finally {
      setIsRunningLive(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Schreibgeschützter Code-Block im ruhigen macOS-Terminal-Stil */}
      <div
        className="overflow-hidden rounded-[12px] border"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-2"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
            {task.language.toUpperCase()} · Code lesen
          </span>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Schreibgeschützt
          </span>
        </div>
        <pre
          className="m-0 overflow-x-auto p-4 font-mono text-sm leading-relaxed"
          style={{ color: 'var(--text-primary)' }}
        >
          <code>{task.code}</code>
        </pre>
      </div>

      {/* Antwortbereich: Auswahl-Karten ODER freie Texteingabe */}
      {hasOptions ? (
        <div
          role="radiogroup"
          aria-label="Mögliche Ausgaben"
          className="flex flex-col gap-2"
        >
          {task.options!.map((option, index) => {
            const isSelected = answer === option;
            return (
              <button
                key={`${task.id}-opt-${index}`}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setAnswer(option)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-[10px] border p-3 text-left text-sm transition-[background-color,border-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                style={{
                  backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  borderColor: isSelected
                    ? 'var(--accent-primary)'
                    : 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                  transitionTimingFunction: 'var(--ease-apple)',
                }}
              >
                <span
                  aria-hidden="true"
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                  style={{
                    borderColor: isSelected
                      ? 'var(--accent-primary)'
                      : 'var(--border-default)',
                    backgroundColor: isSelected
                      ? 'var(--accent-primary)'
                      : 'transparent',
                  }}
                >
                  {isSelected && (
                    <span className="h-[6px] w-[6px] rounded-full bg-white" />
                  )}
                </span>
                <span className="min-w-0 flex-1 whitespace-pre-wrap break-words font-normal">
                  {option}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <label
            htmlFor={`predict-input-${task.id}`}
            className="text-sm font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            Deine Vorhersage
          </label>
          <textarea
            id={`predict-input-${task.id}`}
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            rows={3}
            placeholder="Schreibe hier, was ausgegeben oder angezeigt wird..."
            className="w-full rounded-[10px] border p-3 font-mono text-sm leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-primary)',
            }}
          />
        </div>
      )}

      {/* Aktionszeile */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] px-4 text-sm font-medium text-white transition-[background-color,opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          style={{
            backgroundColor: 'var(--accent-primary)',
            transitionTimingFunction: 'var(--ease-apple)',
          }}
        >
          <Send className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>{submitLabel}</span>
        </button>

        {showTsLiveRunner && (
          <button
            type="button"
            disabled={isRunningLive}
            onClick={() => {
              void handleRunLiveTs();
            }}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border px-4 text-sm font-medium transition-[opacity] duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-primary)',
            }}
          >
            <Play className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{isRunningLive ? 'Wird ausgeführt…' : 'Code live ausführen'}</span>
          </button>
        )}
      </div>

      {/* Gesperrter Zustand vor der ersten Vorhersage */}
      {!hasSubmitted ? (
        <div
          className="flex items-center gap-3 rounded-[10px] border p-3 text-sm"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <Lock
            className="h-4 w-4 shrink-0"
            strokeWidth={1.5}
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <span>
            Erwartete Ausgabe und Vorschau bleiben gesperrt, bis du deine Vorhersage prüfst
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* Auswertungs-Feedback */}
          {evaluation && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-start gap-3 rounded-[10px] border p-4 text-sm"
              style={{
                backgroundColor: evaluation.passed
                  ? 'var(--success-soft)'
                  : 'var(--warning-soft)',
                borderColor: evaluation.passed ? 'var(--success)' : 'var(--warning)',
                color: 'var(--text-primary)',
              }}
            >
              <CheckCircle2
                className="mt-1 h-4 w-4 shrink-0"
                strokeWidth={1.5}
                style={{
                  color: evaluation.passed ? 'var(--success)' : 'var(--warning)',
                }}
                aria-hidden="true"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="m-0 font-medium">{evaluation.feedback}</p>
                <div
                  className="mt-1 rounded-[8px] border px-3 py-2 font-mono text-xs whitespace-pre-wrap"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span style={{ color: 'var(--text-muted)' }}>Erwartete Ausgabe: </span>
                  <span>{task.expectedOutput}</span>
                </div>
              </div>
            </div>
          )}

          {/* Nach Vorhersage freigeschaltete HTML-Live-Vorschau */}
          {showHtmlPreview && (
            <div
              className="overflow-hidden rounded-[12px] border"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div
                className="flex items-center gap-2 border-b px-4 py-2 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Eye className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>Freigeschaltete Live-Vorschau</span>
              </div>
              <div className="h-56">
                <HtmlCssPreview
                  html={task.code}
                  css=""
                  title={`Vorschau zu ${task.title}`}
                />
              </div>
            </div>
          )}

          {/* Nach Vorhersage freigeschaltete TypeScript-Konsole */}
          {showTsLiveRunner && liveRunResult && (
            <div className="h-48">
              <ConsolePanel
                title="Live-Ausgabe"
                entries={liveRunResult.console}
                status={liveRunResult.status}
                durationMs={liveRunResult.durationMs}
                isRunning={isRunningLive}
                onClear={() => setLiveRunResult(null)}
                emptyMessage="Keine Konsolenausgabe erzeugt"
              />
            </div>
          )}
        </div>
      )}
    </form>
  );
}

export default PredictOutputTaskView;
