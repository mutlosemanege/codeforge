import { useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { CheckCircle2, Flame, Play, Target, Terminal, X } from 'lucide-react';
import type { LanguageRankResult } from '../domain/rankEngine';
import { getLocalDateKey, type StreakStats } from '../domain/streakEngine';
import {
  LANGUAGES,
  type DailyActivity,
  type LanguageId,
  type TestAttempt,
} from '../types/domain';
import { ActivityHeatmap } from './ActivityHeatmap';
import { CompanionMascot, type CompanionMood } from './CompanionMascot';

export type StatusModalMode = 'streak' | 'today';

export interface StatusModalDialogProps {
  mode: StatusModalMode | null;
  onChangeMode: (mode: StatusModalMode) => void;
  onClose: () => void;
  streakStats: StreakStats;
  dailyGoal: number;
  onUpdateDailyGoal: (goal: number) => Promise<void>;
  dailyActivities: Record<string, DailyActivity>;
  dueCountByLanguage: Record<LanguageId, number>;
  rankByLanguage: Record<LanguageId, LanguageRankResult>;
  testAttempts: readonly TestAttempt[];
  preferredLanguage: LanguageId;
  onStartStudy: (language: LanguageId) => void;
  onStartCodeTest: (language: LanguageId) => void;
  onReopenChallengeInStudio: (challengeId: string, code?: string) => void;
}

const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100, 180, 365] as const;
const GOAL_PRESETS = [5, 10, 15, 20, 30] as const;

const numberFormat = new Intl.NumberFormat('de-DE');
const formatNumber = (value: number) => numberFormat.format(value);
const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

function langColor(id: LanguageId): string {
  return `var(--lang-${id})`;
}

let cachedDisplayTransitionSupport: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (cachedDisplayTransitionSupport !== undefined) {
    return cachedDisplayTransitionSupport;
  }
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.CSS?.supports?.('overlay', 'auto')) &&
    canTransitionDisplay()
  );
}

