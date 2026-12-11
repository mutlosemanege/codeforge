/**
 * Obere App-Leiste von CodePfad im ruhigen macOS-Arbeitsbereich-Stil.
 *
 * Enthält:
 * - Schlichte Arbeitsbereich-Kennung (`CodePfad`)
 * - Ruhige macOS Segmented Navigation (`Lernpfad` | `Wiederholen` | `Playground`)
 * - Kompakte Mono-Kennzahlen (`XP` · `Serie`) mit `tabular-nums`
 * - Lokales Backup-Menü (`Export` JSON, `Import` JSON, `Zurücksetzen` mit Bestätigung)
 * - Segmented Control (`Hell` | `Dunkel`), synchronisiert mit `<html>` und `localStorage`.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import {
  Code2,
  Download,
  Flame,
  HardDrive,
  Map,
  Moon,
  RotateCcw,
  Sun,
  Terminal,
  Trash2,
  Upload,
} from 'lucide-react';

/** Konkret angewandtes Farbschema der Oberfläche. */
export type ResolvedTheme = 'light' | 'dark';

/** Hauptbereiche in der oberen Navigationsleiste. */
export type AppNavTab = 'path' | 'review' | 'playground';

/** Schlüssel für den schnellen UI-Cache im `localStorage`. */
export const THEME_STORAGE_KEY = 'codepfad-theme';

export interface HeaderProps {
  /** Optionaler veralteter Untertitel-Prop (aus Kompatibilitätsgründen erhalten). */
  subtitle?: string;
  /** Optionale Kontext-Angabe rechts neben `CodePfad` (z. B. wenn keine Top-Nav aktiv ist). */
  phaseBadge?: string;
  /** Aktiver Hauptbereich für die obere Segmented Navigation. */
  activeTab?: AppNavTab;
  /** Navigation zwischen `Lernpfad`, `Wiederholen` und `Playground`. */
  onNavigate?: (tab: AppNavTab) => void;
  /** Anzahl fälliger SM-2-Wiederholungen (erscheint als ruhiger Mono-Zähler am Tab). */
  dueReviewCount?: number;
  /** Gesamt gesammelte XP (wird rechts kompakt im Mono-Stil angezeigt). */
  xp?: number;
  /** Aktuelle Lernserie in Tagen. */
  streakDays?: number;
  /** Startet den JSON-Download des aktuellen Lernfortschritts. */
  onExportBackup?: () => void;
  /** Importiert eine ausgewählte JSON-Backup-Datei. */
  onImportBackup?: (jsonText: string) => Promise<void>;
  /** Setzt nach Bestätigung den gesamten lokalen Lernfortschritt zurück. */
  onResetProgress?: () => Promise<void>;
  /** Optionaler zusätzlicher Slot für weitere Kennzahlen. */
  statsSlot?: ReactNode;
  /** Optionales kontrolliertes Theme (z. B. synchronisiert mit IndexedDB-Profil). */
  theme?: ResolvedTheme;
  /** Optionaler Callback beim Umschalten zwischen Hell- und Dunkelmodus. */
  onThemeChange?: (nextTheme: ResolvedTheme) => void;
  /** Optionale zusätzliche CSS-Klassen für das `<header>`-Element. */
  className?: string;
}

/**
 * Liest die gespeicherte Theme-Einstellung aus `localStorage` oder nutzt alternativ
 * die Betriebssystem-Einstellung (`prefers-color-scheme: dark`).
 */
export function getInitialTheme(): ResolvedTheme {
  if (typeof window === 'undefined') {
    return 'light';
  }

  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch {
    // Zugriff auf localStorage kann im privaten Modus blockiert sein – sicher ignorieren.
  }

  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }

  return 'light';
}

/**
 * Wendet das gewünschte Theme direkt auf `<html>` an und aktualisiert den lokalen Cache.
 * Wir pflegen sowohl die Klasse `.dark` als auch `data-theme`, damit Tailwind-v4-Klassen
 * (`dark:...`) und unsere CSS-Variablen in `src/index.css` immer synchron bleiben.
 */
