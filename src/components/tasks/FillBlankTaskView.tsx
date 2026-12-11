import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Send } from 'lucide-react';
import type { FillBlankSlot, FillBlankTask } from '@/types/content';
import { evaluateFillBlank, type TaskEvaluationResult } from '@/engine/evaluator';

export interface FillBlankTaskViewProps {
  task: FillBlankTask;
  /** Wird nach jeder Prüfung mit dem Ergebnis pro Lücke aufgerufen. */
  onEvaluation: (evaluation: TaskEvaluationResult) => void;
  /** Optionales Button-Label (Standard: `'Lücken prüfen'`). */
  submitLabel?: string;
  /** Zeigt den gelösten Zustand beim erneuten Öffnen direkt an. */
  initialSolved?: boolean;
}

type TemplateSegment =
  | { kind: 'text'; value: string }
  | { kind: 'blank'; blankId: string };

const PLACEHOLDER_SPLIT_REGEX = /(\{\{[a-zA-Z0-9_-]+\}\})/g;
const PLACEHOLDER_ID_REGEX = /^\{\{([a-zA-Z0-9_-]+)\}\}$/;

function parseCodeTemplate(codeTemplate: string): TemplateSegment[] {
  const parts = codeTemplate.split(PLACEHOLDER_SPLIT_REGEX);
  const segments: TemplateSegment[] = [];

  for (const part of parts) {
    if (part.length === 0) {
      continue;
    }
    const idMatch = part.match(PLACEHOLDER_ID_REGEX);
    if (idMatch) {
      segments.push({ kind: 'blank', blankId: idMatch[1] });
    } else {
      segments.push({ kind: 'text', value: part });
    }
  }

  return segments;
}

function buildInitialAnswers(task: FillBlankTask, solved: boolean): Record<string, string> {
  const initial: Record<string, string> = {};
  for (const blank of task.blanks) {
    initial[blank.id] = solved ? (blank.acceptedAnswers[0] ?? '') : '';
  }
  return initial;
}

/**
 * Aufgabe 5: Lückentext im Code (`fill-blank`).
 * Ersetzt `{{blankId}}`-Platzhalter direkt im Code durch Inline-Eingabefelder.
 */
export function FillBlankTaskView({
  task,
  onEvaluation,
  submitLabel = 'Lücken prüfen',
  initialSolved = false,
}: FillBlankTaskViewProps) {
  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    buildInitialAnswers(task, initialSolved),
  );
  const [evaluation, setEvaluation] = useState<TaskEvaluationResult | null>(() =>
    initialSolved ? evaluateFillBlank(task, buildInitialAnswers(task, true)) : null,
  );

  useEffect(() => {
    const nextAnswers = buildInitialAnswers(task, initialSolved);
    setAnswers(nextAnswers);
    setEvaluation(initialSolved ? evaluateFillBlank(task, nextAnswers) : null);
  }, [task, initialSolved]);

  const segments = useMemo(() => parseCodeTemplate(task.codeTemplate), [task.codeTemplate]);
  const blankById = useMemo(
    () => new Map<string, FillBlankSlot>(task.blanks.map((b) => [b.id, b])),
    [task.blanks],
  );

  function handleAnswerChange(blankId: string, nextValue: string) {
    setAnswers((prev) => ({
      ...prev,
      [blankId]: nextValue,
    }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const result = evaluateFillBlank(task, answers);
    setEvaluation(result);
    onEvaluation(result);
  }

  const allFilled = task.blanks.every((blank) => (answers[blank.id] ?? '').trim().length > 0);
  const failedBlanks = task.blanks.filter(
    (blank) => evaluation?.blankResults && evaluation.blankResults[blank.id] === false,
  );

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
            {task.language.toUpperCase()} · Lückentext
          </span>
          <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {task.blanks.length === 1 ? '1 Lücke' : `${task.blanks.length} Lücken`}
          </span>
        </div>

        <div
          className="overflow-x-auto p-4 font-mono text-sm leading-loose whitespace-pre-wrap"
          style={{ color: 'var(--text-primary)' }}
        >
          {segments.map((segment, index) => {
            if (segment.kind === 'text') {
              return <span key={`seg-${index}`}>{segment.value}</span>;
            }

            const blank = blankById.get(segment.blankId);
            const value = answers[segment.blankId] ?? '';
            const placeholder = blank?.placeholder ?? segment.blankId;
            const charWidth = Math.max(value.length, placeholder.length, 6) + 2;
            const status = evaluation?.blankResults?.[segment.blankId];

            const borderColor =
              status === true
                ? 'var(--success)'
                : status === false
                  ? 'var(--warning)'
                  : 'var(--border-default)';

            const backgroundColor =
              status === true
                ? 'var(--success-soft)'
                : status === false
                  ? 'var(--warning-soft)'
                  : 'var(--bg-surface)';

            return (
              <input
                key={`blank-${segment.blankId}-${index}`}
                type="text"
                value={value}
                onChange={(event) => handleAnswerChange(segment.blankId, event.target.value)}
                placeholder={placeholder}
                aria-label={`Lücke ${placeholder}`}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                style={{
                  width: `${charWidth}ch`,
                  borderColor,
                  backgroundColor,
                  color: 'var(--text-primary)',
                }}
                className="mx-1 inline-block rounded-[6px] border px-2 py-1 align-baseline font-mono text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)]"
              />
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={!allFilled}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] px-4 text-sm font-medium text-white transition-[background-color,opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          style={{
            backgroundColor: 'var(--accent-primary)',
            transitionTimingFunction: 'var(--ease-apple)',
          }}
        >
          <Send className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>{submitLabel}</span>
        </button>
      </div>

      {evaluation && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-2 rounded-[10px] border p-3 text-sm"
          style={{
            backgroundColor: evaluation.passed
              ? 'var(--success-soft)'
              : 'var(--warning-soft)',
            borderColor: evaluation.passed ? 'var(--success)' : 'var(--warning)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="flex items-start gap-3">
            {evaluation.passed ? (
              <CheckCircle2
                className="mt-1 h-4 w-4 shrink-0"
                strokeWidth={1.5}
                style={{ color: 'var(--success)' }}
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-1 h-4 w-4 shrink-0"
                strokeWidth={1.5}
                style={{ color: 'var(--warning)' }}
                aria-hidden="true"
              />
            )}
            <p className="m-0 font-medium">{evaluation.feedback}</p>
          </div>

          {failedBlanks.length > 0 && (
            <ul
              className="m-0 flex list-none flex-col gap-1 pl-7 text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              {failedBlanks.map((blank, idx) => (
                <li key={blank.id}>
                  Lücke {blank.placeholder ? `„${blank.placeholder}“` : `#${idx + 1}`}: Prüfe
                  Schreibweise{blank.caseSensitive ? ' (Groß-/Kleinschreibung beachten)' : ''}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}

export default FillBlankTaskView;
