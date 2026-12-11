/**
 * Erzeugt ein sicheres, in sich geschlossenes HTML5-Dokument (`srcdoc`)
 * für die HTML/CSS-Live-Vorschau von CodePfad.
 *
 * Sicherheits- und Architekturprinzipien:
 * 1. 100 % lokal: Keine externen URLs, keine CDN-Skripte, keine Webfonts.
 * 2. Isolation: Das Dokument läuft später in einem `<iframe sandbox="allow-scripts">`
 *    OHNE `allow-same-origin`. Die Vorschau hat dadurch eine eigene anonyme Herkunft
 *    (`null`) und kann niemals auf die Haupt-App, `localStorage` oder IndexedDB zugreifen.
 * 3. Sicheres Escaping: `</style>` innerhalb von Benutzer-CSS und `</script>` innerhalb
 *    von Zusatzskripten werden entschärft, damit Eingaben nicht aus ihren HTML-Tags ausbrechen.
 * 4. Konsolen-Brücke: Ein kleines Inline-Skript fängt `console.*`-Ausgaben und
 *    Laufzeitfehler ab und sendet sie zusammen mit einer eindeutigen `runId` per
 *    `window.parent.postMessage(...)` an die Haupt-App.
 */

/** Feste Kennung, mit der sich Nachrichten aus der CodePfad-Sandbox ausweisen. */
export const SANDBOX_MESSAGE_SOURCE = 'codepfad-sandbox' as const;

/** Eingabeparameter zum Zusammenbauen eines Vorschau-Dokuments. */
export interface BuildHtmlCssSrcDocOptions {
  /** HTML-Code der lernenden Person (entweder ein Body-Fragment oder ein komplettes HTML-Dokument). */
  html: string;
  /** CSS-Code der lernenden Person aus dem Stylesheet-Tab. */
  css: string;
  /**
   * Eindeutige Kennung für diesen konkreten Vorschau-Durchlauf.
   * Hilft der Haupt-App, verspätete Nachrichten aus veralteten Iframe-Ständen zu verwerfen.
   */
  runId: string;
  /** Optionales zusätzliches JavaScript (z. B. für spätere interaktive Lern-Aufgaben oder Tests). */
  extraScript?: string;
}

/**
 * Minimaler, nicht-aufdringlicher Basis-Reset für die Vorschau.
 *
 * Warum `@layer codepfad-reset`?
 * CSS Cascade Layers sorgen dafür, dass alle ungeschichteten (normalen) CSS-Regeln
 * der lernenden Person diesen Basis-Reset automatisch überschreiben – selbst bei
 * niedriger Selektor-Spezifität. So funktioniert z. B. `body { padding: 0; }` immer.
 */
const BASE_RESET_CSS = `@layer codepfad-reset {
  *, *::before, *::after {
    box-sizing: border-box;
  }
  html {
    -webkit-text-size-adjust: 100%;
  }
  body {
    margin: 0;
    padding: 16px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    line-height: 1.5;
    color: #0f172a;
    background-color: #ffffff;
  }
  img, svg, video, canvas {
    max-width: 100%;
    height: auto;
  }
}`;

/**
 * Entschärft `</style` (unabhängig von Groß-/Kleinschreibung) im CSS-Quelltext.
 *
 * Hintergrund:
 * Der HTML-Parser beendet einen `<style>`-Block sofort, sobald er die Zeichenfolge
 * `</style` sieht – selbst wenn sie eigentlich in einem CSS-Kommentar oder String steht
 * (z. B. `content: "</style><script>...</script>"`). Durch `<\/style` bleibt gültiges CSS
 * erhalten, aber der HTML-Parser schließt den `<style>`-Tag nicht vorzeitig.
 */
export function escapeStyleContent(css: string): string {
  return css.replace(/<\/(style)/gi, '<\\/$1');
}

/**
 * Entschärft `</script` (unabhängig von Groß-/Kleinschreibung) in Inline-Skripten,
 * damit ein Skript-Block nicht vorzeitig im HTML-Parser geschlossen werden kann.
 */
export function escapeScriptContent(script: string): string {
  return script.replace(/<\/(script)/gi, '<\\/$1');
}

/**
 * Serialisiert einen String sicher für die direkte Einbettung in ein `<script>`-Tag.
 * Neben `JSON.stringify` wird `<` als `\u003c` kodiert, sodass selbst `</script>`
 * in einer `runId` den Skript-Block niemals verlassen kann.
 */
function serializeForInlineScript(value: string): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

