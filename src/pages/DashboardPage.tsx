/**
 * Lernpfad-Übersicht („Duolingo-Modus“) innerhalb von CodeForge.
 *
 * Umhüllt `CoursePathView` mit ruhigen Lade-, Fehler- und Leerzuständen sowie
 * Export-/Import-Aktionen für den lokalen IndexedDB-Lernpfad-Fortschritt.
 */

import { useRef, useState, type ChangeEvent } from 'react';
import { AlertCircle, Download, RotateCw, Upload } from 'lucide-react';
import type { CourseId } from '@/types/content';
import type { LanguageId } from '@/types/domain';
import type { LoadedCatalog } from '@/content/loader';
import { CoursePathView } from '@/components/path/CoursePathView';

export interface DashboardPageProps {
  catalog: LoadedCatalog | null;
  loading: boolean;
  error: string | null;
  selectedCourseId: CourseId;
  onSelectCourse: (courseId: CourseId) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenProject: (projectId: string) => void;
  onOpenReview: () => void;
  onOpenFlashcards?: (language: LanguageId) => void;
  onOpenCodeTests?: (language: LanguageId) => void;
  onOpenPlayground?: () => void;
  onExportPathBackup?: () => void;
  onImportPathBackup?: (jsonText: string) => Promise<void>;
  onRetryLoad?: () => void;
}

export function DashboardPage({
  catalog,
  loading,
  error,
  selectedCourseId,
  onSelectCourse,
  onOpenLesson,
  onOpenProject,
  onOpenReview,
  onOpenFlashcards,
  onOpenCodeTests,
  onOpenPlayground,
  onExportPathBackup,
  onImportPathBackup,
  onRetryLoad,
}: DashboardPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  async function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !onImportPathBackup) {
      return;
    }
    try {
      const text = await file.text();
      await onImportPathBackup(text);
      setBackupNotice('Lernpfad-Backup erfolgreich importiert.');
    } catch (err) {
      setBackupNotice(
        err instanceof Error
          ? err.message
          : 'Lernpfad-Backup konnte nicht importiert werden.',
      );
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      {loading && !catalog && (
        <section
          aria-label="Lerninhalte werden geladen"
          className="rounded-[12px] border p-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <p className="m-0 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Lernpfad wird geladen…
          </p>
        </section>
      )}

      {error && !loading && (
        <section
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border p-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-default)',
          }}
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="h-4 w-4 shrink-0"
              strokeWidth={1.5}
              style={{ color: 'var(--danger)' }}
              aria-hidden="true"
            />
            <div className="flex flex-col gap-1">
              <p
                className="m-0 text-sm font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Lerninhalte konnten nicht geladen werden
              </p>
              <p className="m-0 text-xs" style={{ color: 'var(--text-secondary)' }}>
                {error}
              </p>
            </div>
          </div>
          {onRetryLoad && (
            <button
              type="button"
              onClick={onRetryLoad}
              className="inline-flex h-8 items-center gap-2 rounded-[8px] border px-3 text-xs font-medium"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <RotateCw className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Erneut laden</span>
            </button>
          )}
        </section>
      )}

      {catalog && catalog.courses.length === 0 && (
        <section
          className="rounded-[12px] border p-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <p className="m-0 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Aktuell sind keine Kurse im Lernpfad konfiguriert.
          </p>
        </section>
      )}

      {catalog && catalog.courses.length > 0 && (
        <>
          <CoursePathView
            catalog={catalog}
            selectedCourseId={selectedCourseId}
            onSelectCourse={onSelectCourse}
            onOpenLesson={onOpenLesson}
            onOpenProject={onOpenProject}
            onOpenReview={onOpenReview}
            onOpenFlashcards={onOpenFlashcards}
            onOpenCodeTests={onOpenCodeTests}
            onOpenPlayground={onOpenPlayground}
          />

          <footer
            className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            <span>
              Hinweis: Die Kurs-Reihenfolge lässt sich jederzeit lokal in{' '}
              <code
                className="rounded-[6px] border px-1 font-mono text-xs"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                public/content/learning-path.json
              </code>{' '}
              anpassen.
            </span>

            {(onExportPathBackup || onImportPathBackup) && (
              <div className="flex flex-wrap items-center gap-2">
                {onExportPathBackup && (
                  <button
                    type="button"
                    onClick={onExportPathBackup}
                    className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-3 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    <span>Pfad-Backup exportieren</span>
                  </button>
                )}
                {onImportPathBackup && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json,.json"
                      className="sr-only"
                      onChange={(e) => {
                        void handleFileSelected(e);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-3 text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Upload className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span>Pfad-Backup importieren</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </footer>

          {backupNotice && (
            <p className="m-0 text-xs" role="status" style={{ color: 'var(--text-secondary)' }}>
              {backupNotice}
            </p>
          )}
        </>
      )}
    </div>
  );
}

export default DashboardPage;
