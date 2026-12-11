/**
 * Zugängliche, stufenlos verschiebbare Zweispalt-Ansicht (Editor links, Ergebnis rechts).
 *
 * Wichtige UX- und Barrierefreiheits-Details:
 * 1. **Iframe-Schutzschild beim Ziehen**: Während des aktiven Ziehens legen wir eine
 *    transparente Schutzfläche über die rechte Hälfte (Vorschau-Iframe). Ohne diesen
 *    Schild würde das Iframe Maus- und Pointer-Events verschlucken, sobald der Cursor
 *    darüber gleitet, und der Trennbalken bliebe „hängen“.
 * 2. **Feine Haarlinie mit komfortabler Greifzone**: Ein `12 px` breiter Griffbereich
 *    (`w-3`) umschließt eine feine `1 px`-Haarlinie, die beim Hover oder Ziehen dezent
 *    in der Akzentfarbe aufleuchtet.
 * 3. **Tastatursteuerung & ARIA**: Der Trennbalken besitzt `role="separator"`,
 *    `aria-valuenow`, Pfeiltasten-Steuerung (Links/Rechts, mit Shift in größeren Schritten),
 *    `Pos1`/`Ende` sowie Doppelklick (oder Enter/0) zum Zurücksetzen auf 50/50.
 * 4. **Responsives Layout**: Auf schmalen Bildschirmen (< `md`) stapeln sich Editor und
 *    Vorschau automatisch sauber untereinander über die volle Breite.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react';

export interface SplitPaneProps {
  /** Linker Bereich (typischerweise der Code-Editor). */
  left: ReactNode;
  /** Rechter Bereich (typischerweise die Live-Vorschau oder Konsolenausgabe). */
  right: ReactNode;
  /** Anfängliche Breite des linken Bereichs in Prozent (Standard: 50). */
  initialLeftPercent?: number;
  /** Minimale Breite des linken Bereichs in Prozent (Standard: 25). */
  minLeftPercent?: number;
  /** Maximale Breite des linken Bereichs in Prozent (Standard: 75). */
  maxLeftPercent?: number;
  /** Beschreibung des Trennbalkens für Screenreader. */
  ariaLabel?: string;
  /** Optionale zusätzliche CSS-Klassen für den äußeren Container. */
  className?: string;
}

