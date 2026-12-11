import { describe, expect, it } from 'vitest';
import type { TestAssertion } from '@/types/content';
import {
  evaluateHtmlCssAssertionsInDocument,
  normalizeCssColor,
  normalizeCssValue,
  runHtmlCssTests,
} from '@/runners/htmlCss/htmlCssTestRunner';

describe('HTML/CSS Test-Runner & CSS-Normalisierung', () => {
  describe('normalizeCssColor', () => {
    it('normalisiert Hex (#fff, #ffffff), rgb/rgba und Farbnamen identisch', () => {
      expect(normalizeCssColor('#fff')).toBe('rgb(255, 255, 255)');
      expect(normalizeCssColor('#FFFFFF')).toBe('rgb(255, 255, 255)');
      expect(normalizeCssColor('white')).toBe('rgb(255, 255, 255)');
      expect(normalizeCssColor('rgb(255, 255, 255)')).toBe('rgb(255, 255, 255)');
      expect(normalizeCssColor('rgba(255, 255, 255, 1)')).toBe('rgb(255, 255, 255)');
      expect(normalizeCssColor('rgb(255 255 255 / 100%)')).toBe('rgb(255, 255, 255)');
    });

    it('normalisiert transparente und halbtransparente Farben sauber', () => {
      expect(normalizeCssColor('transparent')).toBe('rgba(0, 0, 0, 0)');
      expect(normalizeCssColor('rgba(0, 113, 227, 0.5)')).toBe('rgba(0, 113, 227, 0.5)');
      expect(normalizeCssColor('rgb(0 113 227 / 50%)')).toBe('rgba(0, 113, 227, 0.5)');
      expect(normalizeCssColor('#0000')).toBe('rgba(0, 0, 0, 0)');
    });

    it('normalisiert häufige benannte Farben (black, red, blue)', () => {
      expect(normalizeCssColor('black')).toBe('rgb(0, 0, 0)');
      expect(normalizeCssColor('red')).toBe('rgb(255, 0, 0)');
      expect(normalizeCssColor('blue')).toBe('rgb(0, 0, 255)');
    });
  });

  describe('normalizeCssValue', () => {
    it('normalisiert Null-Einheiten, font-weight, Farben und Leerzeichen', () => {
      expect(normalizeCssValue('margin', '0px')).toBe('0');
      expect(normalizeCssValue('padding', '0rem 16px')).toBe('0 16px');
      expect(normalizeCssValue('font-weight', 'bold')).toBe('700');
      expect(normalizeCssValue('font-weight', 'normal')).toBe('400');
      expect(normalizeCssValue('background-color', '#0071e3')).toBe('rgb(0, 113, 227)');
      expect(normalizeCssValue('border', '1px   solid   #fff')).toBe(
        '1px solid rgb(255, 255, 255)',
      );
    });
  });

  describe('evaluateHtmlCssAssertionsInDocument', () => {
    it('prüft dom-exists, dom-text-contains, dom-attribute, css-computed-style und code-matches', () => {
      const files = {
        'index.html': `
          <main class="profil">
            <h1>Ada Lovelace</h1>
            <ul class="skills">
              <li>HTML</li>
              <li>CSS</li>
              <li>Logik</li>
            </ul>
            <a class="kontakt-link primär" href="#kontakt">Kontakt aufnehmen</a>
          </main>
        `,
        'styles.css': `
          :root {
            --akzent: #0071e3;
          }
          .profil {
            display: flex;
            gap: 16px;
            padding: 24px;
            background: var(--akzent);
          }
          h1 {
            color: white;
            font-weight: bold;
          }
        `,
      };

      const doc = new DOMParser().parseFromString(
        `<!DOCTYPE html><html><head></head><body>${files['index.html']}</body></html>`,
        'text/html',
      );

      const assertions: TestAssertion[] = [
        {
          id: 'a1',
          kind: 'dom-exists',
          description: 'Mindestens 3 Listeneinträge vorhanden',
          selector: '.skills li',
          minCount: 3,
        },
        {
          id: 'a2',
          kind: 'dom-text-contains',
          description: 'Liste enthält CSS',
          selector: '.skills li',
          expected: 'css',
          caseInsensitive: true,
        },
        {
          id: 'a3',
          kind: 'dom-attribute',
          description: 'Link zeigt auf #kontakt',
          selector: 'a',
          attribute: 'href',
          expected: '#kontakt',
        },
        {
          id: 'a4',
          kind: 'dom-attribute',
          description: 'Link besitzt Klasse kontakt-link',
          selector: 'a',
          attribute: 'class',
          expected: 'kontakt-link',
        },
        {
          id: 'a5',
          kind: 'css-computed-style',
          description: 'Profil nutzt Flexbox',
          selector: '.profil',
          property: 'display',
          expected: 'flex',
        },
        {
          id: 'a6',
          kind: 'css-computed-style',
          description: 'Profil hat Hintergrundfarbe #0071e3 über CSS-Variable',
          selector: '.profil',
          property: 'background-color',
          expected: 'rgb(0, 113, 227)',
        },
        {
          id: 'a7',
          kind: 'css-computed-style',
          description: 'Profil hat padding-top 24px (aus Kurzform padding)',
          selector: '.profil',
          property: 'padding-top',
          expected: '24px',
        },
        {
          id: 'a8',
          kind: 'css-computed-style',
          description: 'h1 ist fett (700) und weiß (#fff)',
          selector: 'h1',
          property: 'font-weight',
          expected: '700',
        },
        {
          id: 'a9',
          kind: 'code-matches',
          description: 'CSS nutzt eine Custom Property',
          file: 'styles.css',
          pattern: '--akzent\\s*:',
        },
        {
          id: 'a10',
          kind: 'code-matches',
          description: 'Kein !important verwendet',
          file: 'styles.css',
          pattern: '!important',
          negate: true,
        },
      ];

      const results = evaluateHtmlCssAssertionsInDocument(doc, files, assertions);
      expect(results).toHaveLength(10);
      expect(results.every((r) => r.passed)).toBe(true);
    });

    it('beachtet CSS-Spezifität und lehnt abweichende Werte sauber mit failureHint ab', () => {
      const files = {
        'index.html': `<p id="intro" class="text">Hallo Welt</p>`,
        'styles.css': `
          p { color: red; }
          #intro { color: blue; }
        `,
      };

      const doc = new DOMParser().parseFromString(
        `<!DOCTYPE html><html><head></head><body>${files['index.html']}</body></html>`,
        'text/html',
      );

      const results = evaluateHtmlCssAssertionsInDocument(doc, files, [
        {
          id: 'pass-blue',
          kind: 'css-computed-style',
          description: 'ID-Selektor gewinnt (blau)',
          selector: '#intro',
          property: 'color',
          expected: '#0000ff',
        },
        {
          id: 'fail-red',
          kind: 'css-computed-style',
          description: 'Erwartet fälschlich Rot',
          selector: '#intro',
          property: 'color',
          expected: 'red',
          failureHint: 'Prüfe, ob ein spezifischerer Selektor die Farbe überschreibt.',
        },
      ]);

      expect(results[0].passed).toBe(true);
      expect(results[1].passed).toBe(false);
      expect(results[1].hint).toContain('spezifischerer Selektor');
    });
  });

  describe('runHtmlCssTests', () => {
    it('liefert ein vollständiges RunResult inkl. Diagnostics und allTestsPassed', async () => {
      const result = await runHtmlCssTests(
        {
          'index.html': '<section><h2>Hallo CodePfad</h2></section>',
          'styles.css': 'h2 { color: #0071e3; margin: 0px; }',
        },
        [
          {
            id: 't1',
            kind: 'dom-text-contains',
            description: 'h2 enthält CodePfad',
            selector: 'h2',
            expected: 'CodePfad',
          },
          {
            id: 't2',
            kind: 'css-computed-style',
            description: 'h2 hat margin 0',
            selector: 'h2',
            property: 'margin',
            expected: '0',
          },
        ],
      );

      expect(result.status).toBe('success');
      expect(result.language).toBe('web');
      expect(result.allTestsPassed).toBe(true);
      expect(result.testResults).toHaveLength(2);
      expect(result.diagnostics).toEqual([]);
    });

    it('erkennt fehlgeschlagene Tests und meldet statische HTML-Diagnosen mit', async () => {
      const result = await runHtmlCssTests(
        {
          'index.html': '<div><p>Offener Absatz</div>',
          'styles.css': '',
        },
        [
          {
            id: 't1',
            kind: 'dom-exists',
            description: 'Überschrift h1 vorhanden',
            selector: 'h1',
            failureHint: 'Füge eine <h1>-Überschrift hinzu.',
          },
        ],
      );

      expect(result.status).toBe('error');
      expect(result.allTestsPassed).toBe(false);
      expect(result.testResults[0].passed).toBe(false);
      expect(result.testResults[0].hint).toBe('Füge eine <h1>-Überschrift hinzu.');
      expect(result.diagnostics.length).toBeGreaterThan(0);
    });
  });
});
