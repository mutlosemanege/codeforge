import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowRight, Code2, Play, RotateCcw, Route, Terminal } from 'lucide-react';
import type { LanguageRankResult } from '../domain/rankEngine';
import type { StreakStats } from '../domain/streakEngine';
import { LANGUAGES, MASTERY_LEVELS, type LanguageDefinition, type LanguageId } from '../types/domain';
import { ActivityHeatmap } from './ActivityHeatmap';
import { CompanionMascot, type CompanionMood } from './CompanionMascot';
import type { StatusModalMode } from './StatusModalDialog';

export interface DashboardPathSummary {
  nextLessonId: string | null;
  nextLessonTitle: string | null;
  nextLessonMeta: string | null;
  completedLessons: number;
  totalLessons: number;
  totalXp: number;
  dueReviewCount: number;
}

interface DashboardViewProps {
  streakStats: StreakStats;
  dailyGoal: number;
  onUpdateDailyGoal: (goal: number) => Promise<void>;
  rankByLanguage: Record<LanguageId, LanguageRankResult>;
  dueCountByLanguage: Record<LanguageId, number>;
  onStartStudy: (language: LanguageId) => void;
  onStartCodeTest: (language: LanguageId) => void;
  /** Gesamtzahl verfügbarer Code-Challenges (für den Bezug „von N“) */
  totalChallenges?: number;
  /** Bevorzugte Sprache als Fallback für den Schnellstart */
  preferredLanguage?: LanguageId;
  /** Öffnet bei Klick auf Streak- oder Tagesziel-Kennzahlen das Detailfenster */
  onOpenStatusModal?: (mode: StatusModalMode) => void;
  /** Zusammenfassung des Duolingo-Lernpfads (CodePfad) */
  pathSummary?: DashboardPathSummary;
  onOpenPath?: () => void;
  onOpenLesson?: (lessonId: string) => void;
  onOpenPathReview?: () => void;
  onOpenPlayground?: () => void;
}

const RANK_COUNT = MASTERY_LEVELS.length;

const numberFormat = new Intl.NumberFormat('de-DE');
const formatNumber = (value: number) => numberFormat.format(value);

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

function langColor(id: LanguageId): string {
  return `var(--lang-${id})`;
}

function getCompanionState(
  streakStats: StreakStats,
  todayUnits: number,
  dailyGoal: number,
  remaining: number,
  recommended: { language: LanguageDefinition; due: number },
): { mood: CompanionMood; message: string } {
  if (streakStats.isGoalMetToday) {
    return {
      mood: 'celebrating',
      message: `Tagesziel geschafft: ${todayUnits} von ${dailyGoal} Einheiten. Jede weitere Karte festigt, was heute hängen geblieben ist.`,
    };
  }

  if (todayUnits === 0) {
    return {
      mood: 'sleepy',
      message:
        streakStats.currentStreak > 0
          ? `Heute ist noch ruhig. ${dailyGoal} Einheiten halten deinen Streak von ${streakStats.currentStreak} ${plural(streakStats.currentStreak, 'Tag', 'Tagen')} am Leben.`
          : `Heute ist noch ruhig. Mit ${dailyGoal} Einheiten startest du Tag 1 deiner Serie.`,
    };
  }

  const dueHint =
    recommended.due > 0
      ? `In ${recommended.language.label} warten ${recommended.due} fällige ${plural(recommended.due, 'Karte', 'Karten')}.`
      : 'Ein bestandener Code-Test zählt genauso.';

  return {
    mood: 'idle',
    message: `Noch ${remaining} ${plural(remaining, 'Einheit', 'Einheiten')} bis zum Tagesziel. ${dueHint}`,
  };
}

