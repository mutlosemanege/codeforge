import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileCode2,
  History,
  Lightbulb,
  Play,
  RotateCcw,
  Terminal,
  X,
  XCircle,
} from 'lucide-react';
import { buildGermanTestSummary, translateErrorToGerman } from '../domain/feedbackEngine';
import type { StudioOverride } from '../hooks/useAppStore';
import { LOCAL_USER_ID } from '../repositories/LocalStorageRepository';
import { runChallengeInSandbox } from '../sandbox/sandboxRunner';
import {
  LANGUAGES,
  MASTERY_LEVELS,
  type CodeChallenge,
  type Flashcard,
  type LanguageId,
  type SandboxExecutionResult,
  type TestAttempt,
  type TestCaseResult,
} from '../types/domain';
import { CardDetailDialog } from './CardLibraryView';
import { CompanionMascot, type CompanionMood } from './CompanionMascot';
import { IdeCodeBlock } from './IdeCodeBlock';

export interface CodeTestViewProps {
  challenges: readonly CodeChallenge[];
  cards: readonly Flashcard[];
  passedChallengeIds: Set<string>;
  studioOverride: StudioOverride | null;
  onClearOverride: () => void;
  onRecordAttempt: (attempt: TestAttempt) => Promise<TestAttempt>;
  onOpenHistory?: () => void;
}

type DesktopOutputPane = 'preview' | 'results';
type MobileStudioTab = 'task' | 'code' | 'preview';

interface QuickSymbolToken {
  readonly label: string;
  readonly insert: string;
  readonly cursorOffset: number;
  readonly wrapPair?: readonly [string, string];
}

const EDITOR_FILENAMES: Record<LanguageId, string> = {
  javascript: 'aufgabe.js',
  html: 'index.html',
  css: 'styles.css',
  react: 'Component.tsx',
  typescript: 'aufgabe.ts',
};

const LANG_COLOR_VARS: Record<LanguageId, string> = {
  javascript: 'var(--lang-javascript)',
  html: 'var(--lang-html)',
  css: 'var(--lang-css)',
  react: 'var(--lang-react)',
  typescript: 'var(--lang-typescript)',
};

const JS_TS_REACT_SYMBOLS: readonly QuickSymbolToken[] = [
  { label: '{ }', insert: '{ }', cursorOffset: 2, wrapPair: ['{ ', ' }'] },
  { label: '( )', insert: '( )', cursorOffset: 2, wrapPair: ['(', ')'] },
  { label: '=>', insert: '=>', cursorOffset: 2 },
  { label: ';', insert: ';', cursorOffset: 1 },
  { label: 'const', insert: 'const ', cursorOffset: 6 },
  { label: 'return', insert: 'return ', cursorOffset: 7 },
  { label: '[]', insert: '[]', cursorOffset: 1, wrapPair: ['[', ']'] },
  { label: '""', insert: '""', cursorOffset: 1, wrapPair: ['"', '"'] },
];

const HTML_SYMBOLS: readonly QuickSymbolToken[] = [
  { label: '<div>', insert: '<div>', cursorOffset: 5 },
  { label: '</div>', insert: '</div>', cursorOffset: 6 },
  { label: 'class=""', insert: 'class=""', cursorOffset: 7 },
  { label: 'id=""', insert: 'id=""', cursorOffset: 4 },
  { label: 'aria-', insert: 'aria-', cursorOffset: 5 },
  { label: '""', insert: '""', cursorOffset: 1, wrapPair: ['"', '"'] },
  { label: '=', insert: '=', cursorOffset: 1 },
  { label: '/', insert: '/', cursorOffset: 1 },
];

const CSS_SYMBOLS: readonly QuickSymbolToken[] = [
  { label: '{ }', insert: '{ }', cursorOffset: 2, wrapPair: ['{ ', ' }'] },
  { label: ': ', insert: ': ', cursorOffset: 2 },
  { label: ';', insert: ';', cursorOffset: 1 },
  { label: 'var(--)', insert: 'var(--)', cursorOffset: 6 },
  { label: 'px', insert: 'px', cursorOffset: 2 },
  { label: 'rem', insert: 'rem', cursorOffset: 3 },
  { label: '@', insert: '@', cursorOffset: 1 },
  { label: '.', insert: '.', cursorOffset: 1 },
];

function getQuickSymbolsForLanguage(language: LanguageId): readonly QuickSymbolToken[] {
  if (language === 'html') return HTML_SYMBOLS;
  if (language === 'css') return CSS_SYMBOLS;
  return JS_TS_REACT_SYMBOLS;
}

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(max-width: 767px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mql = window.matchMedia('(max-width: 767px)');
    const handleChange = (event: MediaQueryListEvent) => {
      setIsMobile(event.matches);
    };
    setIsMobile(mql.matches);
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, []);

  return isMobile;
}

