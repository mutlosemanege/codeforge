import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  FolderKanban,
  Info,
  Lightbulb,
} from 'lucide-react';
import type { Lesson, LessonSection, MiniProject } from '@/types/content';
import type { LanguageId } from '@/types/domain';
import { useProgress } from '@/storage/progressStore';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import {
  TaskRunnerHost,
  type TaskAttemptReport,
} from '@/components/tasks/TaskRunnerHost';

export interface LessonPageProps {
  lesson: Lesson;
  nextLesson?: Lesson | null;
  nextProject?: MiniProject | null;
  theme: 'light' | 'dark';
  onBackToPath: () => void;
  onNavigateLesson: (lessonId: string) => void;
  onNavigateProject: (projectId: string) => void;
  /** Meldet gelöste Pfad-Aufgaben an den zentralen CodeForge-Streak-Zähler. */
  onPathActivity?: (units?: number) => void;
  /** Öffnet passende Karteikarten nach Abschluss der Lektion. */
  onOpenFlashcards?: (language: LanguageId) => void;
}

type LessonStep =
  | { kind: 'learn' }
  | { kind: 'task'; taskIndex: number }
  | { kind: 'complete' };

function getCalloutMeta(tone: NonNullable<LessonSection['callout']>['tone']) {
  switch (tone) {
    case 'tip':
      return {
        label: 'Tipp',
        Icon: Lightbulb,
        accent: 'var(--accent-primary)',
        bg: 'var(--accent-soft)',
      };
    case 'warning':
      return {
        label: 'Achtung',
        Icon: AlertTriangle,
        accent: 'var(--warning)',
        bg: 'var(--warning-soft)',
      };
    case 'note':
    default:
      return {
        label: 'Merke',
        Icon: Info,
        accent: 'var(--text-secondary)',
        bg: 'var(--bg-elevated)',
      };
  }
}

/**
 * Geführter Lektions-Player:
 * Schritt 0 („Konzept verstehen“) -> Aufgaben 1..N (`TaskRunnerHost`) -> Abschluss-Zusammenfassung.
 */
