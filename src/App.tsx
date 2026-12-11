/**
 * Wurzelkomponente von CodeForge – vereint:
 * - Den CodeForge-Arbeitsbereich (Dashboard mit Koda & 12-Wochen-Heatmap,
 *   250 Spaced-Repetition-Karteikarten, Live-Sandbox-Code-Tests inkl. React 19,
 *   Bibliothek & Historie)
 * - Den strukturierten Duolingo-Lernpfad aus CodePfad (56 Lektionen, 7 Aufgabentypen,
 *   Mini-Projekte, SM-2-Wiederholung & 5-Sprachen-Playground mit Monaco, Pyodide & SQLite).
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CourseId } from '@/types/content';
import type { LanguageId } from '@/types/domain';
import {
  findLessonById,
  findProjectById,
  getAllLessonsInOrder,
  loadLearningCatalog,
  type LoadedCatalog,
} from '@/content/loader';
import {
  ProgressProvider,
  getLocalDateKey as getPathLocalDateKey,
  useProgress,
} from '@/storage/progressStore';
import { CardLibraryView } from '@/components/CardLibraryView';
import { CodeTestView } from '@/components/CodeTestView';
import { DashboardView, type DashboardPathSummary } from '@/components/DashboardView';
import { Layout } from '@/components/Layout';
import {
  StatusModalDialog,
  type StatusModalMode,
} from '@/components/StatusModalDialog';
import { StudySessionView } from '@/components/StudySessionView';
import { TestHistoryView } from '@/components/TestHistoryView';
import { useAppStore, type AppView } from '@/hooks/useAppStore';
import { DashboardPage } from '@/pages/DashboardPage';
import { LessonPage } from '@/pages/LessonPage';
import { PlaygroundPage } from '@/pages/PlaygroundPage';
import { ProjectPage } from '@/pages/ProjectPage';
import { ReviewPage } from '@/pages/ReviewPage';

type PathSubRoute =
  | { kind: 'overview' }
  | { kind: 'lesson'; lessonId: string }
  | { kind: 'project'; projectId: string }
  | { kind: 'review' };

interface ParsedHashRoute {
  view: AppView;
  pathRoute: PathSubRoute;
}

function parseHashRoute(hash: string): ParsedHashRoute {
  const cleaned = hash.replace(/^#/, '').replace(/^\/+/, '');
  if (!cleaned) {
    return { view: 'dashboard', pathRoute: { kind: 'overview' } };
  }

  const [segment, ...rest] = cleaned.split('/');
  const param = decodeURIComponent(rest.join('/'));

  switch (segment) {
    case 'path':
      return { view: 'path', pathRoute: { kind: 'overview' } };
    case 'lesson':
      return param
        ? { view: 'path', pathRoute: { kind: 'lesson', lessonId: param } }
        : { view: 'path', pathRoute: { kind: 'overview' } };
    case 'project':
      return param
        ? { view: 'path', pathRoute: { kind: 'project', projectId: param } }
        : { view: 'path', pathRoute: { kind: 'overview' } };
    case 'review':
      return { view: 'path', pathRoute: { kind: 'review' } };
    case 'study':
      return { view: 'study', pathRoute: { kind: 'overview' } };
    case 'tests':
      return { view: 'tests', pathRoute: { kind: 'overview' } };
    case 'playground':
      return { view: 'playground', pathRoute: { kind: 'overview' } };
    case 'library':
      return { view: 'library', pathRoute: { kind: 'overview' } };
    case 'history':
      return { view: 'history', pathRoute: { kind: 'overview' } };
    default:
      return { view: 'dashboard', pathRoute: { kind: 'overview' } };
  }
}

function buildHashForState(view: AppView, pathRoute: PathSubRoute): string {
  if (view === 'path') {
    if (pathRoute.kind === 'lesson') {
      return `#/lesson/${encodeURIComponent(pathRoute.lessonId)}`;
    }
    if (pathRoute.kind === 'project') {
      return `#/project/${encodeURIComponent(pathRoute.projectId)}`;
    }
    if (pathRoute.kind === 'review') {
      return '#/review';
    }
    return '#/path';
  }
  if (view === 'dashboard') {
    return '#/';
  }
  return `#/${view}`;
}

function setWindowHash(targetHash: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  if (window.location.hash !== targetHash) {
    window.location.hash = targetHash;
  }
}

function CodeForgeAppShell() {
  const initialHashState = useMemo(
    () =>
      typeof window !== 'undefined'
        ? parseHashRoute(window.location.hash)
        : { view: 'dashboard' as AppView, pathRoute: { kind: 'overview' } as PathSubRoute },
    [],
  );
  const store = useAppStore(initialHashState.view);
  const {
    profile: pathProfile,
    lessons: pathLessonProgress,
    dueReviews: pathDueReviews,
    exportSnapshot: exportPathSnapshot,
    importSnapshot: importPathSnapshot,
  } = useProgress();

  const [studyFocusMode, setStudyFocusMode] = useState(false);
  const [statusModalMode, setStatusModalMode] = useState<StatusModalMode | null>(null);
  const [pathRoute, setPathRoute] = useState<PathSubRoute>(initialHashState.pathRoute);

  const [catalog, setCatalog] = useState<LoadedCatalog | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<CourseId>('html');
  const [reloadTick, setReloadTick] = useState(0);

  const { setActiveView } = store;

  // Browser Vor-/Zurück-Navigation über Hash-Routing synchron halten
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const handleHashChange = () => {
      const parsed = parseHashRoute(window.location.hash);
      setActiveView(parsed.view);
      setPathRoute(parsed.pathRoute);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [setActiveView]);

  // Hash mit aktivem Zustand synchron halten
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const desired = buildHashForState(store.activeView, pathRoute);
    if (store.activeView === 'dashboard' && !window.location.hash) {
      return;
    }
    if (window.location.hash !== desired) {
      setWindowHash(desired);
    }
  }, [store.activeView, pathRoute]);

  // Modularen Lernkatalog aus `public/content/` laden
  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    setCatalogError(null);

    loadLearningCatalog()
      .then((loaded) => {
        if (cancelled) return;
        setCatalog(loaded);
        const firstAvailable = loaded.courses.find(
          (entry) => entry.status === 'available',
        );
        if (firstAvailable) {
          setSelectedCourseId((prev) =>
            loaded.learningPath.courseOrder.includes(prev) ? prev : firstAvailable.id,
          );
        }
        setCatalogLoading(false);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setCatalogError(
          error instanceof Error
            ? error.message
            : 'Unbekannter Fehler beim Laden des Lernkatalogs.',
        );
        setCatalogLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const handleSelectView = useCallback(
    (nextView: AppView) => {
      if (nextView === 'path') {
        setPathRoute({ kind: 'overview' });
      }
      setActiveView(nextView);
      setWindowHash(buildHashForState(nextView, nextView === 'path' ? { kind: 'overview' } : pathRoute));
    },
    [pathRoute, setActiveView],
  );

  const handleOpenPathOverview = useCallback(() => {
    const nextRoute: PathSubRoute = { kind: 'overview' };
    setPathRoute(nextRoute);
    setActiveView('path');
    setWindowHash(buildHashForState('path', nextRoute));
  }, [setActiveView]);

  const handleOpenLesson = useCallback(
    (lessonId: string) => {
      const nextRoute: PathSubRoute = { kind: 'lesson', lessonId };
      setPathRoute(nextRoute);
      setActiveView('path');
      setWindowHash(buildHashForState('path', nextRoute));
    },
    [setActiveView],
  );

  const handleOpenProject = useCallback(
    (projectId: string) => {
      const nextRoute: PathSubRoute = { kind: 'project', projectId };
      setPathRoute(nextRoute);
      setActiveView('path');
      setWindowHash(buildHashForState('path', nextRoute));
    },
    [setActiveView],
  );

  const handleOpenPathReview = useCallback(() => {
    const nextRoute: PathSubRoute = { kind: 'review' };
    setPathRoute(nextRoute);
    setActiveView('path');
    setWindowHash(buildHashForState('path', nextRoute));
  }, [setActiveView]);

  const handleStartStudy = useCallback(
    (language: LanguageId | 'all') => {
      setPathRoute({ kind: 'overview' });
      store.startStudyForLanguage(language, 'all');
    },
    [store],
  );

  const handleStartCodeTest = useCallback(
    (language: LanguageId) => {
      setPathRoute({ kind: 'overview' });
      store.startRecommendedTestForLanguage(language, 'all');
    },
    [store],
  );

  const handleExportPathBackup = useCallback(() => {
    const snapshot = exportPathSnapshot();
    const json = JSON.stringify(snapshot, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `codeforge-lernpfad-backup-${getPathLocalDateKey()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    store.announce('Lernpfad-Backup heruntergeladen.');
  }, [exportPathSnapshot, store]);

  const handleImportPathBackup = useCallback(
    async (jsonText: string) => {
      await importPathSnapshot(jsonText);
      store.announce('Lernpfad-Backup importiert.');
    },
    [importPathSnapshot, store],
  );

  const pathSummary: DashboardPathSummary | undefined = useMemo(() => {
    if (!catalog || catalog.availableCourses.length === 0) {
      return undefined;
    }
    const orderedLessons = getAllLessonsInOrder(catalog);
    const completedLessons = orderedLessons.filter(
      (item) => pathLessonProgress[item.lesson.id]?.status === 'completed',
    ).length;
    const nextTarget =
      orderedLessons.find(
        (item) => pathLessonProgress[item.lesson.id]?.status !== 'completed',
      ) ??
      orderedLessons[0] ??
      null;

    return {
      nextLessonId: nextTarget?.lesson.id ?? null,
      nextLessonTitle: nextTarget?.lesson.title ?? null,
      nextLessonMeta: nextTarget
        ? `${nextTarget.course.shortTitle} · Einheit ${nextTarget.unit.order}: ${nextTarget.unit.title} · ca. ${nextTarget.lesson.estimatedMinutes} Min.`
        : null,
      completedLessons,
      totalLessons: orderedLessons.length,
      totalXp: pathProfile.xp,
      dueReviewCount: pathDueReviews.length,
    };
  }, [catalog, pathDueReviews.length, pathLessonProgress, pathProfile.xp]);

  const hideMobileNav =
    (store.activeView === 'study' && studyFocusMode) ||
    (store.activeView === 'path' &&
      (pathRoute.kind === 'lesson' || pathRoute.kind === 'project'));

  const renderPathView = () => {
    if (pathRoute.kind === 'review') {
      return (
        <ReviewPage
          catalog={catalog}
          theme={store.resolvedTheme}
          onBackToPath={handleOpenPathOverview}
          onPathActivity={(units) => {
            void store.recordPathActivity(units);
          }}
        />
      );
    }

    if (pathRoute.kind === 'lesson') {
      if (catalogLoading && !catalog) {
        return (
          <section className="panel">
            <p className="text-muted">Lektion wird geladen…</p>
          </section>
        );
      }

      const found = catalog ? findLessonById(catalog, pathRoute.lessonId) : null;
      if (!found || !catalog) {
        return (
          <section className="panel stack-md">
            <h2 className="panel-title">Lektion nicht gefunden</h2>
            <p className="text-muted">
              Die gesuchte Lektion existiert im aktuellen Lernkatalog nicht.
            </p>
            <div>
              <button type="button" className="btn btn-primary" onClick={handleOpenPathOverview}>
                Zurück zum Lernpfad
              </button>
            </div>
          </section>
        );
      }

      const courseLessons = getAllLessonsInOrder(catalog, found.course.id);
      const currentIdx = courseLessons.findIndex(
        (entry) => entry.lesson.id === found.lesson.id,
      );
      const nextLesson =
        currentIdx >= 0 && currentIdx + 1 < courseLessons.length
          ? courseLessons[currentIdx + 1]!.lesson
          : null;
      const nextProject =
        !nextLesson && found.course.miniProjects.length > 0
          ? found.course.miniProjects[0]!
          : null;

      return (
        <LessonPage
          lesson={found.lesson}
          nextLesson={nextLesson}
          nextProject={nextProject}
          theme={store.resolvedTheme}
          onBackToPath={handleOpenPathOverview}
          onNavigateLesson={handleOpenLesson}
          onNavigateProject={handleOpenProject}
          onPathActivity={(units) => {
            void store.recordPathActivity(units);
          }}
          onOpenFlashcards={(language) => handleStartStudy(language)}
        />
      );
    }

    if (pathRoute.kind === 'project') {
      if (catalogLoading && !catalog) {
        return (
          <section className="panel">
            <p className="text-muted">Mini-Projekt wird geladen…</p>
          </section>
        );
      }

      const found = catalog ? findProjectById(catalog, pathRoute.projectId) : null;
      if (!found) {
        return (
          <section className="panel stack-md">
            <h2 className="panel-title">Mini-Projekt nicht gefunden</h2>
            <p className="text-muted">
              Das gesuchte Mini-Projekt existiert im aktuellen Lernkatalog nicht.
            </p>
            <div>
              <button type="button" className="btn btn-primary" onClick={handleOpenPathOverview}>
                Zurück zum Lernpfad
              </button>
            </div>
          </section>
        );
      }

      return (
        <div className="path-workspace-shell">
          <ProjectPage
            project={found.project}
            theme={store.resolvedTheme}
            onBackToPath={handleOpenPathOverview}
            onPathActivity={(units) => {
              void store.recordPathActivity(units);
            }}
          />
        </div>
      );
    }

    return (
      <DashboardPage
        catalog={catalog}
        loading={catalogLoading}
        error={catalogError}
        selectedCourseId={selectedCourseId}
        onSelectCourse={setSelectedCourseId}
        onOpenLesson={handleOpenLesson}
        onOpenProject={handleOpenProject}
        onOpenReview={handleOpenPathReview}
        onOpenFlashcards={(language) => handleStartStudy(language)}
        onOpenCodeTests={(language) => handleStartCodeTest(language)}
        onOpenPlayground={() => handleSelectView('playground')}
        onExportPathBackup={handleExportPathBackup}
        onImportPathBackup={handleImportPathBackup}
        onRetryLoad={() => setReloadTick((n) => n + 1)}
      />
    );
  };

  return (
    <Layout
      activeView={store.activeView}
      onSelectView={handleSelectView}
      streakStats={store.streakStats}
      dailyGoal={store.settings.dailyGoal}
      colorScheme={store.settings.colorScheme}
      onChangeColorScheme={(colorScheme) => {
        void store.updateSettings({ colorScheme });
      }}
      liveMessage={store.liveMessage}
      duePathReviewCount={pathDueReviews.length}
      activeStatusModal={statusModalMode}
      onOpenStatusModal={setStatusModalMode}
      hideMobileNav={hideMobileNav}
    >
      {store.isLoading ? (
        <section className="panel" style={{ textAlign: 'center', paddingBlock: 'var(--space-8)' }}>
          <p className="text-muted">Lernstand wird geladen…</p>
        </section>
      ) : (
        <>
          {store.activeView === 'dashboard' && (
            <DashboardView
              streakStats={store.streakStats}
              dailyGoal={store.settings.dailyGoal}
              onUpdateDailyGoal={async (dailyGoal) => {
                await store.updateSettings({ dailyGoal });
              }}
              rankByLanguage={store.rankByLanguage}
              dueCountByLanguage={store.dueCountByLanguage}
              totalChallenges={store.challenges.length}
              preferredLanguage={store.settings.preferredLanguage}
              onOpenStatusModal={setStatusModalMode}
              onStartStudy={(language) => handleStartStudy(language)}
              onStartCodeTest={(language) => handleStartCodeTest(language)}
              pathSummary={pathSummary}
              onOpenPath={handleOpenPathOverview}
              onOpenLesson={handleOpenLesson}
              onOpenPathReview={handleOpenPathReview}
              onOpenPlayground={() => handleSelectView('playground')}
            />
          )}

          {store.activeView === 'path' && renderPathView()}

          {store.activeView === 'study' && (
            <StudySessionView
              cards={store.cards}
              progressMap={store.progressMap}
              selectedLanguage={store.studyLanguage}
              selectedLevel={store.studyLevel}
              showReadAloudDefault={store.settings.showReadAloud}
              onChangeLanguage={store.setStudyLanguage}
              onChangeLevel={store.setStudyLevel}
              onRateCard={store.rateCard}
              onStartCodeTest={(language) => handleStartCodeTest(language)}
              onFocusModeChange={setStudyFocusMode}
            />
          )}

          {store.activeView === 'tests' && (
            <CodeTestView
              challenges={store.challenges}
              cards={store.cards}
              passedChallengeIds={store.passedChallengeIds}
              studioOverride={store.studioOverride}
              onClearOverride={store.clearStudioOverride}
              onRecordAttempt={store.recordTestAttempt}
              onOpenHistory={() => handleSelectView('history')}
            />
          )}

          {store.activeView === 'playground' && (
            <div className="path-workspace-shell">
              <PlaygroundPage theme={store.resolvedTheme} />
            </div>
          )}

          {store.activeView === 'library' && (
            <CardLibraryView
              cards={store.cards}
              onSaveCard={store.saveCard}
              onDeleteCard={store.deleteCard}
              onExportCardsJson={store.exportCardsJson}
              onExportBackupJson={store.exportBackupJson}
              onImportJson={store.importJsonData}
            />
          )}

          {store.activeView === 'history' && (
            <TestHistoryView
              attempts={store.testAttempts}
              challenges={store.challenges}
              onReopenInStudio={(challengeId, code) =>
                store.openChallengeInStudio(challengeId, code)
              }
            />
          )}

          <StatusModalDialog
            mode={statusModalMode}
            onChangeMode={setStatusModalMode}
            onClose={() => setStatusModalMode(null)}
            streakStats={store.streakStats}
            dailyGoal={store.settings.dailyGoal}
            onUpdateDailyGoal={async (dailyGoal) => {
              await store.updateSettings({ dailyGoal });
            }}
            dailyActivities={store.dailyActivities}
            dueCountByLanguage={store.dueCountByLanguage}
            rankByLanguage={store.rankByLanguage}
            testAttempts={store.testAttempts}
            preferredLanguage={store.settings.preferredLanguage}
            onStartStudy={(language) => handleStartStudy(language)}
            onStartCodeTest={(language) => handleStartCodeTest(language)}
            onReopenChallengeInStudio={(challengeId, code) =>
              store.openChallengeInStudio(challengeId, code)
            }
          />
        </>
      )}
    </Layout>
  );
}

export function App() {
  return (
    <ProgressProvider>
      <CodeForgeAppShell />
    </ProgressProvider>
  );
}

export default App;
