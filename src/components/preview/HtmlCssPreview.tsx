/**
 * Live-Vorschau-Komponente für HTML- und CSS-Code in einer isolierten Browser-Sandbox.
 *
 * Wichtige Architektur- und Sicherheitsentscheidungen:
 * - **Striktes Iframe-Sandboxing**: Das `<iframe sandbox="allow-scripts">` erhält
 *   BEWUSST KEIN `allow-same-origin`. Dadurch bekommt der Schüler-Code eine anonyme
 *   Herkunft (`null`) und kann niemals auf die Haupt-App, `localStorage`, IndexedDB
 *   oder andere Tabs zugreifen – selbst wenn JavaScript im HTML ausgeführt wird.
 * - **Proportionale Viewport-Skalierung**: Feste Zielbreiten (`Desktop 1280 px`,
 *   `Tablet 768 px`, `Mobil 375 px`) behalten ihre echte logische Breite und werden per
 *   `transform: scale(...)` sauber in den verfügbaren Bereich eingepasst (statt mit
 *   `max-width: 100%` abgeschnitten zu werden).
 * - **Schleifenfreies Messen**: Ein `ResizeObserver` beobachtet ausschließlich den
 *   äußeren, nicht-scrollenden Bühnen-Container (`overflow-hidden`), sodass Scrollbars
 *   im inneren Container niemals eine Resize-Endlosschleife auslösen können.
 * - **Debouncing (Standard: 300 ms)** und **Stale-Message-Schutz** per `runId`.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Info,
  Maximize2,
  Minus,
  Monitor,
  Plus,
  RotateCw,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
} from 'lucide-react';
import type { ConsoleEntry } from '@/types/runner';
import {
  buildHtmlCssSrcDoc,
  createRunId,
  parseSandboxMessageEvent,
  sandboxMessageToConsoleEntry,
} from '@/runners/htmlCss/htmlCssRunner';
import {
  VIEWPORT_PRESETS,
  ZOOM_STEPS,
  computePreviewMetrics,
  formatZoomPercent,
  getViewportPreset,
  stepZoomIn,
  stepZoomOut,
  type PreviewViewport,
  type ZoomMode,
} from './previewScaling';

export { ZOOM_STEPS, type PreviewViewport, type ZoomMode };

/** Obergrenze für Konsoleneinträge, damit z. B. Endlosschleifen die Oberfläche nicht einfrieren. */
const MAX_CONSOLE_ENTRIES = 200;

/**
 * Innenabstand (`p-4` = 16 px pro Seite -> 32 px gesamt), der bei gerahmten Viewports
 * von der gemessenen Bühnengröße abgezogen wird, damit Auto-Skalierung exakt ohne
 * überflüssige Scrollbars passt.
 */
const FRAMED_STAGE_PADDING_PX = 32;

const MIN_ZOOM_STEP = ZOOM_STEPS[0];
const MAX_ZOOM_STEP = ZOOM_STEPS[ZOOM_STEPS.length - 1];
const ZOOM_BOUND_EPSILON = 0.001;

export interface HtmlCssPreviewProps {
  /** HTML-Quelltext aus dem Editor. */
  html: string;
  /** CSS-Quelltext aus dem Editor. */
  css: string;
  /** Verzögerung in Millisekunden vor dem Neu-Rendern nach Änderungen (Standard: 300). */
  debounceMs?: number;
  /** Zugänglicher Titel des Vorschau-Iframes (wird u. a. von Screenreadern vorgelesen). */
  title?: string;
  /** Optionale zusätzliche CSS-Klassen für den äußeren Container. */
  className?: string;
  /** Optionales Zusatzskript, das am Ende des Vorschau-Bodys eingebettet wird. */
  extraScript?: string;
  /** Optionaler Callback, um Konsolen- und Fehlerausgaben nach außen zu melden. */
  onConsoleEntriesChange?: (entries: ConsoleEntry[]) => void;
}

interface PreviewSnapshot {
  runId: string;
  srcDoc: string;
}

interface StageSize {
  width: number;
  height: number;
}

function getViewportIcon(id: PreviewViewport) {
  switch (id) {
    case 'responsive':
      return Maximize2;
    case 'desktop':
      return Monitor;
    case 'tablet':
      return Tablet;
    case 'mobile':
      return Smartphone;
  }
}

