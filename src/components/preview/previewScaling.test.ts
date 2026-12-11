import { describe, expect, it } from 'vitest';
import {
  MAX_ZOOM_SCALE,
  MIN_ZOOM_SCALE,
  ZOOM_STEPS,
  computePreviewMetrics,
  formatZoomPercent,
  stepZoomIn,
  stepZoomOut,
} from './previewScaling';

describe('computePreviewMetrics', () => {
  it('füllt im Modus "responsive" mit Auto-Zoom 100 % der verfügbaren Fläche aus', () => {
    const metrics = computePreviewMetrics({
      viewport: 'responsive',
      zoomMode: 'auto',
      stageWidth: 720,
      stageHeight: 600,
    });

    expect(metrics).toEqual({
      scale: 1,
      isAutoScaled: false,
      frameWidth: '100%',
      frameHeight: '100%',
      iframeWidth: '100%',
      iframeHeight: '100%',
    });
  });

  it('skaliert im Modus "responsive" bei manuellem Zoom (0.75 und 1.25) sauber gegen die Bühnenmaße', () => {
    const zoomedOut = computePreviewMetrics({
      viewport: 'responsive',
      zoomMode: 0.75,
      stageWidth: 600,
      stageHeight: 450,
    });

    expect(zoomedOut.scale).toBe(0.75);
    expect(zoomedOut.isAutoScaled).toBe(false);
    expect(zoomedOut.frameWidth).toBe(600);
    expect(zoomedOut.frameHeight).toBe(450);
    expect(zoomedOut.iframeWidth).toBe(800);
    expect(zoomedOut.iframeHeight).toBe(600);

    const zoomedIn = computePreviewMetrics({
      viewport: 'responsive',
      zoomMode: 1.25,
      stageWidth: 500,
      stageHeight: 500,
    });

    expect(zoomedIn.scale).toBe(1.25);
    expect(zoomedIn.isAutoScaled).toBe(false);
    expect(zoomedIn.frameWidth).toBe(500);
    expect(zoomedIn.frameHeight).toBe(500);
    expect(zoomedIn.iframeWidth).toBe(400);
    expect(zoomedIn.iframeHeight).toBe(400);
  });

  it('fällt im Modus "responsive" auf 100 % zurück, wenn noch keine Bühnenmaße vorliegen', () => {
    const metrics = computePreviewMetrics({
      viewport: 'responsive',
      zoomMode: 0.75,
      stageWidth: 0,
      stageHeight: 0,
    });

    expect(metrics.scale).toBe(0.75);
    expect(metrics.frameWidth).toBe('100%');
    expect(metrics.frameHeight).toBe('100%');
    expect(metrics.iframeWidth).toBe('100%');
    expect(metrics.iframeHeight).toBe('100%');
  });

  it('skaliert Desktop (1280 px) auf einer 640-px-Bühne exakt auf 50 %', () => {
    const metrics = computePreviewMetrics({
      viewport: 'desktop',
      zoomMode: 'auto',
      stageWidth: 640,
      stageHeight: 500,
    });

    expect(metrics.scale).toBe(0.5);
    expect(metrics.isAutoScaled).toBe(true);
    expect(metrics.frameWidth).toBe(640);
    expect(metrics.frameHeight).toBe(500);
    expect(metrics.iframeWidth).toBe(1280);
    expect(metrics.iframeHeight).toBe(1000);
  });

  it('skaliert Tablet (768 px) auf einer 600-px-Bühne proportional statt die Breite abzuschneiden', () => {
    const metrics = computePreviewMetrics({
      viewport: 'tablet',
      zoomMode: 'auto',
      stageWidth: 600,
      stageHeight: 700,
    });

    expect(metrics.scale).toBeCloseTo(600 / 768, 6);
    expect(metrics.scale).toBeLessThan(1);
    expect(metrics.isAutoScaled).toBe(true);
    expect(metrics.frameWidth).toBeLessThanOrEqual(600);
    expect(metrics.frameWidth).toBeCloseTo(600, 6);
    expect(metrics.iframeWidth).toBe(768);
    expect(metrics.iframeHeight).toBeCloseTo(700 / metrics.scale, 6);
  });

  it('rendert Mobil (375 px) bei 640 px mit 100 % (kein Hochskalieren) und verkleinert bei 300 px auf 80 %', () => {
    const roomy = computePreviewMetrics({
      viewport: 'mobile',
      zoomMode: 'auto',
      stageWidth: 640,
      stageHeight: 600,
    });

    expect(roomy.scale).toBe(1);
    expect(roomy.isAutoScaled).toBe(false);
    expect(roomy.frameWidth).toBe(375);
    expect(roomy.iframeWidth).toBe(375);
    expect(roomy.iframeHeight).toBe(600);

    const narrow = computePreviewMetrics({
      viewport: 'mobile',
      zoomMode: 'auto',
      stageWidth: 300,
      stageHeight: 600,
    });

    expect(narrow.scale).toBeCloseTo(0.8, 6);
    expect(narrow.isAutoScaled).toBe(true);
    expect(narrow.frameWidth).toBeCloseTo(300, 6);
    expect(narrow.iframeWidth).toBe(375);
    expect(narrow.iframeHeight).toBeCloseTo(750, 6);
  });

  it('erlaubt manuelle Zoom-Überschreibung auf festen Viewports und begrenzt Extremwerte auf [0.25, 2]', () => {
    const manualDesktop = computePreviewMetrics({
      viewport: 'desktop',
      zoomMode: 1,
      stageWidth: 640,
      stageHeight: 500,
    });

    expect(manualDesktop.scale).toBe(1);
    expect(manualDesktop.isAutoScaled).toBe(false);
    expect(manualDesktop.frameWidth).toBe(1280);
    expect(manualDesktop.iframeWidth).toBe(1280);

    const clampedMin = computePreviewMetrics({
      viewport: 'desktop',
      zoomMode: 0.05,
      stageWidth: 640,
      stageHeight: 500,
    });
    expect(clampedMin.scale).toBe(MIN_ZOOM_SCALE);

    const clampedMax = computePreviewMetrics({
      viewport: 'mobile',
      zoomMode: 5,
      stageWidth: 640,
      stageHeight: 500,
    });
    expect(clampedMax.scale).toBe(MAX_ZOOM_SCALE);
  });
});