/**
 * Baut das kleine Inline-Brückenskript für die Sandbox.
 *
 * Warum `postMessage(..., '*')`?
 * Da das Vorschau-Iframe ohne `allow-same-origin` läuft, besitzt es eine anonyme
 * Herkunft (`"null"`) und kennt die Origin der Haupt-App nicht. Die Sicherheit wird
 * stattdessen auf Empfängerseite garantiert: Die Haupt-App prüft streng
 * `event.source`, `data.source === 'codepfad-sandbox'` und die aktuelle `runId`.
 */
function buildBridgeScript(runId: string): string {
  const safeSource = serializeForInlineScript(SANDBOX_MESSAGE_SOURCE);
  const safeRunId = serializeForInlineScript(runId);

  return `<script data-codepfad-bridge>
(function () {
  var SOURCE = ${safeSource};
  var RUN_ID = ${safeRunId};

  function send(payload) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(payload, '*');
      }
    } catch (_err) {
      // Ignorieren, falls das Elternfenster nicht erreichbar ist.
    }
  }

  function formatValue(value) {
    if (typeof value === 'string') return value;
    if (value === null) return 'null';
    if (value === undefined) return 'undefined';
    if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
      return String(value);
    }
    if (typeof value === 'symbol') {
      return value.toString();
    }
    if (value instanceof Error) {
      return value.name + ': ' + value.message;
    }
    if (typeof Node !== 'undefined' && value instanceof Node) {
      if (value.nodeType === 1 && value.tagName) {
        var tag = value.tagName.toLowerCase();
        var idAttr = value.id ? '#' + value.id : '';
        return '<' + tag + idAttr + '>';
      }
      return value.nodeName || String(value);
    }
    try {
      var seen = new WeakSet();
      return JSON.stringify(value, function (_key, nested) {
        if (typeof nested === 'object' && nested !== null) {
          if (seen.has(nested)) return '[Zirkuläre Referenz]';
          seen.add(nested);
        }
        if (typeof nested === 'bigint') {
          return nested.toString() + 'n';
        }
        return nested;
      });
    } catch (_err) {
      return String(value);
    }
  }

  var levels = ['log', 'info', 'warn', 'error'];
  for (var i = 0; i < levels.length; i++) {
    (function (level) {
      var original = typeof console !== 'undefined' && typeof console[level] === 'function'
        ? console[level].bind(console)
        : null;

      if (typeof console !== 'undefined') {
        console[level] = function () {
          var formattedArgs = [];
          for (var j = 0; j < arguments.length; j++) {
            formattedArgs.push(formatValue(arguments[j]));
          }
          send({
            source: SOURCE,
            runId: RUN_ID,
            type: 'console',
            level: level,
            args: formattedArgs,
            message: formattedArgs.join(' '),
            timestamp: Date.now()
          });
          if (original) {
            try {
              original.apply(console, arguments);
            } catch (_err) {
              // Original-Konsole darf Sandbox nicht zum Absturz bringen.
            }
          }
        };
      }
    })(levels[i]);
  }

  window.onerror = function (message, _sourceUrl, line, column, error) {
    var text = error instanceof Error
      ? error.name + ': ' + error.message
      : String(message || 'Unbekannter Laufzeitfehler');
    send({
      source: SOURCE,
      runId: RUN_ID,
      type: 'error',
      message: text,
      line: typeof line === 'number' && line > 0 ? line : undefined,
      column: typeof column === 'number' && column > 0 ? column : undefined,
      timestamp: Date.now()
    });
    return false;
  };

  window.addEventListener('unhandledrejection', function (event) {
    var reason = event && 'reason' in event ? event.reason : 'Unbehandelte Promise-Ablehnung';
    send({
      source: SOURCE,
      runId: RUN_ID,
      type: 'error',
      message: 'Unbehandelte Promise-Ablehnung: ' + formatValue(reason),
      timestamp: Date.now()
    });
  });

  function notifyReady() {
    send({
      source: SOURCE,
      runId: RUN_ID,
      type: 'ready',
      timestamp: Date.now()
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', notifyReady, { once: true });
  } else {
    notifyReady();
  }
})();
</script>`;
}

/**
 * Prüft, ob der HTML-Text bereits ein vollständiges Dokument (`<!DOCTYPE html>` oder `<html>`) ist.
 */
function isFullHtmlDocument(html: string): boolean {
  return /^\s*(?:<!doctype\s+html\b|<html\b)/i.test(html);
}

/**
 * Erzeugt ein vollständiges, sicheres HTML5-`srcdoc`-Dokument aus HTML, CSS, `runId`
 * und optionalem Zusatzskript.
 *
 * Unterstützt beide Eingabeformen nahtlos:
 * - **Body-Fragmente** (z. B. `<h1>Hallo</h1><p>Welt</p>`) werden in ein sauberes
 *   HTML5-Grundgerüst verpackt.
 * - **Vollständige HTML-Dokumente** (z. B. `<!DOCTYPE html><html>...</html>`) behalten
 *   ihre eigenen `<html ...>`-, `<head>`- und `<body>`-Strukturen und bekommen
 *   Brückenskript, Basis-Reset und Benutzer-CSS sauber injiziert.
 */