function clampPercent(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function SplitPane({
  left,
  right,
  initialLeftPercent = 50,
  minLeftPercent = 25,
  maxLeftPercent = 75,
  ariaLabel = 'Größe zwischen Editor und Vorschau anpassen',
  className = '',
}: SplitPaneProps) {
  const safeMin = clampPercent(minLeftPercent, 10, 90);
  const safeMax = clampPercent(maxLeftPercent, safeMin, 90);

  const [leftPercent, setLeftPercent] = useState<number>(() =>
    clampPercent(initialLeftPercent, safeMin, safeMax),
  );
  const [isDragging, setIsDragging] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);

  const resetToCenter = useCallback(() => {
    setLeftPercent(clampPercent(50, safeMin, safeMax));
  }, [safeMin, safeMax]);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      // Nur primäre Maustaste / Touch-Kontakt startet das Ziehen.
      if (event.button !== 0) {
        return;
      }
      event.preventDefault();
      setIsDragging(true);
    },
    [],
  );

  // Globale Pointer-Listener während des Ziehens sorgen dafür, dass der Griff auch
  // außerhalb des schmalen Balkens flüssig folgt und beim Loslassen sauber endet.
  useEffect(() => {
    if (!isDragging) {
      return;
    }

    const previousCursor = document.body.style.cursor;
    const previousUserSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    function handlePointerMove(event: PointerEvent) {
      const container = containerRef.current;
      if (!container) {
        return;
      }

      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) {
        return;
      }

      const rawPercent = ((event.clientX - rect.left) / rect.width) * 100;
      setLeftPercent(clampPercent(rawPercent, safeMin, safeMax));
    }

    function stopDragging() {
      setIsDragging(false);
    }

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopDragging);
    window.addEventListener('pointercancel', stopDragging);

    return () => {
      document.body.style.cursor = previousCursor;
      document.body.style.userSelect = previousUserSelect;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopDragging);
      window.removeEventListener('pointercancel', stopDragging);
    };
  }, [isDragging, safeMin, safeMax]);

  const handleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      const step = event.shiftKey ? 5 : 2;

      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          setLeftPercent((current) => clampPercent(current - step, safeMin, safeMax));
          break;
        case 'ArrowRight':
          event.preventDefault();
          setLeftPercent((current) => clampPercent(current + step, safeMin, safeMax));
          break;
        case 'Home':
          event.preventDefault();
          setLeftPercent(safeMin);
          break;
        case 'End':
          event.preventDefault();
          setLeftPercent(safeMax);
          break;
        case 'Enter':
        case '0':
          event.preventDefault();
          resetToCenter();
          break;
        default:
          break;
      }
    },
    [safeMin, safeMax, resetToCenter],
  );

  const roundedPercent = Math.round(leftPercent);

  // CSS-Variable `--split-left` wirkt erst ab `md:` (Desktop-Zweispalt-Ansicht),
  // sodass beide Bereiche auf kleinen Bildschirmen automatisch 100 % breit stapeln.
  const containerStyle = {
    '--split-left': `${leftPercent}%`,
  } as CSSProperties;

  return (
    <div
      ref={containerRef}
      style={containerStyle}
      className={`flex h-full min-h-0 w-full flex-col overflow-hidden md:flex-row ${className}`}
    >
      {/* Linker Bereich (Editor) */}
      <div className="relative flex min-h-[320px] w-full flex-col overflow-hidden md:min-h-0 md:w-[var(--split-left)] md:shrink-0">
        {left}
        {/* Verhindert versehentliche Textauswahl im Editor während des Ziehens */}
        {isDragging && (
          <div
            className="absolute inset-0 z-20 cursor-col-resize"
            aria-hidden="true"
          />
        )}
      </div>

      {/* Ziehbarer & tastaturbedienbarer Trennbalken als ruhige Apple-Haarlinie */}
      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label={ariaLabel}
        aria-valuemin={Math.round(safeMin)}
        aria-valuemax={Math.round(safeMax)}
        aria-valuenow={roundedPercent}
        aria-valuetext={`${roundedPercent} Prozent links, ${100 - roundedPercent} Prozent rechts`}
        title="Ziehen zum Anpassen · Doppelklick für 50/50"
        onPointerDown={handlePointerDown}
        onDoubleClick={resetToCenter}
        onKeyDown={handleKeyDown}
        className="group relative hidden w-3 shrink-0 cursor-col-resize select-none items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-[-2px] md:flex"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        <span
          className="h-full w-px transition-[background-color] duration-150 bg-[var(--border-subtle)] group-hover:bg-[var(--accent-primary)] group-focus-visible:bg-[var(--accent-primary)]"
          style={
            isDragging
              ? {
                  backgroundColor: 'var(--accent-primary)',
                  transitionTimingFunction: 'var(--ease-apple)',
                }
              : {
                  transitionTimingFunction: 'var(--ease-apple)',
                }
          }
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute h-8 w-1 rounded-full transition-[background-color,opacity,transform] duration-150 bg-[var(--border-default)] opacity-70 group-hover:bg-[var(--accent-primary)] group-hover:opacity-100 group-focus-visible:bg-[var(--accent-primary)] group-focus-visible:opacity-100"
          style={
            isDragging
              ? {
                  backgroundColor: 'var(--accent-primary)',
                  opacity: 1,
                  transitionTimingFunction: 'var(--ease-apple)',
                }
              : {
                  transitionTimingFunction: 'var(--ease-apple)',
                }
          }
          aria-hidden="true"
        />
      </div>

      {/* Horizontaler Trennstrich für die mobile Stapel-Ansicht */}
      <div
        className="h-px w-full shrink-0 md:hidden"
        style={{ backgroundColor: 'var(--border-subtle)' }}
        aria-hidden="true"
      />

      {/* Rechter Bereich (Live-Vorschau / Ergebnis) */}
      <div className="relative flex min-h-[320px] min-w-0 flex-1 flex-col overflow-hidden md:min-h-0">
        {right}
        {/*
          Transparenter Schutzschild über dem Vorschau-Iframe während des Ziehens:
          Ein Iframe ist ein eigenes Browser-Fenster und würde sonst `pointermove`/`pointerup`
          abfangen, sobald der Mauszeiger hineinläuft.
        */}
        {isDragging && (
          <div
            className="absolute inset-0 z-20 cursor-col-resize"
            aria-hidden="true"
            data-testid="split-pane-drag-shield"
          />
        )}
      </div>
    </div>
  );
}

export default SplitPane;
