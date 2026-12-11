import { useEffect, useMemo, useRef, useState } from 'react';
import { Award, CheckCircle2, Play, X, XCircle } from 'lucide-react';
import { translateErrorToGerman } from '../domain/feedbackEngine';
import {
  LANGUAGES,
  MASTERY_LEVELS,
  type CodeChallenge,
  type LanguageId,
  type TestAttempt,
} from '../types/domain';
import { IdeCodeBlock } from './IdeCodeBlock';

const ATTEMPT_FILENAMES: Record<LanguageId, string> = {
  javascript: 'loesung.js',
  html: 'index.html',
  css: 'styles.css',
  react: 'Component.tsx',
  typescript: 'loesung.ts',
};

interface TestHistoryViewProps {
  attempts: readonly TestAttempt[];
  challenges: readonly CodeChallenge[];
  onReopenInStudio: (challengeId: string, code: string) => void;
}

export function TestHistoryView({
  attempts,
  challenges,
  onReopenInStudio,
}: TestHistoryViewProps) {
  const [languageFilter, setLanguageFilter] = useState<LanguageId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'passed' | 'failed'>('all');
  const [selectedAttempt, setSelectedAttempt] = useState<TestAttempt | null>(null);

  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (selectedAttempt && !dialog.open) {
      dialog.returnValue = '';
      dialog.showModal();
    } else if (!selectedAttempt && dialog.open) {
      dialog.returnValue = '';
      dialog.close();
    }
  }, [selectedAttempt]);

  const closeDialog = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
      if (dialog.open) {
        dialog.close();
      }
    }
    setSelectedAttempt(null);
  };

  const challengeTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const ch of challenges) {
      map.set(ch.id, ch.title);
    }
    return map;
  }, [challenges]);

  const filteredAttempts = useMemo(() => {
    return attempts.filter((attempt) => {
      if (attempt.is_deleted) return false;
      if (languageFilter !== 'all' && attempt.language !== languageFilter) return false;
      if (statusFilter === 'passed' && !attempt.passed) return false;
      if (statusFilter === 'failed' && attempt.passed) return false;
      return true;
    });
  }, [attempts, languageFilter, statusFilter]);

  const formatDate = (iso: string) => {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return iso;
    return parsed.toLocaleString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const resolveTitle = (attempt: TestAttempt) =>
    attempt.challengeTitle || challengeTitleById.get(attempt.challengeId) || attempt.challengeId;

  return (
    <div className="stack-md">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Test-Historie</h1>
          <p className="page-subtitle">
            Alle gespeicherten Code-Testläufe mit eingereichtem Code, Testergebnissen und Fehlermeldungen.
          </p>
        </div>
      </div>

      {/* Filter */}
      <section className="panel" aria-label="Historie filtern">
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div className="field-group">
            <label className="field-label" htmlFor="history-lang">
              Sprache
            </label>
            <select
              id="history-lang"
              className="select"
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value as LanguageId | 'all')}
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
            <label className="field-label" htmlFor="history-status">
              Status
            </label>
            <select
              id="history-status"
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'passed' | 'failed')}
            >
              <option value="all">Alle Versuche</option>
              <option value="passed">Nur bestanden</option>
              <option value="failed">Nur fehlgeschlagen</option>
            </select>
          </div>
        </div>
      </section>

      {/* Liste */}
      {filteredAttempts.length === 0 ? (
        <section className="panel" style={{ textAlign: 'center', paddingBlock: 'var(--space-8)' }}>
          <p className="text-muted">
            Noch keine passenden Testläufe vorhanden. Starte einen Code-Test im Studio.
          </p>
        </section>
      ) : (
        <div className="history-list">
          {filteredAttempts.map((attempt) => {
            const langInfo = LANGUAGES.find((l) => l.id === attempt.language);
            const levelInfo = MASTERY_LEVELS.find((m) => m.id === attempt.level);
            return (
              <button
                key={attempt.id}
                type="button"
                className="history-row"
                onClick={() => setSelectedAttempt(attempt)}
              >
                <div className="stack-sm" style={{ gap: 'var(--space-1)' }}>
                  <div className="row-wrap">
                    {attempt.passed ? (
                      <CheckCircle2
                        size={17}
                        style={{ color: 'var(--success)' }}
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        size={17}
                        style={{ color: 'var(--danger)' }}
                        aria-hidden="true"
                      />
                    )}
                    <span style={{ fontWeight: 600 }}>{resolveTitle(attempt)}</span>
                  </div>
                  <div className="row-wrap">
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
                        <Award size={12} aria-hidden="true" />
                        {levelInfo.label}
                      </span>
                    )}
                    <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
                      {formatDate(attempt.attemptedAt)}
                    </span>
                  </div>
                </div>

                <div className="row-wrap">
                  <span
                    className={`badge ${attempt.passed ? 'badge-success' : 'badge-danger'}`}
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {attempt.passedCount}/{attempt.totalCount} bestanden
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Detail-Dialog */}
      <dialog
        ref={dialogRef}
        className="app-dialog"
        aria-labelledby="attempt-detail-title"
        onCancel={(e) => {
          e.preventDefault();
          closeDialog();
        }}
      >
        {selectedAttempt && (
          <>
            <div className="dialog-header">
              <div className="stack-sm" style={{ gap: 'var(--space-1)' }}>
                <div className="row-wrap">
                  <span
                    className={`badge ${selectedAttempt.passed ? 'badge-success' : 'badge-danger'}`}
                  >
                    {selectedAttempt.passed ? 'Bestanden' : 'Nicht bestanden'} (
                    {selectedAttempt.passedCount}/{selectedAttempt.totalCount})
                  </span>
                  <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
                    {formatDate(selectedAttempt.attemptedAt)} · {selectedAttempt.durationMs} ms
                  </span>
                </div>
                <h2 id="attempt-detail-title" style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>
                  {resolveTitle(selectedAttempt)}
                </h2>
              </div>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label="Detaildialog schließen"
                onClick={closeDialog}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="dialog-body">
              <div className="stack-sm">
                <div className="field-label">Gespeicherter Code</div>
                <IdeCodeBlock
                  code={selectedAttempt.submittedCode}
                  language={selectedAttempt.language}
                  filename={ATTEMPT_FILENAMES[selectedAttempt.language]}
                />
              </div>

              {(selectedAttempt.compileErrors.length > 0 || selectedAttempt.runtimeError) && (
                <div className="stack-sm">
                  <div className="field-label">Compiler- &amp; Laufzeitfehler</div>
                  {selectedAttempt.compileErrors.map((err, idx) => {
                    const fb = translateErrorToGerman(err, selectedAttempt.language);
                    return (
                      <div key={idx} className="test-result-item" data-passed="false">
                        <strong>{fb.headline}</strong>
                        <p>{fb.explanation}</p>
                        <pre className="code-block">
                          <code>{fb.original}</code>
                        </pre>
                      </div>
                    );
                  })}
                  {selectedAttempt.runtimeError && (() => {
                    const fb = translateErrorToGerman(
                      selectedAttempt.runtimeError,
                      selectedAttempt.language,
                    );
                    return (
                      <div className="test-result-item" data-passed="false">
                        <strong>{fb.headline}</strong>
                        <p>{fb.explanation}</p>
                        <pre className="code-block">
                          <code>{fb.original}</code>
                        </pre>
                      </div>
                    );
                  })()}
                </div>
              )}

              {selectedAttempt.results.length > 0 && (
                <div className="stack-sm">
                  <div className="field-label">Alle Testfall-Ergebnisse</div>
                  {selectedAttempt.results.map((tc) => (
                    <div
                      key={tc.id}
                      className="test-result-item"
                      data-passed={tc.passed ? 'true' : 'false'}
                    >
                      <div className="row-between">
                        <span style={{ fontWeight: 600 }}>
                          {tc.passed ? '✓ ' : '✗ '}
                          {tc.name}
                        </span>
                        <span className={`badge ${tc.passed ? 'badge-success' : 'badge-danger'}`}>
                          {tc.passed ? 'Bestanden' : 'Fehlgeschlagen'}
                        </span>
                      </div>
                      {!tc.passed && tc.message && <p className="text-muted">{tc.message}</p>}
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
            </div>

            <div className="dialog-footer">
              <button type="button" className="btn" onClick={closeDialog}>
                Schließen
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const targetId = selectedAttempt.challengeId;
                  const targetCode = selectedAttempt.submittedCode;
                  closeDialog();
                  onReopenInStudio(targetId, targetCode);
                }}
              >
                <Play size={15} aria-hidden="true" />
                Aufgabe nochmal im Studio öffnen
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
