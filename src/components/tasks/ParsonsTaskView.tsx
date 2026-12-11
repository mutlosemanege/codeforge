import { useEffect, useMemo, useState, type DragEvent, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  GripVertical,
  Plus,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import type { ParsonsBlock, ParsonsTask } from '@/types/content';
import {
  evaluateParsons,
  type OrderedParsonsItem,
  type TaskEvaluationResult,
} from '@/engine/evaluator';

export interface ParsonsTaskViewProps {
  task: ParsonsTask;
  /** Wird nach jeder Prüfung der Reihenfolge aufgerufen. */
  onEvaluation: (evaluation: TaskEvaluationResult) => void;
  /** Optionales Button-Label (Standard: `'Reihenfolge prüfen'`). */
  submitLabel?: string;
  /** Zeigt beim erneuten Öffnen direkt die gelöste Reihenfolge. */
  initialSolved?: boolean;
}

/** Deterministischer String-Hash (FNV-1a) für reproduzierbares Mischen anhand der `task.id`. */
function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Deterministischer Mulberry32-Zufallsgenerator. */
function createPrng(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mischt Bausteine deterministisch pro `task.id` und vermeidet eine zufällig bereits gelöste Reihenfolge. */
function shuffleBlocksDeterministically(
  blocks: ParsonsBlock[],
  taskId: string,
  solutionOrder: string[],
): ParsonsBlock[] {
  const copy = [...blocks];
  const rand = createPrng(hashSeed(taskId));

  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  // Sicherstellen, dass die Startreihenfolge nicht zufällig 1:1 der Lösung entspricht
  if (
    copy.length > 1 &&
    copy.length === solutionOrder.length &&
    copy.every((block, idx) => block.id === solutionOrder[idx])
  ) {
    const first = copy.shift();
    if (first) {
      copy.push(first);
    }
  }

  return copy;
}

function buildSolvedItems(
  task: ParsonsTask,
  blockById: Map<string, ParsonsBlock>,
): OrderedParsonsItem[] {
  return task.solutionOrder.map((id) => ({
    id,
    indentLevel: blockById.get(id)?.indentLevel ?? 0,
  }));
}

type DragPayload =
  | { source: 'pool'; blockId: string }
  | { source: 'solution'; index: number };

/**
 * Aufgabe 2: Parsons-Puzzle (`parsons`).
 * Unterstützt Drag-and-Drop sowie barrierefreie Klick- und Tastatursteuerung
 * für Reihenfolge und optionale Einrückung.
 */
export function ParsonsTaskView({
  task,
  onEvaluation,
  submitLabel = 'Reihenfolge prüfen',
  initialSolved = false,
}: ParsonsTaskViewProps) {
  const blockById = useMemo(
    () => new Map(task.blocks.map((block) => [block.id, block])),
    [task.blocks],
  );

  const shuffledBlocks = useMemo(
    () => shuffleBlocksDeterministically(task.blocks, task.id, task.solutionOrder),
    [task.blocks, task.id, task.solutionOrder],
  );

  const [solutionItems, setSolutionItems] = useState<OrderedParsonsItem[]>(() =>
    initialSolved ? buildSolvedItems(task, blockById) : [],
  );
  const [evaluation, setEvaluation] = useState<TaskEvaluationResult | null>(() =>
    initialSolved ? evaluateParsons(task, buildSolvedItems(task, blockById)) : null,
  );
  const [dragged, setDragged] = useState<DragPayload | null>(null);

  useEffect(() => {
    if (initialSolved) {
      const solved = buildSolvedItems(task, blockById);
      setSolutionItems(solved);
      setEvaluation(evaluateParsons(task, solved));
    } else {
      setSolutionItems([]);
      setEvaluation(null);
    }
    setDragged(null);
  }, [task, blockById, initialSolved]);

  const shouldCheckIndent = task.checkIndentation ?? task.language === 'python';
  const placedIds = new Set(solutionItems.map((item) => item.id));
  const poolBlocks = shuffledBlocks.filter((block) => !placedIds.has(block.id));

  function addToSolution(blockId: string, targetIndex?: number) {
    setSolutionItems((prev) => {
      if (prev.some((item) => item.id === blockId)) {
        return prev;
      }
      const nextItem: OrderedParsonsItem = { id: blockId, indentLevel: 0 };
      if (targetIndex === undefined || targetIndex < 0 || targetIndex >= prev.length) {
        return [...prev, nextItem];
      }
      const copy = [...prev];
      copy.splice(targetIndex, 0, nextItem);
      return copy;
    });
  }

  function removeFromSolution(index: number) {
    setSolutionItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  function moveSolutionItem(fromIndex: number, toIndex: number) {
    setSolutionItems((prev) => {
      if (
        fromIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex < 0 ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  }

  function adjustIndent(index: number, delta: -1 | 1) {
    setSolutionItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) {
          return item;
        }
        const current = item.indentLevel ?? 0;
        const nextLevel = Math.max(0, Math.min(4, current + delta));
        return { ...item, indentLevel: nextLevel };
      }),
    );
  }

  function handleReset() {
    setSolutionItems([]);
    setEvaluation(null);
  }

  function handleCheck() {
    const result = evaluateParsons(task, solutionItems);
    setEvaluation(result);
    onEvaluation(result);
  }

  function handleDragStart(event: DragEvent<HTMLElement>, payload: DragPayload) {
    setDragged(payload);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', JSON.stringify(payload));
  }

  function readDragPayload(event: DragEvent<HTMLElement>): DragPayload | null {
    if (dragged) {
      return dragged;
    }
    try {
      const raw = event.dataTransfer.getData('text/plain');
      if (!raw) {
        return null;
      }
      return JSON.parse(raw) as DragPayload;
    } catch {
      return null;
    }
  }

  function handleDropOnSolution(event: DragEvent<HTMLElement>, targetIndex?: number) {
    event.preventDefault();
    event.stopPropagation();
    const payload = readDragPayload(event);
    setDragged(null);
    if (!payload) {
      return;
    }
    if (payload.source === 'pool') {
      addToSolution(payload.blockId, targetIndex);
    } else if (targetIndex !== undefined) {
      moveSolutionItem(payload.index, targetIndex);
    }
  }

  function handleDropOnPool(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    const payload = readDragPayload(event);
    setDragged(null);
    if (payload && payload.source === 'solution') {
      removeFromSolution(payload.index);
    }
  }

  function handleSolutionKeyDown(event: KeyboardEvent<HTMLDivElement>, index: number) {
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveSolutionItem(index, index - 1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveSolutionItem(index, index + 1);
    } else if (shouldCheckIndent && event.key === 'ArrowLeft') {
      event.preventDefault();
      adjustIndent(index, -1);
    } else if (shouldCheckIndent && event.key === 'ArrowRight') {
      event.preventDefault();
      adjustIndent(index, 1);
    } else if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      removeFromSolution(index);
    }
  }

  // Sanfte Hinweise pro platziertem Baustein nach der Auswertung
  function getItemIssueLabel(item: OrderedParsonsItem, index: number): string | null {
    if (!evaluation || evaluation.passed) {
      return null;
    }
    const block = blockById.get(item.id);
    if (block?.isDistractor) {
      return 'Ablenkungs-Baustein – wird hier nicht benötigt';
    }
    if (index < task.solutionOrder.length && item.id !== task.solutionOrder[index]) {
      return 'Reihenfolge an dieser Stelle prüfen';
    }
    if (
      shouldCheckIndent &&
      block &&
      (item.indentLevel ?? 0) !== (block.indentLevel ?? 0)
    ) {
      return 'Einrückung prüfen';
    }
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Linke Spalte: Bausteine-Vorrat */}
        <section
          aria-label="Verfügbare Code-Bausteine"
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDropOnPool}
          className="flex flex-col gap-3 rounded-[12px] border p-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <h3
              className="m-0 text-sm font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              Bausteine
            </h3>
            <span
              className="font-mono text-xs tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {poolBlocks.length} verfügbar
            </span>
          </div>

          {poolBlocks.length === 0 ? (
            <p className="m-0 py-4 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Alle Bausteine wurden in deine Lösung übernommen
            </p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {poolBlocks.map((block) => (
                <li key={block.id}>
                  <div
                    draggable
                    onDragStart={(event) =>
                      handleDragStart(event, { source: 'pool', blockId: block.id })
                    }
                    className="flex items-center justify-between gap-2 rounded-[10px] border p-3 transition-[border-color,background-color] duration-150"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                      transitionTimingFunction: 'var(--ease-apple)',
                    }}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <GripVertical
                        className="h-4 w-4 shrink-0 cursor-grab"
                        strokeWidth={1.5}
                        style={{ color: 'var(--text-muted)' }}
                        aria-hidden="true"
                      />
                      <code
                        className="min-w-0 flex-1 overflow-x-auto whitespace-pre font-mono text-xs"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {block.code}
                      </code>
                    </div>

                    <button
                      type="button"
                      onClick={() => addToSolution(block.id)}
                      aria-label={`Baustein ${block.code.trim()} zur Lösung hinzufügen`}
                      title="Zur Lösung hinzufügen"
                      className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border transition-[border-color,color] duration-150 hover:border-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)]"
                      style={{
                        backgroundColor: 'var(--bg-raised)',
                        borderColor: 'var(--border-default)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Rechte Spalte: Deine Lösung */}
        <section
          aria-label="Deine zusammengesetzte Lösung"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => handleDropOnSolution(event)}
          className="flex flex-col gap-3 rounded-[12px] border p-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <h3
              className="m-0 text-sm font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              Deine Lösung
            </h3>
            <span
              className="font-mono text-xs tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {solutionItems.length} / {task.solutionOrder.length} Zeilen
            </span>
          </div>

          {solutionItems.length === 0 ? (
            <div
              className="flex min-h-[144px] items-center justify-center rounded-[10px] border border-dashed p-4 text-center text-xs"
              style={{
                borderColor: 'var(--border-default)',
                color: 'var(--text-muted)',
              }}
            >
              Ziehe Bausteine hierher oder klicke links auf das Plus-Symbol
            </div>
          ) : (
            <ol className="m-0 flex list-none flex-col gap-2 p-0">
              {solutionItems.map((item, index) => {
                const block = blockById.get(item.id);
                if (!block) {
                  return null;
                }
                const indentLevel = item.indentLevel ?? 0;
                const issueLabel = getItemIssueLabel(item, index);
                const hasIssue = issueLabel !== null;

                return (
                  <li
                    key={item.id}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => handleDropOnSolution(event, index)}
                  >
                    <div
                      draggable
                      tabIndex={0}
                      onDragStart={(event) =>
                        handleDragStart(event, { source: 'solution', index })
                      }
                      onKeyDown={(event) => handleSolutionKeyDown(event, index)}
                      aria-label={`Zeile ${index + 1}: ${block.code.trim()}`}
                      className="flex flex-col gap-2 rounded-[10px] border p-3 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)]"
                      style={{
                        backgroundColor: hasIssue
                          ? 'var(--warning-soft)'
                          : 'var(--bg-elevated)',
                        borderColor: hasIssue ? 'var(--warning)' : 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className="flex min-w-0 flex-1 items-center gap-2"
                          style={{
                            paddingLeft: shouldCheckIndent
                              ? `${indentLevel * 16}px`
                              : undefined,
                          }}
                        >
                          <span
                            className="w-4 shrink-0 font-mono text-xs tabular-nums"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {index + 1}
                          </span>
                          <code
                            className="min-w-0 flex-1 overflow-x-auto whitespace-pre font-mono text-xs"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {block.code}
                          </code>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          {shouldCheckIndent && (
                            <>
                              <button
                                type="button"
                                onClick={() => adjustIndent(index, -1)}
                                disabled={indentLevel <= 0}
                                aria-label={`Zeile ${index + 1} weniger einrücken`}
                                title="Weniger einrücken"
                                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border disabled:cursor-not-allowed disabled:opacity-40"
                                style={{
                                  backgroundColor: 'var(--bg-raised)',
                                  borderColor: 'var(--border-subtle)',
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                              </button>
                              <button
                                type="button"
                                onClick={() => adjustIndent(index, 1)}
                                disabled={indentLevel >= 4}
                                aria-label={`Zeile ${index + 1} weiter einrücken`}
                                title="Weiter einrücken"
                                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border disabled:cursor-not-allowed disabled:opacity-40"
                                style={{
                                  backgroundColor: 'var(--bg-raised)',
                                  borderColor: 'var(--border-subtle)',
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => moveSolutionItem(index, index - 1)}
                            disabled={index === 0}
                            aria-label={`Zeile ${index + 1} nach oben`}
                            title="Hoch"
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border disabled:cursor-not-allowed disabled:opacity-40"
                            style={{
                              backgroundColor: 'var(--bg-raised)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
                          </button>

                          <button
                            type="button"
                            onClick={() => moveSolutionItem(index, index + 1)}
                            disabled={index === solutionItems.length - 1}
                            aria-label={`Zeile ${index + 1} nach unten`}
                            title="Runter"
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border disabled:cursor-not-allowed disabled:opacity-40"
                            style={{
                              backgroundColor: 'var(--bg-raised)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            <ArrowDown className="h-4 w-4" strokeWidth={1.5} />
                          </button>

                          <button
                            type="button"
                            onClick={() => removeFromSolution(index)}
                            aria-label={`Zeile ${index + 1} entfernen`}
                            title="Entfernen"
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border"
                            style={{
                              backgroundColor: 'var(--bg-raised)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-muted)',
                            }}
                          >
                            <X className="h-4 w-4" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>

                      {issueLabel && (
                        <p
                          className="m-0 pl-6 text-xs"
                          style={{ color: 'var(--warning)' }}
                        >
                          {issueLabel}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>

      {/* Aktionszeile */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCheck}
            disabled={solutionItems.length === 0}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] px-4 text-sm font-medium text-white transition-[background-color,opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--accent-primary)',
              transitionTimingFunction: 'var(--ease-apple)',
            }}
          >
            <Send className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{submitLabel}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={solutionItems.length === 0}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border px-3 text-sm font-medium transition-[opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>Zurücksetzen</span>
          </button>
        </div>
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
          <div className="flex flex-col gap-1">
            <p className="m-0 font-medium">{evaluation.feedback}</p>
            {!evaluation.passed && evaluation.details && (
              <p className="m-0 text-xs" style={{ color: 'var(--text-secondary)' }}>
                {evaluation.details}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ParsonsTaskView;
