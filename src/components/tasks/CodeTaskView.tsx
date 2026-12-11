import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  FileCode2,
  Lightbulb,
  Lock,
  Palette,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { CodeExtendTask, CodeWriteTask, DebugTask } from '@/types/content';
import type {
  CodeFiles,
  ConsoleEntry,
  DiagnosticItem,
  RunStatus,
  TestResult,
} from '@/types/runner';
import { evaluateCodeTask, type TaskEvaluationResult } from '@/engine/evaluator';
import { transpileTypeScript } from '@/runners/typescript/transpileTs';
import { runTypeScriptConsole } from '@/runners/typescript/tsRunner';
import { CodeEditor, type EditorLanguage } from '@/components/editor/CodeEditor';
import { DiagnosticsPanel } from '@/components/editor/DiagnosticsPanel';
import { SplitPane } from '@/components/layout/SplitPane';
import { ConsolePanel } from '@/components/preview/ConsolePanel';
import { HtmlCssPreview } from '@/components/preview/HtmlCssPreview';
import { MarkdownView } from '@/components/markdown/MarkdownView';

export type InteractiveCodeTask = DebugTask | CodeWriteTask | CodeExtendTask;

export interface CodeTaskViewProps {
  task: InteractiveCodeTask;
  theme: 'light' | 'dark';
  /** Wird nach jeder automatischen Testprüfung aufgerufen. */
  onEvaluation: (evaluation: TaskEvaluationResult) => void;
  /** Optionales Button-Label (Standard: `'Prüfen'`). */
  submitLabel?: string;
  /** Optionale kontrollierte Anzahl aufgedeckter Hinweise (über `TaskRunnerHost`). */
  hintsUsed?: number;
  /** Callback zum Aufdecken des nächsten Hinweises. */
  onRevealHint?: () => void;
  /** Blendet den internen Hinweis-Bereich aus, falls ein übergeordneter Host ihn rendert. */
  hideHints?: boolean;
}

function resolveEditorLanguage(
  fileName: string,
  fallback: InteractiveCodeTask['language'],
): EditorLanguage {
  if (fileName.endsWith('.html') || fileName.endsWith('.htm')) {
    return 'html';
  }
  if (fileName.endsWith('.css')) {
    return 'css';
  }
  if (fileName.endsWith('.ts') || fileName.endsWith('.tsx')) {
    return 'typescript';
  }
  if (fileName.endsWith('.js') || fileName.endsWith('.jsx')) {
    return 'javascript';
  }
  if (fileName.endsWith('.py')) {
    return 'python';
  }
  if (fileName.endsWith('.sql')) {
    return 'sql';
  }
  return fallback;
}

function orderFileNames(files: CodeFiles): string[] {
  const keys = Object.keys(files);
  const priority = ['index.html', 'styles.css', 'main.ts'];
  const head = priority.filter((name) => keys.includes(name));
  const tail = keys.filter((name) => !priority.includes(name));
  return [...head, ...tail];
}

function pickInitialFile(task: InteractiveCodeTask): string {
  const fileNames = orderFileNames(task.starterFiles);
  if (task.editableFiles && task.editableFiles.length > 0) {
    const editableFirst = fileNames.find((name) => task.editableFiles?.includes(name));
    if (editableFirst) {
      return editableFirst;
    }
  }
  return fileNames[0] ?? 'index.html';
}

function findPrimaryTsFileName(files: CodeFiles): string | null {
  if (typeof files['main.ts'] === 'string') {
    return 'main.ts';
  }
  return Object.keys(files).find((name) => name.endsWith('.ts') || name.endsWith('.js')) ?? null;
}

function mergeDiagnostics(
  editorItems: DiagnosticItem[],
  compilerItems: DiagnosticItem[],
): DiagnosticItem[] {
  if (compilerItems.length === 0) {
    return editorItems;
  }
  if (editorItems.length === 0) {
    return compilerItems;
  }
  const seen = new Set(
    compilerItems.map(
      (item) => `${item.line ?? 0}:${String(item.code ?? '')}:${item.originalMessage}`,
    ),
  );
  const uniqueEditor = editorItems.filter(
    (item) =>
      !seen.has(`${item.line ?? 0}:${String(item.code ?? '')}:${item.originalMessage}`),
  );
  return [...compilerItems, ...uniqueEditor];
}

