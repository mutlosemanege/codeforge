/**
 * Freier 5-Sprachen-Playground von CodePfad (100 % lokal, 0 % CDN):
 * - **HTML & CSS**: Live-Vorschau im isolierten `<iframe sandbox="allow-scripts">`
 * - **TypeScript**: sowohl Web (`index.html` + `styles.css` + `main.ts`) als auch
 *   Konsole (`main.ts` im dedizierten Web Worker mit 5-Sekunden-Watchdog)
 * - **Python**: echtes Pyodide lokal im Web Worker mit Live-Streaming, interaktivem
 *   `input()` via `SharedArrayBuffer`, 5-Sekunden-Watchdog und optionalem Auto-Lauf
 * - **SQL**: lokales SQLite (`sql.js`) auf den Beispieldatenbanken `bibliothek.sql`
 *   und `shop.sql` inklusive Ergebnistabelle, Schema-Explorer und `DB zurücksetzen`
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Database,
  FileCode2,
  FileType2,
  Palette,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import type {
  ConsoleEntry,
  DiagnosticItem,
  RunStatus,
  SqlTableResult,
} from '@/types/runner';
import { transpileTypeScript } from '@/runners/typescript/transpileTs';
import {
  DEFAULT_TS_TIMEOUT_MS,
  runTypeScriptConsole,
} from '@/runners/typescript/tsRunner';
import {
  DEFAULT_PYTHON_TIMEOUT_MS,
  cancelPythonRun,
  runPythonCode,
  submitPythonInput,
} from '@/runners/python/pythonRunner';
import {
  closeSqlDatabase,
  createSqlDatabase,
  getSqlSchema,
  runSqlQuery,
  type SqlDatabaseHandle,
  type SqlSchemaTable,
} from '@/runners/sql/sqlRunner';
import type { ResolvedTheme } from '@/components/layout/Header';
import { SplitPane } from '@/components/layout/SplitPane';
import { CodeEditor, type EditorLanguage } from '@/components/editor/CodeEditor';
import { DiagnosticsPanel } from '@/components/editor/DiagnosticsPanel';
import { HtmlCssPreview } from '@/components/preview/HtmlCssPreview';
import { ConsolePanel } from '@/components/preview/ConsolePanel';
import { SqlResultPanel } from '@/components/preview/SqlResultPanel';
import {
  PLAYGROUND_TEMPLATES,
  getTemplatesByMode,
  type PlaygroundMode,
  type PlaygroundTemplate,
  type SqlDatabaseId,
} from '@/data/playgroundTemplates';

type PlaygroundFileName = 'index.html' | 'styles.css' | 'main.ts' | 'main.py' | 'query.sql';

interface TemplateFilesState {
  'index.html': string;
  'styles.css': string;
  'main.ts'?: string;
  'main.py'?: string;
  'query.sql'?: string;
}

interface ModeTabItem {
  id: PlaygroundMode;
  label: string;
  icon: typeof FileCode2;
}

const MODE_TABS: readonly ModeTabItem[] = [
  { id: 'web', label: 'HTML & CSS', icon: FileCode2 },
  { id: 'typescript', label: 'TypeScript', icon: FileType2 },
  { id: 'python', label: 'Python', icon: Terminal },
  { id: 'sql', label: 'SQL', icon: Database },
] as const;

const AUTO_RUN_DEBOUNCE_MS = 1500;

function createInitialTemplateFiles(template: PlaygroundTemplate): TemplateFilesState {
  return {
    'index.html': template.html,
    'styles.css': template.css,
    ...(template.ts !== undefined ? { 'main.ts': template.ts } : {}),
    ...(template.py !== undefined ? { 'main.py': template.py } : {}),
    ...(template.sql !== undefined ? { 'query.sql': template.sql } : {}),
  };
}

function getDefaultActiveFileForTemplate(template: PlaygroundTemplate): PlaygroundFileName {
  if (template.mode === 'python') return 'main.py';
  if (template.mode === 'sql') return 'query.sql';
  if (template.mode === 'typescript') return 'main.ts';
  return 'index.html';
}

function getVisibleFilesForTemplate(template: PlaygroundTemplate): PlaygroundFileName[] {
  if (template.mode === 'python') return ['main.py'];
  if (template.mode === 'sql') return ['query.sql'];
  if (template.mode === 'typescript') {
    return template.tsRuntime === 'console'
      ? ['main.ts']
      : ['index.html', 'styles.css', 'main.ts'];
  }
  return ['index.html', 'styles.css'];
}

function getEditorLanguageForFile(file: PlaygroundFileName): EditorLanguage {
  switch (file) {
    case 'styles.css':
      return 'css';
    case 'main.ts':
      return 'typescript';
    case 'main.py':
      return 'python';
    case 'query.sql':
      return 'sql';
    case 'index.html':
    default:
      return 'html';
  }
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

export interface PlaygroundPageProps {
  /** Aktives Farbschema, damit der lokale Monaco-Editor synchron bleibt. */
  theme: ResolvedTheme;
}