export function HtmlCssPreview({
  html,
  css,
  debounceMs = 300,
  title = 'HTML/CSS Live-Vorschau',
  className = '',
  extraScript,
  onConsoleEntriesChange,
}: HtmlCssPreviewProps) {
  const [viewport, setViewport] = useState<PreviewViewport>('responsive');
  const [zoomMode, setZoomMode] = useState<ZoomMode>('auto');
  const [stageSize, setStageSize] = useState<StageSize>({ width: 0, height: 0 });
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([]);
  const [isConsoleOpen, setIsConsoleOpen] = useState(false);

  // Initialer Snapshot wird direkt synchron gebaut, damit beim ersten Laden keine Verzögerung entsteht.
  const [snapshot, setSnapshot] = useState<PreviewSnapshot>(() => {
    const initialRunId = createRunId();
    return {
      runId: initialRunId,
      srcDoc: buildHtmlCssSrcDoc({
        html,
        css,
        runId: initialRunId,
        extraScript,
      }),
    };
  });

  const stageMeasureRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const activeRunIdRef = useRef<string>(snapshot.runId);
  const debounceTimerRef = useRef<number | null>(null);
  const isFirstRenderRef = useRef(true);
  const onConsoleEntriesChangeRef = useRef(onConsoleEntriesChange);

  onConsoleEntriesChangeRef.current = onConsoleEntriesChange;

  useEffect(() => {
    onConsoleEntriesChangeRef.current?.(consoleEntries);
  }, [consoleEntries]);

  // Misst kontinuierlich die verfügbare Bühnenfläche (z. B. beim Fenster-Resize oder SplitPane-Ziehen).
  // Da `stageMeasureRef` `overflow-hidden` besitzt, lösen Scrollbars im inneren Layer nie eine Schleife aus.
  useEffect(() => {
    const element = stageMeasureRef.current;
    if (!element) {
      return;
    }

    const updateSize = (nextWidth: number, nextHeight: number) => {
      const roundedWidth = Math.max(0, Math.floor(nextWidth));
      const roundedHeight = Math.max(0, Math.floor(nextHeight));
      setStageSize((prev) =>
        prev.width === roundedWidth && prev.height === roundedHeight
          ? prev
          : { width: roundedWidth, height: roundedHeight },
      );
    };

    updateSize(element.clientWidth, element.clientHeight);

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) {
          return;
        }
        updateSize(entry.contentRect.width, entry.contentRect.height);
      });
      observer.observe(element);
      return () => observer.disconnect();
    }

    const handleWindowResize = () => {
      updateSize(element.clientWidth, element.clientHeight);
    };
    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, []);

  const commitPreviewUpdate = useCallback(
    (nextHtml: string, nextCss: string, nextExtraScript?: string) => {
      const nextRunId = createRunId();
      activeRunIdRef.current = nextRunId;
      setIsReady(false);
      setIsUpdating(false);
      setConsoleEntries([]);
      setSnapshot({
        runId: nextRunId,
        srcDoc: buildHtmlCssSrcDoc({
          html: nextHtml,
          css: nextCss,
          runId: nextRunId,
          extraScript: nextExtraScript,
        }),
      });
    },
    [],
  );

  // Code-Änderungen mit Debounce übernehmen, um flüssiges Tippen ohne Flackern zu ermöglichen.
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    setIsUpdating(true);

    const timerId = window.setTimeout(() => {
      debounceTimerRef.current = null;
      commitPreviewUpdate(html, css, extraScript);
    }, Math.max(0, debounceMs));

    debounceTimerRef.current = timerId;

    return () => {
      window.clearTimeout(timerId);
      if (debounceTimerRef.current === timerId) {
        debounceTimerRef.current = null;
      }
    };
  }, [html, css, extraScript, debounceMs, commitPreviewUpdate]);

  // Lauscht auf streng validierte Nachrichten aus der isolierten Vorschau-Sandbox.
  useEffect(() => {
    function handleWindowMessage(event: MessageEvent) {
      const parsed = parseSandboxMessageEvent(
        event,
        activeRunIdRef.current,
        iframeRef.current?.contentWindow ?? null,
      );

      if (!parsed) {
        return;
      }

      if (parsed.type === 'ready') {
        setIsReady(true);
        return;
      }

      const entry = sandboxMessageToConsoleEntry(parsed);
      if (!entry) {
        return;
      }

      setConsoleEntries((prev) => {
        const next = [...prev, entry];
        return next.length > MAX_CONSOLE_ENTRIES
          ? next.slice(next.length - MAX_CONSOLE_ENTRIES)
          : next;
      });

      // Bei Laufzeitfehlern öffnen wir die Konsole automatisch, damit Lernende sie sofort sehen.
      if (entry.level === 'error') {
        setIsConsoleOpen(true);
      }
    }

    window.addEventListener('message', handleWindowMessage);
    return () => {
      window.removeEventListener('message', handleWindowMessage);
    };
  }, []);

  // Manueller Reload: Erzwingt eine frische `runId` und baut das Iframe komplett neu auf.
  const handleManualReload = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    commitPreviewUpdate(html, css, extraScript);
    setReloadNonce((count) => count + 1);
  }, [html, css, extraScript, commitPreviewUpdate]);

  const activePreset = getViewportPreset(viewport);
  const isFramedViewport = viewport !== 'responsive';

  // Für gerahmte Viewports ziehen wir das feste Bühnen-Padding ab, damit Auto-Fit exakt passt.
  const availableStageWidth = isFramedViewport
    ? Math.max(0, stageSize.width - FRAMED_STAGE_PADDING_PX)
    : stageSize.width;
  const availableStageHeight = isFramedViewport
    ? Math.max(0, stageSize.height - FRAMED_STAGE_PADDING_PX)
    : stageSize.height;

  const metrics = computePreviewMetrics({
    viewport,
    zoomMode,
    stageWidth: availableStageWidth,
    stageHeight: availableStageHeight,
  });

  const canZoomOut = metrics.scale > MIN_ZOOM_STEP + ZOOM_BOUND_EPSILON;
  const canZoomIn = metrics.scale < MAX_ZOOM_STEP - ZOOM_BOUND_EPSILON;
  const zoomPercentLabel = formatZoomPercent(metrics.scale);
  const zoomBadgeLabel =
    zoomMode === 'auto' ? `Auto · ${zoomPercentLabel}` : zoomPercentLabel;

  const errorCount = consoleEntries.filter((entry) => entry.level === 'error').length;

  return (
    <section
      className={`flex h-full min-h-0 flex-col overflow-hidden ${className}`}
      style={{ backgroundColor: 'var(--bg-canvas)' }}
      aria-label="Live-Vorschau"
    >
      {/* Sub-Toolbar: exakt 48 px (`h-12`) – bündig zur linken Editor-Leiste */}
      <div
        className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          className="flex min-w-0 items-center gap-2"
          role="status"
          aria-live="polite"
          aria-label={
            isUpdating || !isReady ? 'Vorschau wird aktualisiert' : 'Live-Vorschau aktiv'
          }
        >
          <span
            className="h-[6px] w-[6px] shrink-0 rounded-full transition-[background-color] duration-150"
            style={{
              backgroundColor:
                isUpdating || !isReady ? 'var(--warning)' : 'var(--success)',
              transitionTimingFunction: 'var(--ease-apple)',
            }}
            aria-hidden="true"
          />
          <span
            className="truncate text-sm font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            Vorschau
          </span>

          {activePreset.widthPx !== null && (
            <span
              className="hidden h-6 items-center rounded-[6px] border px-2 font-mono text-xs tabular-nums xl:inline-flex"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              {activePreset.widthPx} ×
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Viewport-Umschalter als macOS Segmented Control */}
          <div
            className="inline-flex h-8 items-center rounded-[10px] border p-1"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
            role="group"
            aria-label="Vorschau-Ansicht wählen"
          >
            {VIEWPORT_PRESETS.map((preset) => {
              const Icon = getViewportIcon(preset.id);
              const isSelected = viewport === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setViewport(preset.id)}
                  aria-pressed={isSelected}
                  title={preset.description}
                  className="inline-flex h-6 items-center gap-1 rounded-[6px] px-2 text-xs font-medium transition-[color,background-color,border-color,opacity,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1"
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
                  <span className="hidden lg:inline">{preset.label}</span>
                </button>
              );
            })}
          </div>

          {/* Kompakte Zoom-Steuerung (− | Auto / % | +) auf 4-px-Raster */}
          <div
            className="inline-flex h-8 items-center rounded-[8px] border p-1"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
            role="group"
            aria-label="Vorschau-Zoom"
          >
            <button
              type="button"
              onClick={() => setZoomMode(stepZoomOut(metrics.scale))}
              disabled={!canZoomOut}
              aria-label="Herauszoomen"
              title="Herauszoomen"
              className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] transition-[color,background-color,border-color,opacity,transform] duration-150 hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1"
              style={{
                color: 'var(--text-secondary)',
                transitionTimingFunction: 'var(--ease-apple)',
              }}
            >
              <Minus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setZoomMode('auto')}
              aria-label={
                zoomMode === 'auto'
                  ? `Automatischer Zoom aktiv (${zoomPercentLabel})`
                  : `Manueller Zoom ${zoomPercentLabel} – klicken für Auto`
              }
              title={
                zoomMode === 'auto'
                  ? 'Automatische Skalierung aktiv'
                  : 'Klicken, um auf automatische Skalierung (Auto) zurückzusetzen'
              }
              className="inline-flex h-6 min-w-[60px] items-center justify-center rounded-[6px] px-2 font-mono text-xs font-medium tabular-nums transition-[color,background-color,border-color,opacity,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1"
              style={
                zoomMode === 'auto'
                  ? {
                      color: 'var(--text-secondary)',
                      transitionTimingFunction: 'var(--ease-apple)',
                    }
                  : {
                      backgroundColor: 'var(--bg-raised)',
                      color: 'var(--text-primary)',
                      boxShadow: 'var(--shadow-control)',
                      transitionTimingFunction: 'var(--ease-apple)',
                    }
              }
            >
              {zoomBadgeLabel}
            </button>

            <button
              type="button"
              onClick={() => setZoomMode(stepZoomIn(metrics.scale))}
              disabled={!canZoomIn}
              aria-label="Heranzoomen"
              title="Heranzoomen"
              className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] transition-[color,background-color,border-color,opacity,transform] duration-150 hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1"
              style={{
                color: 'var(--text-secondary)',
                transitionTimingFunction: 'var(--ease-apple)',
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleManualReload}
            className="inline-flex h-8 items-center gap-1 rounded-[8px] border px-2 text-xs font-medium transition-[color,background-color,border-color,opacity,transform] duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-1"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
              transitionTimingFunction: 'var(--ease-apple)',
            }}
            title="Vorschau komplett neu laden"
          >
            <RotateCw className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="hidden xl:inline">Neu laden</span>
          </button>
        </div>
      </div>

      {/*
        Zweistufige Vorschau-Bühne auf mattem `var(--bg-canvas)`:
        1. Äußerer Container (`stageMeasureRef`, `overflow-hidden`) liefert dem ResizeObserver
           stabile Maße ohne Rückkopplung durch Scrollbars.
        2. Innerer Container (`absolute inset-0 overflow-auto`) erlaubt sauberes Scrollen bei
           manuellem Zoom und zentriert gerahmte Viewports per `mx-auto` (ohne linken Beschnitt).
      */}
      <div
        ref={stageMeasureRef}
        className="relative min-h-0 flex-1 overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-canvas)',
        }}
      >
        <div
          className={`absolute inset-0 overflow-auto ${isFramedViewport ? 'p-4' : ''}`}
        >
          <div
            data-testid="preview-scaled-frame"
            className={
              isFramedViewport
                ? 'mx-auto overflow-hidden rounded-[12px] bg-white'
                : 'h-full w-full overflow-hidden bg-white'
            }
            style={{
              width:
                typeof metrics.frameWidth === 'number'
                  ? `${metrics.frameWidth}px`
                  : metrics.frameWidth,
              height:
                typeof metrics.frameHeight === 'number'
                  ? `${metrics.frameHeight}px`
                  : metrics.frameHeight,
              boxShadow: isFramedViewport ? 'var(--shadow-sheet)' : undefined,
            }}
          >
            {/*
              KRITISCHE SICHERHEITSREGEL:
              `sandbox="allow-scripts"` darf NIEMALS mit `allow-same-origin` kombiniert werden!
              Ohne `allow-same-origin` erzwingt der Browser eine eindeutige anonyme Origin (`null`).
              Dadurch kann Code in der Vorschau weder `window.parent.document` lesen noch sein
              eigenes `sandbox`-Attribut entfernen oder auf Daten von CodePfad zugreifen.
            */}
            <iframe
              key={reloadNonce}
              ref={iframeRef}
              title={title}
              sandbox="allow-scripts"
              srcDoc={snapshot.srcDoc}
              className="block border-0 bg-white"
              style={{
                width:
                  typeof metrics.iframeWidth === 'number'
                    ? `${metrics.iframeWidth}px`
                    : metrics.iframeWidth,
                height:
                  typeof metrics.iframeHeight === 'number'
                    ? `${metrics.iframeHeight}px`
                    : metrics.iframeHeight,
                transform: metrics.scale === 1 ? undefined : `scale(${metrics.scale})`,
                transformOrigin: 'top left',
              }}
            />
          </div>
        </div>
      </div>

      {/* Einklappbare Konsole im ruhigen macOS-Terminal-Stil */}
      {consoleEntries.length > 0 && (
        <div
          className="border-t"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div
            className="flex h-10 items-center justify-between gap-2 px-4"
            style={{ backgroundColor: 'var(--bg-deepest)' }}
          >
            <button
              type="button"
              onClick={() => setIsConsoleOpen((open) => !open)}
              aria-expanded={isConsoleOpen}
              className="inline-flex items-center gap-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ color: 'var(--text-primary)' }}
            >
              <Terminal className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Konsole</span>
              <span
                className="font-mono text-xs tabular-nums"
                style={{
                  color: errorCount > 0 ? 'var(--danger)' : 'var(--text-muted)',
                }}
              >
                {consoleEntries.length}
                {errorCount > 0 ? ` · ${errorCount} Fehler` : ''}
              </span>
              {isConsoleOpen ? (
                <ChevronDown
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.5}
                  style={{ color: 'var(--text-muted)' }}
                  aria-hidden="true"
                />
              ) : (
                <ChevronUp
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.5}
                  style={{ color: 'var(--text-muted)' }}
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => setConsoleEntries([])}
              className="inline-flex h-8 items-center gap-1 rounded-[8px] px-2 text-xs font-medium transition-[color,background-color,border-color,opacity,transform] duration-150 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-1"
              style={{
                color: 'var(--text-muted)',
                transitionTimingFunction: 'var(--ease-apple)',
              }}
              title="Konsolenausgaben leeren"
            >
              <Trash2 className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Leeren</span>
            </button>
          </div>

          {isConsoleOpen && (
            <ul
              className="max-h-44 divide-y overflow-y-auto px-4 py-2 font-mono text-xs tabular-nums"
              style={{
                borderColor: 'var(--border-subtle)',
              }}
              aria-label="Konsolenausgaben der Vorschau"
            >
              {consoleEntries.map((entry) => {
                const isError = entry.level === 'error';
                const isWarn = entry.level === 'warn';
                const isInfo = entry.level === 'info';

                const textColor = isError
                  ? 'var(--danger)'
                  : isWarn
                    ? 'var(--warning)'
                    : isInfo
                      ? 'var(--accent-primary)'
                      : 'var(--text-secondary)';

                const rowBg = isError
                  ? 'var(--danger-soft)'
                  : isWarn
                    ? 'var(--warning-soft)'
                    : 'transparent';

                return (
                  <li
                    key={entry.id}
                    className="flex items-start gap-2 rounded-[6px] px-2 py-2"
                    style={{
                      backgroundColor: rowBg,
                      color: textColor,
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    {isError ? (
                      <AlertCircle
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    ) : isWarn ? (
                      <AlertTriangle
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    ) : isInfo ? (
                      <Info
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className="inline-block w-4 shrink-0 text-center font-semibold"
                        style={{ color: 'var(--text-muted)' }}
                        aria-hidden="true"
                      >
                        ›
                      </span>
                    )}
                    <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">
                      {entry.text}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

export default HtmlCssPreview;
