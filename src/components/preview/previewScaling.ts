/**
 * Reine Berechnungslogik für die proportionale Skalierung und Zoom-Steuerung
 * der HTML/CSS-Live-Vorschau.
 *
 * Warum skalieren wir feste Viewports (`Desktop 1280 px`, `Tablet 768 px`, `Mobil 375 px`)
 * mit `transform: scale(...)` statt die Breite einfach per `max-width: 100%` abzuschneiden?
 * - Würde man ein `768 px`-Tablet einfach auf `520 px` zusammenquetschen, sähe der Browser
 *   darin plötzlich eine schmale Mobil-Breite und würde falsche Media Queries auslösen.
 * - Durch die proportionale Skalierung behält das Iframe exakt seine virtuelle Zielbreite
 *   (z. B. `1280 px` oder `768 px`) und wird vollständig, unverzerrt und ohne abgeschnittene
 *   Ränder in die verfügbare Vorschau-Fläche eingepasst.
 */

/** Verfügbare Vorschau-Modi in der Toolbar. */
export type PreviewViewport = 'responsive' | 'desktop' | 'tablet' | 'mobile';

/**
 * Zoom-Modus:
 * - `'auto'`: passt feste Viewports automatisch an die verfügbare Breite an (max. 100 %).
 * - `number`: manuell gewählter Skalierungsfaktor (z. B. `0.75` für 75 % oder `1.25` für 125 %).
 */
export type ZoomMode = 'auto' | number;

/** Vordefinierte Zoom-Stufen für die `−` / `+`-Schaltflächen. */
export const ZOOM_STEPS = [0.5, 0.67, 0.75, 0.85, 1, 1.1, 1.25, 1.5] as const;

/** Erlaubter Gesamtbereich für Skalierungsfaktoren. */
export const MIN_ZOOM_SCALE = 0.25;
export const MAX_ZOOM_SCALE = 2;

export interface ViewportPreset {
  id: PreviewViewport;
  label: string;
  /** Virtuelle Breite in CSS-Pixeln oder `null` für flexible Vollbreite. */
  widthPx: number | null;
  /** Hilfetext für Tooltips und Barrierefreiheit. */
  description: string;
}

export const VIEWPORT_PRESETS: readonly ViewportPreset[] = [
  {
    id: 'responsive',
    label: 'Voll',
    widthPx: null,
    description: 'Vollbreite – passt sich flexibel an die verfügbare Fläche an (100 %)',
  },
  {
    id: 'desktop',
    label: 'Desktop',
    widthPx: 1280,
    description: 'Desktop-Ansicht (1280 px Breite, automatisch skaliert)',
  },
  {
    id: 'tablet',
    label: 'Tablet',
    widthPx: 768,
    description: 'Tablet-Ansicht (768 px Breite, automatisch skaliert)',
  },
  {
    id: 'mobile',
    label: 'Mobil',
    widthPx: 375,
    description: 'Smartphone-Ansicht (375 px Breite)',
  },
] as const;

export interface ComputePreviewMetricsInput {
  viewport: PreviewViewport;
  zoomMode: ZoomMode;
  /** Verfügbare Inhaltsbreite der Vorschau-Bühne in Pixeln (ohne Außenabstand). */
  stageWidth: number;
  /** Verfügbare Inhaltshöhe der Vorschau-Bühne in Pixeln (ohne Außenabstand). */
  stageHeight: number;
}

export interface PreviewMetrics {
  /** Tatsächlicher Skalierungsfaktor für `transform: scale(...)`, begrenzt auf `[0.25, 2]`. */
  scale: number;
  /** `true`, wenn im Auto-Modus automatisch verkleinert werden musste (`scale < 1`). */
  isAutoScaled: boolean;
  /** Sichtbare Rahmenbreite nach Skalierung (CSS-Pixel oder `'100%'`). */
  frameWidth: number | '100%';
  /** Sichtbare Rahmenhöhe nach Skalierung (CSS-Pixel oder `'100%'`). */
  frameHeight: number | '100%';
  /** Unskalierte logische Breite des Iframes (CSS-Pixel oder `'100%'`). */
  iframeWidth: number | '100%';
  /** Unskalierte logische Höhe des Iframes (CSS-Pixel oder `'100%'`). */
  iframeHeight: number | '100%';
}

const STEP_EPSILON = 0.001;