export function PlaygroundPage({ theme }: PlaygroundPageProps) {
  const [mode, setMode] = useState<PlaygroundMode>('web');
  const [selectedTemplateByMode, setSelectedTemplateByMode] = useState<
    Record<PlaygroundMode, string>
  >(() => ({
    web: getTemplatesByMode('web')[0].id,
    typescript: getTemplatesByMode('typescript')[0].id,
    python: getTemplatesByMode('python')[0].id,
    sql: getTemplatesByMode('sql')[0].id,
  }));

  // Bewahrt bearbeiteten Code pro Vorlage innerhalb der laufenden Sitzung auf.
  const [filesByTemplateId, setFilesByTemplateId] = useState<
    Record<string, TemplateFilesState>
  >(() => {
    const initial: Record<string, TemplateFilesState> = {};
    for (const template of PLAYGROUND_TEMPLATES) {
      initial[template.id] = createInitialTemplateFiles(template);
    }
    return initial;
  });

  const [activeFileByTemplateId, setActiveFileByTemplateId] = useState<
    Record<string, PlaygroundFileName>
  >(() => {
    const initial: Record<string, PlaygroundFileName> = {};
    for (const template of PLAYGROUND_TEMPLATES) {
      initial[template.id] = getDefaultActiveFileForTemplate(template);
    }
    return initial;
  });

  // Monaco-Diagnosen pro Datei der aktiven Vorlage
  const [editorDiagnosticsByFile, setEditorDiagnosticsByFile] = useState<
    Partial<Record<PlaygroundFileName, DiagnosticItem[]>>
  >({});

  // TypeScript Web-Transpilierung
  const [compiledJs, setCompiledJs] = useState<string>('');
  const [tsTranspileDiagnostics, setTsTranspileDiagnostics] = useState<DiagnosticItem[]>(
    [],
  );

  // TypeScript Konsole
  const [tsConsoleEntries, setTsConsoleEntries] = useState<ConsoleEntry[]>([]);
  const [tsConsoleStatus, setTsConsoleStatus] = useState<RunStatus>('idle');
  const [tsConsoleDurationMs, setTsConsoleDurationMs] = useState<number | undefined>(
    undefined,
  );
  const [tsConsoleRunning, setTsConsoleRunning] = useState(false);
  const [tsConsoleDiagnostics, setTsConsoleDiagnostics] = useState<DiagnosticItem[]>([]);

  // Python (Pyodide Web Worker)
  const [pyEntries, setPyEntries] = useState<ConsoleEntry[]>([]);
  const [pyStatus, setPyStatus] = useState<RunStatus>('idle');
  const [pyStatusText, setPyStatusText] = useState<string | undefined>(undefined);
  const [pyDurationMs, setPyDurationMs] = useState<number | undefined>(undefined);
  const [pyRunning, setPyRunning] = useState(false);
  const [pyPendingInputPrompt, setPyPendingInputPrompt] = useState<string | null>(null);
  const [pyDiagnostics, setPyDiagnostics] = useState<DiagnosticItem[]>([]);
  const [pyAutoRun, setPyAutoRun] = useState(false);

  // SQL (sql.js lokal)
  const [sqlTables, setSqlTables] = useState<SqlTableResult[]>([]);
  const [sqlSchema, setSqlSchema] = useState<SqlSchemaTable[]>([]);
  const [sqlStatus, setSqlStatus] = useState<RunStatus>('idle');
  const [sqlDurationMs, setSqlDurationMs] = useState<number | undefined>(undefined);
  const [sqlRunning, setSqlRunning] = useState(false);
  const [sqlDiagnostics, setSqlDiagnostics] = useState<DiagnosticItem[]>([]);
  const [sqlAutoRun, setSqlAutoRun] = useState(false);
  const [sqlDbLoading, setSqlDbLoading] = useState(false);

  const sqlDbRef = useRef<SqlDatabaseHandle | null>(null);
  const sqlSeedCacheRef = useRef<Partial<Record<SqlDatabaseId, string>>>({});
  const sqlLoadedDbIdRef = useRef<SqlDatabaseId | null>(null);
  const pyRunningRef = useRef(false);
  const pyRunSeqRef = useRef(0);
  const pyCodeChangeCountRef = useRef(0);
  const sqlCodeChangeCountRef = useRef(0);

  pyRunningRef.current = pyRunning;

  const modeTemplates = useMemo(() => getTemplatesByMode(mode), [mode]);
  const activeTemplateId = selectedTemplateByMode[mode] ?? modeTemplates[0].id;
  const activeTemplate =
    modeTemplates.find((template) => template.id === activeTemplateId) ??
    modeTemplates[0];

  const activeFiles =
    filesByTemplateId[activeTemplate.id] ?? createInitialTemplateFiles(activeTemplate);
  const visibleFiles = useMemo(
    () => getVisibleFilesForTemplate(activeTemplate),
    [activeTemplate],
  );
  const rawActiveFile =
    activeFileByTemplateId[activeTemplate.id] ??
    getDefaultActiveFileForTemplate(activeTemplate);
  const activeFile: PlaygroundFileName = visibleFiles.includes(rawActiveFile)
    ? rawActiveFile
    : visibleFiles[0];

  const isWebPreviewMode =
    mode === 'web' || (mode === 'typescript' && activeTemplate.tsRuntime === 'web');
  const isTsConsoleMode =
    mode === 'typescript' && activeTemplate.tsRuntime === 'console';
  const isPythonMode = mode === 'python';
  const isSqlMode = mode === 'sql';

  const activeTsCode = activeFiles['main.ts'] ?? '';
  const activePyCode = activeFiles['main.py'] ?? '';
  const activeSqlCode = activeFiles['query.sql'] ?? '';
  const activeDatabaseId: SqlDatabaseId = activeTemplate.databaseId ?? 'bibliothek';

  // Bei Unmount: laufenden Python-Worker-Lauf abbrechen & SQLite-Datenbank schließen.
  useEffect(() => {
    return () => {
      if (pyRunningRef.current) {
        cancelPythonRun();
      }
      closeSqlDatabase(sqlDbRef.current);
      sqlDbRef.current = null;
    };
  }, []);

  // Beim Verlassen des Python-Modus laufende Ausführung sauber stoppen.
  useEffect(() => {
    if (!isPythonMode && pyRunningRef.current) {
      cancelPythonRun();
      setPyPendingInputPrompt(null);
      setPyRunning(false);
      setPyStatusText(undefined);
    }
  }, [isPythonMode]);

  // Entprelltes lokales TypeScript-Transpilieren für TS-Web-Vorlagen.
  useEffect(() => {
    if (!(mode === 'typescript' && activeTemplate.tsRuntime === 'web')) {
      setCompiledJs('');
      setTsTranspileDiagnostics([]);
      return;
    }

    if (activeTsCode.trim().length === 0) {
      setCompiledJs('');
      setTsTranspileDiagnostics([]);
      return;
    }

    let cancelled = false;
    const timerId = window.setTimeout(() => {
      void transpileTypeScript(activeTsCode, 'main.ts')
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
  }, [mode, activeTemplate.tsRuntime, activeTsCode]);

  // Lädt die gewählte SQLite-Beispieldatenbank lokal aus `/content/databases/*.sql`.
  const initializeSqlDatabase = useCallback(async (dbId: SqlDatabaseId) => {
    setSqlDbLoading(true);
    setSqlDiagnostics([]);
    try {
      let seedSql = sqlSeedCacheRef.current[dbId];
      if (!seedSql) {
        const response = await fetch(`/content/databases/${dbId}.sql`);
        if (!response.ok) {
          throw new Error(
            `Beispieldatenbank „${dbId}.sql“ konnte nicht geladen werden (HTTP ${response.status}).`,
          );
        }
        seedSql = await response.text();
        sqlSeedCacheRef.current[dbId] = seedSql;
      }

      const freshDb = await createSqlDatabase(seedSql);
      closeSqlDatabase(sqlDbRef.current);
      sqlDbRef.current = freshDb;
      sqlLoadedDbIdRef.current = dbId;
      setSqlSchema(getSqlSchema(freshDb));
      setSqlTables([]);
      setSqlStatus('idle');
      setSqlDurationMs(undefined);
    } catch (error) {
      setSqlDiagnostics([
        {
          severity: 'error',
          file: 'query.sql',
          code: 'SqlDbInitError',
          originalMessage: error instanceof Error ? error.message : String(error),
          germanExplanation: 'Die lokale SQLite-Datenbank konnte nicht initialisiert werden.',
          hint: 'Prüfe, ob die Anwendung über den lokalen Server läuft, und versuche es erneut.',
        },
      ]);
      setSqlStatus('error');
    } finally {
      setSqlDbLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSqlMode) {
      return;
    }
    if (sqlDbRef.current && !sqlDbRef.current.isClosed() && sqlLoadedDbIdRef.current === activeDatabaseId) {
      return;
    }
    void initializeSqlDatabase(activeDatabaseId);
  }, [isSqlMode, activeDatabaseId, initializeSqlDatabase]);

  // TypeScript-Konsole ausführen
  const handleRunTsConsole = useCallback(async () => {
    setTsConsoleRunning(true);
    setTsConsoleStatus('running');
    setTsConsoleDiagnostics([]);

    try {
      const result = await runTypeScriptConsole(
        { 'main.ts': activeTsCode },
        [],
        { timeoutMs: DEFAULT_TS_TIMEOUT_MS },
      );
      setTsConsoleEntries(result.console);
      setTsConsoleStatus(result.status);
      setTsConsoleDurationMs(result.durationMs);
      setTsConsoleDiagnostics(result.diagnostics);
    } finally {
      setTsConsoleRunning(false);
    }
  }, [activeTsCode]);

  // Python (Pyodide) ausführen
  const handleRunPython = useCallback(async () => {
    const seq = pyRunSeqRef.current + 1;
    pyRunSeqRef.current = seq;

    setPyRunning(true);
    setPyStatus('running');
    setPyStatusText('Pyodide wird geladen…');
    setPyEntries([]);
    setPyDurationMs(undefined);
    setPyDiagnostics([]);
    setPyPendingInputPrompt(null);

    try {
      const result = await runPythonCode(
        {
          files: { 'main.py': activePyCode },
          fileName: 'main.py',
          timeoutMs: DEFAULT_PYTHON_TIMEOUT_MS,
        },
        {
          onStatus: (phase) => {
            if (pyRunSeqRef.current !== seq) return;
            if (phase === 'booting') {
              setPyStatusText('Pyodide wird geladen…');
            } else if (phase === 'waiting-input') {
              setPyStatusText('Wartet auf Eingabe…');
            } else {
              setPyStatusText(undefined);
            }
          },
          onConsoleEntry: (entry) => {
            if (pyRunSeqRef.current !== seq) return;
            setPyEntries((prev) => [...prev, entry]);
          },
          onInputRequest: (prompt) => {
            if (pyRunSeqRef.current !== seq) return;
            setPyPendingInputPrompt(prompt);
          },
        },
      );

      if (pyRunSeqRef.current !== seq) {
        return;
      }

      setPyEntries(result.console);
      setPyStatus(result.status);
      setPyDurationMs(result.durationMs);
      setPyDiagnostics(result.diagnostics);
      setPyPendingInputPrompt(null);
      setPyStatusText(undefined);
    } finally {
      if (pyRunSeqRef.current === seq) {
        setPyRunning(false);
      }
    }
  }, [activePyCode]);

  const handleSubmitPythonInput = useCallback((value: string) => {
    setPyPendingInputPrompt(null);
    setPyStatusText(undefined);
    submitPythonInput(value);
  }, []);

  const handleCancelPython = useCallback(() => {
    setPyPendingInputPrompt(null);
    setPyStatusText(undefined);
    cancelPythonRun();
  }, []);

  // SQL-Abfrage ausführen
  const handleRunSql = useCallback(async () => {
    setSqlRunning(true);
    setSqlStatus('running');
    setSqlDiagnostics([]);

    try {
      if (!sqlDbRef.current || sqlDbRef.current.isClosed() || sqlLoadedDbIdRef.current !== activeDatabaseId) {
        await initializeSqlDatabase(activeDatabaseId);
      }
      const db = sqlDbRef.current;
      if (!db || db.isClosed()) {
        setSqlStatus('error');
        return;
      }

      const result = runSqlQuery(db, activeSqlCode);
      setSqlTables(result.sqlTables ?? []);
      setSqlStatus(result.status);
      setSqlDurationMs(result.durationMs);
      setSqlDiagnostics(result.diagnostics);
      setSqlSchema(getSqlSchema(db));
    } finally {
      setSqlRunning(false);
    }
  }, [activeDatabaseId, activeSqlCode, initializeSqlDatabase]);

  // Optionales Auto-Ausführen für Python (erst 1,5 s nach Tipppause, standardmäßig AUS)
  useEffect(() => {
    if (!isPythonMode || !pyAutoRun || pyCodeChangeCountRef.current === 0) {
      return;
    }
    const timerId = window.setTimeout(() => {
      if (!pyRunningRef.current) {
        void handleRunPython();
      }
    }, AUTO_RUN_DEBOUNCE_MS);
    return () => window.clearTimeout(timerId);
  }, [isPythonMode, pyAutoRun, activePyCode, handleRunPython]);

  // Optionales Auto-Ausführen für SQL (erst 1,5 s nach Tipppause, standardmäßig AUS)
  useEffect(() => {
    if (!isSqlMode || !sqlAutoRun || sqlCodeChangeCountRef.current === 0) {
      return;
    }
    const timerId = window.setTimeout(() => {
      void handleRunSql();
    }, AUTO_RUN_DEBOUNCE_MS);
    return () => window.clearTimeout(timerId);
  }, [isSqlMode, sqlAutoRun, activeSqlCode, handleRunSql]);

  const handleCodeChange = useCallback(
    (nextValue: string) => {
      if (activeFile === 'main.py') {
        pyCodeChangeCountRef.current += 1;
      } else if (activeFile === 'query.sql') {
        sqlCodeChangeCountRef.current += 1;
      }

      setFilesByTemplateId((prev) => ({
        ...prev,
        [activeTemplate.id]: {
          ...(prev[activeTemplate.id] ?? createInitialTemplateFiles(activeTemplate)),
          [activeFile]: nextValue,
        },
      }));
    },
    [activeFile, activeTemplate],
  );

  const handleDiagnosticsChange = useCallback(
    (items: DiagnosticItem[]) => {
      setEditorDiagnosticsByFile((prev) => ({
        ...prev,
        [activeFile]: items,
      }));
    },
    [activeFile],
  );

  const handleSelectMode = useCallback((nextMode: PlaygroundMode) => {
    setMode(nextMode);
    setEditorDiagnosticsByFile({});
  }, []);

  const handleSelectTemplate = useCallback(
    (templateId: string) => {
      setSelectedTemplateByMode((prev) => ({
        ...prev,
        [mode]: templateId,
      }));
      setEditorDiagnosticsByFile({});
      setTsConsoleDiagnostics([]);
      setPyDiagnostics([]);
      setSqlDiagnostics([]);
    },
    [mode],
  );

  const handleReset = useCallback(() => {
    setFilesByTemplateId((prev) => ({
      ...prev,
      [activeTemplate.id]: createInitialTemplateFiles(activeTemplate),
    }));
    setEditorDiagnosticsByFile({});
    setTsTranspileDiagnostics([]);
    setTsConsoleDiagnostics([]);
    setPyDiagnostics([]);
    setSqlDiagnostics([]);
  }, [activeTemplate]);

  const handleSelectFileTab = useCallback(
    (file: PlaygroundFileName) => {
      setActiveFileByTemplateId((prev) => ({
        ...prev,
        [activeTemplate.id]: file,
      }));
    },
    [activeTemplate.id],
  );

  const handleRunShortcut = useCallback(() => {
    if (isTsConsoleMode) {
      void handleRunTsConsole();
    } else if (isPythonMode) {
      void handleRunPython();
    } else if (isSqlMode) {
      void handleRunSql();
    }
  }, [
    isTsConsoleMode,
    isPythonMode,
    isSqlMode,
    handleRunTsConsole,
    handleRunPython,
    handleRunSql,
  ]);

  const isModified =
    activeFiles['index.html'] !== activeTemplate.html ||
    activeFiles['styles.css'] !== activeTemplate.css ||
    (activeFiles['main.ts'] ?? undefined) !== activeTemplate.ts ||
    (activeFiles['main.py'] ?? undefined) !== activeTemplate.py ||
    (activeFiles['query.sql'] ?? undefined) !== activeTemplate.sql;

  const activeLanguage = getEditorLanguageForFile(activeFile);

  const activeDiagnostics: DiagnosticItem[] = useMemo(() => {
    const monacoItems = editorDiagnosticsByFile[activeFile] ?? [];
    if (activeFile === 'main.ts') {
      const extra = isTsConsoleMode ? tsConsoleDiagnostics : tsTranspileDiagnostics;
      return mergeDiagnostics(monacoItems, extra);
    }
    if (activeFile === 'main.py') {
      return mergeDiagnostics(monacoItems, pyDiagnostics);
    }
    if (activeFile === 'query.sql') {
      return mergeDiagnostics(monacoItems, sqlDiagnostics);
    }
    return monacoItems;
  }, [
    activeFile,
    editorDiagnosticsByFile,
    isTsConsoleMode,
    tsConsoleDiagnostics,
    tsTranspileDiagnostics,
    pyDiagnostics,
    sqlDiagnostics,
  ]);

  const editorPane = (
    <section
      className="flex h-full min-h-0 flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
      aria-label="Code-Editor-Bereich"
    >
      {/* Linke Sub-Toolbar: exakt 48 px (`h-12`) – bündig zur rechten Ergebnis-/Vorschau-Leiste */}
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
          aria-label="Dateien im Playground"
        >
          {visibleFiles.map((fileName) => {
            const isSelected = activeFile === fileName;
            const fileDiags =
              fileName === activeFile
                ? activeDiagnostics
                : (editorDiagnosticsByFile[fileName] ?? []);
            const diagCount = fileDiags.length;
            const Icon =
              fileName === 'styles.css'
                ? Palette
                : fileName === 'main.py'
                  ? Terminal
                  : fileName === 'query.sql'
                    ? Database
                    : FileCode2;

            return (
              <button
                key={fileName}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectFileTab(fileName)}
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
                <span className="font-mono">{fileName}</span>
                {diagCount > 0 && (
                  <span
                    className="font-mono text-xs font-semibold tabular-nums"
                    style={{ color: 'var(--warning)' }}
                    title={`${diagCount === 1 ? '1 Hinweis' : `${diagCount} Hinweise`} in ${fileName}`}
                  >
                    {diagCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isSqlMode && (
            <span
              className="hidden h-6 items-center rounded-[6px] border px-2 font-mono text-xs sm:inline-flex"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              {activeDatabaseId}.sql
            </span>
          )}

          {isPythonMode && (
            <span
              className="hidden h-6 items-center rounded-[6px] border px-2 font-mono text-xs sm:inline-flex"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              Pyodide lokal
            </span>
          )}
        </div>
      </div>

      <div className="min-h-[240px] flex-1 p-4 pb-3">
        <CodeEditor
          value={activeFiles[activeFile] ?? ''}
          language={activeLanguage}
          fileName={activeFile}
          theme={theme}
          height="100%"
          onChange={handleCodeChange}
          onDiagnosticsChange={handleDiagnosticsChange}
          onRunShortcut={isWebPreviewMode ? undefined : handleRunShortcut}
          ariaLabel={`Code-Editor für ${activeFile}`}
        />
      </div>

      <div className="max-h-56 shrink-0 overflow-y-auto px-4 pb-4">
        <DiagnosticsPanel
          diagnostics={activeDiagnostics}
          title={`Lernhilfe · ${activeFile}`}
        />
      </div>
    </section>
  );

  const rightPane = isWebPreviewMode ? (
    <HtmlCssPreview
      html={activeFiles['index.html']}
      css={activeFiles['styles.css']}
      extraScript={mode === 'typescript' ? compiledJs : undefined}
      title="CodePfad Live-Vorschau"
    />
  ) : isTsConsoleMode ? (
    <ConsolePanel
      entries={tsConsoleEntries}
      status={tsConsoleStatus}
      durationMs={tsConsoleDurationMs}
      isRunning={tsConsoleRunning}
      onRun={() => {
        void handleRunTsConsole();
      }}
      onClear={() => {
        setTsConsoleEntries([]);
        setTsConsoleStatus('idle');
        setTsConsoleDurationMs(undefined);
      }}
      title="Konsole"
      className="rounded-none border-0"
    />
  ) : isPythonMode ? (
    <ConsolePanel
      entries={pyEntries}
      status={pyStatus}
      statusText={pyStatusText}
      durationMs={pyDurationMs}
      isRunning={pyRunning}
      pendingInputPrompt={pyPendingInputPrompt}
      onSubmitInput={handleSubmitPythonInput}
      onCancel={handleCancelPython}
      autoRun={pyAutoRun}
      onAutoRunChange={setPyAutoRun}
      onRun={() => {
        void handleRunPython();
      }}
      onClear={() => {
        setPyEntries([]);
        setPyStatus('idle');
        setPyDurationMs(undefined);
        setPyDiagnostics([]);
      }}
      emptyMessage="Noch keine Python-Ausgabe – klicke auf Ausführen (⌘↩)"
      title="Python-Konsole"
      className="rounded-none border-0"
    />
  ) : (
    <SqlResultPanel
      tables={sqlTables}
      schema={sqlSchema}
      databaseLabel={`${activeDatabaseId}.sql`}
      status={sqlStatus}
      durationMs={sqlDurationMs}
      isRunning={sqlRunning || sqlDbLoading}
      autoRun={sqlAutoRun}
      onAutoRunChange={setSqlAutoRun}
      onRun={() => {
        void handleRunSql();
      }}
      onResetDb={() => {
        void initializeSqlDatabase(activeDatabaseId);
      }}
      emptyMessage={
        sqlDbLoading
          ? 'Beispieldatenbank wird geladen…'
          : 'Noch kein Abfrageergebnis – klicke auf Ausführen (⌘↩)'
      }
      className="rounded-none border-0"
    />
  );

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      {/* Sprach-Umschalter + Vorlagen-Auswahl über voller Breite (exakt 48 px) */}
      <div
        className="flex h-12 shrink-0 items-center justify-between gap-3 border-b px-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          role="tablist"
          aria-label="Sprache im Playground wählen"
          className="inline-flex h-8 items-center rounded-[10px] border p-1"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {MODE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectMode(tab.id)}
                className="inline-flex h-6 items-center gap-1 rounded-[6px] px-2 text-xs font-medium whitespace-nowrap transition-[color,background-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1"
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
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <label htmlFor="playground-template-select" className="sr-only">
            Vorlage wählen
          </label>
          <select
            id="playground-template-select"
            value={activeTemplate.id}
            onChange={(event) => handleSelectTemplate(event.target.value)}
            className="h-8 rounded-[8px] border px-2 text-xs font-medium transition-[color,background-color,border-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
              transitionTimingFunction: 'var(--ease-apple)',
            }}
            title={activeTemplate.description}
          >
            {modeTemplates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleReset}
            disabled={!isModified}
            className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-2 text-xs font-medium transition-[color,background-color,border-color,opacity] duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
              transitionTimingFunction: 'var(--ease-apple)',
            }}
            title="Code auf den Ausgangszustand der gewählten Vorlage zurücksetzen"
          >
            <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="hidden md:inline">Zurücksetzen</span>
          </button>
        </div>
      </div>

      {/* Hauptbereich: Editor links, Vorschau / Konsole / SQL-Ergebnis rechts */}
      <div className="min-h-0 flex-1">
        <SplitPane
          left={editorPane}
          right={rightPane}
          initialLeftPercent={50}
          minLeftPercent={25}
          maxLeftPercent={75}
        />
      </div>
    </div>
  );
}

export default PlaygroundPage;