export function StatusModalDialog({
  mode,
  onChangeMode,
  onClose,
  streakStats,
  dailyGoal,
  onUpdateDailyGoal,
  dailyActivities,
  dueCountByLanguage,
  rankByLanguage,
  testAttempts,
  preferredLanguage,
  onStartStudy,
  onStartCodeTest,
  onReopenChallengeInStudio,
}: StatusModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pointerDownBackdropRef = useRef(false);
  const isClosingRef = useRef(false);

  // Behält den zuletzt aktiven Tab während der kurzen Schließ-Animation stabil bei
  const [renderedMode, setRenderedMode] = useState<StatusModalMode>('streak');
  const [goalInput, setGoalInput] = useState(String(dailyGoal));
  const [goalStatus, setGoalStatus] = useState('');

  useEffect(() => {
    if (mode !== null) {
      setRenderedMode(mode);
      setGoalStatus('');
    }
  }, [mode]);

  useEffect(() => {
    setGoalInput(String(dailyGoal));
  }, [dailyGoal]);

  const animateCloseAndNotify = async () => {
    if (isClosingRef.current) {
      return;
    }
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) {
      onClose();
      return;
    }

    isClosingRef.current = true;
    try {
      if (!supportsTopLayerExit() && typeof dialog.getAnimations === 'function') {
        dialog.setAttribute('data-closing', '');
        const animations = dialog.getAnimations({ subtree: true });
        if (animations.length > 0) {
          await Promise.race([
            Promise.allSettled(animations.map((anim) => anim.finished)),
            new Promise((resolve) => setTimeout(resolve, 240)),
          ]);
        }
        dialog.removeAttribute('data-closing');
      }

      dialog.returnValue = '';
      if (dialog.open) {
        if (typeof dialog.close === 'function') {
          dialog.close();
        } else {
          dialog.removeAttribute('open');
        }
      }
    } finally {
      isClosingRef.current = false;
      onClose();
    }
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (mode !== null && !dialog.open) {
      isClosingRef.current = false;
      dialog.removeAttribute('data-closing');
      dialog.returnValue = '';
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (mode === null && dialog.open && !isClosingRef.current) {
      dialog.removeAttribute('data-closing');
      dialog.returnValue = '';
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [mode]);

  // Fallback für Browser ohne natives `closedby="any"` (z. B. Safari): Klick außerhalb schließt
  const handleDialogMouseDown = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || event.target !== dialog) {
      pointerDownBackdropRef.current = false;
      return;
    }
    const rect = dialog.getBoundingClientRect();
    const insideBox =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    pointerDownBackdropRef.current = !insideBox;
  };

  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }
    if (event.target !== dialog || !pointerDownBackdropRef.current) {
      return;
    }
    const rect = dialog.getBoundingClientRect();
    const insideBox =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!insideBox) {
      void animateCloseAndNotify();
    }
  };

  const activeMode = mode ?? renderedMode;
  const todayKey = getLocalDateKey();
  const todayActivity = dailyActivities[todayKey];
  const todayPathTasks = streakStats.todayPathTasks ?? 0;
  const todayUnits = streakStats.todayReviewed + streakStats.todayTests + todayPathTasks;
  const remainingUnits = Math.max(0, dailyGoal - todayUnits);
  const dailyPercent = Math.min(100, Math.round((todayUnits / Math.max(1, dailyGoal)) * 100));

  const activeDays84 = useMemo(
    () => streakStats.heatmapDays.filter((day) => day.count > 0).length,
    [streakStats.heatmapDays],
  );
  const goalDays84 = useMemo(
    () => streakStats.heatmapDays.filter((day) => day.goalMet).length,
    [streakStats.heatmapDays],
  );

  const nextMilestone = useMemo(() => {
    const current = streakStats.currentStreak;
    return (
      STREAK_MILESTONES.find((milestone) => milestone > current) ??
      Math.ceil((current + 1) / 50) * 50
    );
  }, [streakStats.currentStreak]);

  const milestonePercent = Math.min(
    100,
    Math.round((streakStats.currentStreak / Math.max(1, nextMilestone)) * 100),
  );

  const recommendedLanguage = useMemo(() => {
    const fallback = LANGUAGES.find((lang) => lang.id === preferredLanguage) ?? LANGUAGES[0]!;
    let best = { language: fallback, due: dueCountByLanguage[fallback.id] ?? 0 };
    for (const lang of LANGUAGES) {
      const due = dueCountByLanguage[lang.id] ?? 0;
      if (due > best.due) {
        best = { language: lang, due };
      }
    }
    return best;
  }, [dueCountByLanguage, preferredLanguage]);

  const todayAttempts = useMemo(
    () =>
      testAttempts
        .filter(
          (attempt) =>
            !attempt.is_deleted && getLocalDateKey(new Date(attempt.attemptedAt)) === todayKey,
        )
        .slice(0, 5),
    [testAttempts, todayKey],
  );

  const streakCompanion: { mood: CompanionMood; message: string } = useMemo(() => {
    if (streakStats.isGoalMetToday) {
      return {
        mood: 'celebrating',
        message: `Tag ${formatNumber(streakStats.currentStreak)} ist heute fest verbucht. Nächster Meilenstein: ${nextMilestone} Tage.`,
      };
    }
    if (streakStats.currentStreak > 0) {
      return {
        mood: 'encouraging',
        message: `Deine Serie von ${formatNumber(streakStats.currentStreak)} ${plural(streakStats.currentStreak, 'Tag', 'Tagen')} aus gestern steht bereit. Noch ${remainingUnits} ${plural(remainingUnits, 'Einheit', 'Einheiten')} heute sichern Tag ${formatNumber(streakStats.currentStreak + 1)}.`,
      };
    }
    return {
      mood: todayUnits > 0 ? 'encouraging' : 'sleepy',
      message:
        todayUnits > 0
          ? `Guter Auftakt mit ${todayUnits} ${plural(todayUnits, 'Einheit', 'Einheiten')}. Noch ${remainingUnits} bis Tag 1 deiner neuen Serie.`
          : `Mit ${dailyGoal} Einheiten heute (Karten oder bestandene Tests) startest du Tag 1 deiner Lernserie.`,
    };
  }, [
    dailyGoal,
    nextMilestone,
    remainingUnits,
    streakStats.currentStreak,
    streakStats.isGoalMetToday,
    todayUnits,
  ]);

  const applyGoalValue = async (nextGoal: number) => {
    if (!Number.isFinite(nextGoal) || nextGoal < 1 || nextGoal > 200) {
      setGoalStatus('Bitte einen Wert zwischen 1 und 200 wählen');
      return;
    }
    const rounded = Math.round(nextGoal);
    await onUpdateDailyGoal(rounded);
    setGoalInput(String(rounded));
    setGoalStatus(`Tagesziel auf ${rounded} Einheiten aktualisiert`);
  };

  const handleGoalSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await applyGoalValue(Number(goalInput));
  };

  const handleJumpToStudy = (language: LanguageId) => {
    onStartStudy(language);
    void animateCloseAndNotify();
  };

  const handleJumpToTest = (language: LanguageId) => {
    onStartCodeTest(language);
    void animateCloseAndNotify();
  };

  const closedByAttr = { closedby: 'any' } as Record<string, string>;

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog status-modal-dialog"
      aria-labelledby="status-modal-title"
      {...closedByAttr}
      onMouseDown={handleDialogMouseDown}
      onClick={handleDialogClick}
      onCancel={(event) => {
        event.preventDefault();
        void animateCloseAndNotify();
      }}
      onClose={() => {
        if (!isClosingRef.current && mode !== null) {
          onClose();
        }
      }}
    >
      <div className="dialog-header status-modal-header">
        <div className="status-modal-heading-group">
          <h2 id="status-modal-title" className="panel-title">
            {activeMode === 'streak' ? 'Lernserie & Aktivität' : 'Heutiger Fortschritt'}
          </h2>
          <div className="status-modal-tabs" role="tablist" aria-label="Status-Ansicht wechseln">
            <button
              type="button"
              role="tab"
              id="status-tab-streak"
              aria-controls="status-panel-streak"
              aria-selected={activeMode === 'streak'}
              className={`studio-pane-tab${activeMode === 'streak' ? ' is-active' : ''}`}
              onClick={() => onChangeMode('streak')}
            >
              <Flame size={15} aria-hidden="true" />
              <span>
                Streak ({streakStats.currentStreak}{' '}
                {plural(streakStats.currentStreak, 'Tag', 'Tage')})
              </span>
            </button>
            <button
              type="button"
              role="tab"
              id="status-tab-today"
              aria-controls="status-panel-today"
              aria-selected={activeMode === 'today'}
              className={`studio-pane-tab${activeMode === 'today' ? ' is-active' : ''}`}
              onClick={() => onChangeMode('today')}
            >
              <Target size={15} aria-hidden="true" />
              <span>
                Heute ({todayUnits}/{dailyGoal})
              </span>
            </button>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-label="Fenster schließen"
          onClick={() => void animateCloseAndNotify()}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      {activeMode === 'streak' ? (
        <div
          key="streak"
          id="status-panel-streak"
          role="tabpanel"
          aria-labelledby="status-tab-streak"
          className="dialog-body"
        >
          <CompanionMascot
            compact
            mood={streakCompanion.mood}
            title="Koda zur Lernserie"
            message={streakCompanion.message}
          />

          <div className="status-modal-metrics">
            <div className="metric-card">
              <span className="metric-label">Aktueller Streak</span>
              <span className="metric-value">
                {formatNumber(streakStats.currentStreak)}
                <span className="metric-unit">
                  {plural(streakStats.currentStreak, 'Tag', 'Tage')}
                </span>
              </span>
              <span className="metric-delta">
                {streakStats.isGoalMetToday
                  ? 'Heute bereits gesichert'
                  : `Noch ${remainingUnits} ${plural(remainingUnits, 'Einheit', 'Einheiten')} heute offen`}
              </span>
            </div>

            <div className="metric-card">
              <span className="metric-label">Längster Streak</span>
              <span className="metric-value">
                {formatNumber(streakStats.longestStreak)}
                <span className="metric-unit">
                  {plural(streakStats.longestStreak, 'Tag', 'Tage')}
                </span>
              </span>
              <span className="metric-delta">Persönlicher Bestwert</span>
            </div>

            <div className="metric-card">
              <span className="metric-label">Letzte 12 Wochen</span>
              <span className="metric-value">
                {formatNumber(goalDays84)}
                <span className="metric-unit">Ziel-Tage</span>
              </span>
              <span className="metric-delta">
                {formatNumber(activeDays84)} von 84 Tagen aktiv
              </span>
            </div>
          </div>

          <section className="status-modal-section" aria-labelledby="streak-milestone-heading">
            <div className="goal-progress-head">
              <span id="streak-milestone-heading">
                <strong>Nächster Meilenstein</strong> · {nextMilestone} Tage
              </span>
              <span className="text-muted">
                {streakStats.currentStreak} / {nextMilestone} Tage ({milestonePercent} %)
              </span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-labelledby="streak-milestone-heading"
              aria-valuenow={streakStats.currentStreak}
              aria-valuemin={0}
              aria-valuemax={nextMilestone}
            >
              <div className="progress-fill" style={{ width: `${milestonePercent}%` }} />
            </div>
          </section>

          <section className="status-modal-section" aria-labelledby="streak-calendar-heading">
            <div>
              <h3 id="streak-calendar-heading" className="status-section-title">
                12-Wochen-Kalender
              </h3>
              <p className="panel-caption">
                Klicke auf ein Tagesfeld, um gelernte Karten und bestandene Tests dieses Datums zu prüfen
              </p>
            </div>
            <ActivityHeatmap days={streakStats.heatmapDays} interactive />
          </section>

          <div className="status-rule-note">
            <strong>Wie zählt deine Serie?</strong> Jede bewertete Karteikarte, jeder bestandene
            Code-Test und jede gelöste Lernpfad-Aufgabe zählt als 1 Einheit. Sobald du dein
            Tagesziel ({dailyGoal} {plural(dailyGoal, 'Einheit', 'Einheiten')}) vor Mitternacht
            Ortszeit erreichst, wächst dein Streak um einen Tag.
          </div>
        </div>
      ) : (
        <div
          key="today"
          id="status-panel-today"
          role="tabpanel"
          aria-labelledby="status-tab-today"
          className="dialog-body"
        >
          <section className="status-modal-section" aria-labelledby="today-progress-heading">
            <div className="goal-progress-head">
              <span id="today-progress-heading">
                <strong>Tagesziel heute</strong> · {todayUnits} von {dailyGoal}{' '}
                {plural(dailyGoal, 'Einheit', 'Einheiten')}
              </span>
              <span className={streakStats.isGoalMetToday ? 'badge badge-success' : 'badge'}>
                {streakStats.isGoalMetToday
                  ? 'Tagesziel erreicht'
                  : `Noch ${remainingUnits} offen`}
              </span>
            </div>
            <div
              className="progress-track status-progress-track-lg"
              role="progressbar"
              aria-labelledby="today-progress-heading"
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

            <div className="status-modal-metrics">
              <div className="metric-card">
                <span className="metric-label">Karten heute gelernt</span>
                <span className="metric-value">{formatNumber(streakStats.todayReviewed)}</span>
                <span className="metric-delta">
                  {todayActivity?.cardsAgain
                    ? `${formatNumber(todayActivity.cardsAgain)}× „Nochmal“ wiederholt`
                    : 'Alle Bewertungen gezählt'}
                </span>
              </div>

              <div className="metric-card">
                <span className="metric-label">Code-Tests bestanden</span>
                <span className="metric-value">{formatNumber(streakStats.todayTests)}</span>
                <span className="metric-delta">
                  {todayActivity?.testsAttempted
                    ? `${formatNumber(todayActivity.testsAttempted)} ${plural(todayActivity.testsAttempted, 'Testlauf', 'Testläufe')} heute`
                    : 'Noch kein Testlauf heute'}
                </span>
              </div>

              <div className="metric-card">
                <span className="metric-label">Fortschritt</span>
                <span className="metric-value">
                  {dailyPercent}
                  <span className="metric-unit">%</span>
                </span>
                <span className="metric-delta">
                  {todayPathTasks > 0
                    ? `inkl. ${formatNumber(todayPathTasks)} ${plural(todayPathTasks, 'Pfad-Aufgabe', 'Pfad-Aufgaben')} · `
                    : ''}
                  Zielwert: {dailyGoal} {plural(dailyGoal, 'Einheit', 'Einheiten')}
                </span>
              </div>
            </div>
          </section>

          <section className="status-modal-section" aria-labelledby="today-languages-heading">
            <div>
              <h3 id="today-languages-heading" className="status-section-title">
                Fällige Einheiten nach Disziplin
              </h3>
              <p className="panel-caption">
                Springe direkt in die fälligen Karteikarten oder den nächsten empfohlenen Code-Test
              </p>
            </div>

            <ul className="status-language-list">
              {LANGUAGES.map((lang) => {
                const due = dueCountByLanguage[lang.id] ?? 0;
                const rank = rankByLanguage[lang.id];
                return (
                  <li key={lang.id} className="status-language-row">
                    <div className="status-language-info">
                      <span className="status-language-name">
                        <span
                          className="lang-dot"
                          style={{ backgroundColor: langColor(lang.id) }}
                          aria-hidden="true"
                        />
                        {lang.label}
                      </span>
                      <span className="status-language-meta">
                        Rang {rank.levelInfo.label} ·{' '}
                        {due > 0
                          ? `${due} ${plural(due, 'Karte', 'Karten')} fällig`
                          : 'alle fälligen Karten erledigt'}
                      </span>
                    </div>

                    <div className="status-language-actions">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleJumpToStudy(lang.id)}
                      >
                        <Play size={14} aria-hidden="true" />
                        Karten
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleJumpToTest(lang.id)}
                      >
                        <Terminal size={14} aria-hidden="true" />
                        Test
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="status-modal-section" aria-labelledby="today-goal-editor-heading">
            <div>
              <h3 id="today-goal-editor-heading" className="status-section-title">
                Tagesziel anpassen
              </h3>
              <p className="panel-caption">
                Wähle einen Schnellwert oder trage dein gewünschtes Pensum (1–200 Einheiten) ein
              </p>
            </div>

            <div className="status-goal-presets" role="group" aria-label="Schnellauswahl Tagesziel">
              {GOAL_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`btn btn-sm${dailyGoal === preset ? ' is-selected-preset' : ''}`}
                  aria-pressed={dailyGoal === preset}
                  onClick={() => void applyGoalValue(preset)}
                >
                  {preset} / Tag
                </button>
              ))}
            </div>

            <form className="goal-editor-form" onSubmit={(e) => void handleGoalSubmit(e)}>
              <div className="field-group" style={{ flex: '1 1 10rem' }}>
                <label className="field-label" htmlFor="modal-daily-goal-input">
                  Eigenes Tagesziel (Einheiten pro Tag)
                </label>
                <input
                  id="modal-daily-goal-input"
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
            </form>

            {goalStatus && (
              <p className="text-muted" role="status" style={{ fontSize: 'var(--text-xs)' }}>
                {goalStatus}
              </p>
            )}
          </section>

          {todayAttempts.length > 0 && (
            <section className="status-modal-section" aria-labelledby="today-attempts-heading">
              <h3 id="today-attempts-heading" className="status-section-title">
                Heutige Testläufe
              </h3>
              <ul className="status-attempt-list">
                {todayAttempts.map((attempt) => (
                  <li key={attempt.id}>
                    <button
                      type="button"
                      className="history-row"
                      onClick={() => {
                        onReopenChallengeInStudio(attempt.challengeId, attempt.submittedCode);
                        void animateCloseAndNotify();
                      }}
                    >
                      <span className="row-wrap">
                        <CheckCircle2
                          size={15}
                          aria-hidden="true"
                          style={{
                            color: attempt.passed ? 'var(--success)' : 'var(--danger)',
                          }}
                        />
                        <span>{attempt.challengeTitle}</span>
                      </span>
                      <span className={attempt.passed ? 'badge badge-success' : 'badge badge-danger'}>
                        {attempt.passedCount}/{attempt.totalCount} Prüffälle
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <div className="dialog-footer">
        <button
          type="button"
          className="btn"
          onClick={() => void animateCloseAndNotify()}
        >
          Schließen <kbd>Esc</kbd>
        </button>
        {recommendedLanguage.due > 0 ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleJumpToStudy(recommendedLanguage.language.id)}
          >
            <Play size={16} aria-hidden="true" />
            {streakStats.isGoalMetToday
              ? `Weiter lernen (${recommendedLanguage.language.label})`
              : `Jetzt Serie sichern (${recommendedLanguage.language.label})`}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleJumpToTest(recommendedLanguage.language.id)}
          >
            <Terminal size={16} aria-hidden="true" />
            Code-Test starten ({recommendedLanguage.language.label})
          </button>
        )}
      </div>
    </dialog>
  );
}
