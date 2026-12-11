import { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Lightbulb } from 'lucide-react';
import type { Task, TaskType } from '@/types/content';
import type { TaskEvaluationResult } from '@/engine/evaluator';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { PredictOutputTaskView } from './PredictOutputTaskView';
import { ParsonsTaskView } from './ParsonsTaskView';
import { MultipleChoiceTaskView } from './MultipleChoiceTaskView';
import { FillBlankTaskView } from './FillBlankTaskView';
import { CodeTaskView } from './CodeTaskView';

export interface TaskAttemptReport {
  passed: boolean;
  hintsUsed: number;
  evaluation: TaskEvaluationResult;
}

export interface TaskRunnerHostProps {
  task: Task;
  theme: 'light' | 'dark';
  onAttempt: (result: TaskAttemptReport) => void;
  submitLabel?: string;
  initialSolved?: boolean;
}

const TASK_TYPE_LABELS: Record<TaskType, string> = {
  'predict-output': 'Ausgabe vorhersagen',
  parsons: 'Bausteine sortieren',
  'multiple-choice': 'Verständnisfrage',
  'fill-blank': 'Lückentext',
  debug: 'Fehler finden',
  'code-write': 'Code schreiben',
  'code-extend': 'Code erweitern',
};

function isCodeTask(task: Task): boolean {
  return (
    task.type === 'debug' ||
    task.type === 'code-write' ||
    task.type === 'code-extend'
  );
}

/**
 * Einheitlicher Aufgaben-Host für alle 7 Aufgabentypen.
 * Wird sowohl im geführten `LessonPage`-Player als auch in `ReviewPage` (SM-2) genutzt.
 */
export function TaskRunnerHost({
  task,
  theme,
  onAttempt,
  submitLabel,
  initialSolved = false,
}: TaskRunnerHostProps) {
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isSolved, setIsSolved] = useState(initialSolved);

  useEffect(() => {
    setHintsUsed(0);
    setIsSolved(initialSolved);
  }, [task.id, initialSolved]);

  const handleRevealHint = useCallback(() => {
    setHintsUsed((prev) => Math.min(task.hints.length, prev + 1));
  }, [task.hints.length]);

  const handleEvaluation = useCallback(
    (evaluation: TaskEvaluationResult) => {
      if (evaluation.passed) {
        setIsSolved(true);
      }
      onAttempt({
        passed: evaluation.passed,
        hintsUsed,
        evaluation,
      });
    },
    [onAttempt, hintsUsed],
  );

  const codeTaskActive = isCodeTask(task);
  const xpValue = task.xpReward ?? 10;

  return (
    <section
      aria-label={task.title}
      className="flex flex-col gap-4 rounded-[12px] border p-4 sm:p-6"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Aufgabenkopf: ruhiges Typ-Label, Titel, XP & Gelöst-Status */}
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center rounded-[6px] border px-2 py-1 text-xs font-medium"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {TASK_TYPE_LABELS[task.type]}
            </span>
            <span
              className="font-mono text-xs tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              +{xpValue} XP
            </span>
          </div>

          {isSolved && (
            <span
              className="inline-flex items-center gap-1 rounded-[6px] border px-2 py-1 text-xs font-medium"
              style={{
                backgroundColor: 'var(--success-soft)',
                borderColor: 'var(--success)',
                color: 'var(--success)',
              }}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Gelöst</span>
            </span>
          )}
        </div>

        <h2
          className="m-0 text-lg font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          {task.title}
        </h2>

        <MarkdownView markdown={task.prompt} />
      </header>

      {/* Gestufte Hinweise für Nicht-Code-Aufgaben (CodeTaskView zeigt den Schalter im Editor-Kopf) */}
      {!codeTaskActive && task.hints.length > 0 && (
        <div className="flex flex-col gap-2">
          <div>
            <button
              type="button"
              onClick={handleRevealHint}
              disabled={hintsUsed >= task.hints.length}
              className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-[8px] border px-3 text-xs font-medium transition-[opacity] duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Lightbulb className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>
                {hintsUsed === 0
                  ? 'Hinweis anzeigen'
                  : hintsUsed < task.hints.length
                    ? `Nächster Hinweis (${hintsUsed}/${task.hints.length})`
                    : 'Alle Hinweise angezeigt'}
              </span>
            </button>
          </div>

          {hintsUsed > 0 && (
            <div className="flex flex-col gap-2">
              {task.hints.slice(0, hintsUsed).map((hint, index) => (
                <div
                  key={`${task.id}-host-hint-${index}`}
                  className="flex items-start gap-2 rounded-[10px] border p-3 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <Lightbulb
                    className="mt-1 h-4 w-4 shrink-0"
                    strokeWidth={1.5}
                    style={{ color: 'var(--text-muted)' }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <MarkdownView markdown={hint} className="text-sm" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Aufgabenspezifische Interaktions-Ansicht */}
      <div>
        {task.type === 'predict-output' && (
          <PredictOutputTaskView
            task={task}
            onEvaluation={handleEvaluation}
            submitLabel={submitLabel}
            initialSolved={initialSolved}
          />
        )}

        {task.type === 'parsons' && (
          <ParsonsTaskView
            task={task}
            onEvaluation={handleEvaluation}
            submitLabel={submitLabel}
            initialSolved={initialSolved}
          />
        )}

        {task.type === 'multiple-choice' && (
          <MultipleChoiceTaskView
            task={task}
            onEvaluation={handleEvaluation}
            submitLabel={submitLabel}
            initialSolved={initialSolved}
          />
        )}

        {task.type === 'fill-blank' && (
          <FillBlankTaskView
            task={task}
            onEvaluation={handleEvaluation}
            submitLabel={submitLabel}
            initialSolved={initialSolved}
          />
        )}

        {(task.type === 'debug' ||
          task.type === 'code-write' ||
          task.type === 'code-extend') && (
          <CodeTaskView
            task={task}
            theme={theme}
            onEvaluation={handleEvaluation}
            submitLabel={submitLabel}
            hintsUsed={hintsUsed}
            onRevealHint={handleRevealHint}
          />
        )}
      </div>

      {/* Ruhige Erklärungs-Karte nach erfolgreichem Lösen */}
      {isSolved && task.explanation.trim().length > 0 && (
        <aside
          aria-label="Erklärung zur Lösung"
          className="flex items-start gap-3 rounded-[10px] border p-4"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <BookOpen
            className="mt-1 h-4 w-4 shrink-0"
            strokeWidth={1.5}
            style={{ color: 'var(--success)' }}
            aria-hidden="true"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h3
              className="m-0 text-sm font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Warum das funktioniert
            </h3>
            <MarkdownView markdown={task.explanation} className="text-sm" />
          </div>
        </aside>
      )}
    </section>
  );
}

export default TaskRunnerHost;
