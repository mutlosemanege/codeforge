import { useState } from 'react';
import { CardLibraryView } from './components/CardLibraryView';
import { CodeTestView } from './components/CodeTestView';
import { DashboardView } from './components/DashboardView';
import { Layout } from './components/Layout';
import { StatusModalDialog, type StatusModalMode } from './components/StatusModalDialog';
import { StudySessionView } from './components/StudySessionView';
import { TestHistoryView } from './components/TestHistoryView';
import { useAppStore } from './hooks/useAppStore';

export function App() {
  const store = useAppStore();
  const [studyFocusMode, setStudyFocusMode] = useState(false);
  const [statusModalMode, setStatusModalMode] = useState<StatusModalMode | null>(null);

  return (
    <Layout
      activeView={store.activeView}
      onSelectView={store.setActiveView}
      streakStats={store.streakStats}
      dailyGoal={store.settings.dailyGoal}
      colorScheme={store.settings.colorScheme}
      onChangeColorScheme={(colorScheme) => {
        void store.updateSettings({ colorScheme });
      }}
      liveMessage={store.liveMessage}
      activeStatusModal={statusModalMode}
      onOpenStatusModal={setStatusModalMode}
      hideMobileNav={store.activeView === 'study' && studyFocusMode}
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
              onStartStudy={(language) => store.startStudyForLanguage(language, 'all')}
              onStartCodeTest={(language) =>
                store.startRecommendedTestForLanguage(language, 'all')
              }
            />
          )}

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
              onStartCodeTest={store.startRecommendedTestForLanguage}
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
            />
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
            onStartStudy={(language) => store.startStudyForLanguage(language, 'all')}
            onStartCodeTest={(language) =>
              store.startRecommendedTestForLanguage(language, 'all')
            }
            onReopenChallengeInStudio={(challengeId, code) =>
              store.openChallengeInStudio(challengeId, code)
            }
          />
        </>
      )}
    </Layout>
  );
}

export default App;
