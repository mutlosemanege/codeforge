import type { ReactNode } from 'react';
import {
  Brain,
  Code2,
  Flame,
  History,
  LayoutDashboard,
  Library,
  Monitor,
  Moon,
  Sun,
  Target,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import type { StatusModalMode } from './StatusModalDialog';
import type { AppView } from '../hooks/useAppStore';
import type { StreakStats } from '../domain/streakEngine';
import type { ColorSchemePreference } from '../types/domain';

interface LayoutProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  streakStats: StreakStats;
  dailyGoal: number;
  colorScheme: ColorSchemePreference;
  onChangeColorScheme: (scheme: ColorSchemePreference) => void;
  liveMessage: string;
  /** Aktuell geöffnetes Status-Dialogfenster (Streak oder Heute), falls vorhanden. */
  activeStatusModal?: StatusModalMode | null;
  /** Öffnet das Status-Dialogfenster („Fenster im Fenster“) für Streak oder Heute. */
  onOpenStatusModal?: (mode: StatusModalMode) => void;
  /** Blendet die mobile Bottom-Navigation aus (z. B. im Lern-Fokusmodus). */
  hideMobileNav?: boolean;
  children: ReactNode;
}

interface NavItem {
  id: AppView;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Start', icon: LayoutDashboard },
  { id: 'study', label: 'Lernen', shortLabel: 'Lernen', icon: Brain },
  { id: 'tests', label: 'Code-Tests', shortLabel: 'Tests', icon: Code2 },
  { id: 'library', label: 'Bibliothek', shortLabel: 'Karten', icon: Library },
  { id: 'history', label: 'Historie', shortLabel: 'Historie', icon: History },
];

const THEME_OPTIONS: readonly {
  id: ColorSchemePreference;
  label: string;
  icon: typeof Monitor;
}[] = [
  { id: 'system', label: 'System', icon: Monitor },
  { id: 'light', label: 'Hell', icon: Sun },
  { id: 'dark', label: 'Dunkel', icon: Moon },
];

export function Layout({
  activeView,
  onSelectView,
  streakStats,
  dailyGoal,
  colorScheme,
  onChangeColorScheme,
  liveMessage,
  activeStatusModal = null,
  onOpenStatusModal,
  hideMobileNav = false,
  children,
}: LayoutProps) {
  const todayUnits = streakStats.todayReviewed + streakStats.todayTests;

  return (
    <div className={`app-shell${hideMobileNav ? ' mobile-focus-active' : ''}`}>
      <a className="skip-link" href="#main-content">
        Direkt zum Inhalt
      </a>

      <aside className="app-sidebar" aria-label="Seitenleiste">
        <div className="brand-lockup">
          <BrandMark size={32} />
          <div>
            <div className="brand-title">CodeForge</div>
            <div className="brand-subtitle">Karteikarten &amp; Code-Tests</div>
          </div>
        </div>

        <nav aria-label="Hauptnavigation">
          <ul className="sidebar-nav-list">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className="nav-btn"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectView(item.id)}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <div className="app-main-column">
        <header className="app-header">
          <div className="header-brand-mobile">
            <BrandMark size={28} />
            <span>CodeForge</span>
          </div>

          <div className="header-metrics">
            <button
              type="button"
              className="status-pill status-pill-btn status-pill-streak"
              aria-haspopup="dialog"
              aria-expanded={activeStatusModal === 'streak'}
              aria-label={`Lernserie öffnen: ${streakStats.currentStreak} ${streakStats.currentStreak === 1 ? 'Tag' : 'Tage'} Streak`}
              title="Lernserie & 12-Wochen-Kalender öffnen"
              onClick={() => onOpenStatusModal?.('streak')}
            >
              <Flame size={16} aria-hidden="true" />
              <span>
                {streakStats.currentStreak}{' '}
                {streakStats.currentStreak === 1 ? 'Tag' : 'Tage'}
              </span>
            </button>

            <button
              type="button"
              className={`status-pill status-pill-btn${streakStats.isGoalMetToday ? ' status-pill-goal-met' : ''}`}
              aria-haspopup="dialog"
              aria-expanded={activeStatusModal === 'today'}
              aria-label={`Heutigen Fortschritt öffnen: ${todayUnits} von ${dailyGoal} Einheiten`}
              title="Heutige Übersicht & Tagesziel öffnen"
              onClick={() => onOpenStatusModal?.('today')}
            >
              <Target size={16} aria-hidden="true" />
              <span>
                Heute: {todayUnits}/{dailyGoal}
              </span>
            </button>

            <div className="theme-switcher" role="group" aria-label="Farbschema wählen">
              {THEME_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = colorScheme === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className="theme-btn"
                    aria-pressed={active}
                    aria-label={`Farbschema: ${option.label}`}
                    title={`Farbschema: ${option.label}`}
                    onClick={() => onChangeColorScheme(option.id)}
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span className="theme-btn-label">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {liveMessage}
        </div>

        <main id="main-content" className="app-main" tabIndex={-1}>
          {children}
        </main>
      </div>

      <nav
        className="mobile-bottom-nav mobile-nav"
        aria-label="Mobile Navigation"
        aria-hidden={hideMobileNav ? true : undefined}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className="mobile-nav-btn"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectView(item.id)}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
