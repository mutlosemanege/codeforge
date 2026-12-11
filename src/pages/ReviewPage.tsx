/**
 * Spaced-Repetition-Sitzung („Schwache Themen wiederholen“) nach SM-2.
 *
 * Funktionsweise:
 * - Lädt alle fälligen `ReviewItem`-Einträge sortiert nach `sortDueReviews`
 *   (älteste / am häufigsten verfehlte Konzepte zuerst).
 * - Sucht die zugehörige Aufgabe per `findLessonById(catalog, item.lessonId)` heraus
 *   und stellt sie über `TaskRunnerHost` dar.
 * - Nach dem Lösen wird das Ergebnis mit `qualityFromAttempt(...)` an
 *   `recordReviewResult(item.id, quality)` gemeldet, wodurch SM-2 das nächste
 *   Wiederholungsintervall automatisch neu berechnet.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import type { ReviewItem } from '@/types/progress';
import { findLessonById, type LoadedCatalog } from '@/content/loader';
import { useProgress } from '@/storage/progressStore';
import { qualityFromAttempt, sortDueReviews } from '@/storage/spacedRepetition';
import type { ResolvedTheme } from '@/components/layout/Header';
import {
  TaskRunnerHost,
  type TaskAttemptReport,
} from '@/components/tasks/TaskRunnerHost';

export interface ReviewPageProps {
  catalog: LoadedCatalog | null;
  theme: ResolvedTheme;
  onBackToPath: () => void;
  onPathActivity?: (units?: number) => void;
}

interface CompletedCardSummary {
  awardedXp: number;
  intervalDays: number;
}

export function ReviewPage({ catalog, theme, onBackToPath, onPathActivity }: ReviewPageProps) {
  const { hydrated, reviews, recordReviewResult } = useProgress();

  const [sessionQueue, setSessionQueue] = useState<ReviewItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [attemptCount, setAttemptCount] = useState(0);
  const [completedSummary, setCompletedSummary] = useState<CompletedCardSummary | null>(
    null,
  );
  const [sessionCompletedCount, setSessionCompletedCount] = useState(0);

  const initializedRef = useRef(false);

  // Sitzungs-Warteschlange einmalig nach Hydrierung aus `sortDueReviews` aufbauen,
  // damit eine gelöste Karte sichtbar bleibt, bis man selbst auf „Nächste Wiederholung“ klickt.
  useEffect(() => {
    if (!hydrated || initializedRef.current) {
      return;
    }
    initializedRef.current = true;
    const due = sortDueReviews(reviews);
    setSessionQueue(due);
    setCurrentIndex(0);
    setAttemptCount(0);
    setCompletedSummary(null);
  }, [hydrated, reviews]);

  const resolvedQueue = useMemo(() => {
    if (!catalog) {
      return [];
    }
    return sessionQueue
      .map((item) => {
        const found = findLessonById(catalog, item.lessonId);
        const task = found?.lesson.tasks.find((candidate) => candidate.id === item.taskId);
        if (!found || !task) {
          return null;
        }
        return {
          reviewItem: item,
          courseTitle: found.course.shortTitle,
          lessonTitle: found.lesson.title,
          task,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [catalog, sessionQueue]);

  const currentEntry = resolvedQueue[currentIndex] ?? null;

  const handleAttempt = useCallback(
    async (report: TaskAttemptReport) => {
      if (!currentEntry) {
        return;
      }

      const nextAttempts = attemptCount + 1;
      setAttemptCount(nextAttempts);

      const quality = qualityFromAttempt({
        passed: report.passed,
        attemptCount: nextAttempts,
        hintsUsed: report.hintsUsed,
      });

      const outcome = await recordReviewResult(currentEntry.reviewItem.id, quality);

      if (report.passed) {
        setCompletedSummary({
          awardedXp: outcome.awardedXp,
          intervalDays: outcome.reviewItem?.intervalDays ?? 1,
        });
        setSessionCompletedCount((count) => count + 1);
        onPathActivity?.(1);
      }
    },
    [attemptCount, currentEntry, onPathActivity, recordReviewResult],
  );

  const handleNextCard = useCallback(() => {
    setCurrentIndex((idx) => idx + 1);
    setAttemptCount(0);
    setCompletedSummary(null);
  }, []);

  const handleReloadDueQueue = useCallback(() => {
    const due = sortDueReviews(reviews);
    setSessionQueue(due);
    setCurrentIndex(0);
    setAttemptCount(0);
    setCompletedSummary(null);
    setSessionCompletedCount(0);
  }, [reviews]);

  const remainingDueNow = sortDueReviews(reviews).length;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        {/* Kopfzeile */}
        <header
          className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border p-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToPath}
              className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-2 text-xs font-medium transition-[opacity] duration-150 hover:opacity-85"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Lernpfad</span>
            </button>
            <div>
              <h1
                className="m-0 text-base font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Schwache Themen wiederholen
              </h1>
              <p className="m-0 text-xs" style={{ color: 'var(--text-muted)' }}>
                Aufgaben, bei denen du zuletzt gestolpert bist, kehren hier gezielt zurück.
              </p>
            </div>
          </div>

          {resolvedQueue.length > 0 && currentEntry && (
            <span
              className="font-mono text-xs font-medium tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {currentIndex + 1} / {resolvedQueue.length}
            </span>
          )}
        </header>

        {/* Leerzustand: Alles aufgefrischt */}
        {(!currentEntry || resolvedQueue.length === 0) && (
          <section
            aria-label="Keine offenen Wiederholungen"
            className="flex flex-col items-start gap-4 rounded-[12px] border p-6"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-3">
              <CheckCircle2
                className="h-4 w-4 shrink-0"
                strokeWidth={1.5}
                style={{ color: 'var(--success)' }}
                aria-hidden="true"
              />
              <h2
                className="m-0 text-base font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Alles aufgefrischt – aktuell keine offenen Wiederholungen
              </h2>
            </div>

            <p
              className="m-0 text-sm leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              {sessionCompletedCount > 0
                ? `Stark gemacht – du hast gerade ${sessionCompletedCount} ${sessionCompletedCount === 1 ? 'Wiederholung' : 'Wiederholungen'} abgeschlossen.`
                : 'Sobald eine Aufgabe in einer Lektion etwas kniffliger war, landet ihr Konzept automatisch hier zum Festigen.'}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onBackToPath}
                className="inline-flex h-10 items-center gap-2 rounded-[8px] px-4 text-sm font-medium text-white transition-[opacity] duration-150 hover:opacity-90"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  transitionTimingFunction: 'var(--ease-apple)',
                }}
              >
                <span>Zurück zum Lernpfad</span>
              </button>

              {remainingDueNow > 0 && (
                <button
                  type="button"
                  onClick={handleReloadDueQueue}
                  className="inline-flex h-10 items-center gap-2 rounded-[8px] border px-4 text-sm font-medium"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>Noch {remainingDueNow} fällige laden</span>
                </button>
              )}
            </div>
          </section>
        )}

        {/* Aktive Wiederholungskarte */}
        {currentEntry && (
          <div className="flex flex-col gap-4">
            <div
              className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              <span>
                {currentEntry.courseTitle} · {currentEntry.lessonTitle}
              </span>
              <span className="font-mono tabular-nums">
                Konzept: {currentEntry.reviewItem.conceptTag} · Bisherige Fehler:{' '}
                {currentEntry.reviewItem.errorCount}
              </span>
            </div>

            <TaskRunnerHost
              key={`${currentEntry.reviewItem.id}-${currentIndex}`}
              task={currentEntry.task}
              theme={theme}
              submitLabel="Wiederholung prüfen"
              onAttempt={(report) => {
                void handleAttempt(report);
              }}
            />

            {completedSummary ? (
              <div
                className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border p-4"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--success)',
                }}
              >
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.5}
                    style={{ color: 'var(--success)' }}
                    aria-hidden="true"
                  />
                  <span style={{ color: 'var(--text-primary)' }}>
                    Gespeichert · Nächste Wiederholung in{' '}
                    <strong className="font-mono tabular-nums">
                      {completedSummary.intervalDays}{' '}
                      {completedSummary.intervalDays === 1 ? 'Tag' : 'Tagen'}
                    </strong>
                    {completedSummary.awardedXp > 0
                      ? ` · +${completedSummary.awardedXp} XP`
                      : ''}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleNextCard}
                  className="inline-flex h-10 items-center gap-2 rounded-[8px] px-4 text-sm font-medium text-white transition-[opacity] duration-150 hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    transitionTimingFunction: 'var(--ease-apple)',
                  }}
                >
                  <span>
                    {currentIndex + 1 < resolvedQueue.length
                      ? 'Nächste Wiederholung'
                      : 'Sitzung abschließen'}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={handleNextCard}
                  className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-3 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span>Vorerst überspringen</span>
                  <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
  );
}

export default ReviewPage;