export function LessonPage({
  lesson,
  nextLesson,
  nextProject,
  theme,
  onBackToPath,
  onNavigateLesson,
  onNavigateProject,
  onPathActivity,
  onOpenFlashcards,
}: LessonPageProps) {
  const {
    profile,
    lessons: lessonProgressMap,
    markLessonOpened,
    recordTaskAttempt,
    completeLesson,
  } = useProgress();

  const [step, setStep] = useState<LessonStep>({ kind: 'learn' });
  const [sessionEarnedXp, setSessionEarnedXp] = useState(0);
  const [sessionSolvedIds, setSessionSolvedIds] = useState<string[]>([]);

  const savedProgress = lessonProgressMap[lesson.id];

  // Lektion als geöffnet vermerken und beim Lektionswechsel zurücksetzen
  useEffect(() => {
    setStep({ kind: 'learn' });
    setSessionEarnedXp(0);
    setSessionSolvedIds([]);
    void markLessonOpened({ lessonId: lesson.id, courseId: lesson.courseId });
  }, [lesson.id, lesson.courseId, markLessonOpened]);

  const completedTaskSet = useMemo(() => {
    const ids = new Set<string>(savedProgress?.completedTaskIds ?? []);
    for (const id of sessionSolvedIds) {
      ids.add(id);
    }
    return ids;
  }, [savedProgress?.completedTaskIds, sessionSolvedIds]);

  const handleTaskAttempt = useCallback(
    async (taskIndex: number, report: TaskAttemptReport) => {
      const task = lesson.tasks[taskIndex];
      if (!task) {
        return;
      }

      if (report.passed) {
        const alreadySolvedInSession = sessionSolvedIds.includes(task.id);
        setSessionSolvedIds((prev) =>
          prev.includes(task.id) ? prev : [...prev, task.id],
        );
        if (!alreadySolvedInSession) {
          onPathActivity?.(1);
        }
      }

      const outcome = await recordTaskAttempt({
        lessonId: lesson.id,
        courseId: lesson.courseId,
        taskId: task.id,
        conceptTag: task.conceptTag,
        passed: report.passed,
        hintsUsed: report.hintsUsed,
        xpReward: task.xpReward,
      });

      if (outcome.awardedXp > 0) {
        setSessionEarnedXp((prev) => prev + outcome.awardedXp);
      }
    },
    [lesson.id, lesson.courseId, lesson.tasks, onPathActivity, recordTaskAttempt, sessionSolvedIds],
  );

  const handleCompleteLesson = useCallback(async () => {
    const alreadyEarned = savedProgress?.earnedXp ?? 0;
    const bonusXp = Math.max(0, lesson.xpReward - alreadyEarned);
    const outcome = await completeLesson({
      lessonId: lesson.id,
      courseId: lesson.courseId,
      bonusXp,
    });
    if (outcome.awardedXp > 0) {
      setSessionEarnedXp((prev) => prev + outcome.awardedXp);
    }
    setStep({ kind: 'complete' });
  }, [completeLesson, lesson.courseId, lesson.id, lesson.xpReward, savedProgress?.earnedXp]);

  const activeTaskIndex = step.kind === 'task' ? step.taskIndex : -1;
  const activeTask = activeTaskIndex >= 0 ? lesson.tasks[activeTaskIndex] : null;
  const isActiveCodeTask =
    activeTask !== null &&
    (activeTask.type === 'debug' ||
      activeTask.type === 'code-write' ||
      activeTask.type === 'code-extend');
  const isActiveTaskSolved = activeTask ? completedTaskSet.has(activeTask.id) : false;
  const isLastTask =
    step.kind === 'task' && step.taskIndex === lesson.tasks.length - 1;

  const dailyGoalTarget = Math.max(1, profile.dailyGoalXp);
  const dailyGoalPercent = Math.min(
    100,
    Math.round((profile.todayXp / dailyGoalTarget) * 100),
  );

  return (
    <div
      className="min-h-full flex-1 overflow-y-auto px-0 py-1 sm:px-2 sm:py-2"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <div
        className={`mx-auto flex w-full flex-col gap-6 ${
          isActiveCodeTask ? 'max-w-7xl' : 'max-w-5xl'
        }`}
      >
        {/* Obere Lektions-Leiste: Zurück, Titel, Dauer & segmentierte Schritt-Navigation */}
        <header
          className="flex flex-col gap-4 rounded-[12px] border p-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBackToPath}
              className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-[8px] border px-3 text-xs font-medium transition-[opacity] duration-150 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Zurück zum Lernpfad</span>
            </button>

            <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>ca. {lesson.estimatedMinutes} Min.</span>
              </span>
              <span className="font-mono tabular-nums">
                +{lesson.xpReward} XP
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <h1
              className="m-0 text-xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {lesson.title}
            </h1>
            {lesson.subtitle && (
              <p className="m-0 text-sm" style={{ color: 'var(--text-secondary)' }}>
                {lesson.subtitle}
              </p>
            )}
          </div>

          {/* Segmentierter Schritt-Fortschritt: Erklärung + Aufgabe 1..N */}
          <nav aria-label="Lektionsschritte" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStep({ kind: 'learn' })}
              aria-current={step.kind === 'learn' ? 'step' : undefined}
              className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-[8px] border px-3 text-xs font-medium transition-[background-color,border-color,color] duration-150"
              style={
                step.kind === 'learn'
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      borderColor: 'var(--accent-primary)',
                      color: '#ffffff',
                    }
                  : {
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              <BookOpen className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Erklärung</span>
            </button>

            {lesson.tasks.map((task, idx) => {
              const isCurrent = step.kind === 'task' && step.taskIndex === idx;
              const isDone = completedTaskSet.has(task.id);

              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => setStep({ kind: 'task', taskIndex: idx })}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[8px] border px-3 text-xs font-medium tabular-nums transition-[background-color,border-color,color] duration-150"
                  style={
                    isCurrent
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          borderColor: 'var(--accent-primary)',
                          color: '#ffffff',
                        }
                      : isDone
                        ? {
                            backgroundColor: 'var(--success-soft)',
                            borderColor: 'var(--success)',
                            color: 'var(--success)',
                          }
                        : {
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }
                  }
                >
                  {isDone && !isCurrent && (
                    <Check className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  )}
                  <span>Aufgabe {idx + 1}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Schritt 0: Konzept verstehen */}
        {step.kind === 'learn' && (
          <div className="flex flex-col gap-4">
            {lesson.sections.map((section) => {
              const calloutMeta = section.callout
                ? getCalloutMeta(section.callout.tone)
                : null;

              return (
                <article
                  key={section.id}
                  className="flex flex-col gap-4 rounded-[12px] border p-6"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <h2
                    className="m-0 text-lg font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {section.heading}
                  </h2>

                  <MarkdownView markdown={section.bodyMarkdown} />

                  {section.codeExample && (
                    <div
                      className="overflow-hidden rounded-[10px] border"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div
                        className="flex items-center justify-between border-b px-4 py-2"
                        style={{ borderColor: 'var(--border-subtle)' }}
                      >
                        <span
                          className="font-mono text-xs"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {section.codeExample.language.toUpperCase()} · Beispiel
                        </span>
                      </div>
                      <pre
                        className="m-0 overflow-x-auto p-4 font-mono text-sm leading-relaxed"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <code>{section.codeExample.code}</code>
                      </pre>
                      {section.codeExample.caption && (
                        <div
                          className="border-t px-4 py-2 text-xs"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {section.codeExample.caption}
                        </div>
                      )}
                    </div>
                  )}

                  {section.callout && calloutMeta && (
                    <aside
                      className="flex items-start gap-3 rounded-[10px] border p-4"
                      style={{
                        backgroundColor: calloutMeta.bg,
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <calloutMeta.Icon
                        className="mt-1 h-4 w-4 shrink-0"
                        strokeWidth={1.5}
                        style={{ color: calloutMeta.accent }}
                        aria-hidden="true"
                      />
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <span
                          className="text-xs font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {calloutMeta.label}
                        </span>
                        <MarkdownView markdown={section.callout.text} className="text-sm" />
                      </div>
                    </aside>
                  )}
                </article>
              );
            })}

            <div className="flex items-center justify-end">
              {lesson.tasks.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setStep({ kind: 'task', taskIndex: 0 })}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] px-4 text-sm font-medium text-white transition-[opacity] duration-150 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <span>Weiter zu den Aufgaben</span>
                  <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    void handleCompleteLesson();
                  }}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] px-4 text-sm font-medium text-white transition-[opacity] duration-150 hover:opacity-95"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <span>Lektion abschließen</span>
                  <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Schritte 1..N: Interaktive Aufgaben */}
        {step.kind === 'task' && activeTask && (
          <div className="flex flex-col gap-4">
            <TaskRunnerHost
              key={activeTask.id}
              task={activeTask}
              theme={theme}
              initialSolved={completedTaskSet.has(activeTask.id)}
              onAttempt={(report) => {
                void handleTaskAttempt(step.taskIndex, report);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  step.taskIndex === 0
                    ? setStep({ kind: 'learn' })
                    : setStep({ kind: 'task', taskIndex: step.taskIndex - 1 })
                }
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border px-4 text-sm font-medium"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>{step.taskIndex === 0 ? 'Zur Erklärung' : 'Vorherige Aufgabe'}</span>
              </button>

              {isLastTask ? (
                <button
                  type="button"
                  disabled={!isActiveTaskSolved}
                  onClick={() => {
                    void handleCompleteLesson();
                  }}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] px-4 text-sm font-medium text-white transition-[opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-45"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <span>Lektion abschließen</span>
                  <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!isActiveTaskSolved}
                  onClick={() =>
                    setStep({ kind: 'task', taskIndex: step.taskIndex + 1 })
                  }
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] px-4 text-sm font-medium text-white transition-[opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-45"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <span>Nächste Aufgabe</span>
                  <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Abschluss-Bildschirm */}
        {step.kind === 'complete' && (
          <section
            aria-label="Lektion abgeschlossen"
            className="flex flex-col gap-6 rounded-[12px] border p-6"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-1 h-4 w-4 shrink-0"
                strokeWidth={1.5}
                style={{ color: 'var(--success)' }}
                aria-hidden="true"
              />
              <div className="flex flex-col gap-1">
                <h2
                  className="m-0 text-xl font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Lektion abgeschlossen
                </h2>
                <p className="m-0 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Du hast alle Schritte von „{lesson.title}“ gemeistert.
                </p>
              </div>
            </div>

            {lesson.summary && (
              <div
                className="rounded-[10px] border p-4"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <h3
                  className="m-0 mb-2 text-sm font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Das Wichtigste auf einen Blick
                </h3>
                <MarkdownView markdown={lesson.summary} className="text-sm" />
              </div>
            )}

            {/* Verdiente XP & Tagesziel */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div
                className="flex flex-col gap-1 rounded-[10px] border p-4"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Gesammelte XP in dieser Lektion
                </span>
                <span
                  className="font-mono text-2xl font-semibold tabular-nums"
                  style={{ color: 'var(--text-primary)' }}
                >
                  +{Math.max(sessionEarnedXp, savedProgress?.earnedXp ?? 0)} XP
                </span>
              </div>

              <div
                className="flex flex-col gap-2 rounded-[10px] border p-4"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: 'var(--text-muted)' }}>Tagesziel</span>
                  <span
                    className="font-mono font-medium tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {profile.todayXp} / {profile.dailyGoalXp} XP
                  </span>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--bg-subtle)' }}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-300"
                    style={{
                      width: `${dailyGoalPercent}%`,
                      backgroundColor: 'var(--accent-primary)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Direkte nächste Schritte */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onBackToPath}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border px-4 text-sm font-medium"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>Zurück zum Lernpfad</span>
              </button>

              <div className="flex flex-wrap items-center gap-3">
                {onOpenFlashcards &&
                  (lesson.courseId === 'html' ||
                    lesson.courseId === 'css' ||
                    lesson.courseId === 'typescript') && (
                    <button
                      type="button"
                      onClick={() => onOpenFlashcards(lesson.courseId as LanguageId)}
                      className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border px-4 text-sm font-medium"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Brain className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span>Passende Karteikarten festigen</span>
                    </button>
                  )}

                {nextLesson && (
                  <button
                    type="button"
                    onClick={() => onNavigateLesson(nextLesson.id)}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] px-4 text-sm font-medium text-white"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <span>Nächste Lektion: {nextLesson.title}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                )}

                {!nextLesson && nextProject && (
                  <button
                    type="button"
                    onClick={() => onNavigateProject(nextProject.id)}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] px-4 text-sm font-medium text-white"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <FolderKanban className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    <span>Zum Mini-Projekt: {nextProject.title}</span>
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default LessonPage;