/**
 * Aufgaben 3, 6 & 7: `debug`, `code-write` und `code-extend`.
 * Unterstützt HTML/CSS-Webaufgaben sowie TypeScript-Konsolen- und Web-/DOM-Aufgaben
 * mit Datei-Tabs, Monaco-Editor, Lernhilfe, `ConsolePanel` / `HtmlCssPreview` und Checkliste.
 */
export function CodeTaskView({
  task,
  theme,
  onEvaluation,
  submitLabel = 'Prüfen',
  hintsUsed: controlledHintsUsed,
  onRevealHint,
  hideHints = false,
}: CodeTaskViewProps) {
  const [files, setFiles] = useState<CodeFiles>(() => ({ ...task.starterFiles }));
  const [activeFile, setActiveFile] = useState<string>(() => pickInitialFile(task));
  const [diagnosticsByFile, setDiagnosticsByFile] = useState<
    Record<string, DiagnosticItem[]>
  >({});
  const [tsDiagnostics, setTsDiagnostics] = useState<DiagnosticItem[]>([]);
  const [compiledTsJs, setCompiledTsJs] = useState<string>('');
  const [evaluation, setEvaluation] = useState<TaskEvaluationResult | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([]);
  const [consoleStatus, setConsoleStatus] = useState<RunStatus>('idle');
  const [consoleDurationMs, setConsoleDurationMs] = useState<number | undefined>(undefined);
  const [isRunningConsole, setIsRunningConsole] = useState(false);
  const [localHintsUsed, setLocalHintsUsed] = useState(0);

  const prevTaskIdRef = useRef<string>(task.id);
  const transpileTimerRef = useRef<number | null>(null);
  const transpileSeqRef = useRef(0);

  const effectiveHintsUsed = controlledHintsUsed ?? localHintsUsed;

  const isConsoleMode =
    task.language === 'typescript' &&
    (task.previewMode === 'console' || files['index.html'] === undefined);

  const primaryTsFileName = useMemo(() => findPrimaryTsFileName(files), [files]);
  const primaryTsCode = primaryTsFileName ? (files[primaryTsFileName] ?? '') : '';

  // Nur bei echtem Aufgabenwechsel zurücksetzen, damit initiale Mount-Diagnosen
  // vom Kind-Editor (`CodeEditor`) beim ersten Rendern nicht überschrieben werden.
  useEffect(() => {
    if (prevTaskIdRef.current === task.id) {
      return;
    }
    prevTaskIdRef.current = task.id;
    setFiles({ ...task.starterFiles });
    setActiveFile(pickInitialFile(task));
    setDiagnosticsByFile({});
    setTsDiagnostics([]);
    setCompiledTsJs('');
    setEvaluation(null);
    setIsEvaluating(false);
    setConsoleEntries([]);
    setConsoleStatus('idle');
    setConsoleDurationMs(undefined);
    setIsRunningConsole(false);
    setLocalHintsUsed(0);
  }, [task]);

  // TypeScript-Code bei Bedarf lokal (350 ms debounced) für Vorschau & Lernhilfe transpilieren
  useEffect(() => {
    if (task.language !== 'typescript' || !primaryTsFileName) {
      setCompiledTsJs('');
      setTsDiagnostics([]);
      return;
    }

    const currentSeq = transpileSeqRef.current + 1;
    transpileSeqRef.current = currentSeq;

    if (transpileTimerRef.current !== null) {
      window.clearTimeout(transpileTimerRef.current);
    }

    const delayMs = compiledTsJs === '' ? 0 : 350;
    transpileTimerRef.current = window.setTimeout(() => {
      transpileTimerRef.current = null;
      void transpileTypeScript(primaryTsCode, primaryTsFileName).then((result) => {
        if (transpileSeqRef.current !== currentSeq) {
          return;
        }
        setTsDiagnostics(result.diagnostics);
        const hasErrors = result.diagnostics.some((diag) => diag.severity === 'error');
        if (!hasErrors) {
          setCompiledTsJs(result.jsCode);
        }
      });
    }, delayMs);

    return () => {
      if (transpileTimerRef.current !== null) {
        window.clearTimeout(transpileTimerRef.current);
        transpileTimerRef.current = null;
      }
    };
    // `compiledTsJs` bewusst nicht als Dependency, um Endlosschleifen zu vermeiden
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task.language, primaryTsFileName, primaryTsCode]);

  const fileNames = useMemo(() => orderFileNames(files), [files]);

  const isFileEditable = useCallback(
    (fileName: string): boolean => {
      if (!task.editableFiles || task.editableFiles.length === 0) {
        return true;
      }
      return task.editableFiles.includes(fileName);
    },
    [task.editableFiles],
  );

  const isActiveFileReadOnly = !isFileEditable(activeFile);

  const isModified = useMemo(
    () =>
      Object.keys(task.starterFiles).some(
        (key) => (files[key] ?? '') !== (task.starterFiles[key] ?? ''),
      ),
    [files, task.starterFiles],
  );

  const handleCodeChange = useCallback(
    (nextValue: string) => {
      if (!isFileEditable(activeFile)) {
        return;
      }
      setFiles((prev) => ({
        ...prev,
        [activeFile]: nextValue,
      }));
    },
    [activeFile, isFileEditable],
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

  const handleReset = useCallback(() => {
    setFiles({ ...task.starterFiles });
    setDiagnosticsByFile({});
    setTsDiagnostics([]);
    setCompiledTsJs('');
    setEvaluation(null);
    setConsoleEntries([]);
    setConsoleStatus('idle');
    setConsoleDurationMs(undefined);
  }, [task.starterFiles]);

  const handleRunConsoleOnly = useCallback(async () => {
    setIsRunningConsole(true);
    setConsoleStatus('running');
    try {
      const runResult = await runTypeScriptConsole(files, []);
      setConsoleEntries(runResult.console);
      setConsoleStatus(runResult.status);
      setConsoleDurationMs(runResult.durationMs);
      if (runResult.diagnostics.length > 0) {
        setTsDiagnostics(runResult.diagnostics);
      }
    } finally {
      setIsRunningConsole(false);
    }
  }, [files]);

  const handleClearConsole = useCallback(() => {
    setConsoleEntries([]);
    setConsoleStatus('idle');
    setConsoleDurationMs(undefined);
  }, []);

  const handleEvaluate = useCallback(async () => {
    setIsEvaluating(true);
    if (isConsoleMode) {
      setConsoleStatus('running');
    }
    try {
      const result = await evaluateCodeTask(task, files);
      setEvaluation(result);
      if (isConsoleMode) {
        setConsoleEntries(result.console ?? []);
        setConsoleStatus(
          result.timedOut ? 'timeout' : result.passed ? 'success' : 'error',
        );
      }
      if (result.diagnostics && result.diagnostics.length > 0 && primaryTsFileName) {
        setTsDiagnostics(result.diagnostics);
      }
      onEvaluation(result);
    } finally {
      setIsEvaluating(false);
    }
  }, [task, files, isConsoleMode, primaryTsFileName, onEvaluation]);

  const handleRevealHint = useCallback(() => {
    if (onRevealHint) {
      onRevealHint();
    } else {
      setLocalHintsUsed((prev) => Math.min(task.hints.length, prev + 1));
    }
  }, [onRevealHint, task.hints.length]);

  const activeLanguage = resolveEditorLanguage(activeFile, task.language);
  const activeEditorDiagnostics = diagnosticsByFile[activeFile] ?? [];
  const activeDiagnostics =
    task.language === 'typescript' && activeFile === primaryTsFileName
      ? mergeDiagnostics(activeEditorDiagnostics, tsDiagnostics)
      : activeEditorDiagnostics;

  const testResults: TestResult[] = useMemo(() => {
    if (evaluation?.testResults) {
      return evaluation.testResults;
    }
    return task.assertions.map((assertion) => ({
      assertionId: assertion.id,
      description: assertion.description,
      passed: false,
    }));
  }, [evaluation, task.assertions]);

  const passedCount = evaluation?.testResults
    ? evaluation.testResults.filter((item) => item.passed).length
    : 0;

  const leftPane = (
    <section
      className="flex h-full min-h-0 flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
      aria-label="Aufgaben-Editor"
    >
      {/* Datei-Tabs + Hinweis + Zurücksetzen */}
      <div
        className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          role="tablist"
          aria-label="Aufgabendateien"
          className="inline-flex h-8 items-center rounded-[10px] border p-1"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {fileNames.map((fileName) => {
            const isSelected = activeFile === fileName;
            const editable = isFileEditable(fileName);
            const fileEditorDiags = diagnosticsByFile[fileName] ?? [];
            const diagCount =
              task.language === 'typescript' && fileName === primaryTsFileName
                ? mergeDiagnostics(fileEditorDiags, tsDiagnostics).length
                : fileEditorDiags.length;
            const Icon = fileName.endsWith('.css') ? Palette : FileCode2;

            return (
              <button
                key={fileName}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveFile(fileName)}
                title={editable ? fileName : `${fileName} (schreibgeschützt)`}
                className="inline-flex h-6 cursor-pointer items-center gap-2 rounded-[6px] px-2 text-xs font-medium transition-[color,background-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1"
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
                <span className="font-mono">{fileName}</span>
                {!editable && (
                  <Lock
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.5}
                    aria-label="Schreibgeschützt"
                  />
                )}
                {diagCount > 0 && (
                  <span
                    className="font-mono text-xs font-semibold tabular-nums"
                    style={{ color: 'var(--warning)' }}
                  >
                    {diagCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!hideHints && task.hints.length > 0 && (
            <button
              type="button"
              onClick={handleRevealHint}
              disabled={effectiveHintsUsed >= task.hints.length}
              aria-label={
                effectiveHintsUsed === 0
                  ? 'Hinweis anzeigen'
                  : effectiveHintsUsed < task.hints.length
                    ? `Nächster Hinweis (${effectiveHintsUsed} von ${task.hints.length})`
                    : 'Alle Hinweise offen'
              }
              title={
                effectiveHintsUsed === 0
                  ? 'Hinweis anzeigen'
                  : effectiveHintsUsed < task.hints.length
                    ? `Nächster Hinweis (${effectiveHintsUsed}/${task.hints.length})`
                    : 'Alle Hinweise offen'
              }
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[8px] border px-2 text-xs font-medium transition-[opacity] duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Lightbulb className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="tabular-nums">
                {effectiveHintsUsed === 0
                  ? 'Hinweis'
                  : `${effectiveHintsUsed}/${task.hints.length}`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            disabled={!isModified}
            aria-label="Zurücksetzen"
            className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[8px] border px-2 text-xs font-medium transition-[opacity] duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            title="Startcode wiederherstellen"
          >
            <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="hidden xl:inline">Zurücksetzen</span>
          </button>
        </div>
      </div>

      {/* Zusatzinfo bei Debug- oder Extend-Aufgaben */}
      {(task.type === 'debug' && task.bugDescription) ||
      (task.type === 'code-extend' && task.focusRegion) ||
      isActiveFileReadOnly ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          {task.type === 'debug' && task.bugDescription && (
            <div className="min-w-0 flex-1">
              <MarkdownView
                markdown={`Beobachtetes Problem: ${task.bugDescription}`}
                className="text-xs"
              />
            </div>
          )}
          {task.type === 'code-extend' && task.focusRegion && (
            <span className="font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
              Fokus: {task.focusRegion.file} · Z. {task.focusRegion.startLine}–
              {task.focusRegion.endLine}
            </span>
          )}
          {isActiveFileReadOnly && (
            <span className="inline-flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
              <Lock className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Diese Datei ist nur zum Lesen gedacht</span>
            </span>
          )}
        </div>
      ) : null}

      {/* Aufgedeckte Hinweise (falls nicht extern vom Host gerendert) */}
      {!hideHints && effectiveHintsUsed > 0 && task.hints.length > 0 && (
        <div
          className="flex flex-col gap-2 border-b px-4 py-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {task.hints.slice(0, effectiveHintsUsed).map((hint, idx) => (
            <div
              key={`${task.id}-hint-${idx}`}
              className="flex items-start gap-2 rounded-[8px] border px-3 py-2 text-xs"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Lightbulb
                className="mt-0 shrink-0 h-4 w-4"
                strokeWidth={1.5}
                style={{ color: 'var(--text-muted)' }}
                aria-hidden="true"
              />
              <MarkdownView markdown={hint} className="text-xs" />
            </div>
          ))}
        </div>
      )}

      {/* Monaco Code-Editor */}
      <div className="min-h-[220px] flex-1 p-4 pb-3">
        <CodeEditor
          value={files[activeFile] ?? ''}
          language={activeLanguage}
          fileName={activeFile}
          theme={theme}
          readOnly={isActiveFileReadOnly}
          height="100%"
          onChange={handleCodeChange}
          onDiagnosticsChange={handleDiagnosticsChange}
          onRunShortcut={() => {
            void handleEvaluate();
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
    <section
      className="flex h-full min-h-0 flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
      aria-label="Vorschau und automatische Prüfungen"
    >
      {/* Konsole (TypeScript Console-Modus) oder Live-Web-Vorschau (HTML/CSS & TS Web-Modus) */}
      {isConsoleMode ? (
        <div className="min-h-[220px] flex-1 overflow-hidden p-4 pb-3">
          <ConsolePanel
            entries={consoleEntries}
            status={consoleStatus}
            durationMs={consoleDurationMs}
            isRunning={isRunningConsole}
            onRun={() => {
              void handleRunConsoleOnly();
            }}
            onClear={handleClearConsole}
            emptyMessage="Noch keine Ausgabe – klicke auf Ausführen oder Prüfen"
            title="Konsole"
          />
        </div>
      ) : (
        <div className="min-h-[220px] flex-1 overflow-hidden">
          <HtmlCssPreview
            html={files['index.html'] ?? ''}
            css={files['styles.css'] ?? ''}
            extraScript={task.language === 'typescript' ? compiledTsJs : undefined}
            title={`Vorschau · ${task.title}`}
          />
        </div>
      )}

      {/* Prüf-Leiste + Automatisierte Test-Checkliste */}
      <div
        className="flex max-h-72 shrink-0 flex-col gap-3 overflow-y-auto border-t p-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              void handleEvaluate();
            }}
            disabled={isEvaluating}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] px-4 text-sm font-medium text-white transition-[background-color,opacity] duration-150 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            style={{
              backgroundColor: 'var(--accent-primary)',
              transitionTimingFunction: 'var(--ease-apple)',
            }}
          >
            <Play className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{isEvaluating ? 'Prüfe…' : submitLabel}</span>
            <kbd
              className="rounded-[6px] px-2 py-0 font-mono text-xs"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                color: '#ffffff',
              }}
            >
              ⌘↩
            </kbd>
          </button>

          <span
            className="font-mono text-xs tabular-nums"
            style={{
              color: evaluation
                ? evaluation.passed
                  ? 'var(--success)'
                  : 'var(--warning)'
                : 'var(--text-muted)',
            }}
          >
            {evaluation
              ? `${passedCount} / ${testResults.length} Prüfungen bestanden`
              : `${testResults.length} Prüfungen`}
          </span>
        </div>

        {evaluation && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[10px] border px-3 py-2 text-sm"
            style={{
              backgroundColor: evaluation.passed
                ? 'var(--success-soft)'
                : 'var(--warning-soft)',
              borderColor: evaluation.passed ? 'var(--success)' : 'var(--warning)',
              color: 'var(--text-primary)',
            }}
          >
            {evaluation.feedback}
          </div>
        )}

        <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label="Test-Checkliste">
          {testResults.map((result) => {
            const hasRun = evaluation !== null;
            const iconColor = !hasRun
              ? 'var(--text-muted)'
              : result.passed
                ? 'var(--success)'
                : 'var(--warning)';

            return (
              <li
                key={result.assertionId}
                className="flex items-start gap-2 rounded-[8px] border px-3 py-2 text-xs"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {!hasRun ? (
                  <Circle
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.5}
                    style={{ color: iconColor }}
                    aria-hidden="true"
                  />
                ) : result.passed ? (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.5}
                    style={{ color: iconColor }}
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.5}
                    style={{ color: iconColor }}
                    aria-hidden="true"
                  />
                )}

                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-medium">{result.description}</span>
                  {hasRun && !result.passed && (result.hint || result.message) && (
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {result.hint ?? result.message}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );

  return (
    <div
      className="h-[560px] overflow-hidden rounded-[12px] border md:h-[620px]"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <SplitPane
        left={leftPane}
        right={rightPane}
        initialLeftPercent={50}
        minLeftPercent={30}
        maxLeftPercent={70}
      />
    </div>
  );
}

export default CodeTaskView;