export function CodeTestView({
  challenges,
  cards,
  passedChallengeIds,
  studioOverride,
  onClearOverride,
  onRecordAttempt,
  onOpenHistory,
}: CodeTestViewProps) {
  const [languageFilter, setLanguageFilter] = useState<LanguageId>(
    () => challenges[0]?.language ?? 'javascript',
  );
  const [selectedId, setSelectedId] = useState<string>(() => challenges[0]?.id ?? '');
  const [codeByChallenge, setCodeByChallenge] = useState<Record<string, string>>({});
  const [revealedHintsCount, setRevealedHintsCount] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [lastResult, setLastResult] = useState<SandboxExecutionResult | null>(null);
  const [activeCardModal, setActiveCardModal] = useState<Flashcard | null>(null);

  const [outputPane, setOutputPane] = useState<DesktopOutputPane>('preview');
  const [mobileTab, setMobileTab] = useState<MobileStudioTab>('code');
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerLanguage, setPickerLanguage] = useState<LanguageId>(languageFilter);

  const isMobileViewport = useIsMobileViewport();

  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const pickerDialogRef = useRef<HTMLDialogElement | null>(null);
  const lastSelectionRef = useRef<{ start: number; end: number } | null>(null);

  // Externe Navigation (vom Dashboard, Lern-Ende oder Test-Historie) übernehmen
  useEffect(() => {
    if (!studioOverride) return;
    const target = challenges.find((c) => c.id === studioOverride.challengeId);
    if (target) {
      setLanguageFilter(target.language);
      setPickerLanguage(target.language);
      setSelectedId(target.id);
      if (typeof studioOverride.code === 'string') {
        setCodeByChallenge((prev) => ({ ...prev, [target.id]: studioOverride.code! }));
      }
      setLastResult(null);
      setRevealedHintsCount(0);
      setOutputPane('preview');
      lastSelectionRef.current = null;
    }
    onClearOverride();
  }, [studioOverride, challenges, onClearOverride]);

  // Natives <dialog> für Mobile Challenge-Auswahl steuern
  useEffect(() => {
    const dialog = pickerDialogRef.current;
    if (!dialog) return;

    if (isPickerOpen && !dialog.open) {
      dialog.returnValue = '';
      dialog.showModal();
    } else if (!isPickerOpen && dialog.open) {
      dialog.returnValue = '';
      dialog.close();
    }
  }, [isPickerOpen]);

  const closePickerDialog = useCallback(() => {
    const dialog = pickerDialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
      if (dialog.open) {
        dialog.close();
      }
    }
    setIsPickerOpen(false);
  }, []);

  const openPickerDialog = useCallback(() => {
    setPickerLanguage(languageFilter);
    setIsPickerOpen(true);
  }, [languageFilter]);

  const languageChallenges = useMemo(() => {
    const rankOrder = new Map(MASTERY_LEVELS.map((lvl, idx) => [lvl.id, idx]));
    return challenges
      .filter((ch) => ch.language === languageFilter)
      .slice()
      .sort((a, b) => (rankOrder.get(a.level) ?? 0) - (rankOrder.get(b.level) ?? 0));
  }, [challenges, languageFilter]);

  const pickerChallenges = useMemo(() => {
    const rankOrder = new Map(MASTERY_LEVELS.map((lvl, idx) => [lvl.id, idx]));
    return challenges
      .filter((ch) => ch.language === pickerLanguage)
      .slice()
      .sort((a, b) => (rankOrder.get(a.level) ?? 0) - (rankOrder.get(b.level) ?? 0));
  }, [challenges, pickerLanguage]);

  const activeChallenge = useMemo(() => {
    const exact = languageChallenges.find((c) => c.id === selectedId);
    return exact ?? languageChallenges[0] ?? challenges[0];
  }, [languageChallenges, selectedId, challenges]);

  useEffect(() => {
    if (activeChallenge && activeChallenge.id !== selectedId) {
      setSelectedId(activeChallenge.id);
      setLastResult(null);
      setRevealedHintsCount(0);
      setOutputPane('preview');
      lastSelectionRef.current = null;
    }
  }, [activeChallenge, selectedId]);

  const currentCode = activeChallenge
    ? codeByChallenge[activeChallenge.id] ?? activeChallenge.starterCode
    : '';

  const lineNumbers = useMemo(() => {
    const count = Math.max(1, currentCode.split('\n').length);
    return Array.from({ length: count }, (_, idx) => idx + 1);
  }, [currentCode]);

  const setCurrentCode = useCallback(
    (nextCode: string) => {
      if (!activeChallenge) return;
      setCodeByChallenge((prev) => ({ ...prev, [activeChallenge.id]: nextCode }));
    },
    [activeChallenge],
  );

  const syncEditorSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    lastSelectionRef.current = {
      start: el.selectionStart,
      end: el.selectionEnd,
    };
  };

  useEffect(() => {
    if (gutterRef.current && editorRef.current) {
      gutterRef.current.scrollTop = editorRef.current.scrollTop;
    }
  }, [currentCode, activeChallenge?.id]);

  const handleEditorScroll = () => {
    if (gutterRef.current && editorRef.current) {
      gutterRef.current.scrollTop = editorRef.current.scrollTop;
    }
  };

  const handleSelectChallenge = (challenge: CodeChallenge) => {
    setLanguageFilter(challenge.language);
    setPickerLanguage(challenge.language);
    setSelectedId(challenge.id);
    setLastResult(null);
    setRevealedHintsCount(0);
    setOutputPane('preview');
    lastSelectionRef.current = null;
  };

  const handleLanguageSelectChange = (nextLang: LanguageId) => {
    const currentLevel = activeChallenge?.level;
    const matchingRankChallenge = challenges.find(
      (ch) => ch.language === nextLang && ch.level === currentLevel,
    );
    const firstInLang = challenges.find((ch) => ch.language === nextLang);
    const nextChallenge = matchingRankChallenge ?? firstInLang;

    setLanguageFilter(nextLang);
    setPickerLanguage(nextLang);
    if (nextChallenge) {
      setSelectedId(nextChallenge.id);
    }
    setLastResult(null);
    setRevealedHintsCount(0);
    setOutputPane('preview');
    lastSelectionRef.current = null;
  };

  const supportsPreview =
    activeChallenge?.language === 'html' ||
    activeChallenge?.language === 'css' ||
    activeChallenge?.language === 'react';

  const handleRunCode = useCallback(async () => {
    if (!activeChallenge || isRunning) return;

    // Auf Mobile aus dem Code-Tab direkt zur Vorschau- und Testansicht wechseln
    if (isMobileViewport && mobileTab === 'code') {
      setMobileTab('preview');
    }

    setIsRunning(true);
    try {
      const result = await runChallengeInSandbox({
        challenge: activeChallenge,
        code: currentCode,
        previewContainer: previewRef.current,
        timeoutMs: 3000,
      });
      setLastResult(result);

      if (!supportsPreview || !result.passed) {
        setOutputPane('results');
      }

      const now = new Date().toISOString();
      const passedCount = result.results.filter((r: TestCaseResult) => r.passed).length;
      const attempt: TestAttempt = {
        id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        challengeId: activeChallenge.id,
        challengeTitle: activeChallenge.title,
        language: activeChallenge.language,
        level: activeChallenge.level,
        passed: result.passed,
        passedCount,
        totalCount: result.results.length,
        submittedCode: currentCode,
        results: result.results,
        compileErrors: result.compileErrors,
        runtimeError: result.runtimeError,
        durationMs: result.durationMs,
        attemptedAt: now,
        user_id: LOCAL_USER_ID,
        created_at: now,
        updated_at: now,
        is_deleted: false,
      };
      await onRecordAttempt(attempt);
    } finally {
      setIsRunning(false);
    }
  }, [
    activeChallenge,
    currentCode,
    isMobileViewport,
    isRunning,
    mobileTab,
    onRecordAttempt,
    supportsPreview,
  ]);

  const handleEditorKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void handleRunCode();
      return;
    }

    if (event.key === 'Tab') {
      event.preventDefault();
      const textarea = event.currentTarget;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const nextValue = `${currentCode.slice(0, start)}  ${currentCode.slice(end)}`;
      const nextCaret = start + 2;
      setCurrentCode(nextValue);
      lastSelectionRef.current = { start: nextCaret, end: nextCaret };

      requestAnimationFrame(() => {
        if (editorRef.current) {
          editorRef.current.selectionStart = nextCaret;
          editorRef.current.selectionEnd = nextCaret;
        }
      });
    }
  };

  const handleInsertSymbol = (token: QuickSymbolToken) => {
    const textarea = editorRef.current;
    const fallbackPos = currentCode.length;
    const rawStart = textarea
      ? textarea.selectionStart
      : (lastSelectionRef.current?.start ?? fallbackPos);
    const rawEnd = textarea
      ? textarea.selectionEnd
      : (lastSelectionRef.current?.end ?? fallbackPos);

    const start = Math.max(0, Math.min(rawStart, currentCode.length));
    const end = Math.max(start, Math.min(rawEnd, currentCode.length));

    let insertedText = token.insert;
    let nextCaret = start + token.cursorOffset;

    if (start !== end && token.wrapPair) {
      const selected = currentCode.slice(start, end);
      insertedText = `${token.wrapPair[0]}${selected}${token.wrapPair[1]}`;
      nextCaret = start + token.wrapPair[0].length + selected.length;
    }

    const nextValue = `${currentCode.slice(0, start)}${insertedText}${currentCode.slice(end)}`;
    setCurrentCode(nextValue);
    lastSelectionRef.current = { start: nextCaret, end: nextCaret };

    requestAnimationFrame(() => {
      if (editorRef.current) {
        editorRef.current.focus();
        editorRef.current.setSelectionRange(nextCaret, nextCaret);
      }
    });
  };

  const relatedCards = useMemo(() => {
    if (!activeChallenge?.relatedCardIds?.length) return [];
    const byId = new Map(cards.map((c) => [c.id, c]));
    return activeChallenge.relatedCardIds
      .map((id) => byId.get(id))
      .filter((c): c is Flashcard => Boolean(c));
  }, [activeChallenge, cards]);

  const summary = useMemo(() => {
    if (!lastResult || !activeChallenge) return null;
    return buildGermanTestSummary(
      lastResult.results,
      lastResult.compileErrors,
      lastResult.runtimeError,
      activeChallenge.language,
    );
  }, [lastResult, activeChallenge]);

  const companionState = useMemo((): { mood: CompanionMood; message: string } => {
    if (isRunning) {
      return {
        mood: 'thinking',
        message:
          'Ich führe deinen Code gerade in der isolierten Sandbox aus und prüfe jeden Testfall.',
      };
    }
    if (lastResult?.passed) {
      return {
        mood: 'celebrating',
        message:
          'Alle Prüffälle sind erfüllt. Wähle oben den nächsten Rang oder verfeinere deine Lösung.',
      };
    }
    if (lastResult && !lastResult.passed) {
      if (lastResult.compileErrors.length > 0) {
        return {
          mood: 'encouraging',
          message:
            'Der Compiler meldet noch einen Syntax- oder Typfehler. Die deutsche Erklärung rechts zeigt dir die genaue Stelle.',
        };
      }
      if (lastResult.runtimeError) {
        return {
          mood: 'encouraging',
          message:
            'Beim Ausführen ist ein Laufzeitfehler aufgetreten. Prüfe den Tipp in den Testergebnissen oder öffne einen Hinweis.',
        };
      }
      return {
        mood: 'encouraging',
        message:
          'Ein Teil der Tests läuft bereits. Vergleiche erwartete und erhaltene Werte oder nutze einen Hinweis.',
      };
    }
    return {
      mood: 'idle',
      message:
        'Arbeite die Checkliste Schritt für Schritt ab und starte den Testlauf jederzeit mit Strg+Enter.',
    };
  }, [isRunning, lastResult]);

  if (!activeChallenge) {
    return (
      <section className="panel">
        <h1 className="page-title">Code-Test-Studio</h1>
        <p className="text-muted">Aktuell sind keine Code-Aufgaben geladen.</p>
      </section>
    );
  }

  const langInfo = LANGUAGES.find((l) => l.id === activeChallenge.language);
  const levelInfo = MASTERY_LEVELS.find((m) => m.id === activeChallenge.level);
  const editorFilename = EDITOR_FILENAMES[activeChallenge.language];
  const quickSymbols = getQuickSymbolsForLanguage(activeChallenge.language);
  const isCurrentChallengePassed = passedChallengeIds.has(activeChallenge.id);
  const scoreBadgeText = summary
    ? `${summary.passedCount}/${summary.totalCount}`
    : null;

  // Sichtbarkeit ohne DOM-Unmount & niemals display:none auf previewRef:
  // - Task- & Code-Spalte nutzen auf Mobile (< 768px) .is-mobile-hidden, bleiben auf Desktop immer sichtbar
  // - Output/Preview nutzt ausschließlich .is-offscreen-pane (echte 600x320 Layout-Box im DOM)
  const isTaskColumnHiddenMobile = mobileTab !== 'task';
  const isCodeSectionHiddenMobile = mobileTab !== 'code';
  const isOutputSectionOffscreen = isMobileViewport && mobileTab !== 'preview';

  const isPreviewPaneOffscreen =
    !supportsPreview || (!isMobileViewport && outputPane !== 'preview');
  const showResultsPanel =
    !supportsPreview || isMobileViewport || outputPane === 'results';

  return (
    <div className="stack-md">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Code-Test-Studio</h1>
          <p className="page-subtitle">
            Schreibe echten Code in der isolierten Browser-Sandbox (<kbd>Tab</kbd> = 2 Leerzeichen ·{' '}
            <kbd>Strg</kbd>+<kbd>Enter</kbd> = Ausführen)
          </p>
        </div>
        {onOpenHistory && (
          <button type="button" className="btn btn-sm" onClick={onOpenHistory}>
            <History size={15} aria-hidden="true" />
            Test-Historie
          </button>
        )}
      </div>

      {/* Mobile (< 768px): Kompakte Challenge-Auswahl-Pill + Mimo Segmented Tabs */}
      <div className="stack-sm mobile-only">
        <button
          type="button"
          className="mobile-challenge-pill"
          aria-haspopup="dialog"
          aria-expanded={isPickerOpen}
          onClick={openPickerDialog}
        >
          <span
            className="row-wrap"
            style={{ flex: 1, minWidth: 0, flexWrap: 'nowrap' }}
          >
            <span
              className="lang-dot"
              style={{ backgroundColor: LANG_COLOR_VARS[activeChallenge.language] }}
              aria-hidden="true"
            />
            <span>
              {langInfo?.shortLabel ?? activeChallenge.language} ·{' '}
              {levelInfo ? `${levelInfo.rank}. ${levelInfo.label}` : activeChallenge.level}:{' '}
              {activeChallenge.title}
            </span>
          </span>
          <span className="row-wrap" style={{ flexShrink: 0, flexWrap: 'nowrap' }}>
            {isCurrentChallengePassed && (
              <Check
                size={15}
                strokeWidth={1.75}
                style={{ color: 'var(--success)' }}
                aria-label="Bestanden"
              />
            )}
            <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
          </span>
        </button>

        <div className="mobile-studio-tabs" role="group" aria-label="Studio-Ansicht">
          <button
            type="button"
            className={`mobile-studio-tab${mobileTab === 'task' ? ' is-active' : ''}`}
            aria-pressed={mobileTab === 'task'}
            onClick={() => setMobileTab('task')}
          >
            Aufgabe
          </button>
          <button
            type="button"
            className={`mobile-studio-tab${mobileTab === 'code' ? ' is-active' : ''}`}
            aria-pressed={mobileTab === 'code'}
            onClick={() => setMobileTab('code')}
          >
            Code
          </button>
          <button
            type="button"
            className={`mobile-studio-tab${mobileTab === 'preview' ? ' is-active' : ''}`}
            aria-pressed={mobileTab === 'preview'}
            onClick={() => setMobileTab('preview')}
          >
            Vorschau &amp; Tests{scoreBadgeText ? ` (${scoreBadgeText})` : ''}
          </button>
        </div>
      </div>

      {/* Desktop (>= 768px): Kompakte Steuerleiste mit Sprach-Select + 6 Rang-Pills */}
      <section className="panel desktop-only" aria-label="Challenge-Auswahl">
        <div
          className="row-between"
          style={{ gap: 'var(--space-4)', alignItems: 'flex-end' }}
        >
          <div className="field-group" style={{ minWidth: '11.5rem', flex: '0 1 13rem' }}>
            <label className="field-label" htmlFor="studio-lang-select">
              Sprache
            </label>
            <select
              id="studio-lang-select"
              className="select"
              value={languageFilter}
              onChange={(e) => handleLanguageSelectChange(e.target.value as LanguageId)}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.id} value={lang.id}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group" style={{ flex: '1 1 26rem' }}>
            <span className="field-label tabular-nums" id="studio-rank-pills-label">
              Rang-Stufe ({languageChallenges.filter((c) => passedChallengeIds.has(c.id)).length}/
              {languageChallenges.length} bestanden)
            </span>
            <div
              className="studio-rank-pills"
              role="group"
              aria-labelledby="studio-rank-pills-label"
            >
              {MASTERY_LEVELS.map((lvl) => {
                const rankChallenge = languageChallenges.find((ch) => ch.level === lvl.id);
                const isSelected = rankChallenge?.id === activeChallenge.id;
                const isPassed = rankChallenge ? passedChallengeIds.has(rankChallenge.id) : false;

                return (
                  <button
                    key={lvl.id}
                    type="button"
                    className={`studio-rank-pill${isPassed ? ' is-passed' : ''}`}
                    aria-pressed={isSelected}
                    disabled={!rankChallenge}
                    title={
                      rankChallenge
                        ? `${lvl.rank}. ${lvl.label} – ${rankChallenge.title}`
                        : `${lvl.rank}. ${lvl.label}`
                    }
                    onClick={() => {
                      if (rankChallenge) {
                        handleSelectChallenge(rankChallenge);
                      }
                    }}
                  >
                    <span>
                      {lvl.rank}. {lvl.label}
                    </span>
                    {isPassed && (
                      <Check
                        size={14}
                        strokeWidth={1.75}
                        aria-label="Bestanden"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Studio 2-Spalten-Layout */}
      <div className="studio-grid">
        {/* Linke Spalte: Aufgabenbeschreibung, Checkliste, htmlFixture, Hinweise, Karten & Koda */}
        <div
          className={`studio-column${isTaskColumnHiddenMobile ? ' is-mobile-hidden' : ''}`}
        >
          <section className="panel stack-md" aria-labelledby="challenge-title-heading">
            <div className="row-wrap">
              {langInfo && (
                <span className="badge">
                  <span
                    className="lang-dot"
                    style={{ backgroundColor: LANG_COLOR_VARS[activeChallenge.language] }}
                    aria-hidden="true"
                  />
                  {langInfo.label}
                </span>
              )}
              {levelInfo && (
                <span className="badge badge-rank" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  <Award size={14} strokeWidth={1.5} aria-hidden="true" />
                  {levelInfo.rank}. {levelInfo.label}
                </span>
              )}
              <span className="badge">{activeChallenge.topic}</span>
              {isCurrentChallengePassed && (
                <span className="badge badge-success">
                  <Check size={13} strokeWidth={1.75} aria-hidden="true" />
                  Bereits bestanden
                </span>
              )}
            </div>

            <div>
              <h2
                id="challenge-title-heading"
                style={{ fontSize: 'var(--text-xl)', fontWeight: 600, lineHeight: 1.25 }}
              >
                {activeChallenge.title}
              </h2>
              <p style={{ marginTop: 'var(--space-2)' }}>{activeChallenge.description}</p>
            </div>

            <div className="stack-sm">
              <div className="field-label">Anforderungen &amp; Checkliste</div>
              <ul className="pitfalls-list">
                {activeChallenge.instructions.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
            </div>

            {activeChallenge.htmlFixture && (
              <div className="stack-sm">
                <div className="field-label">Vorgegebenes HTML-Markup</div>
                <IdeCodeBlock
                  code={activeChallenge.htmlFixture}
                  language="html"
                  filename="fixture.html"
                  compact
                />
              </div>
            )}

            <div className="row-between">
              <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
                {activeChallenge.specVersion}
              </span>
              {activeChallenge.docUrl && (
                <a
                  href={activeChallenge.docUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm"
                >
                  <BookOpen size={15} strokeWidth={1.5} aria-hidden="true" />
                  Dokumentation
                  <ExternalLink size={14} strokeWidth={1.5} aria-hidden="true" />
                </a>
              )}
            </div>
          </section>

          {/* Gestufte Hinweise & Musterlösung */}
          <section className="panel stack-md" aria-label="Hinweise und Musterlösung">
            <div className="row-between">
              <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600 }}>
                Hilfe &amp; Hinweise
              </h3>
              <div className="row-wrap">
                {activeChallenge.hints.map((_, idx) => {
                  const hintNumber = idx + 1;
                  const isRevealed = revealedHintsCount >= hintNumber;
                  return (
                    <button
                      key={hintNumber}
                      type="button"
                      className="btn btn-sm"
                      aria-pressed={isRevealed}
                      onClick={() =>
                        setRevealedHintsCount((prev) => Math.max(prev, hintNumber))
                      }
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      <Lightbulb size={15} strokeWidth={1.5} aria-hidden="true" />
                      Hinweis {hintNumber}
                    </button>
                  );
                })}
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setCurrentCode(activeChallenge.solutionCode)}
                >
                  <FileCode2 size={15} strokeWidth={1.5} aria-hidden="true" />
                  Musterlösung übernehmen
                </button>
              </div>
            </div>

            {revealedHintsCount === 0 ? (
              <p className="text-muted">
                Steckst du fest? Öffne Schritt für Schritt einen Hinweis oder schlage in den verlinkten Karteikarten nach.
              </p>
            ) : (
              <ol className="pitfalls-list">
                {activeChallenge.hints.slice(0, revealedHintsCount).map((hint, idx) => (
                  <li key={idx}>{hint}</li>
                ))}
              </ol>
            )}
          </section>

          {/* Verlinkte Karteikarten */}
          {relatedCards.length > 0 && (
            <section className="panel stack-sm" aria-label="Verlinkte Karteikarten">
              <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600 }}>
                Passende Karteikarten zum Nachschlagen
              </h3>
              <div className="row-wrap">
                {relatedCards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setActiveCardModal(card)}
                  >
                    <BookOpen size={15} strokeWidth={1.5} aria-hidden="true" />
                    {card.title}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Kompakter Lernbegleiter Koda */}
          <CompanionMascot
            mood={companionState.mood}
            message={companionState.message}
            compact
          />
        </div>

        {/* Rechte Spalte: IDE-Editor + Live-Vorschau / Testergebnisse */}
        <div className="studio-column">
          {/* Code-Bereich (auf Mobile im Tab "Code" aktiv, auf Desktop immer sichtbar) */}
          <div
            className={`stack-sm${isCodeSectionHiddenMobile ? ' is-mobile-hidden' : ''}`}
          >
            {/* Aufklappbare Mini-Checkliste auf Mobile über dem Editor */}
            <details className="mobile-checklist-details">
              <summary className="tabular-nums">
                Checkliste ({activeChallenge.instructions.length} Punkte)
              </summary>
              <div>
                <ul className="pitfalls-list">
                  {activeChallenge.instructions.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>
            </details>

            {/* IDE-Editor-Box (.ide-editor-shell) */}
            <section aria-label="Code-Editor">
              <div className="ide-editor-shell">
                <div
                  className="ide-code-header"
                  style={{ flexWrap: 'wrap', rowGap: 'var(--space-2)', paddingBlock: 'var(--space-2)' }}
                >
                  <div className="row-wrap" style={{ flex: '1 1 9rem', minWidth: 0, flexWrap: 'nowrap' }}>
                    <div className="ide-code-dots" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </div>
                    <label className="ide-code-title" htmlFor="code-editor-area">
                      {editorFilename}
                    </label>
                  </div>
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        setCurrentCode(activeChallenge.starterCode);
                        setLastResult(null);
                      }}
                    >
                      <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                      Zurücksetzen
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={isRunning}
                      title="Ausführen (Strg+Enter)"
                      onClick={() => void handleRunCode()}
                    >
                      <Play size={14} strokeWidth={1.5} aria-hidden="true" />
                      {isRunning ? 'Wird geprüft…' : 'Code ausführen & prüfen'}
                    </button>
                  </div>
                </div>

                <div
                  ref={gutterRef}
                  className="ide-editor-gutter"
                  style={{ height: 0, minHeight: '100%' }}
                  aria-hidden="true"
                >
                  {lineNumbers.join('\n')}
                </div>
                <textarea
                  ref={editorRef}
                  id="code-editor-area"
                  className="ide-editor-input"
                  style={{ height: '21rem' }}
                  aria-label={`Code-Editor (${editorFilename})`}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoComplete="off"
                  autoCorrect="off"
                  wrap="off"
                  value={currentCode}
                  onChange={(e) => setCurrentCode(e.target.value)}
                  onKeyDown={handleEditorKeyDown}
                  onScroll={handleEditorScroll}
                  onSelect={syncEditorSelection}
                  onKeyUp={syncEditorSelection}
                  onClick={syncEditorSelection}
                />
              </div>
            </section>

            {/* Mimo Symbol-Schnellleiste direkt unter dem Editor auf Mobile */}
            <div
              className="mobile-symbol-bar"
              role="toolbar"
              aria-label="Schnell-Symbole in den Code einfügen"
            >
              {quickSymbols.map((token) => (
                <button
                  key={token.label}
                  type="button"
                  className="mobile-symbol-btn"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleInsertSymbol(token)}
                >
                  {token.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ausgabe-Bereich: Pane-Umschalter (Desktop HTML/CSS/React), Live-Vorschau & Testergebnisse */}
          <div
            className={`stack-md${isOutputSectionOffscreen ? ' is-offscreen-pane' : ''}`}
            aria-hidden={isOutputSectionOffscreen || undefined}
          >
            {/* Desktop Pane-Umschalter für HTML/CSS/React */}
            {supportsPreview && (
              <div className="row-between desktop-only">
                <div className="studio-pane-tabs" role="group" aria-label="Ausgabe-Bereich">
                  <button
                    type="button"
                    className={`studio-pane-tab${outputPane === 'preview' ? ' is-active' : ''}`}
                    aria-pressed={outputPane === 'preview'}
                    onClick={() => setOutputPane('preview')}
                  >
                    Live-Vorschau
                  </button>
                  <button
                    type="button"
                    className={`studio-pane-tab${outputPane === 'results' ? ' is-active' : ''}`}
                    aria-pressed={outputPane === 'results'}
                    onClick={() => setOutputPane('results')}
                  >
                    Testergebnisse{scoreBadgeText ? ` (${scoreBadgeText})` : ''}
                  </button>
                </div>

                {lastResult && summary && outputPane === 'preview' && (
                  <button
                    type="button"
                    className={`badge ${summary.allPassed ? 'badge-success' : 'badge-danger'} tabular-nums`}
                    onClick={() => setOutputPane('results')}
                    style={{ cursor: 'pointer' }}
                  >
                    {summary.allPassed ? (
                      <Check size={13} strokeWidth={1.75} aria-hidden="true" />
                    ) : (
                      <X size={13} strokeWidth={1.75} aria-hidden="true" />
                    )}
                    {summary.headline} · {lastResult.durationMs} ms
                  </button>
                )}
              </div>
            )}

            {/* KRITISCH: previewRef bleibt IMMER im DOM gemountet (niemals display:none / unmount) */}
            <section
              className={`panel stack-sm${isPreviewPaneOffscreen ? ' is-offscreen-pane' : ''}`}
              aria-label="Live-Vorschau"
              aria-hidden={isPreviewPaneOffscreen || undefined}
            >
              <div className="field-label">Live-Vorschau (isolierte Sandbox)</div>
              <div ref={previewRef} className="sandbox-preview-frame" />
            </section>

            {/* Testergebnisse */}
            {showResultsPanel && lastResult && summary && (
              <section
                className="panel stack-md"
                aria-live="polite"
                aria-label="Testergebnisse"
              >
                <div className="row-between">
                  <div className="row-wrap">
                    {summary.allPassed ? (
                      <CheckCircle2
                        size={18}
                        strokeWidth={1.75}
                        style={{ color: 'var(--success)' }}
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        size={18}
                        strokeWidth={1.75}
                        style={{ color: 'var(--danger)' }}
                        aria-hidden="true"
                      />
                    )}
                    <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>
                      {summary.headline}
                    </h3>
                  </div>
                  <span
                    className="text-muted"
                    style={{ fontSize: 'var(--text-xs)', fontVariantNumeric: 'tabular-nums' }}
                  >
                    {lastResult.durationMs} ms
                  </span>
                </div>

                <p>{lastResult.germanSummary ?? summary.summaryText}</p>

                {/* Übersetzte Compiler-/Laufzeitfehler */}
                {(lastResult.compileErrors.length > 0 || lastResult.runtimeError) && (
                  <div className="stack-sm">
                    {lastResult.compileErrors.map((err, idx) => {
                      const feedback = translateErrorToGerman(err, activeChallenge.language);
                      return (
                        <div key={idx} className="test-result-item" data-passed="false">
                          <strong style={{ fontWeight: 600 }}>{feedback.headline}</strong>
                          <p>{feedback.explanation}</p>
                          <p className="text-muted">Tipp: {feedback.tip}</p>
                          <pre className="code-block">
                            <code>{feedback.original}</code>
                          </pre>
                        </div>
                      );
                    })}
                    {lastResult.runtimeError &&
                      (() => {
                        const feedback = translateErrorToGerman(
                          lastResult.runtimeError,
                          activeChallenge.language,
                        );
                        return (
                          <div className="test-result-item" data-passed="false">
                            <strong style={{ fontWeight: 600 }}>{feedback.headline}</strong>
                            <p>{feedback.explanation}</p>
                            <p className="text-muted">Tipp: {feedback.tip}</p>
                            <pre className="code-block">
                              <code>{feedback.original}</code>
                            </pre>
                          </div>
                        );
                      })()}
                  </div>
                )}

                {/* Einzelne Prüffälle */}
                {lastResult.results.length > 0 && (
                  <div className="stack-sm">
                    <div
                      className="field-label"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      Einzelne Prüffälle ({summary.passedCount}/{summary.totalCount})
                    </div>
                    {lastResult.results.map((tc) => (
                      <div
                        key={tc.id}
                        className="test-result-item"
                        data-passed={tc.passed ? 'true' : 'false'}
                      >
                        <div className="row-between">
                          <span
                            className="row-wrap"
                            style={{ fontWeight: 500, gap: 'var(--space-2)' }}
                          >
                            {tc.passed ? (
                              <Check
                                size={15}
                                strokeWidth={1.75}
                                style={{ color: 'var(--success)' }}
                                aria-hidden="true"
                              />
                            ) : (
                              <X
                                size={15}
                                strokeWidth={1.75}
                                style={{ color: 'var(--danger)' }}
                                aria-hidden="true"
                              />
                            )}
                            <span>{tc.name}</span>
                          </span>
                          <span className={`badge ${tc.passed ? 'badge-success' : 'badge-danger'}`}>
                            {tc.passed ? 'Bestanden' : 'Fehlgeschlagen'}
                          </span>
                        </div>
                        {!tc.passed && tc.message && (
                          <p className="text-muted">
                            {translateErrorToGerman(tc.message, activeChallenge.language).explanation}
                          </p>
                        )}
                        {!tc.passed && (tc.expected !== undefined || tc.actual !== undefined) && (
                          <div className="row-wrap text-mono" style={{ fontSize: 'var(--text-xs)' }}>
                            {tc.expected !== undefined && <span>Erwartet: {tc.expected}</span>}
                            {tc.actual !== undefined && <span>Erhalten: {tc.actual}</span>}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Konsolenausgabe */}
                {lastResult.logs.length > 0 && (
                  <div className="stack-sm">
                    <div className="field-label">Konsolenausgabe</div>
                    <pre className="code-block">
                      <code>{lastResult.logs.join('\n')}</code>
                    </pre>
                  </div>
                )}
              </section>
            )}

            {showResultsPanel && !lastResult && (isMobileViewport || outputPane === 'results') && (
              <section className="panel stack-sm" aria-label="Testergebnisse">
                <div className="field-label">Testergebnisse</div>
                <p className="text-muted">
                  Noch kein Testlauf ausgeführt. Starte „Code ausführen &amp; prüfen“ oder drücke{' '}
                  <kbd>Strg</kbd>+<kbd>Enter</kbd>, um die Prüffälle auszuwerten.
                </p>
              </section>
            )}
          </div>
        </div>
      </div>

      {/* Natives <dialog> für Mobile Sprache- & Challenge-Auswahl */}
      <dialog
        ref={pickerDialogRef}
        className="app-dialog"
        style={{ overscrollBehavior: 'contain' }}
        aria-labelledby="mobile-challenge-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          closePickerDialog();
        }}
      >
        <div className="dialog-header">
          <h2
            id="mobile-challenge-dialog-title"
            style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}
          >
            Sprache &amp; Aufgabe wählen
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Aufgabenauswahl schließen"
            onClick={closePickerDialog}
          >
            <X size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <div className="dialog-body" style={{ overscrollBehavior: 'contain' }}>
          <div className="field-group">
            <label className="field-label" htmlFor="mobile-dialog-lang-select">
              Sprache
            </label>
            <select
              id="mobile-dialog-lang-select"
              className="select"
              value={pickerLanguage}
              onChange={(e) => setPickerLanguage(e.target.value as LanguageId)}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.id} value={lang.id}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div className="stack-sm" role="group" aria-label="Aufgaben dieser Sprache">
            {pickerChallenges.map((ch) => {
              const passed = passedChallengeIds.has(ch.id);
              const chLevel = MASTERY_LEVELS.find((m) => m.id === ch.level);
              const isSelected = ch.id === activeChallenge.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  className="challenge-picker-btn"
                  aria-pressed={isSelected}
                  onClick={() => {
                    handleSelectChallenge(ch);
                    closePickerDialog();
                  }}
                >
                  <span className="challenge-picker-title-group">
                    {passed ? (
                      <CheckCircle2
                        size={16}
                        strokeWidth={1.75}
                        style={{ color: 'var(--success)' }}
                        aria-label="Bestanden"
                      />
                    ) : (
                      <Terminal size={16} strokeWidth={1.5} aria-hidden="true" />
                    )}
                    <span className="stack-sm" style={{ gap: '2px' }}>
                      <span style={{ fontWeight: 500 }}>{ch.title}</span>
                      <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
                        {ch.topic}
                      </span>
                    </span>
                  </span>
                  {chLevel && (
                    <span
                      className="badge badge-rank"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {chLevel.rank}. {chLevel.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </dialog>

      {/* Karten-Detail-Dialog für verlinkte Karteikarten */}
      <CardDetailDialog
        card={activeCardModal}
        onClose={() => setActiveCardModal(null)}
      />
    </div>
  );
}