/** Liefert die Konfiguration für den gewählten Viewport. */
export function getViewportPreset(viewport: PreviewViewport): ViewportPreset {
  return (
    VIEWPORT_PRESETS.find((preset) => preset.id === viewport) ?? VIEWPORT_PRESETS[0]
  );
}

/** Begrenzt einen Skalierungsfaktor sicher auf den Bereich `[0.25, 2]`. */
export function clampZoomScale(scale: number): number {
  if (!Number.isFinite(scale) || scale <= 0) {
    return 1;
  }
  return Math.min(MAX_ZOOM_SCALE, Math.max(MIN_ZOOM_SCALE, scale));
}

/** Wählt die nächsthöhere Zoom-Stufe aus `ZOOM_STEPS`. */
export function stepZoomIn(currentScale: number): number {
  const safeScale = clampZoomScale(currentScale);
  for (const step of ZOOM_STEPS) {
    if (step > safeScale + STEP_EPSILON) {
      return step;
    }
  }
  return ZOOM_STEPS[ZOOM_STEPS.length - 1];
}

/** Wählt die nächstniedrigere Zoom-Stufe aus `ZOOM_STEPS`. */
export function stepZoomOut(currentScale: number): number {
  const safeScale = clampZoomScale(currentScale);
  for (let i = ZOOM_STEPS.length - 1; i >= 0; i -= 1) {
    const step = ZOOM_STEPS[i];
    if (step < safeScale - STEP_EPSILON) {
      return step;
    }
  }
  return Math.min(safeScale, ZOOM_STEPS[0]);
}

/** Formatiert einen Skalierungsfaktor lesbar im deutschen Prozentformat (z. B. `75 %`). */
export function formatZoomPercent(scale: number): string {
  return `${Math.round(clampZoomScale(scale) * 100)} %`;
}

/**
 * Berechnet die genauen Abmessungen für Rahmen (`frameWidth`/`frameHeight`) und
 * Iframe (`iframeWidth`/`iframeHeight`) sowie den Skalierungsfaktor (`scale`).
 *
 * Hinweis zu `ResizeObserver`:
 * `stageWidth` und `stageHeight` sollten immer vom äußeren, nicht-scrollenden
 * Bühnen-Container (abzüglich festem Innenabstand) stammen – niemals vom skalierten
 * Rahmen oder Scroll-Inhalt selbst, um Rückkopplungsschleifen auszuschließen.
 */
export function computePreviewMetrics({
  viewport,
  zoomMode,
  stageWidth,
  stageHeight,
}: ComputePreviewMetricsInput): PreviewMetrics {
  const preset = getViewportPreset(viewport);
  const safeStageWidth = Number.isFinite(stageWidth) && stageWidth > 0 ? stageWidth : 0;
  const safeStageHeight = Number.isFinite(stageHeight) && stageHeight > 0 ? stageHeight : 0;

  // 1. Flexibler Vollbreite-Modus (`responsive` / „Voll“)
  if (preset.widthPx === null) {
    const scale = zoomMode === 'auto' ? 1 : clampZoomScale(zoomMode);
    const useFullWidth = scale === 1 || safeStageWidth <= 0;
    const useFullHeight = scale === 1 || safeStageHeight <= 0;

    return {
      scale,
      isAutoScaled: false,
      frameWidth: useFullWidth ? '100%' : safeStageWidth,
      frameHeight: useFullHeight ? '100%' : safeStageHeight,
      iframeWidth: useFullWidth ? '100%' : safeStageWidth / scale,
      iframeHeight: useFullHeight ? '100%' : safeStageHeight / scale,
    };
  }

  // 2. Feste virtuelle Zielbreite (`desktop`, `tablet`, `mobile`)
  const presetWidth = preset.widthPx;
  const rawScale =
    zoomMode === 'auto'
      ? safeStageWidth > 0
        ? Math.min(1, safeStageWidth / presetWidth)
        : 1
      : zoomMode;

  const scale = clampZoomScale(rawScale);
  const isAutoScaled = zoomMode === 'auto' && scale < 1;

  const frameWidth = presetWidth * scale;
  const frameHeight: number | '100%' = safeStageHeight > 0 ? safeStageHeight : '100%';
  const iframeWidth = presetWidth;
  const iframeHeight: number | '100%' =
    typeof frameHeight === 'number' ? frameHeight / scale : '100%';

  return {
    scale,
    isAutoScaled,
    frameWidth,
    frameHeight,
    iframeWidth,
    iframeHeight,
  };
}
