import { useEffect, useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Send } from 'lucide-react';
import type { MultipleChoiceTask } from '@/types/content';
import { evaluateMultipleChoice, type TaskEvaluationResult } from '@/engine/evaluator';
import { MarkdownView } from '@/components/markdown/MarkdownView';

export interface MultipleChoiceTaskViewProps {
  task: MultipleChoiceTask;
  /** Wird nach jeder Prüfung mit dem Auswertungsergebnis aufgerufen. */
  onEvaluation: (evaluation: TaskEvaluationResult) => void;
  /** Optionales Button-Label (Standard: `'Antwort prüfen'`). */
  submitLabel?: string;
  /** Zeigt beim erneuten Öffnen direkt die richtige Lösung markiert. */
  initialSolved?: boolean;
}

/**
 * Aufgabe 4: Verständnisfrage (`multiple-choice`) mit Einzel- oder Mehrfachauswahl.
 * Zeigt zu jeder gewählten Antwort direkt das spezifische Lernfeedback (`option.feedback`).
 */
export function MultipleChoiceTaskView({
  task,
  onEvaluation,
  submitLabel = 'Antwort prüfen',
  initialSolved = false,
}: MultipleChoiceTaskViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    initialSolved ? [...task.correctOptionIds] : [],
  );
  const [evaluation, setEvaluation] = useState<TaskEvaluationResult | null>(() =>
    initialSolved ? evaluateMultipleChoice(task, task.correctOptionIds) : null,
  );

  useEffect(() => {
    if (initialSolved) {
      setSelectedIds([...task.correctOptionIds]);
      setEvaluation(evaluateMultipleChoice(task, task.correctOptionIds));
    } else {
      setSelectedIds([]);
      setEvaluation(null);
    }
  }, [task, initialSolved]);

  const allowMultiple = task.allowMultiple === true;

  function toggleOption(optionId: string) {
    setSelectedIds((prev) => {
      if (!allowMultiple) {
        return [optionId];
      }
      return prev.includes(optionId)
        ? prev.filter((id) => id !== optionId)
        : [...prev, optionId];
    });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const result = evaluateMultipleChoice(task, selectedIds);
    setEvaluation(result);
    onEvaluation(result);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {task.codeSnippet && (
        <div
          className="overflow-hidden rounded-[12px] border"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div
            className="border-b px-4 py-2 font-mono text-xs"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            {task.codeSnippet.language.toUpperCase()}
          </div>
          <pre
            className="m-0 overflow-x-auto p-4 font-mono text-sm leading-relaxed"
            style={{ color: 'var(--text-primary)' }}
          >
            <code>{task.codeSnippet.code}</code>
          </pre>
        </div>
      )}

      {allowMultiple && (
        <p className="m-0 text-xs" style={{ color: 'var(--text-muted)' }}>
          Mehrere Antworten können zutreffen
        </p>
      )}

      <div
        role={allowMultiple ? 'group' : 'radiogroup'}
        aria-label="Antwortmöglichkeiten"
        className="flex flex-col gap-2"
      >
        {task.options.map((option) => {
          const isSelected = selectedIds.includes(option.id);
          const optionFeedback = evaluation?.optionFeedback?.[option.id];
          const isCorrectOption = task.correctOptionIds.includes(option.id);
          const showFeedback = Boolean(optionFeedback);

          const cardBorderColor = showFeedback
            ? isCorrectOption
              ? 'var(--success)'
              : 'var(--warning)'
            : isSelected
              ? 'var(--accent-primary)'
              : 'var(--border-subtle)';

          const cardBg = showFeedback
            ? isCorrectOption
              ? 'var(--success-soft)'
              : 'var(--warning-soft)'
            : isSelected
              ? 'var(--accent-soft)'
              : 'var(--bg-surface)';

          return (
            <div key={option.id} className="flex flex-col gap-2">
              <button
                type="button"
                role={allowMultiple ? 'checkbox' : 'radio'}
                aria-checked={isSelected}
                onClick={() => toggleOption(option.id)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-[10px] border p-3 text-left text-sm transition-[background-color,border-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                style={{
                  backgroundColor: cardBg,
                  borderColor: cardBorderColor,
                  color: 'var(--text-primary)',
                  transitionTimingFunction: 'var(--ease-apple)',
                }}
              >
                {/* Auswahl-Indikator (Kreis für Single-Choice, Quadrat für Multiple-Choice) */}
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 shrink-0 items-center justify-center border ${
                    allowMultiple ? 'rounded-[4px]' : 'rounded-full'
                  }`}
                  style={{
                    borderColor: isSelected
                      ? 'var(--accent-primary)'
                      : 'var(--border-default)',
                    backgroundColor: isSelected
                      ? 'var(--accent-primary)'
                      : 'transparent',
                    color: '#ffffff',
                  }}
                >
                  {isSelected &&
                    (allowMultiple ? (
                      <Check className="h-3 w-3" strokeWidth={2.2} />
                    ) : (
                      <span className="h-[6px] w-[6px] rounded-full bg-white" />
                    ))}
                </span>

                <span className="min-w-0 flex-1 break-words font-mono text-sm">
                  {option.label}
                </span>
              </button>

              {/* Spezifisches Lernfeedback direkt unter der gewählten Option */}
              {optionFeedback && (
                <div
                  className="ml-4 rounded-[8px] border px-3 py-2 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: isCorrectOption
                      ? 'var(--success)'
                      : 'var(--warning)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <MarkdownView markdown={optionFeedback} className="text-sm" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={selectedIds.length === 0}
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
          className="flex items-start gap-3 rounded-[10px] border p-3 text-sm"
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
            style={{ color: evaluation.passed ? 'var(--success)' : 'var(--warning)' }}
            aria-hidden="true"
          />
          <p className="m-0 font-medium">{evaluation.feedback}</p>
        </div>
      )}
    </form>
  );
}

export default MultipleChoiceTaskView;
