/**
 * Geführtes Split-Pane Mini-Projekt Studio für CodePfad.
 *
 * Didaktisches Design:
 * - Projekt-Schritte (`ProjectStep[]`) mit aufklappbarer Anleitung (`MarkdownView`),
 *   gestuften Hinweisen und automatischer Prüfung über `evaluateAssertions`.
 * - Unterstützt sowohl HTML/CSS-Projekte als auch TypeScript-Web-Projekte (`main.ts`
 *   wird lokal mit `transpileTypeScript` übersetzt und live in der isolierten Sandbox
 *   ausgeführt – komplett ohne CDN).
 * - Die Musterlösung bleibt konsequent gesperrt, bis die lernende Person mindestens
 *   `solutionUnlockAfterAttempts` (Standard: 1) eigene Prüfversuche unternommen hat.
 * - Der aktuelle Code wird nach Änderungen automatisch entprellt in IndexedDB
 *   (`saveProjectDraft`) gesichert, sodass beim Neuladen nichts verloren geht.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FileCode2,
  Lightbulb,
  Lock,
  Palette,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { MiniProject, ProjectStep } from '@/types/content';
import type { CodeFiles, DiagnosticItem, TestResult } from '@/types/runner';
import { evaluateAssertions } from '@/engine/evaluator';
import { transpileTypeScript } from '@/runners/typescript/transpileTs';
import { useProgress } from '@/storage/progressStore';
import type { ResolvedTheme } from '@/components/layout/Header';
import { SplitPane } from '@/components/layout/SplitPane';
import { CodeEditor, type EditorLanguage } from '@/components/editor/CodeEditor';
import { DiagnosticsPanel } from '@/components/editor/DiagnosticsPanel';
import { HtmlCssPreview } from '@/components/preview/HtmlCssPreview';
import { MarkdownView } from '@/components/markdown/MarkdownView';

export interface ProjectPageProps {
  project: MiniProject;
  theme: ResolvedTheme;
  onBackToPath: () => void;
  onPathActivity?: (units?: number) => void;
}

const CANONICAL_FILE_ORDER = ['index.html', 'styles.css', 'main.ts'] as const;

function sortProjectFileNames(starterFiles: CodeFiles): string[] {
  const keys = Object.keys(starterFiles);
  if (keys.length === 0) {
    return ['index.html', 'styles.css'];
  }

  return [...keys].sort((a, b) => {
    const idxA = CANONICAL_FILE_ORDER.indexOf(a as (typeof CANONICAL_FILE_ORDER)[number]);
    const idxB = CANONICAL_FILE_ORDER.indexOf(b as (typeof CANONICAL_FILE_ORDER)[number]);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b);
  });
}

function getInitialActiveFile(project: MiniProject, orderedFileNames: string[]): string {
  if (project.courseId === 'typescript' && orderedFileNames.includes('main.ts')) {
    return 'main.ts';
  }
  return orderedFileNames[0] ?? 'index.html';
}

function getEditorLanguageForFile(fileName: string): EditorLanguage {
  if (fileName.endsWith('.css')) return 'css';
  if (fileName.endsWith('.ts') || fileName.endsWith('.tsx')) return 'typescript';
  if (fileName.endsWith('.js') || fileName.endsWith('.jsx')) return 'javascript';
  if (fileName.endsWith('.py')) return 'python';
  if (fileName.endsWith('.sql')) return 'sql';
  return 'html';
}

function mergeDiagnostics(
  primary: DiagnosticItem[],
  secondary: DiagnosticItem[],
): DiagnosticItem[] {
  if (secondary.length === 0) return primary;
  if (primary.length === 0) return secondary;

  const seen = new Set(
    primary.map(
      (item) => `${item.line ?? 0}:${item.column ?? 0}:${String(item.code ?? item.originalMessage)}`,
    ),
  );
  const merged = [...primary];
  for (const item of secondary) {
    const key = `${item.line ?? 0}:${item.column ?? 0}:${String(item.code ?? item.originalMessage)}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }
  return merged;
}

export function ProjectPage({
  project,
  theme,
  onBackToPath,
  onPathActivity,
}: ProjectPageProps) {
  const { hydrated, projects: projectDrafts, saveProjectDraft, recordProjectAttempt } =
    useProgress();

  const sortedSteps = useMemo<ProjectStep[]>(
    () => [...project.steps].sort((a, b) => a.order - b.order),
    [project.steps],
  );

  const fileNames = useMemo<string[]>(
    () => sortProjectFileNames(project.starterFiles),
    [project.starterFiles],
  );

  const savedDraft = projectDrafts[project.id];

  const [files, setFiles] = useState<CodeFiles>(() => ({
    ...project.starterFiles,
    ...(savedDraft?.files ?? {}),
  }));
  const [activeFile, setActiveFile] = useState<string>(() =>
    getInitialActiveFile(project, fileNames),
  );
  const [expandedStepId, setExpandedStepId] = useState<string>(
    sortedSteps[0]?.id ?? '',
  );
  const [hintsByStepId, setHintsByStepId] = useState<Record<string, number>>({});
  const [diagnosticsByFile, setDiagnosticsByFile] = useState<
    Record<string, DiagnosticItem[]>
  >({});
  const [compiledJs, setCompiledJs] = useState<string>('');
  const [tsTranspileDiagnostics, setTsTranspileDiagnostics] = useState<DiagnosticItem[]>(
    [],
  );
  const [resultsByStepId, setResultsByStepId] = useState<Record<string, TestResult[]>>(
    {},
  );
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [hasCheckedOnce, setHasCheckedOnce] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const hydratedProjectRef = useRef<string | null>(null);
  const hasUserEditedRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  const hasTypeScriptFile =
    files['main.ts'] !== undefined || project.courseId === 'typescript';
  const mainTsSource = files['main.ts'] ?? '';

  // Beim Wechsel zu einem anderen Mini-Projekt Zustand sauber zurücksetzen.
  useEffect(() => {
    hasUserEditedRef.current = false;
    hydratedProjectRef.current = null;
    const draft = projectDrafts[project.id];
    setFiles({
      ...project.starterFiles,
      ...(draft?.files ?? {}),
    });
    setActiveFile(getInitialActiveFile(project, fileNames));
    setExpandedStepId(sortedSteps[0]?.id ?? '');
    setHintsByStepId({});
    setDiagnosticsByFile({});
    setCompiledJs('');
    setTsTranspileDiagnostics([]);
    setResultsByStepId({});
    setHasCheckedOnce(false);
    setShowSolution(false);
    // Bewusst nur bei Wechsel der Projekt-ID
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  // Gespeicherten IndexedDB-Entwurf genau einmal nach Hydrierung übernehmen,
  // sofern die Person nicht schon vorher getippt hat.
  useEffect(() => {
    if (!hydrated || hydratedProjectRef.current === project.id) {
      return;
    }
    hydratedProjectRef.current = project.id;
    const draft = projectDrafts[project.id];
    if (draft && !hasUserEditedRef.current) {
      setFiles({
        ...project.starterFiles,
        ...draft.files,
      });
    }
  }, [hydrated, project.id, project.starterFiles, projectDrafts]);

  // Transpiliert `main.ts` lokal und entprellt (350 ms) für die isolierte Live-Vorschau.
  useEffect(() => {
    if (!hasTypeScriptFile) {
      setCompiledJs('');
      setTsTranspileDiagnostics([]);
      return;
    }

    if (mainTsSource.trim().length === 0) {
      setCompiledJs('');
      setTsTranspileDiagnostics([]);
      return;
    }

    let cancelled = false;
    const timerId = window.setTimeout(() => {
      void transpileTypeScript(mainTsSource, 'main.ts')
        .then((result) => {
          if (cancelled) return;
          setTsTranspileDiagnostics(result.diagnostics);
          const hasSyntaxError = result.diagnostics.some(
            (diag) => diag.severity === 'error',
          );
          setCompiledJs(hasSyntaxError ? '' : result.jsCode);
        })
        .catch(() => {
          if (cancelled) return;
          setCompiledJs('');
        });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [hasTypeScriptFile, mainTsSource]);

  // Entprelltes automatisches Speichern von Änderungen in IndexedDB.
  useEffect(() => {
    if (!hasUserEditedRef.current) {
      return;
    }

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      void saveProjectDraft({
        projectId: project.id,
        courseId: project.courseId,
        files,
      });
    }, 500);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [files, project.id, project.courseId, saveProjectDraft]);

  const handleCodeChange = useCallback(
    (nextValue: string) => {
      hasUserEditedRef.current = true;
      setFiles((prev) => ({
        ...prev,
        [activeFile]: nextValue,
      }));
    },
    [activeFile],
  );

  const handleDiagnosticsChange = useCallback(
    (items: DiagnosticItem[]) => {
      setDiagnosticsByFile((prev) => ({
        ...prev,
        [activeFile]: items,
      }));
    },
    [activeFile],
  );

  const handleResetFiles = useCallback(() => {
    hasUserEditedRef.current = true;
    const resetFiles = { ...project.starterFiles };
    setFiles(resetFiles);
    setDiagnosticsByFile({});
    setTsTranspileDiagnostics([]);
    void saveProjectDraft({
      projectId: project.id,
      courseId: project.courseId,
      files: resetFiles,
    });
  }, [project.courseId, project.id, project.starterFiles, saveProjectDraft]);

  const unlockThreshold = project.solutionUnlockAfterAttempts ?? 1;
  const attemptCount = savedDraft?.attemptCount ?? 0;
  const isSolutionUnlocked =
    Boolean(savedDraft?.solutionUnlocked) || attemptCount >= unlockThreshold;

  const handleCheckSteps = useCallback(async () => {
    setIsEvaluating(true);
    try {
      const nextResultsByStep: Record<string, TestResult[]> = {};
      const passedStepIds: string[] = [];

      for (const step of sortedSteps) {
        const stepResults = await evaluateAssertions(
          project.courseId,
          files,
          step.assertions,
        );
        nextResultsByStep[step.id] = stepResults;
        if (stepResults.length > 0 && stepResults.every((result) => result.passed)) {
          passedStepIds.push(step.id);
        }
      }

      setResultsByStepId(nextResultsByStep);
      setHasCheckedOnce(true);

      const previouslyCompleted = new Set(savedDraft?.completedSteps ?? []);
      const newlySolvedCount = passedStepIds.filter((id) => !previouslyCompleted.has(id)).length;

      await recordProjectAttempt({
        projectId: project.id,
        courseId: project.courseId,
        files,
        completedSteps: passedStepIds,
        solutionUnlockAfterAttempts: unlockThreshold,
      });

      if (newlySolvedCount > 0) {
        onPathActivity?.(newlySolvedCount);
      }

      // Falls noch ein offener Schritt existiert, diesen direkt aufklappen
      const firstIncomplete = sortedSteps.find(
        (step) => !passedStepIds.includes(step.id),
      );
      if (firstIncomplete) {
        setExpandedStepId(firstIncomplete.id);
      }
    } finally {
      setIsEvaluating(false);
    }
  }, [
    files,
    onPathActivity,
    project.courseId,
    project.id,
    recordProjectAttempt,
    savedDraft?.completedSteps,
    sortedSteps,
    unlockThreshold,
  ]);

  const completedStepsSet = useMemo(() => {
    const ids = new Set<string>(savedDraft?.completedSteps ?? []);
    for (const step of sortedSteps) {
      const results = resultsByStepId[step.id];
      if (results && results.length > 0 && results.every((r) => r.passed)) {
        ids.add(step.id);
      }
    }
    return ids;
  }, [savedDraft?.completedSteps, resultsByStepId, sortedSteps]);

  const completedCount = sortedSteps.filter((step) =>
    completedStepsSet.has(step.id),
  ).length;
  const allStepsCompleted =
    sortedSteps.length > 0 && completedCount === sortedSteps.length;

  const isModified = fileNames.some(
    (name) => (files[name] ?? '') !== (project.starterFiles[name] ?? ''),
  );

  const activeLanguage = getEditorLanguageForFile(activeFile);
  const activeDiagnostics =
    activeFile === 'main.ts'
      ? mergeDiagnostics(diagnosticsByFile['main.ts'] ?? [], tsTranspileDiagnostics)
      : (diagnosticsByFile[activeFile] ?? []);

  const leftPane = (
    <section
      className="flex h-full min-h-0 flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
      aria-label="Mini-Projekt-Arbeitsbereich"
    >
      {/* Obere Leiste: exakt 48 px (`h-12`) – bündig zur rechten Vorschau-Leiste */}
      <div
        className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBackToPath}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-[8px] border px-2 text-xs font-medium transition-[opacity] duration-150 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-1"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="hidden sm:inline">Lernpfad</span>
          </button>

          <h1
            className="m-0 truncate text-sm font-semibold"
            style={{ color: 'var(--text-primary)' }}
            title={project.title}
          >
            {project.title}
          </h1>
        </div>

        <span
          className="shrink-0 font-mono text-xs font-medium tabular-nums"
          style={{
            color: allStepsCompleted ? 'var(--success)' : 'var(--text-muted)',
          }}
        >
          {completedCount}/{sortedSteps.length} Schritte
        </span>
      </div>

      {/* Aufklappbare Projekt-Schritte + Musterlösung */}
      <div
        className="max-h-64 shrink-0 overflow-y-auto border-b p-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex flex-col gap-2">
          {sortedSteps.map((step) => {
            const isExpanded = expandedStepId === step.id;
            const isStepDone = completedStepsSet.has(step.id);
            const revealedHints = hintsByStepId[step.id] ?? 0;

            return (
              <div
                key={step.id}
                className="overflow-hidden rounded-[10px] border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: isStepDone ? 'var(--success)' : 'var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedStepId((current) => (current === step.id ? '' : step.id))
                  }
                  aria-expanded={isExpanded}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs tabular-nums"
                      style={
                        isStepDone
                          ? {
                              backgroundColor: 'var(--success-soft)',
                              borderColor: 'var(--success)',
                              color: 'var(--success)',
                            }
                          : {
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-default)',
                              color: 'var(--text-secondary)',
                            }
                      }
                      aria-hidden="true"
                    >
                      {isStepDone ? (
                        <Check className="h-4 w-4" strokeWidth={1.5} />
                      ) : (
                        step.order
                      )}
                    </span>
                    <span className="truncate font-semibold">{step.title}</span>
                  </span>
                  {isExpanded ? (
                    <ChevronUp
                      className="h-4 w-4 shrink-0"
                      strokeWidth={1.5}
                      style={{ color: 'var(--text-muted)' }}
                      aria-hidden="true"
                    />
                  ) : (
                    <ChevronDown
                      className="h-4 w-4 shrink-0"
                      strokeWidth={1.5}
                      style={{ color: 'var(--text-muted)' }}
                      aria-hidden="true"
                    />
                  )}
                </button>

                {isExpanded && (
                  <div
                    className="flex flex-col gap-3 border-t px-3 py-3"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <MarkdownView markdown={step.instruction} className="text-sm" />

                    {step.hints.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              setHintsByStepId((prev) => ({
                                ...prev,
                                [step.id]: Math.min(
                                  step.hints.length,
                                  (prev[step.id] ?? 0) + 1,
                                ),
                              }))
                            }
                            disabled={revealedHints >= step.hints.length}
                            className="inline-flex h-8 items-center gap-2 rounded-[8px] border px-2 text-xs font-medium transition-[opacity] duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            <Lightbulb
                              className="h-4 w-4 shrink-0"
                              strokeWidth={1.5}
                              aria-hidden="true"
                            />
                            <span>
                              {revealedHints === 0
                                ? 'Hinweis anzeigen'
                                : revealedHints < step.hints.length
                                  ? `Nächster Hinweis (${revealedHints}/${step.hints.length})`
                                  : 'Alle Hinweise angezeigt'}
                            </span>
                          </button>
                        </div>

                        {revealedHints > 0 && (
                          <div className="flex flex-col gap-2">
                            {step.hints.slice(0, revealedHints).map((hint, idx) => (
                              <div
                                key={`${step.id}-hint-${idx}`}
                                className="flex items-start gap-2 rounded-[8px] border p-2 text-xs"
                                style={{
                                  backgroundColor: 'var(--bg-elevated)',
                                  borderColor: 'var(--border-subtle)',
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                <Lightbulb
                                  className="h-4 w-4 shrink-0"
                                  strokeWidth={1.5}
                                  style={{ color: 'var(--text-muted)' }}
                                  aria-hidden="true"
                                />
                                <div className="min-w-0 flex-1">
                                  <MarkdownView markdown={hint} className="text-xs" />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Musterlösung-Schranke: strikt gesperrt bis `attemptCount >= solutionUnlockAfterAttempts` */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border px-3 py-2"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {isSolutionUnlocked ? (
              <>
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Musterlösung freigeschaltet ({attemptCount}{' '}
                  {attemptCount === 1 ? 'Prüfversuch' : 'Prüfversuche'})
                </span>
                <button
                  type="button"
                  onClick={() => setShowSolution((open) => !open)}
                  className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-2 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {showSolution ? (
                    <>
                      <EyeOff className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span>Musterlösung ausblenden</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span>Musterlösung ansehen</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {unlockThreshold === 1
                    ? 'Erst mindestens 1× selbst prüfen, danach wird die Musterlösung freigeschaltet'
                    : `Erst mindestens ${unlockThreshold}× selbst prüfen (${attemptCount}/${unlockThreshold}), danach wird die Musterlösung freigeschaltet`}
                </span>
                <button
                  type="button"
                  disabled
                  className="inline-flex h-8 cursor-not-allowed items-center gap-1 rounded-[8px] border px-2 text-xs font-medium opacity-50"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <Lock className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>Musterlösung</span>
                </button>
              </>
            )}
          </div>

          {isSolutionUnlocked && showSolution && (
            <div
              className="flex flex-col gap-3 rounded-[10px] border p-3"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-default)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="text-xs font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Musterlösung zum Vergleichen
                </span>
                <button
                  type="button"
                  onClick={() => {
                    hasUserEditedRef.current = true;
                    setFiles({ ...project.solutionFiles });
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-2 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span>In Editor übernehmen</span>
                </button>
              </div>
              {Object.entries(project.solutionFiles).map(([name, code]) => (
                <div
                  key={`solution-${name}`}
                  className="overflow-hidden rounded-[8px] border"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div
                    className="border-b px-3 py-1 font-mono text-xs"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {name}
                  </div>
                  <pre
                    className="m-0 max-h-40 overflow-auto p-3 font-mono text-xs leading-relaxed"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <code>{code}</code>
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Datei-Tabs (`index.html`, `styles.css`, optional `main.ts`) + Zurücksetzen */}
      <div
        className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          className="inline-flex h-8 items-center rounded-[10px] border p-1"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
          role="tablist"
          aria-label="Projektdateien"
        >
          {fileNames.map((name) => {
            const isSelected = activeFile === name;
            const tabDiagnostics =
              name === 'main.ts'
                ? mergeDiagnostics(
                    diagnosticsByFile['main.ts'] ?? [],
                    tsTranspileDiagnostics,
                  )
                : (diagnosticsByFile[name] ?? []);
            const diagCount = tabDiagnostics.length;
            const Icon = name.endsWith('.css') ? Palette : FileCode2;

            return (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveFile(name)}
                className="inline-flex h-6 items-center gap-2 rounded-[6px] px-2 text-xs font-medium transition-[color,background-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1"
                style={
                  isSelected
                    ? {
                        backgroundColor: 'var(--bg-raised)',
                        color: 'var(--text-primary)',
                        boxShadow: 'var(--shadow-control)',
                        transitionTimingFunction: 'var(--ease-apple)',
                      }
                    : {
                        color: 'var(--text-muted)',
                        transitionTimingFunction: 'var(--ease-apple)',
                      }
                }
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span className="font-mono">{name}</span>
                {diagCount > 0 && (
                  <span
                    className="font-mono text-xs font-semibold tabular-nums"
                    style={{ color: 'var(--warning)' }}
                    title={`${diagCount === 1 ? '1 Hinweis' : `${diagCount} Hinweise`} in ${name}`}
                  >
                    {diagCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleResetFiles}
          disabled={!isModified}
          className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-2 text-xs font-medium transition-[opacity] duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
          title="Projektdateien auf den Ausgangsstand zurücksetzen"
        >
          <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span className="hidden sm:inline">Zurücksetzen</span>
        </button>
      </div>

      {/* Lokaler Monaco-Editor */}
      <div className="min-h-[200px] flex-1 p-4 pb-3">
        <CodeEditor
          value={files[activeFile] ?? ''}
          language={activeLanguage}
          fileName={activeFile}
          theme={theme}
          height="100%"
          onChange={handleCodeChange}
          onDiagnosticsChange={handleDiagnosticsChange}
          onRunShortcut={() => {
            void handleCheckSteps();
          }}
          ariaLabel={`Code-Editor für ${activeFile}`}
        />
      </div>

      {/* Lernhilfe */}
      <div className="max-h-44 shrink-0 overflow-y-auto px-4 pb-4">
        <DiagnosticsPanel
          diagnostics={activeDiagnostics}
          title={`Lernhilfe · ${activeFile}`}
        />
      </div>
    </section>
  );

  const rightPane = (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="min-h-0 flex-1">
        <HtmlCssPreview
          html={files['index.html'] ?? ''}
          css={files['styles.css'] ?? ''}
          extraScript={hasTypeScriptFile ? compiledJs : undefined}
          title={`${project.title} – Live-Vorschau`}
        />
      </div>

      {/* Prüf-Leiste und Schritt-Checkliste unterhalb der Vorschau */}
      <div
        className="flex max-h-72 shrink-0 flex-col border-t"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          className="flex items-center justify-between gap-3 border-b px-4 py-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex min-w-0 items-center gap-2">
            {allStepsCompleted ? (
              <>
                <CheckCircle2
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.5}
                  style={{ color: 'var(--success)' }}
                  aria-hidden="true"
                />
                <span
                  className="truncate text-xs font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Alle {sortedSteps.length} Projektschritte bestanden
                </span>
              </>
            ) : (
              <span
                className="truncate text-xs font-medium tabular-nums"
                style={{ color: 'var(--text-secondary)' }}
              >
                {hasCheckedOnce
                  ? `${completedCount} von ${sortedSteps.length} Schritten erfüllt`
                  : 'Prüfe deinen Fortschritt jederzeit gegen alle Projektschritte'}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {allStepsCompleted && (
              <button
                type="button"
                onClick={onBackToPath}
                className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-3 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <span>Zum Lernpfad</span>
              </button>
            )}

            <button
              type="button"
              disabled={isEvaluating}
              onClick={() => {
                void handleCheckSteps();
              }}
              className="inline-flex h-8 items-center gap-2 rounded-[8px] px-3 text-xs font-medium text-white transition-[opacity] duration-150 hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: 'var(--accent-primary)',
                transitionTimingFunction: 'var(--ease-apple)',
              }}
            >
              <Play className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>{isEvaluating ? 'Prüfe…' : 'Schritte prüfen'}</span>
              <kbd className="rounded-[4px] bg-white/15 px-1 font-mono text-[11px]">
                ⌘↩
              </kbd>
            </button>
          </div>
        </div>

        {hasCheckedOnce && (
          <div className="overflow-y-auto px-4 py-3">
            <div className="flex flex-col gap-3">
              {sortedSteps.map((step) => {
                const stepResults = resultsByStepId[step.id] ?? [];
                if (stepResults.length === 0) {
                  return null;
                }
                const stepPassed = stepResults.every((r) => r.passed);

                return (
                  <div key={`results-${step.id}`} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        Schritt {step.order} · {step.title}
                      </span>
                      <span
                        className="font-mono text-xs tabular-nums"
                        style={{
                          color: stepPassed ? 'var(--success)' : 'var(--warning)',
                        }}
                      >
                        {stepResults.filter((r) => r.passed).length}/{stepResults.length}
                      </span>
                    </div>

                    <ul className="m-0 flex list-none flex-col gap-1 p-0">
                      {stepResults.map((result) => (
                        <li
                          key={result.assertionId}
                          className="flex flex-col gap-1 rounded-[8px] border px-3 py-2 text-xs"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          <div className="flex items-start gap-2">
                            {result.passed ? (
                              <Check
                                className="h-4 w-4 shrink-0"
                                strokeWidth={1.5}
                                style={{ color: 'var(--success)' }}
                                aria-hidden="true"
                              />
                            ) : (
                              <span
                                className="mt-1 h-[6px] w-[6px] shrink-0 rounded-full"
                                style={{ backgroundColor: 'var(--warning)' }}
                                aria-hidden="true"
                              />
                            )}
                            <span style={{ color: 'var(--text-primary)' }}>
                              {result.description}
                            </span>
                          </div>
                          {!result.passed && result.hint && (
                            <p
                              className="m-0 pl-6 text-xs"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              Tipp: {result.hint}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="h-full min-h-0 flex-1">
      <SplitPane
        left={leftPane}
        right={rightPane}
        initialLeftPercent={50}
        minLeftPercent={25}
        maxLeftPercent={75}
      />
    </div>
  );
}

export default ProjectPage;