describe('Zoom-Stufen-Hilfsfunktionen', () => {
  it('schaltet Zoom-Stufen zuverlässig hoch und runter', () => {
    expect(stepZoomIn(0.5)).toBe(0.67);
    expect(stepZoomIn(0.67)).toBe(0.75);
    expect(stepZoomIn(1)).toBe(1.1);
    expect(stepZoomIn(1.5)).toBe(ZOOM_STEPS[ZOOM_STEPS.length - 1]);

    // Aus einer krummen Auto-Skalierung (z. B. 0.53) sauber zur nächsten Stufe springen
    expect(stepZoomIn(0.53)).toBe(0.67);
    expect(stepZoomOut(0.53)).toBe(0.5);

    expect(stepZoomOut(1)).toBe(0.85);
    expect(stepZoomOut(0.67)).toBe(0.5);
    expect(stepZoomOut(0.5)).toBe(ZOOM_STEPS[0]);
    // Falls Auto bereits unter 50 % skaliert hat, springt Herauszoomen nicht nach oben
    expect(stepZoomOut(0.4)).toBe(0.4);
  });

  it('formatiert Prozentwerte sauber gerundet im deutschen Format', () => {
    expect(formatZoomPercent(1)).toBe('100 %');
    expect(formatZoomPercent(0.531)).toBe('53 %');
    expect(formatZoomPercent(0.67)).toBe('67 %');
    expect(formatZoomPercent(1.25)).toBe('125 %');
  });
});