export function DashboardView({
  streakStats,
  dailyGoal,
  onUpdateDailyGoal,
  rankByLanguage,
  dueCountByLanguage,
  onStartStudy,
  onStartCodeTest,
  totalChallenges,
  preferredLanguage,
  onOpenStatusModal,
  pathSummary,
  onOpenPath,
  onOpenLesson,
  onOpenPathReview,
  onOpenPlayground,
}: DashboardViewProps) {
  const [goalInput, setGoalInput] = useState(String(dailyGoal));
  const [goalSavedMsg, setGoalSavedMsg] = useState('');

  const todayPathTasks = streakStats.todayPathTasks ?? 0;
  const todayUnits = streakStats.todayReviewed + streakStats.todayTests + todayPathTasks;
  const pathPercent = pathSummary
    ? Math.min(
        100,
        Math.round((pathSummary.completedLessons / Math.max(1, pathSummary.totalLessons)) * 100),
      )
    : 0;
  const remainingUnits = Math.max(0, dailyGoal - todayUnits);
  const dailyPercent = Math.min(100, Math.round((todayUnits / Math.max(1, dailyGoal)) * 100));

  const activeDays = streakStats.heatmapDays.filter((day) => day.count > 0).length;
  const goalDays = streakStats.heatmapDays.filter((day) => day.goalMet).length;

  const totals = useMemo(() => {
    let reviewed = 0;
    let mastered = 0;
    let passed = 0;
    for (const lang of LANGUAGES) {
      const rank = rankByLanguage[lang.id];
      reviewed += rank.reviewedCards;
      mastered += rank.masteredCards;
      passed += rank.passedTests;
    }
    return { reviewed, mastered, passed };
  }, [rankByLanguage]);

  // Empfohlene Sprache: meiste fällige Karten, bei Gleichstand die bevorzugte Sprache
  const recommended = useMemo(() => {
    const fallback =
      LANGUAGES.find((lang) => lang.id === preferredLanguage) ?? LANGUAGES[0]!;
    let best = { language: fallback, due: dueCountByLanguage[fallback.id] ?? 0 };
    for (const lang of LANGUAGES) {
      const due = dueCountByLanguage[lang.id] ?? 0;
      if (due > best.due) {
        best = { language: lang, due };
      }
    }
    return best;
  }, [dueCountByLanguage, preferredLanguage]);

  const recommendedRank = rankByLanguage[recommended.language.id];
  const companion = getCompanionState(
    streakStats,
    todayUnits,
    dailyGoal,
    remainingUnits,
    recommended,
  );

  const todayLabel = new Date().toLocaleDateString('de-DE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handleGoalSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = Number(goalInput);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 200) {
      setGoalSavedMsg('Bitte einen Wert zwischen 1 und 200 wählen');
      return;
    }
    const rounded = Math.round(parsed);
    await onUpdateDailyGoal(rounded);
    setGoalInput(String(rounded));
    setGoalSavedMsg(`Tagesziel auf ${rounded} Einheiten gesetzt`);
  };

  return (
    <div className="dashboard-stack">
      <header className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Übersicht</h1>
          <p className="page-subtitle">
            {todayLabel} · Karteikarten und Code-Tests für JavaScript, HTML, CSS, React und TypeScript
          </p>
        </div>
      </header>

      <div className="dashboard-hero-grid">
        {/* 2/3: Aktivität, Kennzahlen, Tagesziel */}
        <section className="panel heatmap-panel" aria-labelledby="heatmap-heading">
          <div>
            <h2 id="heatmap-heading" className="panel-title">
              Aktivität der letzten 12 Wochen
            </h2>
            <p className="panel-caption">
              {activeDays} aktive {plural(activeDays, 'Tag', 'Tage')}, Tagesziel an {goalDays}{' '}
              {plural(goalDays, 'Tag', 'Tagen')} erreicht
            </p>
          </div>

          <div className="heatmap-split">
            <ActivityHeatmap days={streakStats.heatmapDays} />

            <ul className="heatmap-stats" aria-label="Kennzahlen">
              <li className="metric-card">
                <span className="metric-label">Gelernte Karten</span>
                <span className="metric-value">{formatNumber(totals.reviewed)}</span>
                <span className="metric-delta">{formatNumber(totals.mastered)} gemeistert</span>
              </li>
              <li className="metric-card">
                <span className="metric-label">Bestandene Tests</span>
                <span className="metric-value">{formatNumber(totals.passed)}</span>
                <span className="metric-delta">
                  {totalChallenges ? `von ${formatNumber(totalChallenges)} Challenges` : 'verschiedene Challenges'}
                </span>
              </li>
              <li className="metric-card">
                {onOpenStatusModal ? (
                  <button
                    type="button"
                    className="metric-card-trigger"
                    aria-haspopup="dialog"
                    onClick={() => onOpenStatusModal('streak')}
                  >
                    <span className="metric-label">Längster Streak</span>
                    <span className="metric-value">
                      {formatNumber(streakStats.longestStreak)}
                      <span className="metric-unit">
                        {plural(streakStats.longestStreak, 'Tag', 'Tage')}
                      </span>
                    </span>
                    <span className="metric-delta">
                      aktuell {streakStats.currentStreak}{' '}
                      {plural(streakStats.currentStreak, 'Tag', 'Tage')} · Details
                    </span>
                  </button>
                ) : (
                  <>
                    <span className="metric-label">Längster Streak</span>
                    <span className="metric-value">
                      {formatNumber(streakStats.longestStreak)}
                      <span className="metric-unit">
                        {plural(streakStats.longestStreak, 'Tag', 'Tage')}
                      </span>
                    </span>
                    <span className="metric-delta">
                      aktuell {streakStats.currentStreak}{' '}
                      {plural(streakStats.currentStreak, 'Tag', 'Tage')}
                    </span>
                  </>
                )}
              </li>
            </ul>
          </div>

          <div className="goal-progress">
            <div className="goal-progress-head">
              <span>
                <strong>Tagesziel</strong> · {todayUnits} von {dailyGoal} Einheiten
              </span>
              <span className="text-muted">
                {streakStats.todayReviewed} {plural(streakStats.todayReviewed, 'Karte', 'Karten')} ·{' '}
                {streakStats.todayTests} {plural(streakStats.todayTests, 'Test', 'Tests')}
                {todayPathTasks > 0
                  ? ` · ${todayPathTasks} ${plural(todayPathTasks, 'Pfad-Aufgabe', 'Pfad-Aufgaben')}`
                  : ''}
              </span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label="Fortschritt zum Tagesziel"
              aria-valuenow={Math.min(todayUnits, dailyGoal)}
              aria-valuemin={0}
              aria-valuemax={dailyGoal}
              aria-valuetext={`${todayUnits} von ${dailyGoal} Einheiten (${dailyPercent} %)`}
            >
              <div
                className="progress-fill"
                style={{
                  width: `${dailyPercent}%`,
                  backgroundColor: streakStats.isGoalMetToday ? 'var(--success)' : undefined,
                }}
              />
            </div>

            <details className="goal-disclosure">
              <summary>Tagesziel anpassen</summary>
              <form className="goal-editor-form" onSubmit={(e) => void handleGoalSubmit(e)}>
                <div className="field-group" style={{ flex: '1 1 8rem' }}>
                  <label className="field-label" htmlFor="daily-goal-input">
                    Einheiten pro Tag (Karten und bestandene Tests)
                  </label>
                  <input
                    id="daily-goal-input"
                    className="input"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={200}
                    value={goalInput}
                    onChange={(e) => setGoalInput(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn">
                  Ziel speichern
                </button>
                {goalSavedMsg && (
                  <p className="text-muted" role="status" style={{ width: '100%' }}>
                    {goalSavedMsg}
                  </p>
                )}
              </form>
            </details>
          </div>
        </section>

        {/* 1/3: Koda + Schnellstart */}
        <section className="panel resume-card" aria-label="Koda und Schnellstart">
          <CompanionMascot mood={companion.mood} message={companion.message} />

          <div className="resume-target">
            <span className="resume-eyebrow">
              {recommended.due > 0 ? 'Weiter mit' : 'Nichts fällig – üben mit'}
            </span>
            <span className="resume-language">
              <span
                className="lang-dot"
                style={{ backgroundColor: langColor(recommended.language.id) }}
                aria-hidden="true"
              />
              {recommended.language.label}
            </span>
            <span className="resume-meta">
              {recommended.due > 0
                ? `${recommended.due} ${plural(recommended.due, 'Karte', 'Karten')} fällig`
                : 'Alle Karten wiederholt'}{' '}
              · Rang {recommendedRank.levelInfo.label}
            </span>

            <div className="resume-actions">
              {recommended.due > 0 ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => onStartStudy(recommended.language.id)}
                  >
                    <Play size={16} aria-hidden="true" />
                    Lernen fortsetzen
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => onStartCodeTest(recommended.language.id)}
                    aria-label={`Code-Test ${recommended.language.label}`}
                  >
                    <Terminal size={16} aria-hidden="true" />
                    Test
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => onStartCodeTest(recommended.language.id)}
                  >
                    <Terminal size={16} aria-hidden="true" />
                    Code-Test starten
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => onStartStudy(recommended.language.id)}
                    aria-label={`Karten ${recommended.language.label} lernen`}
                  >
                    <Play size={16} aria-hidden="true" />
                    Karten
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Geführter Lernpfad (Duolingo-Modus aus CodePfad) */}
      {pathSummary && (
        <section
          className="panel stack-md"
          aria-labelledby="dashboard-path-heading"
        >
          <div className="row-between" style={{ gap: 'var(--space-4)' }}>
            <div className="stack-sm" style={{ gap: '4px' }}>
              <div className="row-wrap">
                <span className="badge badge-rank">
                  <Route size={14} aria-hidden="true" />
                  Geführter Lernpfad
                </span>
                <span className="badge tabular-nums">
                  {formatNumber(pathSummary.completedLessons)} / {formatNumber(pathSummary.totalLessons)} Lektionen ({pathPercent} %)
                </span>
                <span className="badge tabular-nums">
                  {formatNumber(pathSummary.totalXp)} Pfad-XP
                </span>
              </div>
              <h2 id="dashboard-path-heading" className="panel-title">
                {pathSummary.nextLessonTitle
                  ? `Weiter im Lernpfad: ${pathSummary.nextLessonTitle}`
                  : 'Alle verfügbaren Lektionen im Lernpfad abgeschlossen'}
              </h2>
              {pathSummary.nextLessonMeta && (
                <p className="panel-caption">{pathSummary.nextLessonMeta}</p>
              )}
            </div>

            <div className="row-wrap">
              {pathSummary.nextLessonId && onOpenLesson && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onOpenLesson(pathSummary.nextLessonId!)}
                >
                  <Play size={16} aria-hidden="true" />
                  Lektion starten
                </button>
              )}
              {onOpenPath && (
                <button type="button" className="btn" onClick={onOpenPath}>
                  <Route size={16} aria-hidden="true" />
                  Zum Lernpfad
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              )}
              {onOpenPlayground && (
                <button type="button" className="btn" onClick={onOpenPlayground}>
                  <Code2 size={16} aria-hidden="true" />
                  Playground
                </button>
              )}
              {pathSummary.dueReviewCount > 0 && onOpenPathReview && (
                <button type="button" className="btn" onClick={onOpenPathReview}>
                  <RotateCcw size={15} aria-hidden="true" />
                  Schwache Themen ({pathSummary.dueReviewCount})
                </button>
              )}
            </div>
          </div>

          <div
            className="progress-track"
            role="progressbar"
            aria-label="Fortschritt im geführten Lernpfad"
            aria-valuenow={pathSummary.completedLessons}
            aria-valuemin={0}
            aria-valuemax={Math.max(1, pathSummary.totalLessons)}
          >
            <div
              className="progress-fill"
              style={{
                width: `${pathPercent}%`,
                backgroundColor: pathPercent === 100 ? 'var(--success)' : undefined,
              }}
            />
          </div>
        </section>
      )}

      {/* 5 Disziplinen: Aspirant → Grandmaster */}
      <section aria-labelledby="languages-heading" className="stack-md">
        <div>
          <h2 id="languages-heading" className="panel-title">
            Disziplinen
          </h2>
          <p className="panel-caption">Sechs Ränge von Aspirant bis Grandmaster je Sprache</p>
        </div>

        <div className="language-grid">
          {LANGUAGES.map((lang) => {
            const rank = rankByLanguage[lang.id];
            const dueCount = dueCountByLanguage[lang.id] ?? 0;
            const rankNumber = rank.levelInfo.rank;
            const nextText = rank.nextLevelInfo
              ? `${rank.progressPercent} % bis ${rank.nextLevelInfo.label}`
              : 'Höchster Rang erreicht';
            const cardStyle = { '--lang-color': langColor(lang.id) } as CSSProperties;

            return (
              <article key={lang.id} className="panel language-card" style={cardStyle}>
                <div className="language-card-header">
                  <h3 className="language-card-title">
                    <span
                      className="lang-dot"
                      style={{ backgroundColor: langColor(lang.id) }}
                      aria-hidden="true"
                    />
                    {lang.label}
                  </h3>
                  <span className="language-card-due">
                    {dueCount} {plural(dueCount, 'Karte', 'Karten')} fällig
                  </span>
                </div>

                <div className="rank-ladder">
                  <div className="rank-ladder-head">
                    <span className="rank-ladder-name" title={rank.levelInfo.shortDesc}>
                      {rank.levelInfo.label}
                    </span>
                    <span className="rank-ladder-step">
                      Rang {rankNumber} von {RANK_COUNT}
                    </span>
                  </div>
                  <div
                    className="rank-steps"
                    role="img"
                    aria-label={`Rang ${rankNumber} von ${RANK_COUNT}: ${rank.levelInfo.label}. ${nextText}`}
                  >
                    {MASTERY_LEVELS.map((level) => (
                      <span
                        key={level.id}
                        title={level.label}
                        className={
                          level.rank <= rankNumber
                            ? 'is-reached'
                            : level.rank === rankNumber + 1
                              ? 'is-next'
                              : undefined
                        }
                      />
                    ))}
                  </div>
                  <span className="rank-ladder-step">{nextText}</span>
                </div>

                <div className="language-card-meta">
                  <span>
                    {rank.masteredCards}/{rank.totalCards} gemeistert
                  </span>
                  <span>
                    {rank.passedTests} {plural(rank.passedTests, 'Test', 'Tests')} bestanden
                  </span>
                </div>

                <div className="language-card-actions">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => onStartStudy(lang.id)}
                    aria-label={`${lang.label} lernen`}
                  >
                    <Play size={16} aria-hidden="true" />
                    Lernen
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => onStartCodeTest(lang.id)}
                    aria-label={`Code-Test ${lang.label}`}
                  >
                    <Terminal size={16} aria-hidden="true" />
                    Code-Test
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
