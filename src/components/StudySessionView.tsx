import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  ExternalLink,
  Lightbulb,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Terminal,
  Volume2,
} from 'lucide-react';
import {
  createInitialProgress,
  formatIntervalGerman,
  isCardDue,
  reviewCard,
  sortStudyQueue,
} from '../domain/spacedRepetition';
import { LOCAL_USER_ID } from '../repositories/LocalStorageRepository';
import {
  LANGUAGES,
  MASTERY_LEVELS,
  type CardProgress,
  type Flashcard,
  type LanguageId,
  type MasteryLevel,
  type Rating,
} from '../types/domain';
import { CompanionMascot, type CompanionMood } from './CompanionMascot';
import { IdeCodeBlock } from './IdeCodeBlock';

export interface StudySessionViewProps {
  cards: readonly Flashcard[];
  progressMap: Record<string, CardProgress>;
  selectedLanguage: LanguageId | 'all';
  selectedLevel: MasteryLevel | 'all';
  showReadAloudDefault: boolean;
  onChangeLanguage: (language: LanguageId | 'all') => void;
  onChangeLevel: (level: MasteryLevel | 'all') => void;
  onRateCard: (card: Flashcard, rating: Rating) => Promise<CardProgress>;
  onStartCodeTest: (language: LanguageId, level: MasteryLevel | 'all') => void;
  onFocusModeChange?: (active: boolean) => void;
}

const RATING_OPTIONS: readonly {
  rating: Rating;
  keyHint: string;
  label: string;
}[] = [
  { rating: 'again', keyHint: '1', label: 'Nochmal' },
  { rating: 'hard', keyHint: '2', label: 'Schwer' },
  { rating: 'good', keyHint: '3', label: 'Gut' },
  { rating: 'easy', keyHint: '4', label: 'Leicht' },
];

const SYNTAX_FILENAMES: Record<LanguageId, string> = {
  javascript: 'syntax.js',
  html: 'syntax.html',
  css: 'syntax.css',
  react: 'syntax.tsx',
  typescript: 'syntax.ts',
};

