import type { DiagnosticItem, DiagnosticSeverity } from '@/types/runner';

/**
 * Unterstützte Web-Sprachen für diesen Übersetzer und die statischen Anfänger-Prüfungen.
 */
export type HtmlCssLanguage = 'html' | 'css';

/**
 * Strukturell kompatible Darstellung eines Monaco-Markers (`monaco.editor.IMarker`).
 *
 * Warum ein eigenes Interface statt direktem `monaco-editor`-Import?
 * So bleibt der Fehlerübersetzer reine TypeScript-Logik ohne Browser- oder Worker-Abhängigkeit
 * und lässt sich blitzschnell in Vitest testen.
 */
export interface RawEditorMarker {
  /** Monaco MarkerSeverity: 8 = Error, 4 = Warning, 2 = Info, 1 = Hint (oder direkt ein DiagnosticSeverity-String). */
  severity: number | DiagnosticSeverity;
  message: string;
  startLineNumber: number;
  startColumn: number;
  code?: string | number | { value: string };
  source?: string;
}

/**
 * HTML5-Elemente ohne schließendes Tag („Void Elements“).
 * Für diese Tags darf die statische Prüfung niemals ein fehlendes `</...>` melden.
 */
const HTML_VOID_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

/**
 * Häufige CSS-Eigenschaften für freundliche Tippfehler-Vorschläge (z. B. `colr` -> `color`).
 */
const COMMON_CSS_PROPERTIES = [
  'align-items',
  'align-self',
  'background',
  'background-color',
  'background-image',
  'background-position',
  'background-size',
  'border',
  'border-bottom',
  'border-color',
  'border-left',
  'border-radius',
  'border-right',
  'border-top',
  'bottom',
  'box-shadow',
  'box-sizing',
  'color',
  'column-gap',
  'content',
  'cursor',
  'display',
  'flex',
  'flex-direction',
  'flex-grow',
  'flex-shrink',
  'flex-wrap',
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'gap',
  'grid',
  'grid-template-areas',
  'grid-template-columns',
  'grid-template-rows',
  'height',
  'justify-content',
  'left',
  'letter-spacing',
  'line-height',
  'list-style',
  'margin',
  'margin-bottom',
  'margin-left',
  'margin-right',
  'margin-top',
  'max-height',
  'max-width',
  'min-height',
  'min-width',
  'object-fit',
  'opacity',
  'outline',
  'overflow',
  'overflow-x',
  'overflow-y',
  'padding',
  'padding-bottom',
  'padding-left',
  'padding-right',
  'padding-top',
  'place-items',
  'position',
  'right',
  'row-gap',
  'text-align',
  'text-decoration',
  'text-transform',
  'top',
  'transform',
  'transition',
  'visibility',
  'white-space',
  'width',
  'z-index',
] as const;

/**
 * Rechnet Monacos numerische Severity (8/4/2/1) in unser einheitliches Format um.
 */
export function normalizeMarkerSeverity(
  severity: number | DiagnosticSeverity,
): DiagnosticSeverity {
  if (typeof severity === 'string') {
    return severity;
  }
  if (severity >= 8) {
    return 'error';
  }
  if (severity >= 4) {
    return 'warning';
  }
  return 'info';
}

/**
 * Liest den optionalen Fehlercode eines Monaco-Markers einheitlich aus.
 */
function extractMarkerCode(
  code?: string | number | { value: string },
): string | number | undefined {
  if (code === undefined) {
    return undefined;
  }
  if (typeof code === 'object' && code !== null) {
    return code.value;
  }
  return code;
}

/**
 * Berechnet die Levenshtein-Distanz zwischen zwei kurzen Wörtern.
 * Damit erkennen wir kleine Tippfehler bei CSS-Eigenschaften (z. B. `font-szie` -> `font-size`).
 */
function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const previousRow = Array.from({ length: b.length + 1 }, (_, i) => i);
  const currentRow = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i += 1) {
    currentRow[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      currentRow[j] = Math.min(
        currentRow[j - 1] + 1,
        previousRow[j] + 1,
        previousRow[j - 1] + cost,
      );
    }
    for (let j = 0; j <= b.length; j += 1) {
      previousRow[j] = currentRow[j];
    }
  }

  return previousRow[b.length];
}

/**
 * Sucht nach einer ähnlich geschriebenen, bekannten CSS-Eigenschaft.
 */
function suggestCssProperty(unknownProp: string): string | undefined {
  const normalized = unknownProp.trim().toLowerCase();
  if (!normalized || normalized.startsWith('--')) {
    return undefined;
  }

  let bestMatch: string | undefined;
  let bestDistance = Infinity;
  const maxAllowedDistance = normalized.length <= 5 ? 2 : 3;

  for (const candidate of COMMON_CSS_PROPERTIES) {
    const distance = levenshteinDistance(normalized, candidate);
    if (distance < bestDistance && distance <= maxAllowedDistance) {
      bestDistance = distance;
      bestMatch = candidate;
    }
  }

  return bestMatch;
}

