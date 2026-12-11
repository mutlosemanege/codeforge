import { describe, expect, it } from 'vitest';
import {
  analyzeHtmlCssDiagnostics,
  normalizeMarkerSeverity,
  runCssStaticChecks,
  runHtmlStaticChecks,
  translateGenericDiagnostic,
  translateHtmlCssDiagnostic,
  type RawEditorMarker,
} from '@/engine/errorTranslator/htmlCss';

describe('HTML/CSS Fehlerübersetzer & statische Anfänger-Prüfungen', () => {
  describe('normalizeMarkerSeverity', () => {
    it('rechnet Monacos MarkerSeverity-Werte korrekt in DiagnosticSeverity um', () => {
      expect(normalizeMarkerSeverity(8)).toBe('error');
      expect(normalizeMarkerSeverity(4)).toBe('warning');
      expect(normalizeMarkerSeverity(2)).toBe('info');
      expect(normalizeMarkerSeverity(1)).toBe('info');
      expect(normalizeMarkerSeverity('warning')).toBe('warning');
    });
  });

  describe('translateHtmlCssDiagnostic – CSS-Diagnosen', () => {
    it('übersetzt fehlenden Doppelpunkt (css-colonexpected) ermutigend auf Deutsch', () => {
      const marker: RawEditorMarker = {
        severity: 8,
        code: 'css-colonexpected',
        message: 'colon expected',
        startLineNumber: 2,
        startColumn: 9,
      };

      const result = translateHtmlCssDiagnostic(marker, 'css', 'styles.css');

      expect(result.severity).toBe('error');
      expect(result.file).toBe('styles.css');
      expect(result.line).toBe(2);
      expect(result.column).toBe(9);
      expect(result.code).toBe('css-colonexpected');
      expect(result.originalMessage).toBe('colon expected');
      expect(result.germanExplanation).toContain('Doppelpunkt');
      expect(result.hint).toContain(':');
      expect(result.germanExplanation.toLowerCase()).not.toContain('falsch');
    });

    it('übersetzt fehlendes Semikolon (css-semicolonexpected)', () => {
      const marker: RawEditorMarker = {
        severity: 8,
        code: 'css-semicolonexpected',
        message: 'semi-colon expected',
        startLineNumber: 3,
        startColumn: 3,
      };

      const result = translateHtmlCssDiagnostic(marker, 'css');

      expect(result.germanExplanation).toContain('Semikolon');
      expect(result.hint).toContain(';');
      expect(result.originalMessage).toBe('semi-colon expected');
    });

    it('übersetzt fehlende schließende Klammer } (css-rcurlyexpected)', () => {
      const marker: RawEditorMarker = {
        severity: 8,
        code: 'css-rcurlyexpected',
        message: '} expected',
        startLineNumber: 5,
        startColumn: 1,
      };

      const result = translateHtmlCssDiagnostic(marker, 'css');

      expect(result.germanExplanation).toContain('geschweifte Klammer');
      expect(result.hint).toContain('}');
    });

    it('erkennt unbekannte CSS-Eigenschaften und schlägt bei Tippfehlern das richtige Wort vor', () => {
      const marker: RawEditorMarker = {
        severity: 4,
        code: { value: 'unknownProperties' },
        message: "Unknown property: 'backgroud-color'",
        startLineNumber: 4,
        startColumn: 3,
      };

      const result = translateHtmlCssDiagnostic(marker, 'css', 'styles.css');

      expect(result.severity).toBe('warning');
      expect(result.code).toBe('unknownProperties');
      expect(result.germanExplanation).toContain('backgroud-color');
      expect(result.hint).toContain('background-color');
    });

    it('bleibt hilfreich bei unbekannter CSS-Eigenschaft ohne ähnlichen Treffer', () => {
      const marker: RawEditorMarker = {
        severity: 4,
        code: 'unknownProperties',
        message: "Unknown property: 'zauberfarbe-ultra'",
        startLineNumber: 2,
        startColumn: 3,
      };

      const result = translateHtmlCssDiagnostic(marker, 'css');

      expect(result.germanExplanation).toContain('zauberfarbe-ultra');
      expect(result.hint).toContain('Bindestrich');
    });

    it('übersetzt leere CSS-Regelblöcke und unnötige 0-Einheiten verständlich', () => {
      const emptyRule = translateHtmlCssDiagnostic(
        {
          severity: 4,
          code: 'emptyRules',
          message: 'Do not use empty rulesets',
          startLineNumber: 1,
          startColumn: 1,
        },
        'css',
      );
      expect(emptyRule.germanExplanation).toContain('leer');
      expect(emptyRule.hint).toBeDefined();

      const zeroUnit = translateHtmlCssDiagnostic(
        {
          severity: 4,
          code: 'zeroUnits',
          message: 'No unit for zero needed',
          startLineNumber: 2,
          startColumn: 11,
        },
        'css',
      );
      expect(zeroUnit.germanExplanation).toContain('0');
      expect(zeroUnit.hint).toContain('0px');
    });
  });

  describe('translateHtmlCssDiagnostic – HTML-Diagnosen & Fallback', () => {
    it('übersetzt doppelte HTML-Attribute und fehlende End-Tags', () => {
      const dupAttr = translateHtmlCssDiagnostic(
        {
          severity: 4,
          message: 'Duplicate attribute "class"',
          startLineNumber: 2,
          startColumn: 20,
        },
        'html',
        'index.html',
      );
      expect(dupAttr.germanExplanation).toContain('doppelt');
      expect(dupAttr.hint).toContain('class="karte aktiv"');

      const missingEnd = translateHtmlCssDiagnostic(
        {
          severity: 8,
          message: 'Missing end tag for <section>',
          startLineNumber: 1,
          startColumn: 1,
        },
        'html',
      );
      expect(missingEnd.germanExplanation).toContain('schließenden Tag');
    });

    it('liefert für unbekannte CSS- und HTML-Meldungen eine warme Fallback-Erklärung', () => {
      const unknownCss = translateHtmlCssDiagnostic(
        {
          severity: 8,
          code: 'css-exotic',
          message: 'Unexpected token @@@',
          startLineNumber: 7,
          startColumn: 4,
        },
        'css',
      );
      expect(unknownCss.originalMessage).toBe('Unexpected token @@@');
      expect(unknownCss.line).toBe(7);
      expect(unknownCss.column).toBe(4);
      expect(unknownCss.germanExplanation.length).toBeGreaterThan(10);
      expect(unknownCss.germanExplanation.toLowerCase()).not.toContain('falsch');
      expect(unknownCss.hint).toContain('Zeile 7');

      const unknownHtml = translateHtmlCssDiagnostic(
        {
          severity: 4,
          message: 'Some uncommon HTML parser notice',
          startLineNumber: 3,
          startColumn: 2,
        },
        'html',
      );
      expect(unknownHtml.originalMessage).toBe('Some uncommon HTML parser notice');
      expect(unknownHtml.hint).toContain('Zeile 3');
    });

    it('bietet einen generischen Fallback-Übersetzer für spätere Sprachen (z. B. TypeScript)', () => {
      const generic = translateGenericDiagnostic(
        {
          severity: 8,
          code: 2322,
          message: "Type 'string' is not assignable to type 'number'.",
          startLineNumber: 4,
          startColumn: 7,
        },
        'typescript',
        'main.ts',
      );

      expect(generic.file).toBe('main.ts');
      expect(generic.code).toBe(2322);
      expect(generic.line).toBe(4);
      expect(generic.germanExplanation).toContain('TYPESCRIPT');
      expect(generic.originalMessage).toContain('not assignable');
    });
  });

  describe('runHtmlStaticChecks – statische HTML-Prüfungen', () => {
    it('meldet keine Hinweise bei sauberem HTML inklusive Void-Tags und Kommentaren', () => {
      const validHtml = `<!DOCTYPE html>
<html lang="de">
  <head>
    <meta charset="UTF-8">
    <link rel="stylesheet" href="styles.css">
    <title>Meine Seite</title>
  </head>
  <body>
    <!-- <div> absichtlich im Kommentar, kein Fehler -->
    <main class="karte">
      <h1>Hallo CodePfad</h1>
      <p>3 < 5 ist wahr.<br>Neue Zeile!</p>
      <img src="bild.png" alt="Beispiel" />
      <hr>
      <input type="text" value="Test">
    </main>
    <script>
      if (1 < 2) { console.log('<div>'); }
    </script>
  </body>
</html>`;

      expect(runHtmlStaticChecks(validHtml, 'index.html')).toEqual([]);
    });

    it('erkennt ungeschlossene häufige HTML-Tags am Dateiende', () => {
      const brokenHtml = `<section>
  <h1>Willkommen
</section>`;

      const items = runHtmlStaticChecks(brokenHtml, 'index.html');

      expect(items).toHaveLength(1);
      expect(items[0].code).toBe('codepfad-html-unclosed-tag');
      expect(items[0].line).toBe(2);
      expect(items[0].germanExplanation).toContain('<h1>');
      expect(items[0].hint).toContain('</h1>');
    });

    it('erkennt vertauschte bzw. überzählige schließende Tags', () => {
      const mismatchedHtml = `<div>
  <p>Hallo Welt</span>
</div>`;

      const items = runHtmlStaticChecks(mismatchedHtml);

      expect(items.some((item) => item.code === 'codepfad-html-unexpected-closing-tag')).toBe(true);
      expect(items.some((item) => item.code === 'codepfad-html-unclosed-tag')).toBe(true);
    });

    it('erkennt eine fehlende schließende spitze Klammer > in einem Tag', () => {
      const unclosedBracket = `<h1 class="titel"
<p>Text</p>`;

      const items = runHtmlStaticChecks(unclosedBracket);

      expect(items.some((item) => item.code === 'codepfad-html-unclosed-bracket')).toBe(true);
      expect(items[0].line).toBe(1);
    });
  });

  describe('runCssStaticChecks – statische CSS-Prüfungen', () => {
    it('meldet keine Hinweise bei gültigem CSS inkl. @media, Kommentaren, Strings und mehrzeiligen Werten', () => {
      const validCss = `/* Kommentar mit { und } ohne Wirkung */
:root {
  --hauptfarbe: #2563eb;
}

.karte {
  background: linear-gradient(
    to right,
    #2563eb,
    #1d4ed8
  );
  content: "Text mit { Klammern } und : Doppelpunkt";
  padding: 16px
}

@media (max-width: 768px) {
  .karte {
    padding: 8px;
  }
}`;

      expect(runCssStaticChecks(validCss, 'styles.css')).toEqual([]);
    });

    it('erkennt einen ungeschlossenen CSS-Block mit fehlender }', () => {
      const unclosedCss = `.box {
  color: #0f172a;
  padding: 12px;`;

      const items = runCssStaticChecks(unclosedCss, 'styles.css');

      expect(items).toHaveLength(1);
      expect(items[0].code).toBe('codepfad-css-unclosed-block');
      expect(items[0].line).toBe(1);
      expect(items[0].germanExplanation).toContain('{');
      expect(items[0].hint).toContain('}');
    });

    it('erkennt fehlenden Doppelpunkt (:) in einer CSS-Deklaration', () => {
      const missingColonCss = `h1 {
  color #2563eb;
}`;

      const items = runCssStaticChecks(missingColonCss);

      expect(items).toHaveLength(1);
      expect(items[0].code).toBe('codepfad-css-missing-colon');
      expect(items[0].line).toBe(2);
      expect(items[0].germanExplanation).toContain('Doppelpunkt');
      expect(items[0].hint).toContain('color: #2563eb;');
    });

    it('erkennt fehlendes Semikolon (;) zwischen zwei CSS-Deklarationen', () => {
      const missingSemicolonCss = `p {
  color: #334155
  font-size: 16px;
}`;

      const items = runCssStaticChecks(missingSemicolonCss);

      expect(items).toHaveLength(1);
      expect(items[0].code).toBe('codepfad-css-missing-semicolon');
      expect(items[0].line).toBe(2);
      expect(items[0].germanExplanation).toContain('Semikolon');
    });

    it('erkennt eine überzählige schließende geschweifte Klammer }', () => {
      const extraBraceCss = `h1 {
  color: navy;
}
}`;

      const items = runCssStaticChecks(extraBraceCss);

      expect(items).toHaveLength(1);
      expect(items[0].code).toBe('codepfad-css-unexpected-rcurly');
      expect(items[0].line).toBe(4);
    });
  });

  describe('analyzeHtmlCssDiagnostics – Kombination & Deduplizierung', () => {
    it('verhindert doppelte Meldungen, wenn Monaco und statische Prüfung dasselbe Semikolon melden', () => {
      const css = `p {
  color: red
  font-size: 16px;
}`;
      const monacoMarkers: RawEditorMarker[] = [
        {
          severity: 8,
          code: 'css-semicolonexpected',
          message: 'semi-colon expected',
          startLineNumber: 3,
          startColumn: 3,
        },
      ];

      const items = analyzeHtmlCssDiagnostics({
        code: css,
        language: 'css',
        markers: monacoMarkers,
        file: 'styles.css',
      });

      expect(items).toHaveLength(1);
      expect(items[0].code).toBe('css-semicolonexpected');
    });

    it('ergänzt fehlende Monaco-Marker durch statische HTML-Prüfungen und sortiert nach Zeile', () => {
      const html = `<div>
  <h1>Überschrift
  <p>Absatz</p>
</div>`;

      const items = analyzeHtmlCssDiagnostics({
        code: html,
        language: 'html',
        markers: [],
        file: 'index.html',
      });

      expect(items).toHaveLength(1);
      expect(items[0].line).toBe(2);
      expect(items[0].germanExplanation).toContain('<h1>');
    });
  });
});