export function StudySessionView({
  cards,
  progressMap,
  selectedLanguage,
  selectedLevel,
  showReadAloudDefault,
  onChangeLanguage,
  onChangeLevel,
  onRateCard,
  onStartCodeTest,
  onFocusModeChange,
}: StudySessionViewProps) {
  const [dueOnly, setDueOnly] = useState(true);
  const [sessionSize, setSessionSize] = useState(10);
  const [sessionSeed, setSessionSeed] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastRating, setLastRating] = useState<Rating | null>(null);
  const [sessionStats, setSessionStats] = useState<Record<Rating, number>>({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  });

  const matchingCards = useMemo(() => {
    const now = new Date();
    const filtered = cards.filter((card) => {
      if (card.is_deleted) return false;
      if (selectedLanguage !== 'all' && card.language !== selectedLanguage) return false;
      if (selectedLevel !== 'all' && card.level !== selectedLevel) return false;
      if (dueOnly && !isCardDue(progressMap[card.id], now)) return false;
      return true;
    });
    return sortStudyQueue(filtered, progressMap, now);
  }, [cards, progressMap, selectedLanguage, selectedLevel, dueOnly]);

  // Neue Sitzung aufbauen, wenn Filter oder Neustart ausgelöst wird
  useEffect(() => {
    const slice = matchingCards.slice(0, sessionSize).map((card) => card.id);
    setQueueIds(slice);
    setCurrentIndex(0);
    setIsFlipped(false);
    setLastRating(null);
    setSessionStats({ again: 0, hard: 0, good: 0, easy: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLanguage, selectedLevel, dueOnly, sessionSize, sessionSeed]);

  const cardById = useMemo(() => {
    const map = new Map<string, Flashcard>();
    for (const card of cards) {
      map.set(card.id, card);
    }
    return map;
  }, [cards]);

  const currentCardId = queueIds[currentIndex];
  const currentCard = currentCardId ? cardById.get(currentCardId) : undefined;
  const sessionFinished = queueIds.length > 0 && currentIndex >= queueIds.length;
  const totalReviewedInSession =
    sessionStats.again + sessionStats.hard + sessionStats.good + sessionStats.easy;

  const isFocusMode = Boolean(currentCard) && !sessionFinished && !showFilters;

  useEffect(() => {
    onFocusModeChange?.(isFocusMode);
    return () => {
      onFocusModeChange?.(false);
    };
  }, [isFocusMode, onFocusModeChange]);

  const previewIntervals = useMemo(() => {
    if (!currentCard) {
      return { again: 'Jetzt', hard: '1 Tag', good: '1 Tag', easy: '4 Tage' };
    }
    const now = new Date();
    const base =
      progressMap[currentCard.id] ??
      createInitialProgress(currentCard.id, currentCard.language, now, LOCAL_USER_ID);
    return {
      again: formatIntervalGerman(reviewCard(base, 'again', now).intervalDays),
      hard: formatIntervalGerman(reviewCard(base, 'hard', now).intervalDays),
      good: formatIntervalGerman(reviewCard(base, 'good', now).intervalDays),
      easy: formatIntervalGerman(reviewCard(base, 'easy', now).intervalDays),
    };
  }, [currentCard, progressMap]);

  const handleRate = useCallback(
    async (rating: Rating) => {
      if (!currentCard || isSubmitting) return;
      setIsSubmitting(true);
      try {
        await onRateCard(currentCard, rating);
        setLastRating(rating);
        setSessionStats((prev) => ({ ...prev, [rating]: prev[rating] + 1 }));
        setCurrentIndex((prev) => prev + 1);
        setIsFlipped(false);
      } finally {
        setIsSubmitting(false);
      }
    },
    [currentCard, isSubmitting, onRateCard],
  );

  // Tastatur-Shortcuts: Leertaste = Umdrehen, 1-4 = Bewerten
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (showFilters) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
        return;
      }

      if (event.code === 'Space' && currentCard && !sessionFinished) {
        if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') {
          return;
        }
        event.preventDefault();
        setIsFlipped((prev) => !prev);
        return;
      }

      if (!isFlipped || !currentCard || sessionFinished) {
        return;
      }

      const keyMap: Record<string, Rating> = {
        '1': 'again',
        '2': 'hard',
        '3': 'good',
        '4': 'easy',
      };
      const mapped = keyMap[event.key];
      if (mapped) {
        event.preventDefault();
        void handleRate(mapped);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentCard, isFlipped, sessionFinished, showFilters, handleRate]);

  const recommendedTestLanguage: LanguageId = useMemo(() => {
    if (selectedLanguage !== 'all') {
      return selectedLanguage;
    }
    const firstId = queueIds[0];
    const firstCard = firstId ? cardById.get(firstId) : undefined;
    return firstCard?.language ?? 'javascript';
  }, [selectedLanguage, queueIds, cardById]);

  const recommendedTestLangLabel =
    LANGUAGES.find((l) => l.id === recommendedTestLanguage)?.label ?? 'JavaScript';

  const langInfo = currentCard
    ? LANGUAGES.find((l) => l.id === currentCard.language)
    : undefined;
  const levelInfo = currentCard
    ? MASTERY_LEVELS.find((m) => m.id === currentCard.level)
    : undefined;

  const progressPercent =
    queueIds.length > 0 ? Math.min(100, Math.round((currentIndex / queueIds.length) * 100)) : 0;

  const companionState = useMemo((): { mood: CompanionMood; message: string } => {
    if (isFlipped) {
      return {
        mood: 'thinking',
        message: 'Vergleiche deine Antwort mit Syntax und Beispiel und bewerte ehrlich',
      };
    }
    if (lastRating === 'again') {
      return {
        mood: 'encouraging',
        message: 'Kein Problem, Wiederholung festigt das Muster. Nächste Karte in Ruhe prüfen',
      };
    }
    if (lastRating === 'hard') {
      return {
        mood: 'encouraging',
        message: 'Gut drangeblieben. Diese Karte kommt bald wieder zur Festigung',
      };
    }
    if (lastRating === 'good' || lastRating === 'easy') {
      return {
        mood: 'celebrating',
        message: 'Sicher getroffen. Halte den Rhythmus für die nächste Frage',
      };
    }
    return {
      mood: 'thinking',
      message: 'Formuliere die Lösung kurz im Kopf, bevor du die Karte aufdeckst',
    };
  }, [isFlipped, lastRating]);

  const showSetupChrome = !isFocusMode;

  return (
    <div className="study-layout">
      {showSetupChrome && (
        <>
          <div className="page-header" style={{ marginBottom: 0 }}>
            <div>
              <h1 className="page-title">Lernmodus</h1>
              <p className="page-subtitle">
                Tastatur: <kbd>Leertaste</kbd> zum Aufdecken · <kbd>1</kbd>–<kbd>4</kbd> zum Bewerten
              </p>
            </div>

            <div className="row-wrap">
              {showFilters && currentCard && !sessionFinished && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setShowFilters(false)}
                >
                  <Play size={16} aria-hidden="true" />
                  Weiterlernen
                </button>
              )}
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setSessionSeed((s) => s + 1);
                  setShowFilters(false);
                }}
              >
                <RotateCcw size={16} aria-hidden="true" />
                Sitzung neu laden
              </button>
            </div>
          </div>

          {/* Filterleiste */}
          <section className="panel" aria-label="Lernfilter">
            <div className="filter-bar" style={{ marginBottom: 0 }}>
              <div className="field-group">
                <label className="field-label" htmlFor="study-lang-filter">
                  Sprache
                </label>
                <select
                  id="study-lang-filter"
                  className="select"
                  value={selectedLanguage}
                  onChange={(e) => onChangeLanguage(e.target.value as LanguageId | 'all')}
                >
                  <option value="all">Alle Sprachen</option>
                  {LANGUAGES.map((lang) => (
                    <option key={lang.id} value={lang.id}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="study-level-filter">
                  Wissensstufe
                </label>
                <select
                  id="study-level-filter"
                  className="select"
                  value={selectedLevel}
                  onChange={(e) => onChangeLevel(e.target.value as MasteryLevel | 'all')}
                >
                  <option value="all">Alle Stufen</option>
                  {MASTERY_LEVELS.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.rank}. {lvl.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="study-size-select">
                  Sitzungsgröße
                </label>
                <select
                  id="study-size-select"
                  className="select"
                  value={sessionSize}
                  onChange={(e) => setSessionSize(Number(e.target.value))}
                >
                  <option value={5}>5 Karten</option>
                  <option value={10}>10 Karten</option>
                  <option value={20}>20 Karten</option>
                  <option value={50}>50 Karten</option>
                </select>
              </div>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={dueOnly}
                  onChange={(e) => setDueOnly(e.target.checked)}
                />
                <span>{dueOnly ? 'Nur fällige Karten' : 'Alle Karten üben'}</span>
              </label>
            </div>
          </section>
        </>
      )}

      {/* Leerzustand */}
      {queueIds.length === 0 && (
        <section
          className="panel stack-md"
          style={{ textAlign: 'center', paddingBlock: 'var(--space-8)' }}
        >
          <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 600 }}>
            Keine fälligen Karten in dieser Auswahl
          </h2>
          <p className="text-muted">
            {dueOnly
              ? 'Alle passenden Karten sind bereits wiederholt. Du kannst auf „Alle Karten üben“ umstellen oder einen Code-Test starten.'
              : 'Für diese Filterkombination wurden keine Karten gefunden.'}
          </p>
          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            {dueOnly && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setDueOnly(false);
                  setShowFilters(false);
                }}
              >
                Alle Karten üben
              </button>
            )}
            <button
              type="button"
              className="btn"
              onClick={() => onStartCodeTest(recommendedTestLanguage, selectedLevel)}
            >
              <Terminal size={16} aria-hidden="true" />
              Code-Test für {recommendedTestLangLabel} starten
            </button>
          </div>
        </section>
      )}

      {/* Aktive Karte im Fokus-Modus */}
      {isFocusMode && currentCard && (
        <div className="study-card-container stack-md">
          <div className="study-focus-header">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label="Filter anzeigen oder Sitzung beenden"
              onClick={() => setShowFilters(true)}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span>Filter / Beenden</span>
            </button>

            <div
              className="study-progress-bar"
              role="progressbar"
              aria-label="Sitzungsfortschritt"
              aria-valuemin={0}
              aria-valuemax={queueIds.length}
              aria-valuenow={currentIndex}
            >
              <div className="study-progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>

            <div className="row-wrap" style={{ gap: 'var(--space-2)', flexShrink: 0 }}>
              <span
                className="text-muted"
                style={{
                  fontSize: 'var(--text-sm)',
                  fontWeight: 500,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                Karte {currentIndex + 1} / {queueIds.length}
              </span>
              {langInfo && (
                <span className="badge">
                  <span
                    className="lang-dot"
                    style={{ backgroundColor: langInfo.accentColor }}
                    aria-hidden="true"
                  />
                  {langInfo.shortLabel}
                </span>
              )}
              {levelInfo && (
                <span className="badge badge-rank">
                  <Award size={13} aria-hidden="true" />
                  {levelInfo.label}
                </span>
              )}
            </div>
          </div>

          <CompanionMascot
            mood={companionState.mood}
            message={companionState.message}
            compact
          />

          <article className="study-card" aria-label={`Karteikarte: ${currentCard.title}`}>
            <div className="study-card-meta">
              <div className="row-wrap">
                <span className="badge">{currentCard.topic}</span>
                <span className="text-muted" style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>
                  {currentCard.title}
                </span>
              </div>

              <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
                {currentCard.specVersion}
              </span>
            </div>

            <p className="study-prompt">{currentCard.prompt}</p>

            {!isFlipped ? (
              <div style={{ marginTop: 'auto', paddingTop: 'var(--space-4)' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => setIsFlipped(true)}
                >
                  Antwort zeigen (Leertaste)
                </button>
              </div>
            ) : (
              <div className="stack-md">
                {currentCard.syntax && (
                  <div className="stack-sm">
                    <div className="field-label">Exakte Syntax</div>
                    <IdeCodeBlock
                      code={currentCard.syntax}
                      language={currentCard.language}
                      filename={SYNTAX_FILENAMES[currentCard.language]}
                      showLineNumbers={false}
                      compact
                    />
                  </div>
                )}

                {showReadAloudDefault && currentCard.readAloud && (
                  <div className="read-aloud-box stack-sm">
                    <div
                      className="row-wrap"
                      style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}
                    >
                      <Volume2 size={16} aria-hidden="true" />
                      <span>So liest du es auf Deutsch</span>
                    </div>
                    <p>{currentCard.readAloud}</p>
                  </div>
                )}

                <div className="stack-sm">
                  <div className="field-label">Antwort &amp; Erklärung</div>
                  <p>{currentCard.answer}</p>
                </div>

                {currentCard.whyItMatters && (
                  <div className="why-box stack-sm">
                    <div
                      className="row-wrap"
                      style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}
                    >
                      <Lightbulb size={16} aria-hidden="true" />
                      <span>Warum brauchst du das?</span>
                    </div>
                    <p>{currentCard.whyItMatters}</p>
                  </div>
                )}

                {currentCard.codeExample && (
                  <div className="stack-sm">
                    <div className="field-label">Code-Beispiel</div>
                    <IdeCodeBlock
                      code={currentCard.codeExample}
                      language={currentCard.language}
                      specLabel={currentCard.specVersion}
                    />
                  </div>
                )}

                {(currentCard.pitfalls.length > 0 || currentCard.docUrl) && (
                  <details key={currentCard.id} className="card-details-disclosure">
                    <summary>
                      Stolperfallen ({currentCard.pitfalls.length}) &amp; Dokumentation
                    </summary>
                    <div className="stack-md">
                      {currentCard.pitfalls.length > 0 && (
                        <ul className="pitfalls-list">
                          {currentCard.pitfalls.map((pitfall, idx) => (
                            <li key={idx}>{pitfall}</li>
                          ))}
                        </ul>
                      )}

                      <div className="row-between">
                        <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
                          Spezifikation: {currentCard.specVersion}
                        </span>
                        {currentCard.docUrl && (
                          <a
                            href={currentCard.docUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm"
                          >
                            <BookOpen size={14} aria-hidden="true" />
                            Offizielle Doku
                            <ExternalLink size={13} aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  </details>
                )}

                <div className="stack-sm" style={{ paddingTop: 'var(--space-2)' }}>
                  <div className="field-label">Wie sicher saß die Antwort?</div>
                  <div className="rating-grid">
                    {RATING_OPTIONS.map((option) => (
                      <button
                        key={option.rating}
                        type="button"
                        className="rating-btn"
                        data-rating={option.rating}
                        disabled={isSubmitting}
                        onClick={() => void handleRate(option.rating)}
                      >
                        <span>
                          {option.keyHint}: {option.label}
                        </span>
                        <span className="rating-sub">{previewIntervals[option.rating]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </article>
        </div>
      )}

      {/* Sitzungs-Ende */}
      {sessionFinished && (
        <section className="panel stack-md" aria-labelledby="session-summary-heading">
          <div className="stack-sm">
            <span className="badge badge-success" style={{ width: 'fit-content' }}>
              Runde abgeschlossen
            </span>
            <h2
              id="session-summary-heading"
              style={{
                fontSize: 'var(--text-xl)',
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {totalReviewedInSession}{' '}
              {totalReviewedInSession === 1 ? 'Karte' : 'Karten'} wiederholt
            </h2>
            <p className="text-muted">
              Setze dein theoretisches Wissen jetzt direkt in der Praxis um und prüfe dich in der Live-Sandbox.
            </p>
          </div>

          <div className="hero-stats-grid">
            <div className="metric-card">
              <div className="metric-label">Nochmal</div>
              <div className="metric-value">{sessionStats.again}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Schwer</div>
              <div className="metric-value">{sessionStats.hard}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Gut</div>
              <div className="metric-value">{sessionStats.good}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Leicht</div>
              <div className="metric-value">{sessionStats.easy}</div>
            </div>
          </div>

          <CompanionMascot
            mood="celebrating"
            message={
              totalReviewedInSession === 1
                ? '1 Karte sauber durchgearbeitet. Im Code-Studio wendest du das Wissen direkt an'
                : `${totalReviewedInSession} Karten sauber durchgearbeitet. Im Code-Studio wendest du das Wissen direkt an`
            }
          />

          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onStartCodeTest(recommendedTestLanguage, selectedLevel)}
            >
              <Terminal size={16} aria-hidden="true" />
              Jetzt Code-Test für {recommendedTestLangLabel} starten
            </button>

            <button
              type="button"
              className="btn"
              onClick={() => {
                setSessionSeed((s) => s + 1);
                setShowFilters(false);
              }}
            >
              <RotateCcw size={16} aria-hidden="true" />
              Weitere Runde lernen
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