/**
 * Übersetzt einen einzelnen Monaco-Marker für HTML oder CSS in eine ermutigende,
 * anfängerfreundliche deutsche Lernhilfe (`DiagnosticItem`).
 *
 * Didaktischer Grundsatz:
 * Wir sagen niemals abwertend „Falsch!“, sondern erklären ruhig, was der Browser
 * erwartet und wie man die Stelle Schritt für Schritt löst.
 */
export function translateHtmlCssDiagnostic(
  marker: RawEditorMarker,
  language: HtmlCssLanguage,
  file?: string,
): DiagnosticItem {
  const severity = normalizeMarkerSeverity(marker.severity);
  const code = extractMarkerCode(marker.code);
  const codeText = code !== undefined ? String(code).toLowerCase() : '';
  const message = marker.message.trim();
  const lower = message.toLowerCase();
  const line = marker.startLineNumber;
  const column = marker.startColumn;

  const base: Omit<DiagnosticItem, 'germanExplanation' | 'hint'> = {
    severity,
    ...(file !== undefined ? { file } : {}),
    line,
    column,
    ...(code !== undefined ? { code } : {}),
    originalMessage: message,
  };

  if (language === 'css') {
    // 1. Unbekannte CSS-Eigenschaft (z. B. Tippfehler wie "colr" oder "font-szie")
    const unknownPropMatch = message.match(/unknown property:\s*['"]?([a-zA-Z0-9_-]+)['"]?/i);
    if (codeText === 'unknownproperties' || unknownPropMatch) {
      const propName = unknownPropMatch?.[1];
      const suggestion = propName ? suggestCssProperty(propName) : undefined;
      return {
        ...base,
        germanExplanation: propName
          ? `Die CSS-Eigenschaft „${propName}“ kennt der Browser leider noch nicht – oft steckt nur ein kleiner Tippfehler dahinter.`
          : 'Diese CSS-Eigenschaft kennt der Browser leider nicht – meist liegt nur ein kleiner Tippfehler vor.',
        hint: suggestion
          ? `Meintest du vielleicht „${suggestion}“? CSS-Eigenschaften werden immer auf Englisch und mit Bindestrich geschrieben.`
          : 'Prüfe die englische Schreibweise mit Bindestrich (z. B. „background-color“, „font-size“ oder „border-radius“).',
      };
    }

    // 2. Fehlendes Semikolon (;) am Zeilenende
    // Wichtig: VOR der Doppelpunkt-Prüfung, da "semi-colon expected" den Teilstring "colon expected" enthält!
    if (
      codeText === 'css-semicolonexpected' ||
      lower.includes('semi-colon expected') ||
      lower.includes('semicolon expected')
    ) {
      return {
        ...base,
        germanExplanation:
          'Hier fehlt wahrscheinlich ein Semikolon (;), damit der Browser erkennt, wo eine CSS-Zeile endet und die nächste beginnt.',
        hint: 'Setze ein Semikolon (;) ans Ende der vorherigen CSS-Anweisung, z. B.: font-size: 18px;',
      };
    }

    // 3. Fehlender Doppelpunkt (:) zwischen Eigenschaft und Wert
    if (codeText === 'css-colonexpected' || lower.includes('colon expected')) {
      return {
        ...base,
        germanExplanation:
          'Hier fehlt ein Doppelpunkt (:) zwischen der CSS-Eigenschaft und ihrem Wert.',
        hint: 'Trenne Eigenschaft und Wert immer mit einem Doppelpunkt – zum Beispiel: color: #2563eb;',
      };
    }

    // 4. Fehlende schließende geschweifte Klammer }
    if (codeText === 'css-rcurlyexpected' || lower.includes('} expected')) {
      return {
        ...base,
        germanExplanation:
          'Ein CSS-Block wurde mit „{“ geöffnet, aber die passende schließende geschweifte Klammer „}“ fehlt noch.',
        hint: 'Ergänze am Ende deiner CSS-Regel eine schließende geschweifte Klammer „}“.',
      };
    }

    // 5. Fehlende öffnende geschweifte Klammer {
    if (codeText === 'css-lcurlyexpected' || lower.includes('{ expected')) {
      return {
        ...base,
        germanExplanation:
          'Nach einem CSS-Selektor erwartet der Browser eine öffnende geschweifte Klammer „{“, in der deine Stil-Regeln stehen.',
        hint: 'Öffne nach dem Selektor einen Block mit geschweiften Klammern, z. B.: h1 { color: navy; }',
      };
    }

    // 6. Fehlender Eigenschaftswert nach dem Doppelpunkt
    if (
      codeText === 'css-propertyvalueexpected' ||
      lower.includes('property value expected')
    ) {
      return {
        ...base,
        germanExplanation:
          'Nach dem Doppelpunkt fehlt noch der eigentliche Wert für diese CSS-Eigenschaft.',
        hint: 'Trage nach dem Doppelpunkt einen passenden Wert ein – z. B. eine Farbe („#2563eb“), Größe („16px“) oder ein Schlüsselwort („center“).',
      };
    }

    // 7. Leerer CSS-Regelblock
    if (codeText === 'emptyrules' || lower.includes('empty ruleset')) {
      return {
        ...base,
        germanExplanation:
          'Dieser CSS-Block ist aktuell noch leer und verändert das Aussehen deiner Seite noch nicht.',
        hint: 'Füge zwischen „{“ und „}“ mindestens eine Eigenschaft hinzu (z. B. „padding: 12px;“) oder entferne den Block, falls du ihn nicht mehr brauchst.',
      };
    }

    // 8. Unnötige Einheit bei 0 (z. B. 0px)
    if (codeText === 'zerounits' || lower.includes('no unit for zero')) {
      return {
        ...base,
        germanExplanation:
          'Beim Wert „0“ brauchst du in CSS keine Einheit (wie px oder rem) anzugeben – Null ist in jeder Einheit gleich groß.',
        hint: 'Schreibe einfach „0“ statt „0px“ – das macht dein CSS kürzer und sauberer.',
      };
    }

    // 9. !important-Hinweis
    if (codeText === 'important' || lower.includes('!important')) {
      return {
        ...base,
        germanExplanation:
          '„!important“ überschreibt fast alle anderen CSS-Regeln – in größeren Projekten wird das später schnell schwer nachvollziehbar.',
        hint: 'Meist klappt es eleganter mit einem gezielteren Selektor, zum Beispiel über eine eigene Klasse wie „.button-aktiv“.',
      };
    }

    // 10. Selektor oder @-Regel erwartet (oft durch eine Klammer zu viel)
    if (
      codeText === 'css-ruleorselectorexpected' ||
      lower.includes('at-rule or selector expected') ||
      lower.includes('identifier expected') ||
      lower.includes('term expected')
    ) {
      return {
        ...base,
        germanExplanation:
          'An dieser Stelle erwartet CSS einen gültigen Selektor (wie „h1“ oder „.karte“) oder einen Wert.',
        hint: 'Schau kurz über diese Zeile: Steht dort vielleicht eine geschweifte Klammer „}“ zu viel oder wurde ein Selektor unvollständig geschrieben?',
      };
    }

    // 11. Unbekannte @-Regel
    if (codeText === 'unknownatrules' || lower.includes('unknown at rule')) {
      return {
        ...base,
        germanExplanation:
          'Diese @-Regel kennt CSS nicht – wahrscheinlich hat sich ein kleiner Tippfehler eingeschlichen.',
        hint: 'Häufige @-Regeln sind „@media“, „@keyframes“ oder „@import“. Prüfe kurz die Schreibweise.',
      };
    }

    // 12. Offener String / unerwartetes Dateiende
    if (
      lower.includes('string expected') ||
      lower.includes('unclosed string') ||
      lower.includes('unexpected end of file')
    ) {
      return {
        ...base,
        germanExplanation:
          'Ein Textwert oder ein CSS-Ausdruck wurde begonnen, aber noch nicht sauber abgeschlossen.',
        hint: 'Prüfe, ob alle Anführungszeichen ("..." oder \'...\') und Klammern paarweise geschlossen sind.',
      };
    }

    // Ermutigender Fallback für sonstige CSS-Diagnosen
    return {
      ...base,
      germanExplanation:
        'An dieser Stelle ist dem CSS-Prüfer ein Syntax-Hinweis aufgefallen, den der Browser noch nicht eindeutig versteht.',
      hint: `Schau dir Zeile ${line} (und die Zeile direkt darüber) in Ruhe an: Oft fehlt nur ein Doppelpunkt (:), ein Semikolon (;) oder eine geschweifte Klammer „}“.`,
    };
  }

  // --- HTML-Übersetzungen ---
  if (
    lower.includes('missing end tag') ||
    lower.includes('unclosed') ||
    lower.includes('open elements')
  ) {
    return {
      ...base,
      germanExplanation:
        'Ein HTML-Tag wurde geöffnet, aber noch nicht mit dem passenden schließenden Tag beendet.',
      hint: 'Jedes normale HTML-Tag bildet ein Paar – zum Beispiel <p>...</p> oder <div>...</div>. Ergänze das fehlende schließende Tag mit Schrägstrich (/).',
    };
  }

  if (lower.includes('stray end tag') || lower.includes('unexpected end tag')) {
    return {
      ...base,
      germanExplanation:
        'Hier steht ein schließendes HTML-Tag, zu dem kein passendes öffnendes Tag gefunden wurde.',
      hint: 'Prüfe, ob das öffnende Tag darüber fehlt, anders geschrieben ist oder ob dieses schließende Tag doppelt vorkommt.',
    };
  }

  if (lower.includes('duplicate attribute')) {
    return {
      ...base,
      germanExplanation:
        'Dasselbe HTML-Attribut wurde in diesem Tag doppelt angegeben.',
      hint: 'Jedes Attribut (wie „class“ oder „id“) darf pro Tag nur einmal stehen. Mehrere CSS-Klassen trennst du einfach mit einem Leerzeichen: class="karte aktiv".',
    };
  }

  if (lower.includes('attribute') && (lower.includes('quote') || lower.includes('value'))) {
    return {
      ...base,
      germanExplanation:
        'Bei einem HTML-Attribut fehlt noch der Wert oder ein schließendes Anführungszeichen.',
      hint: 'Schreibe Attribute immer im Muster name="wert", zum Beispiel: href="https://beispiel.de" oder class="titel".',
    };
  }

  // Ermutigender Fallback für sonstige HTML-Diagnosen
  return {
    ...base,
    germanExplanation:
      'In deinem HTML ist dem Editor an dieser Stelle ein kleiner Struktur-Hinweis aufgefallen.',
    hint: `Prüfe Zeile ${line}: Sind alle spitzen Klammern (< und >), Anführungszeichen ("...") und schließenden Tags (</...>) vollständig?`,
  };
}

/**
 * Freundlicher Fallback-Übersetzer für Sprachen, deren eigene Übersetzer
 * erst in den späteren Phasen (TypeScript, Python, SQL) hinzukommen.
 */
export function translateGenericDiagnostic(
  marker: RawEditorMarker,
  language: string,
  file?: string,
): DiagnosticItem {
  const severity = normalizeMarkerSeverity(marker.severity);
  const code = extractMarkerCode(marker.code);
  const message = marker.message.trim();
  const languageLabel = language.toUpperCase();

  return {
    severity,
    ...(file !== undefined ? { file } : {}),
    line: marker.startLineNumber,
    column: marker.startColumn,
    ...(code !== undefined ? { code } : {}),
    originalMessage: message,
    germanExplanation: `In deinem ${languageLabel}-Code gibt es in Zeile ${marker.startLineNumber} einen Hinweis, der sich lohnt kurz anzuschauen.`,
    hint: 'Klappe unten die Originalmeldung auf und prüfe besonders Klammern, Anführungszeichen und Schreibweisen rund um diese Zeile.',
  };
}

/**
 * Hilfsfunktion: Ersetzt Zeichen eines Textbereichs durch Leerzeichen, behält aber
 * alle Zeilenumbrüche bei. So bleiben Zeilen- und Spaltennummern exakt erhalten!
 */
function maskPreservingNewlines(text: string): string {
  return text.replace(/[^\n]/g, ' ');
}

/**
 * Wandelt einen 0-basierten Zeichen-Index in 1-basierte Zeile und Spalte um.
 */
function indexToLineColumn(source: string, index: number): { line: number; column: number } {
  let line = 1;
  let lastNewlineIndex = -1;

  for (let i = 0; i < index && i < source.length; i += 1) {
    if (source[i] === '\n') {
      line += 1;
      lastNewlineIndex = i;
    }
  }

  return {
    line,
    column: index - lastNewlineIndex,
  };
}

/**
 * Entfernt HTML-Kommentare sowie den Inhalt von `<script>` und `<style>`,
 * behält dabei aber Zeilenumbrüche für präzise Zeilennummern bei.
 */
function sanitizeHtmlForStaticScan(html: string): string {
  // 1. HTML-Kommentare maskieren
  let sanitized = html.replace(/<!--[\s\S]*?(?:-->|$)/g, (match) =>
    maskPreservingNewlines(match),
  );

  // 2. Inhalt innerhalb von <script>...</script> und <style>...</style> maskieren
  sanitized = sanitized.replace(
    /(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\2\s*>)/gi,
    (_full, openTag: string, _tagName: string, body: string, closeTag: string) =>
      `${openTag}${maskPreservingNewlines(body)}${closeTag}`,
  );

  return sanitized;
}

/**
 * Leichtgewichtige statische Anfänger-Prüfung für HTML.
 *
 * Warum zusätzlich zu Monaco?
 * Browser (und der HTML-Language-Server) verzeihen oft fehlende schließende Tags
 * wie `<h1>Hallo` oder `<div><p>Text</div>`. Für Lernende ist es aber enorm hilfreich,
 * genau auf solche offenen oder vertauschten Tags hingewiesen zu werden.
 */
export function runHtmlStaticChecks(code: string, file?: string): DiagnosticItem[] {
  const diagnostics: DiagnosticItem[] = [];
  const sanitized = sanitizeHtmlForStaticScan(code);
  const stack: Array<{ tag: string; line: number; column: number }> = [];

  let i = 0;
  const len = sanitized.length;

  while (i < len) {
    const ltIndex = sanitized.indexOf('<', i);
    if (ltIndex === -1) {
      break;
    }

    // Deklarationen wie <!DOCTYPE html> oder <?xml ...?> überspringen
    const nextChar = sanitized[ltIndex + 1];
    if (nextChar === '!' || nextChar === '?') {
      const gtIndex = sanitized.indexOf('>', ltIndex + 2);
      i = gtIndex === -1 ? len : gtIndex + 1;
      continue;
    }

    // Prüfen, ob nach `<` wirklich ein Tag beginnt (`<div` oder `</div`), nicht z. B. `3 < 5`
    const isClosing = nextChar === '/';
    const nameStart = isClosing ? ltIndex + 2 : ltIndex + 1;
    if (nameStart >= len || !/[a-zA-Z]/.test(sanitized[nameStart])) {
      i = ltIndex + 1;
      continue;
    }

    let nameEnd = nameStart;
    while (nameEnd < len && /[a-zA-Z0-9:-]/.test(sanitized[nameEnd])) {
      nameEnd += 1;
    }
    const tagName = sanitized.slice(nameStart, nameEnd).toLowerCase();
    const { line, column } = indexToLineColumn(code, ltIndex);

    // Nach dem schließenden `>` suchen – dabei Anführungszeichen in Attributen beachten
    let cursor = nameEnd;
    let inQuote: '"' | "'" | null = null;
    let foundGt = false;
    let hitUnexpectedLt = false;

    while (cursor < len) {
      const ch = sanitized[cursor];
      if (inQuote) {
        if (ch === inQuote) {
          inQuote = null;
        }
      } else if (ch === '"' || ch === "'") {
        inQuote = ch;
      } else if (ch === '>') {
        foundGt = true;
        break;
      } else if (ch === '<') {
        hitUnexpectedLt = true;
        break;
      }
      cursor += 1;
    }

    if (inQuote !== null) {
      diagnostics.push({
        severity: 'error',
        ...(file !== undefined ? { file } : {}),
        line,
        column,
        code: 'codepfad-html-unclosed-quote',
        originalMessage: `Unclosed attribute quote (${inQuote}) in <${tagName}>`,
        germanExplanation: `Im Tag <${tagName}> wurde ein Anführungszeichen (${inQuote}) geöffnet, aber nicht wieder geschlossen.`,
        hint: `Setze ein schließendes ${inQuote} direkt hinter den Attributwert, bevor das Tag mit > endet.`,
      });
      break;
    }

    if (!foundGt || hitUnexpectedLt) {
      diagnostics.push({
        severity: 'error',
        ...(file !== undefined ? { file } : {}),
        line,
        column,
        code: 'codepfad-html-unclosed-bracket',
        originalMessage: `Unclosed tag bracket for <${isClosing ? '/' : ''}${tagName}>`,
        germanExplanation: `Das Tag <${isClosing ? '/' : ''}${tagName}> in Zeile ${line} wurde mit „<“ begonnen, aber die schließende spitze Klammer „>“ fehlt.`,
        hint: `Ergänze eine schließende spitze Klammer „>“ am Ende des Tags.`,
      });
      i = hitUnexpectedLt ? cursor : len;
      continue;
    }

    const insideTag = sanitized.slice(nameEnd, cursor);
    const isSelfClosing = !isClosing && /\/\s*$/.test(insideTag);

    if (isClosing) {
      if (HTML_VOID_ELEMENTS.has(tagName)) {
        diagnostics.push({
          severity: 'warning',
          ...(file !== undefined ? { file } : {}),
          line,
          column,
          code: 'codepfad-html-void-closing-tag',
          originalMessage: `Void element <${tagName}> does not need a closing tag </${tagName}>`,
          germanExplanation: `Das Tag <${tagName}> ist ein selbstschließendes HTML-Element und braucht kein eigenes </${tagName}>.`,
          hint: `Du kannst </${tagName}> einfach entfernen – <${tagName}> funktioniert ganz allein.`,
        });
      } else {
        // Prüfen, ob das passende öffnende Tag auf dem Stack liegt
        let matchIndex = -1;
        for (let s = stack.length - 1; s >= 0; s -= 1) {
          if (stack[s].tag === tagName) {
            matchIndex = s;
            break;
          }
        }

        if (matchIndex === -1) {
          const currentOpen = stack[stack.length - 1];
          diagnostics.push({
            severity: 'error',
            ...(file !== undefined ? { file } : {}),
            line,
            column,
            code: 'codepfad-html-unexpected-closing-tag',
            originalMessage: `Unexpected closing tag </${tagName}> without matching opening tag`,
            germanExplanation: `Hier steht das schließende Tag </${tagName}>, aber weiter oben ist kein passendes <${tagName}> geöffnet.`,
            hint: currentOpen
              ? `Aktuell wartet noch <${currentOpen.tag}> (aus Zeile ${currentOpen.line}) auf ein </${currentOpen.tag}>. Hast du dich vielleicht beim Tag-Namen vertippt?`
              : `Prüfe, ob das öffnende <${tagName}> fehlt oder ob </${tagName}> hier doppelt steht.`,
          });
        } else {
          // Alle dazwischen noch offenen inneren Tags als ungeschlossen melden
          while (stack.length - 1 > matchIndex) {
            const unclosed = stack.pop();
            if (unclosed) {
              diagnostics.push({
                severity: 'error',
                ...(file !== undefined ? { file } : {}),
                line: unclosed.line,
                column: unclosed.column,
                code: 'codepfad-html-unclosed-tag',
                originalMessage: `Unclosed HTML tag <${unclosed.tag}> before </${tagName}>`,
                germanExplanation: `Das Tag <${unclosed.tag}> wurde in Zeile ${unclosed.line} geöffnet, aber vor </${tagName}> nicht wieder geschlossen.`,
                hint: `Füge ein schließendes </${unclosed.tag}> ein, bevor der äußere Bereich mit </${tagName}> endet.`,
              });
            }
          }
          // Passendes öffnendes Tag sauber vom Stack nehmen
          stack.pop();
        }
      }
    } else if (!isSelfClosing && !HTML_VOID_ELEMENTS.has(tagName)) {
      stack.push({ tag: tagName, line, column });
    }

    i = cursor + 1;
  }

  // Alle am Dateiende noch offenen Tags melden
  for (const unclosed of stack) {
    diagnostics.push({
      severity: 'error',
      ...(file !== undefined ? { file } : {}),
      line: unclosed.line,
      column: unclosed.column,
      code: 'codepfad-html-unclosed-tag',
      originalMessage: `Unclosed HTML tag <${unclosed.tag}>`,
      germanExplanation: `Das Tag <${unclosed.tag}> wurde in Zeile ${unclosed.line} geöffnet, aber bis zum Ende der Datei nicht wieder mit </${unclosed.tag}> geschlossen.`,
      hint: `Ergänze ein passendes </${unclosed.tag}> an der Stelle, an der der Inhalt von <${unclosed.tag}> aufhören soll.`,
    });
  }

  return diagnostics;
}

/**
 * Entfernt CSS-Kommentare und maskiert Strings, behält dabei aber Zeilenumbrüche
 * und Anführungszeichen-Struktur für stabile Zeilen-/Spaltenangaben bei.
 */
function sanitizeCssForStaticScan(css: string): string {
  let result = '';
  let i = 0;
  const len = css.length;

  while (i < len) {
    const ch = css[i];
    const next = css[i + 1];

    // Blockkommentar /* ... */
    if (ch === '/' && next === '*') {
      const end = css.indexOf('*/', i + 2);
      const commentSlice = end === -1 ? css.slice(i) : css.slice(i, end + 2);
      result += maskPreservingNewlines(commentSlice);
      i = end === -1 ? len : end + 2;
      continue;
    }

    // Strings "..." oder '...' maskieren, damit `{`, `}`, `:` darin nicht stören
    if (ch === '"' || ch === "'") {
      const quote = ch;
      result += quote;
      i += 1;
      while (i < len) {
        const inner = css[i];
        if (inner === '\\' && i + 1 < len) {
          result += '  ';
          i += 2;
          continue;
        }
        if (inner === quote) {
          result += quote;
          i += 1;
          break;
        }
        result += inner === '\n' ? '\n' : ' ';
        i += 1;
      }
      continue;
    }

    result += ch;
    i += 1;
  }

  return result;
}

/**
 * Leichtgewichtige statische Anfänger-Prüfung für CSS:
 * - Erkennt offene `{`-Blöcke und überzählige `}`-Klammern
 * - Erkennt fehlende Doppelpunkte (`:`) in Deklarationen (z. B. `color red;`)
 * - Erkennt fehlende Semikolons (`;`) zwischen zwei aufeinanderfolgenden Deklarationen
 */
export function runCssStaticChecks(code: string, file?: string): DiagnosticItem[] {
  const diagnostics: DiagnosticItem[] = [];
  const sanitized = sanitizeCssForStaticScan(code);

  // 1. Geschweifte Klammern prüfen und Blatt-Deklarationsblöcke sammeln
  interface OpenBrace {
    index: number;
    line: number;
    column: number;
    hasNestedBrace: boolean;
  }

  const braceStack: OpenBrace[] = [];
  const leafBlocks: Array<{ start: number; end: number }> = [];

  for (let i = 0; i < sanitized.length; i += 1) {
    const ch = sanitized[i];
    if (ch === '{') {
      if (braceStack.length > 0) {
        braceStack[braceStack.length - 1].hasNestedBrace = true;
      }
      const pos = indexToLineColumn(code, i);
      braceStack.push({
        index: i,
        line: pos.line,
        column: pos.column,
        hasNestedBrace: false,
      });
    } else if (ch === '}') {
      const opened = braceStack.pop();
      if (!opened) {
        const pos = indexToLineColumn(code, i);
        diagnostics.push({
          severity: 'error',
          ...(file !== undefined ? { file } : {}),
          line: pos.line,
          column: pos.column,
          code: 'codepfad-css-unexpected-rcurly',
          originalMessage: 'Unexpected closing brace "}" without matching "{"',
          germanExplanation:
            'Hier steht eine schließende geschweifte Klammer „}“, zu der es keine passende öffnende Klammer „{“ gibt.',
          hint: 'Prüfe, ob diese Klammer „}“ zu viel ist oder ob weiter oben eine öffnende Klammer „{“ vergessen wurde.',
        });
      } else if (!opened.hasNestedBrace) {
        leafBlocks.push({ start: opened.index + 1, end: i });
      }
    }
  }

  // Nicht geschlossene `{`-Blöcke melden (und ihren Inhalt trotzdem auf :/; prüfen)
  for (const unclosed of braceStack) {
    diagnostics.push({
      severity: 'error',
      ...(file !== undefined ? { file } : {}),
      line: unclosed.line,
      column: unclosed.column,
      code: 'codepfad-css-unclosed-block',
      originalMessage: `Unclosed CSS block "{" opened on line ${unclosed.line}`,
      germanExplanation: `Du hast in Zeile ${unclosed.line} einen CSS-Block mit „{“ geöffnet, aber noch nicht wieder mit „}“ geschlossen.`,
      hint: 'Füge am Ende dieser CSS-Regel eine schließende geschweifte Klammer „}“ hinzu, damit der Browser weiß, wo der Block endet.',
    });

    if (!unclosed.hasNestedBrace) {
      leafBlocks.push({ start: unclosed.index + 1, end: sanitized.length });
    }
  }

  // 2. Deklarationszeilen innerhalb jedes Blatt-Blocks auf fehlendes `:` und `;` prüfen
  const rawLines = code.split('\n');

  for (const block of leafBlocks) {
    const blockStartPos = indexToLineColumn(code, block.start);
    const blockStartLine = blockStartPos.line;
    const blockBody = sanitized.slice(block.start, block.end);
    const blockLines = blockBody.split('\n');

    let parenDepth = 0;
    let previousLineEndedCleanly = true;
    let previousDeclWithoutSemicolon: { line: number; column: number } | null = null;

    for (let offset = 0; offset < blockLines.length; offset += 1) {
      const lineNumber = blockStartLine + offset;
      const sanitizedLine = blockLines[offset];
      const trimmed = sanitizedLine.trim();

      if (!trimmed) {
        continue;
      }

      const startsNewDeclaration = /^(--[a-zA-Z0-9_-]+|[a-zA-Z][a-zA-Z0-9-]*)\s*:/.test(trimmed);

      // Fehlendes Semikolon an der vorherigen Deklaration erkennen, sobald die nächste Deklaration beginnt
      if (previousDeclWithoutSemicolon && startsNewDeclaration && parenDepth === 0) {
        diagnostics.push({
          severity: 'error',
          ...(file !== undefined ? { file } : {}),
          line: previousDeclWithoutSemicolon.line,
          column: previousDeclWithoutSemicolon.column,
          code: 'codepfad-css-missing-semicolon',
          originalMessage: `Missing semicolon ";" at end of CSS declaration on line ${previousDeclWithoutSemicolon.line}`,
          germanExplanation: `Am Ende von Zeile ${previousDeclWithoutSemicolon.line} fehlt ein Semikolon (;), bevor in Zeile ${lineNumber} die nächste CSS-Eigenschaft beginnt.`,
          hint: `Setze ein Semikolon (;) ans Ende von Zeile ${previousDeclWithoutSemicolon.line}, damit beide CSS-Eigenschaften richtig angewendet werden.`,
        });
        previousDeclWithoutSemicolon = null;
      }

      // Fehlender Doppelpunkt in einer einzelnen Deklarationszeile (z. B. `color red;`)
      if (parenDepth === 0 && previousLineEndedCleanly && !trimmed.includes(':')) {
        const missingColonMatch = trimmed.match(
          /^(--[a-zA-Z0-9_-]+|[a-zA-Z][a-zA-Z0-9-]*)\s+([^;{}]+);?$/,
        );
        if (missingColonMatch) {
          const propCandidate = missingColonMatch[1];
          const valueCandidate = missingColonMatch[2].trim();
          const firstNonSpace = sanitizedLine.search(/\S/);
          const baseColumn = offset === 0 ? blockStartPos.column : 1;
          diagnostics.push({
            severity: 'error',
            ...(file !== undefined ? { file } : {}),
            line: lineNumber,
            column: firstNonSpace >= 0 ? baseColumn + firstNonSpace : baseColumn,
            code: 'codepfad-css-missing-colon',
            originalMessage: `Missing colon ":" between property "${propCandidate}" and value`,
            germanExplanation: `In Zeile ${lineNumber} fehlt der Doppelpunkt (:) zwischen der Eigenschaft „${propCandidate}“ und ihrem Wert.`,
            hint: `Schreibe stattdessen mit Doppelpunkt: ${propCandidate}: ${valueCandidate};`,
          });
        }
      }

      // Klammer-Tiefe `(...)` aktualisieren, damit mehrzeilige Werte wie linear-gradient(...) nicht stören
      for (const ch of sanitizedLine) {
        if (ch === '(') parenDepth += 1;
        else if (ch === ')' && parenDepth > 0) parenDepth -= 1;
      }

      const endsWithSemicolon = trimmed.endsWith(';');
      const endsWithComma = trimmed.endsWith(',');

      if (startsNewDeclaration && !endsWithSemicolon && !endsWithComma && parenDepth === 0) {
        const originalLineText = rawLines[lineNumber - 1] ?? '';
        previousDeclWithoutSemicolon = {
          line: lineNumber,
          column: originalLineText.trimEnd().length + 1,
        };
      } else if (endsWithSemicolon) {
        previousDeclWithoutSemicolon = null;
      }

      previousLineEndedCleanly = endsWithSemicolon && parenDepth === 0;
    }
  }

  return diagnostics;
}

/**
 * Bestimmt eine grobe Fehlerkategorie, um doppelte Meldungen aus Monaco-Markern
 * und statischer Prüfung auf derselben Zeile elegant zusammenzuführen.
 */
function getDiagnosticCategory(item: DiagnosticItem): string {
  const code = String(item.code ?? '').toLowerCase();
  const msg = item.originalMessage.toLowerCase();

  if (code.includes('semicolon') || msg.includes('semi-colon') || msg.includes('semicolon')) {
    return 'semicolon';
  }
  if (code.includes('colon') || msg.includes('colon')) {
    return 'colon';
  }
  if (code.includes('rcurly') || code.includes('unclosed-block') || msg.includes('} expected')) {
    return 'brace';
  }
  if (code.includes('unclosed-tag') || msg.includes('missing end tag') || msg.includes('unclosed')) {
    return 'html-tag';
  }
  return `other:${item.line ?? 0}:${msg.slice(0, 24)}`;
}

/**
 * Kombiniert übersetzte Monaco-Marker und statische Anfänger-Prüfungen zu einer
 * sauberen, deduplizierten und nach Zeilennummer sortierten Diagnoseliste.
 */
export function analyzeHtmlCssDiagnostics(options: {
  code: string;
  language: HtmlCssLanguage;
  markers?: RawEditorMarker[];
  file?: string;
}): DiagnosticItem[] {
  const { code, language, markers = [], file } = options;

  const translatedMarkers = markers.map((marker) =>
    translateHtmlCssDiagnostic(marker, language, file),
  );

  const staticItems =
    language === 'html' ? runHtmlStaticChecks(code, file) : runCssStaticChecks(code, file);

  const combined: DiagnosticItem[] = [...translatedMarkers];

  for (const staticItem of staticItems) {
    const staticCategory = getDiagnosticCategory(staticItem);
    const alreadyCovered = translatedMarkers.some((markerItem) => {
      const markerCategory = getDiagnosticCategory(markerItem);
      if (markerCategory !== staticCategory) {
        return false;
      }
      if (markerItem.line === undefined || staticItem.line === undefined) {
        return true;
      }
      // Bei Semikolon- oder Klammerfehlern markiert Monaco oft die Folgezeile
      const lineDiff = Math.abs(markerItem.line - staticItem.line);
      return staticCategory === 'semicolon' || staticCategory === 'brace'
        ? lineDiff <= 1
        : lineDiff === 0;
    });

    if (!alreadyCovered) {
      combined.push(staticItem);
    }
  }

  const severityOrder: Record<DiagnosticSeverity, number> = {
    error: 0,
    warning: 1,
    info: 2,
  };

  combined.sort((a, b) => {
    const lineDiff = (a.line ?? Number.MAX_SAFE_INTEGER) - (b.line ?? Number.MAX_SAFE_INTEGER);
    if (lineDiff !== 0) return lineDiff;
    const colDiff = (a.column ?? Number.MAX_SAFE_INTEGER) - (b.column ?? Number.MAX_SAFE_INTEGER);
    if (colDiff !== 0) return colDiff;
    return severityOrder[a.severity] - severityOrder[b.severity];
  });

  return combined;
}
