import { describe, expect, it } from 'vitest';
import {
  SANDBOX_MESSAGE_SOURCE,
  buildHtmlCssSrcDoc,
  escapeScriptContent,
  escapeStyleContent,
} from './buildSrcDoc';
import {
  createRunId,
  parseSandboxMessageEvent,
  parseSandboxPayload,
  sandboxMessageToConsoleEntry,
} from './htmlCssRunner';

describe('buildHtmlCssSrcDoc', () => {
  it('verpackt ein HTML-Fragment in ein vollständiges HTML5-Dokument mit Reset, CSS und Brücke', () => {
    const srcDoc = buildHtmlCssSrcDoc({
      html: '<h1>Hallo CodePfad</h1><p>Willkommen!</p>',
      css: 'h1 { color: #2563eb; }',
      runId: 'run-42',
    });

    expect(srcDoc).toMatch(/^<!DOCTYPE html>/i);
    expect(srcDoc).toContain('<html lang="de">');
    expect(srcDoc).toContain('<meta charset="UTF-8" />');
    expect(srcDoc).toContain('data-codepfad-reset');
    expect(srcDoc).toContain('data-codepfad-user');
    expect(srcDoc).toContain('h1 { color: #2563eb; }');
    expect(srcDoc).toContain('<h1>Hallo CodePfad</h1><p>Willkommen!</p>');
    expect(srcDoc).toContain('data-codepfad-bridge');
    expect(srcDoc).toContain('"codepfad-sandbox"');
    expect(srcDoc).toContain('"run-42"');
  });

  it('behandelt vollständige HTML-Dokumente sauber und erhält Titel sowie Attribute', () => {
    const fullDoc = `<!DOCTYPE html>
<html lang="de" data-custom="ja">
  <head>
    <title>Meine eigene Seite</title>
  </head>
  <body class="seite">
    <main>Inhalt</main>
  </body>
</html>`;

    const srcDoc = buildHtmlCssSrcDoc({
      html: fullDoc,
      css: '.seite { background: #fafafa; }',
      runId: 'run-full-1',
    });

    expect(srcDoc).toContain('<html lang="de" data-custom="ja">');
    expect(srcDoc).toContain('<title>Meine eigene Seite</title>');
    expect(srcDoc).toContain('<body class="seite">');
    expect(srcDoc).toContain('<main>Inhalt</main>');
    expect(srcDoc).toContain('data-codepfad-bridge');
    expect(srcDoc).toContain('.seite { background: #fafafa; }');
    expect(srcDoc).toContain('"run-full-1"');
    // Stellt sicher, dass kein zweites <html>-Dokument verschachtelt wurde.
    expect(srcDoc.match(/<html\b/gi)?.length).toBe(1);
  });

  it('ergänzt ein fehlendes <head> bei einem <html>-Dokument ohne Kopfzeile', () => {
    const htmlWithoutHead = '<html><body><p>Ohne Head</p></body></html>';
    const srcDoc = buildHtmlCssSrcDoc({
      html: htmlWithoutHead,
      css: 'p { font-weight: bold; }',
      runId: 'run-no-head',
    });

    expect(srcDoc).toMatch(/^<!DOCTYPE html>/i);
    expect(srcDoc).toContain('<head>');
    expect(srcDoc).toContain('data-codepfad-bridge');
    expect(srcDoc).toContain('p { font-weight: bold; }');
    expect(srcDoc).toContain('<p>Ohne Head</p>');
  });

  it('entschärft </style> in beliebiger Schreibweise innerhalb von CSS', () => {
    const maliciousCss = `
      /* Versuch auszubrechen: </style><script>alert('xss')</script> */
      .box::after { content: "</STYLE> und </StYlE>"; }
    `;

    expect(escapeStyleContent(maliciousCss)).not.toMatch(/<\/style/i);

    const srcDoc = buildHtmlCssSrcDoc({
      html: '<div class="box">Test</div>',
      css: maliciousCss,
      runId: 'run-escape-css',
    });

    // Genau zwei schließende </style>-Tags dürfen existieren: Reset + User-Style.
    expect(srcDoc.match(/<\/style>/gi)?.length).toBe(2);
    expect(srcDoc).toContain('<\\/style>');
    expect(srcDoc).toContain('<\\/STYLE>');
    expect(srcDoc).toContain('<\\/StYlE>');
  });

  it('verhindert Sonderzeichen-Fehler ($&) beim Injizieren in vollständige HTML-Dokumente', () => {
    const srcDoc = buildHtmlCssSrcDoc({
      html: '<!DOCTYPE html><html><head><title>Dollar</title></head><body><p>Hi</p></body></html>',
      css: '.preis::before { content: "$& $$"; }',
      runId: 'run-dollar',
    });

    expect(srcDoc).toContain('content: "$& $$";');
    expect(srcDoc.match(/<\/head>/gi)?.length).toBe(1);
  });

  it('injiziert optionales extraScript und entschärft </script> darin sowie in runId', () => {
    const srcDoc = buildHtmlCssSrcDoc({
      html: '<p>Test</p>',
      css: '',
      runId: 'id"</script><img src=x>',
      extraScript: 'console.log("</script>");',
    });

    expect(escapeScriptContent('const s = "</SCRIPT>";')).not.toMatch(/<\/script/i);
    // Genau zwei schließende </script>-Tags: Bridge-Skript + Extra-Skript.
    expect(srcDoc.match(/<\/script>/gi)?.length).toBe(2);
    expect(srcDoc).toContain('data-codepfad-extra');
    expect(srcDoc).toContain('\\u003c/script>');
  });

  it('enthält keinerlei externe URLs oder CDN-Links im generierten Grundgerüst', () => {
    const srcDoc = buildHtmlCssSrcDoc({
      html: '<section><h2>Lokal</h2></section>',
      css: 'h2 { color: navy; }',
      runId: 'run-offline',
    });

    expect(srcDoc).not.toMatch(/https?:\/\//i);
    expect(srcDoc).not.toMatch(/\/\/cdn\./i);
    expect(srcDoc).not.toMatch(/<link\b[^>]*rel=["']stylesheet["']/i);
  });
});

describe('htmlCssRunner – Nachrichten-Validierung und Filterung', () => {
  it('erzeugt eindeutige Run-IDs', () => {
    const first = createRunId();
    const second = createRunId();

    expect(first).toBeTruthy();
    expect(second).toBeTruthy();
    expect(first).not.toBe(second);
  });

  it('akzeptiert gültige Console-, Error- und Ready-Nachrichten für die aktive runId', () => {
    const consoleMsg = parseSandboxPayload(
      {
        source: SANDBOX_MESSAGE_SOURCE,
        runId: 'run-active',
        type: 'console',
        level: 'warn',
        args: ['Achtung', '42'],
        message: 'Achtung 42',
        timestamp: 1700000000000,
      },
      'run-active',
    );

    expect(consoleMsg).toEqual({
      source: SANDBOX_MESSAGE_SOURCE,
      runId: 'run-active',
      type: 'console',
      level: 'warn',
      args: ['Achtung', '42'],
      message: 'Achtung 42',
      timestamp: 1700000000000,
    });

    const errorMsg = parseSandboxPayload(
      {
        source: SANDBOX_MESSAGE_SOURCE,
        runId: 'run-active',
        type: 'error',
        message: 'ReferenceError: x is not defined',
        line: 5,
        column: 12,
        timestamp: 1700000000500,
      },
      'run-active',
    );

    expect(errorMsg).toEqual({
      source: SANDBOX_MESSAGE_SOURCE,
      runId: 'run-active',
      type: 'error',
      message: 'ReferenceError: x is not defined',
      line: 5,
      column: 12,
      timestamp: 1700000000500,
    });

    const readyMsg = parseSandboxPayload(
      {
        source: SANDBOX_MESSAGE_SOURCE,
        runId: 'run-active',
        type: 'ready',
        timestamp: 1700000000100,
      },
      'run-active',
    );

    expect(readyMsg).toEqual({
      source: SANDBOX_MESSAGE_SOURCE,
      runId: 'run-active',
      type: 'ready',
      timestamp: 1700000000100,
    });
  });

  it('ignoriert veraltete Nachrichten mit abweichender runId', () => {
    const stale = parseSandboxPayload(
      {
        source: SANDBOX_MESSAGE_SOURCE,
        runId: 'run-old',
        type: 'console',
        level: 'log',
        message: 'Aus altem Durchlauf',
        timestamp: 1700000000000,
      },
      'run-new',
    );

    expect(stale).toBeNull();
  });

  it('ignoriert fremde oder ungültige Payloads streng', () => {
    expect(parseSandboxPayload(null, 'run-1')).toBeNull();
    expect(parseSandboxPayload('hello', 'run-1')).toBeNull();
    expect(parseSandboxPayload([], 'run-1')).toBeNull();
    expect(
      parseSandboxPayload(
        {
          source: 'anderer-absender',
          runId: 'run-1',
          type: 'ready',
        },
        'run-1',
      ),
    ).toBeNull();
    expect(
      parseSandboxPayload(
        {
          source: SANDBOX_MESSAGE_SOURCE,
          runId: 'run-1',
          type: 'console',
          level: 'debug',
          message: 'Unbekannter Level',
        },
        'run-1',
      ),
    ).toBeNull();
    expect(
      parseSandboxPayload(
        {
          source: SANDBOX_MESSAGE_SOURCE,
          runId: 'run-1',
          type: 'unknown',
        },
        'run-1',
      ),
    ).toBeNull();
    expect(
      parseSandboxPayload(
        {
          source: SANDBOX_MESSAGE_SOURCE,
          runId: 'run-1',
          type: 'ready',
        },
        '',
      ),
    ).toBeNull();
  });

  it('prüft optional die event.source-Referenz gegen das aktuelle Iframe-Fenster', () => {
    const fakeIframeWindow = {} as MessageEventSource;
    const otherWindow = {} as MessageEventSource;
    const payload = {
      source: SANDBOX_MESSAGE_SOURCE,
      runId: 'run-win',
      type: 'console',
      level: 'log',
      message: 'Hallo',
      timestamp: 1700000001000,
    };

    const accepted = parseSandboxMessageEvent(
      { data: payload, source: fakeIframeWindow },
      'run-win',
      fakeIframeWindow,
    );
    const rejected = parseSandboxMessageEvent(
      { data: payload, source: otherWindow },
      'run-win',
      fakeIframeWindow,
    );

    expect(accepted).not.toBeNull();
    expect(rejected).toBeNull();
  });

  it('wandelt Console- und Error-Nachrichten in ConsoleEntry-Objekte um und ignoriert Ready', () => {
    const consoleEntry = sandboxMessageToConsoleEntry(
      {
        source: SANDBOX_MESSAGE_SOURCE,
        runId: 'run-1',
        type: 'console',
        level: 'log',
        args: ['Hallo Welt'],
        message: 'Hallo Welt',
        timestamp: 1700000002000,
      },
      'entry-fixed-1',
    );

    expect(consoleEntry).toEqual({
      id: 'entry-fixed-1',
      level: 'log',
      text: 'Hallo Welt',
      timestamp: 1700000002000,
    });

    const errorEntryWithPos = sandboxMessageToConsoleEntry(
      {
        source: SANDBOX_MESSAGE_SOURCE,
        runId: 'run-1',
        type: 'error',
        message: 'SyntaxError: Unerwartetes Zeichen',
        line: 3,
        column: 8,
        timestamp: 1700000003000,
      },
      'entry-fixed-2',
    );

    expect(errorEntryWithPos).toEqual({
      id: 'entry-fixed-2',
      level: 'error',
      text: 'Zeile 3, Spalte 8: SyntaxError: Unerwartetes Zeichen',
      timestamp: 1700000003000,
    });

    const readyEntry = sandboxMessageToConsoleEntry({
      source: SANDBOX_MESSAGE_SOURCE,
      runId: 'run-1',
      type: 'ready',
      timestamp: 1700000004000,
    });

    expect(readyEntry).toBeNull();
  });
});