export function applyThemeToDocument(theme: ResolvedTheme): void {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.dataset.theme = theme;
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Falls localStorage nicht schreibbar ist, bleibt das Theme trotzdem aktiv.
    }
  }
}

export function Header({
  phaseBadge,
  activeTab,
  onNavigate,
  dueReviewCount = 0,
  xp,
  streakDays,
  onExportBackup,
  onImportBackup,
  onResetProgress,
  statsSlot,
  theme: controlledTheme,
  onThemeChange,
  className = '',
}: HeaderProps) {
  const [internalTheme, setInternalTheme] = useState<ResolvedTheme>(getInitialTheme);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  const backupContainerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeTheme = controlledTheme ?? internalTheme;

  // Synchronisiert das gewählte Theme mit dem `<html>`-Element und dem `localStorage`-Cache.
  useEffect(() => {
    applyThemeToDocument(activeTheme);
  }, [activeTheme]);

  // Schließt das Backup-Popover bei Klick außerhalb oder Escape-Taste.
  useEffect(() => {
    if (!isBackupOpen) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node | null;
      if (
        backupContainerRef.current &&
        target &&
        !backupContainerRef.current.contains(target)
      ) {
        setIsBackupOpen(false);
        setIsConfirmingReset(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsBackupOpen(false);
        setIsConfirmingReset(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isBackupOpen]);

  const handleSelectTheme = useCallback(
    (nextTheme: ResolvedTheme) => {
      if (nextTheme === activeTheme) {
        return;
      }
      if (controlledTheme === undefined) {
        setInternalTheme(nextTheme);
      }
      onThemeChange?.(nextTheme);
    },
    [activeTheme, controlledTheme, onThemeChange],
  );

  const handleExportClick = useCallback(() => {
    if (!onExportBackup) {
      return;
    }
    onExportBackup();
    setBackupMessage({
      tone: 'success',
      text: 'Backup als JSON heruntergeladen.',
    });
  }, [onExportBackup]);

  const handleFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file || !onImportBackup) {
        return;
      }
      try {
        const text = await file.text();
        await onImportBackup(text);
        setBackupMessage({
          tone: 'success',
          text: 'Lernfortschritt erfolgreich importiert.',
        });
      } catch (error) {
        setBackupMessage({
          tone: 'error',
          text:
            error instanceof Error
              ? error.message
              : 'Die Datei konnte nicht importiert werden.',
        });
      }
    },
    [onImportBackup],
  );

  const handleConfirmReset = useCallback(async () => {
    if (!onResetProgress) {
      return;
    }
    try {
      await onResetProgress();
      setIsConfirmingReset(false);
      setBackupMessage({
        tone: 'success',
        text: 'Fortschritt wurde zurückgesetzt.',
      });
    } catch (error) {
      setBackupMessage({
        tone: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Fortschritt konnte nicht zurückgesetzt werden.',
      });
    }
  }, [onResetProgress]);

  const hasBackupControls = Boolean(onExportBackup || onImportBackup || onResetProgress);
  const showBuiltInStats = xp !== undefined || streakDays !== undefined;

  const navItems: readonly {
    id: AppNavTab;
    label: string;
    icon: typeof Map;
    badgeCount?: number;
  }[] = [
    { id: 'path', label: 'Lernpfad', icon: Map },
    {
      id: 'review',
      label: 'Wiederholen',
      icon: RotateCcw,
      badgeCount: dueReviewCount > 0 ? dueReviewCount : undefined,
    },
    { id: 'playground', label: 'Playground', icon: Code2 },
  ];

  return (
    <header
      className={`flex h-14 shrink-0 items-center justify-between gap-4 border-b px-4 ${className}`}
      style={{
        backgroundColor: 'var(--bg-deepest)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Linke Seite: Schlichte Arbeitsbereich-Kennung im Apple-Stil */}
      <div className="flex min-w-0 items-center gap-2">
        {onNavigate ? (
          <button
            type="button"
            onClick={() => onNavigate('path')}
            className="inline-flex min-w-0 items-center gap-2 rounded-[8px] px-1 py-1 text-left transition-[opacity] duration-150 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              color: 'var(--text-primary)',
              transitionTimingFunction: 'var(--ease-apple)',
            }}
            title="Zum Lernpfad"
          >
            <Terminal
              className="h-4 w-4 shrink-0"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span className="truncate text-[15px] font-semibold">CodePfad</span>
          </button>
        ) : (
          <div className="flex min-w-0 items-center gap-2">
            <Terminal
              className="h-4 w-4 shrink-0"
              strokeWidth={1.5}
              style={{ color: 'var(--text-primary)' }}
              aria-hidden="true"
            />
            <h1
              className="truncate text-[15px] font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              CodePfad
            </h1>
          </div>
        )}

        {phaseBadge && (
          <>
            <span
              className="hidden select-none text-sm xl:inline"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            >
              /
            </span>
            <span
              className="hidden truncate text-sm font-normal xl:inline"
              style={{ color: 'var(--text-secondary)' }}
            >
              {phaseBadge}
            </span>
          </>
        )}
      </div>

      {/* Mitte: Ruhige macOS Segmented Top-Navigation */}
      {onNavigate && (
        <nav
          aria-label="Hauptnavigation"
          className="inline-flex h-8 shrink-0 items-center rounded-[10px] border p-1"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isSelected ? 'page' : undefined}
                className="inline-flex h-6 items-center gap-1 rounded-[6px] px-2 text-xs font-medium transition-[color,background-color,box-shadow,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1"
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
                <span className="hidden sm:inline">{item.label}</span>
                {item.badgeCount !== undefined && (
                  <span
                    className="font-mono text-xs font-semibold tabular-nums"
                    style={{ color: 'var(--warning)' }}
                    title={`${item.badgeCount} fällige Wiederholungen`}
                  >
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Rechte Seite: Ruhige Mono-Statistiken, Backup-Popover und Hell/Dunkel-Schalter */}
      <div className="flex shrink-0 items-center gap-3">
        {showBuiltInStats && (
          <div
            className="hidden items-center gap-2 font-mono text-xs tabular-nums md:flex"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Lernfortschritt"
          >
            {xp !== undefined && <span>{xp} XP</span>}
            {xp !== undefined && streakDays !== undefined && (
              <span style={{ color: 'var(--text-muted)' }} aria-hidden="true">
                ·
              </span>
            )}
            {streakDays !== undefined && (
              <span className="inline-flex items-center gap-1">
                <Flame
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.5}
                  style={{
                    color: streakDays > 0 ? 'var(--warning)' : 'var(--text-muted)',
                  }}
                  aria-hidden="true"
                />
                <span>
                  {streakDays} {streakDays === 1 ? 'Tag' : 'Tage'}
                </span>
              </span>
            )}
          </div>
        )}

        {statsSlot && (
          <div className="flex items-center gap-2" data-slot="header-stats">
            {statsSlot}
          </div>
        )}

        {/* Lokales JSON-Backup-Popover (Export / Import / Zurücksetzen) */}
        {hasBackupControls && (
          <div ref={backupContainerRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setIsBackupOpen((open) => !open);
                setIsConfirmingReset(false);
                setBackupMessage(null);
              }}
              aria-expanded={isBackupOpen}
              aria-haspopup="dialog"
              title="Lernfortschritt sichern oder importieren"
              className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-2 text-xs font-medium transition-[color,background-color,border-color,opacity] duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-1"
              style={{
                backgroundColor: isBackupOpen ? 'var(--bg-raised)' : 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
                transitionTimingFunction: 'var(--ease-apple)',
              }}
            >
              <HardDrive className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden lg:inline">Backup</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(event) => {
                void handleFileChange(event);
              }}
              className="sr-only"
              aria-label="Backup-JSON-Datei auswählen"
            />

            {isBackupOpen && (
              <div
                role="dialog"
                aria-label="Lokales Backup"
                className="absolute right-0 top-10 z-40 w-72 rounded-[12px] border p-3"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-default)',
                  boxShadow: 'var(--shadow-sheet)',
                }}
              >
                <div className="mb-2 px-1">
                  <p
                    className="m-0 text-xs font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Lokaler Fortschritt
                  </p>
                  <p
                    className="m-0 mt-1 text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Alle Daten bleiben lokal im Browser. Exportiere jederzeit eine JSON-Sicherung.
                  </p>
                </div>

                <div className="flex flex-col gap-1">
                  {onExportBackup && (
                    <button
                      type="button"
                      onClick={handleExportClick}
                      className="flex h-8 w-full items-center gap-2 rounded-[8px] px-2 text-left text-xs font-medium transition-[background-color] duration-150 hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-1"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Download
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.5}
                        style={{ color: 'var(--text-secondary)' }}
                        aria-hidden="true"
                      />
                      <span>Export (JSON herunterladen)</span>
                    </button>
                  )}

                  {onImportBackup && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-8 w-full items-center gap-2 rounded-[8px] px-2 text-left text-xs font-medium transition-[background-color] duration-150 hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-1"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Upload
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.5}
                        style={{ color: 'var(--text-secondary)' }}
                        aria-hidden="true"
                      />
                      <span>Import (JSON laden)</span>
                    </button>
                  )}

                  {onResetProgress && (
                    <div
                      className="mt-2 border-t pt-2"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      {!isConfirmingReset ? (
                        <button
                          type="button"
                          onClick={() => {
                            setIsConfirmingReset(true);
                            setBackupMessage(null);
                          }}
                          className="flex h-8 w-full items-center gap-2 rounded-[8px] px-2 text-left text-xs font-medium transition-[background-color] duration-150 hover:bg-[var(--danger-soft)] focus-visible:outline-2 focus-visible:outline-offset-1"
                          style={{ color: 'var(--danger)' }}
                        >
                          <Trash2 className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                          <span>Fortschritt zurücksetzen</span>
                        </button>
                      ) : (
                        <div
                          className="flex flex-col gap-2 rounded-[8px] border p-2"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          <p
                            className="m-0 text-xs font-medium"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            Gesamten lokalen Fortschritt löschen?
                          </p>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setIsConfirmingReset(false)}
                              className="h-8 rounded-[8px] border px-2 text-xs font-medium"
                              style={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              Abbrechen
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void handleConfirmReset();
                              }}
                              className="h-8 rounded-[8px] px-2 text-xs font-medium"
                              style={{
                                backgroundColor: 'var(--danger)',
                                color: '#ffffff',
                              }}
                            >
                              Zurücksetzen
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {backupMessage && (
                  <p
                    role="status"
                    className="m-0 mt-2 rounded-[8px] px-2 py-2 text-xs font-medium"
                    style={{
                      backgroundColor:
                        backupMessage.tone === 'success'
                          ? 'var(--success-soft)'
                          : 'var(--danger-soft)',
                      color:
                        backupMessage.tone === 'success'
                          ? 'var(--success)'
                          : 'var(--danger)',
                    }}
                  >
                    {backupMessage.text}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* macOS Segmented Control (Hell | Dunkel) */}
        <div
          role="group"
          aria-label="Farbschema wählen"
          className="inline-flex h-8 items-center rounded-[10px] border p-1"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => handleSelectTheme('light')}
            aria-pressed={activeTheme === 'light'}
            title="Hellmodus aktivieren"
            className="inline-flex h-6 items-center gap-1 rounded-[6px] px-2 text-xs font-medium transition-[color,background-color,box-shadow,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1"
            style={
              activeTheme === 'light'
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
            <Sun className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="hidden md:inline">Hell</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectTheme('dark')}
            aria-pressed={activeTheme === 'dark'}
            title="Dunkelmodus aktivieren"
            className="inline-flex h-6 items-center gap-1 rounded-[6px] px-2 text-xs font-medium transition-[color,background-color,box-shadow,opacity] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1"
            style={
              activeTheme === 'dark'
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
            <Moon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="hidden md:inline">Dunkel</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default Header;