export function buildHtmlCssSrcDoc({
  html,
  css,
  runId,
  extraScript,
}: BuildHtmlCssSrcDocOptions): string {
  const bridgeScriptTag = buildBridgeScript(runId);
  const resetStyleTag = `<style data-codepfad-reset>\n${BASE_RESET_CSS}\n</style>`;
  const escapedCss = escapeStyleContent(css);
  const userStyleTag =
    escapedCss.trim().length > 0
      ? `<style data-codepfad-user>\n${escapedCss}\n</style>`
      : '';
  const extraScriptTag =
    extraScript && extraScript.trim().length > 0
      ? `<script data-codepfad-extra>\n${escapeScriptContent(extraScript)}\n</script>`
      : '';

  if (isFullHtmlDocument(html)) {
    return injectIntoFullDocument({
      html,
      bridgeScriptTag,
      resetStyleTag,
      userStyleTag,
      extraScriptTag,
    });
  }

  const headParts = [
    '<meta charset="UTF-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    bridgeScriptTag,
    resetStyleTag,
    userStyleTag,
  ].filter(Boolean);

  const bodyParts = [html, extraScriptTag].filter(Boolean);

  return `<!DOCTYPE html>
<html lang="de">
<head>
${headParts.join('\n')}
</head>
<body>
${bodyParts.join('\n')}
</body>
</html>`;
}

interface FullDocumentInjectionParts {
  html: string;
  bridgeScriptTag: string;
  resetStyleTag: string;
  userStyleTag: string;
  extraScriptTag: string;
}

/**
 * Injiziert Brücke, Reset, Benutzer-CSS und optionales Zusatzskript in ein bereits
 * vollständiges HTML-Dokument.
 *
 * Wichtig: Wir übergeben bei `String.prototype.replace` bewusst Replacer-Funktionen
 * (`() => ...`), damit Zeichenfolgen wie `$&` oder `$$` im Benutzer-CSS niemals als
 * RegExp-Platzhalter interpretiert werden.
 */
function injectIntoFullDocument({
  html,
  bridgeScriptTag,
  resetStyleTag,
  userStyleTag,
  extraScriptTag,
}: FullDocumentInjectionParts): string {
  let doc = html;

  // Stelle sicher, dass der Browser im modernen Standards-Mode rendert.
  if (!/^\s*<!doctype\s+html\b/i.test(doc)) {
    doc = `<!DOCTYPE html>\n${doc}`;
  }

  const hasOpenHead = /<head\b[^>]*>/i.test(doc);
  const hasCloseHead = /<\/head>/i.test(doc);

  if (hasOpenHead) {
    // Brückenskript und Basis-Reset möglichst früh im `<head>` platzieren,
    // damit auch Inline-Skripte im Dokument abgefangen werden.
    doc = doc.replace(
      /<head\b[^>]*>/i,
      (match) =>
        hasCloseHead || !userStyleTag
          ? `${match}\n${bridgeScriptTag}\n${resetStyleTag}`
          : `${match}\n${bridgeScriptTag}\n${resetStyleTag}\n${userStyleTag}`,
    );

    if (userStyleTag && hasCloseHead) {
      doc = doc.replace(/<\/head>/i, (match) => `${userStyleTag}\n${match}`);
    }
  } else {
    const synthesizedHead = [
      '<head>',
      '<meta charset="UTF-8" />',
      '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      bridgeScriptTag,
      resetStyleTag,
      userStyleTag,
      '</head>',
    ]
      .filter(Boolean)
      .join('\n');

    if (/<body\b[^>]*>/i.test(doc)) {
      doc = doc.replace(/<body\b[^>]*>/i, (match) => `${synthesizedHead}\n${match}`);
    } else if (/<html\b[^>]*>/i.test(doc)) {
      doc = doc.replace(/<html\b[^>]*>/i, (match) => `${match}\n${synthesizedHead}`);
    } else {
      doc = `${synthesizedHead}\n${doc}`;
    }
  }

  if (extraScriptTag) {
    if (/<\/body>/i.test(doc)) {
      doc = doc.replace(/<\/body>/i, (match) => `${extraScriptTag}\n${match}`);
    } else if (/<\/html>/i.test(doc)) {
      doc = doc.replace(/<\/html>/i, (match) => `${extraScriptTag}\n${match}`);
    } else {
      doc = `${doc}\n${extraScriptTag}`;
    }
  }

  return doc;
}
