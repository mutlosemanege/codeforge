/**
 * TypeScript-Runner für CodePfad (100 % lokal, 0 % CDN):
 *
 * 1. `runTypeScriptConsole`:
 *    - Transpiliert TypeScript lokal via `transpileTypeScript`.
 *    - Führt den Code im Browser in einem dedizierten Web Worker (`ts.worker.ts`) aus,
 *      abgesichert durch einen 5-Sekunden-Watchdog (`worker.terminate()` bei Endlosschleifen).
 *    - Fällt in Vitest/jsdom (ohne `Worker`) sauber auf `runTypeScriptDirect` zurück.
 *
 * 2. `runTypeScriptWeb`:
 *    - Für Unit 5 (DOM & Events) und Mini-Projekte wie `ts-project-todo`:
 *      Transpiliert `main.ts` und führt HTML + CSS + JS im Browser in einem unsichtbaren,
 *      kurzlebigen `<iframe sandbox="allow-scripts">` (NIEMALS `allow-same-origin`!) aus.
 *    - In Vitest/jsdom läuft eine deterministische DOM-Auswertung gegen ein frisches
 *      `Document`, sodass `contentIntegrity.test.ts` alle DOM-Lektionen testen kann.
 *
 * 3. `runTypeScriptTests`:
 *    - Wählt anhand von `previewMode` oder vorhandener `index.html` automatisch
 *      zwischen Web- und Konsolen-Modus.
 */

import type { TestAssertion } from '@/types/content';
import type { CodeFiles, ConsoleEntry, DiagnosticItem, RunResult, TestResult } from '@/types/runner';
import { translateRuntimeError } from '@/engine/errorTranslator/typescript';
import { buildHtmlCssSrcDoc, SANDBOX_MESSAGE_SOURCE } from '@/runners/htmlCss/buildSrcDoc';
import { createRunId, parseSandboxMessageEvent, sandboxMessageToConsoleEntry } from '@/runners/htmlCss/htmlCssRunner';
import {
  evaluateHtmlCssAssertionsInDocument,
  normalizeCssColor,
  normalizeCssValue,
} from '@/runners/htmlCss/htmlCssTestRunner';
import { transpileTypeScript } from './transpileTs';
import type { TsWorkerRequest, TsWorkerResponse } from './ts.worker';

export const DEFAULT_TS_TIMEOUT_MS = 5000;

export interface RunTypeScriptOptions {
  /** Maximale Ausführungszeit in Millisekunden vor Watchdog-Abbruch (Standard: 5000 ms). */
  timeoutMs?: number;
  /** Optionaler Worker-Konstruktor (hilfreich für Unit-Tests des Watchdogs). */
  workerFactory?: () => Worker;
  /** Erzwingt im Browser den direkten In-Process-Pfad (nur für Tests). */
  forceDirect?: boolean;
}

function findPrimaryTsFile(files: CodeFiles): { fileName: string; code: string } {
  if (typeof files['main.ts'] === 'string') {
    return { fileName: 'main.ts', code: files['main.ts'] };
  }
  const firstTsKey = Object.keys(files).find(
    (key) => key.endsWith('.ts') || key.endsWith('.js'),
  );
  if (firstTsKey) {
    return { fileName: firstTsKey, code: files[firstTsKey] ?? '' };
  }
  return { fileName: 'main.ts', code: '' };
}

function formatConsoleValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return String(value);
  }
  if (typeof value === 'symbol') return value.toString();
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  try {
    const seen = new WeakSet<object>();
    return JSON.stringify(value, (_key, nested: unknown) => {
      if (typeof nested === 'object' && nested !== null) {
        if (seen.has(nested)) return '[Zirkuläre Referenz]';
        seen.add(nested);
      }
      if (typeof nested === 'bigint') return `${nested.toString()}n`;
      return nested;
    });
  } catch {
    return String(value);
  }
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  if (Array.isArray(a) || Array.isArray(b)) return false;
  if (typeof a === 'object' && typeof b === 'object') {
    const keysA = Object.keys(a as Record<string, unknown>);
    const keysB = Object.keys(b as Record<string, unknown>);
    if (keysA.length !== keysB.length) return false;
    for (const key of keysA) {
      if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
      if (
        !deepEqual(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
        )
      ) {
        return false;
      }
    }
    return true;
  }
  return false;
}

function normalizeLineEndings(text: string): string {
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function isJsdomEnvironment(): boolean {
  return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
}

function buildTimeoutDiagnostic(fileName: string, timeoutMs: number): DiagnosticItem {
  const seconds = Math.max(1, Math.round(timeoutMs / 1000));
  const secondsLabel = seconds === 1 ? '1 Sekunde' : `${seconds} Sekunden`;
  return {
    severity: 'error',
    file: fileName,
    code: 'TimeoutError',
    originalMessage: `Execution timed out after ${timeoutMs}ms`,
    germanExplanation: `Endlosschleife vermutet – Ausführung nach ${secondsLabel} gestoppt`,
    hint: 'Prüfe deine while- oder for-Schleife: Verändert sich die Zählvariable in jedem Durchlauf so, dass die Bedingung irgendwann falsch wird?',
  };
}

function evaluateStdoutOrCodeAssertion(
  assertion: TestAssertion,
  stdoutText: string,
  files: CodeFiles,
): TestResult {
  if (assertion.kind === 'stdout-contains') {
    const expected = normalizeLineEndings(assertion.expected);
    const passed = assertion.caseInsensitive
      ? stdoutText.toLowerCase().includes(expected.toLowerCase())
      : stdoutText.includes(expected);
    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed,
      expected: assertion.expected,
      actual: stdoutText || '(keine Ausgabe)',
      ...(!passed && assertion.failureHint ? { hint: assertion.failureHint } : {}),
    };
  }

  if (assertion.kind === 'stdout-equals') {
    const shouldTrim = assertion.trim !== false;
    const actualNorm = shouldTrim ? stdoutText.trim() : stdoutText;
    const expectedNorm = shouldTrim
      ? normalizeLineEndings(assertion.expected).trim()
      : normalizeLineEndings(assertion.expected);
    const passed = assertion.caseInsensitive
      ? actualNorm.toLowerCase() === expectedNorm.toLowerCase()
      : actualNorm === expectedNorm;
    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed,
      expected: assertion.expected,
      actual: actualNorm || '(keine Ausgabe)',
      ...(!passed && assertion.failureHint ? { hint: assertion.failureHint } : {}),
    };
  }

  if (assertion.kind === 'code-matches') {
    const source =
      assertion.file !== undefined
        ? (files[assertion.file] ?? '')
        : Object.values(files).join('\n');
    try {
      const regex = new RegExp(assertion.pattern, assertion.flags ?? '');
      const matched = regex.test(source);
      const passed = assertion.negate ? !matched : matched;
      return {
        assertionId: assertion.id,
        description: assertion.description,
        passed,
        expected: assertion.negate
          ? `Muster darf nicht vorkommen (${assertion.pattern})`
          : `Muster vorhanden (${assertion.pattern})`,
        actual: matched ? 'Im Code gefunden' : 'Nicht im Code gefunden',
        ...(!passed && assertion.failureHint ? { hint: assertion.failureHint } : {}),
      };
    } catch {
      return {
        assertionId: assertion.id,
        description: assertion.description,
        passed: false,
        message: `Ungültiger regulärer Ausdruck: ${assertion.pattern}`,
        ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
      };
    }
  }

  return {
    assertionId: assertion.id,
    description: assertion.description,
    passed: false,
    message: `Prüftyp „${assertion.kind}“ wird vom Konsolen-Runner nicht unterstützt.`,
    ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
  };
}

/**
 * Direkte, synchrone/In-Process-Ausführung von transpiliertem TypeScript-Code
 * für Umgebungen ohne Web Worker (insbesondere Vitest & `contentIntegrity.test.ts`).
 */
export async function runTypeScriptDirect(
  files: CodeFiles,
  assertions: TestAssertion[],
): Promise<RunResult> {
  const startedAt = Date.now();
  const runId = createRunId();
  const { fileName, code } = findPrimaryTsFile(files);

  const { jsCode, diagnostics: transpileDiagnostics } = await transpileTypeScript(code, fileName);
  const hasTranspileErrors = transpileDiagnostics.some((d) => d.severity === 'error');

  if (hasTranspileErrors) {
    return {
      status: 'error',
      language: 'typescript',
      durationMs: Math.max(0, Date.now() - startedAt),
      console: transpileDiagnostics.map((d, idx) => ({
        id: `${runId}-td-${idx}`,
        level: 'error',
        text: d.originalMessage,
        timestamp: Date.now(),
      })),
      diagnostics: transpileDiagnostics,
      testResults: assertions.map((a) => ({
        assertionId: a.id,
        description: a.description,
        passed: false,
        message: 'Bitte behebe zuerst den TypeScript-Syntaxhinweis.',
        ...(a.failureHint ? { hint: a.failureHint } : {}),
      })),
      allTestsPassed: false,
    };
  }

  const consoleEntries: ConsoleEntry[] = [];
  const stdoutLines: string[] = [];
  const diagnostics: DiagnosticItem[] = [...transpileDiagnostics];
  let entryCounter = 0;

  const pushConsole = (level: 'log' | 'info' | 'warn' | 'error', args: unknown[]) => {
    entryCounter += 1;
    const text = args.map((arg) => formatConsoleValue(arg)).join(' ');
    consoleEntries.push({
      id: `${runId}-c-${entryCounter}`,
      level,
      text,
      timestamp: Date.now(),
    });
    if (level === 'log' || level === 'info') {
      stdoutLines.push(text);
    }
  };

  const sandboxConsole = {
    log: (...args: unknown[]) => pushConsole('log', args),
    info: (...args: unknown[]) => pushConsole('info', args),
    warn: (...args: unknown[]) => pushConsole('warn', args),
    error: (...args: unknown[]) => pushConsole('error', args),
  };

  const runtimeAssertions = assertions.filter(
    (a) => a.kind === 'expression-equals' || a.kind === 'custom-script',
  );
  const evalAssertionMap = new Map<string, TestResult>();

  const runnerBody = `
"use strict";
${jsCode}
;
const __results__ = [];
for (const __a__ of __runtimeAssertions__) {
  if (__a__.kind === 'expression-equals') {
    try {
      let __actual__;
      try {
        __actual__ = eval('(' + __a__.expression + ')');
      } catch (__parenErr__) {
        if (__parenErr__ instanceof SyntaxError) {
          __actual__ = eval(__a__.expression);
        } else {
          throw __parenErr__;
        }
      }
      const __ok__ = __deepEqual__(__actual__, __a__.expected);
      __results__.push({
        assertionId: __a__.id,
        description: __a__.description,
        passed: __ok__,
        expected: __formatValue__(__a__.expected),
        actual: __formatValue__(__actual__),
        hint: !__ok__ ? __a__.failureHint : undefined
      });
    } catch (__err__) {
      const __msg__ = __err__ instanceof Error ? (__err__.name + ': ' + __err__.message) : String(__err__);
      __results__.push({
        assertionId: __a__.id,
        description: __a__.description,
        passed: false,
        expected: __formatValue__(__a__.expected),
        actual: __msg__,
        message: __msg__,
        hint: __a__.failureHint
      });
    }
  } else if (__a__.kind === 'custom-script') {
    try {
      const __scriptFn__ = eval('(function() {\\n' + __a__.script + '\\n})');
      const __ret__ = __scriptFn__();
      const __ok__ = __ret__ !== false;
      __results__.push({
        assertionId: __a__.id,
        description: __a__.description,
        passed: __ok__,
        hint: !__ok__ ? __a__.failureHint : undefined
      });
    } catch (__err__) {
      const __msg__ = __err__ instanceof Error ? __err__.message : String(__err__);
      __results__.push({
        assertionId: __a__.id,
        description: __a__.description,
        passed: false,
        message: __msg__,
        hint: __a__.failureHint
      });
    }
  }
}
return __results__;
`;

  let runtimeFailed = false;
  let runtimeErrorMessage = '';

  try {
    const compiledFn = new Function(
      'console',
      '__runtimeAssertions__',
      '__deepEqual__',
      '__formatValue__',
      runnerBody,
    ) as (
      consoleObj: typeof sandboxConsole,
      list: TestAssertion[],
      eq: typeof deepEqual,
      fmt: typeof formatConsoleValue,
    ) => TestResult[];

    const evalResults = compiledFn(
      sandboxConsole,
      runtimeAssertions,
      deepEqual,
      formatConsoleValue,
    );

    for (const res of evalResults) {
      evalAssertionMap.set(res.assertionId, res);
    }
  } catch (err) {
    runtimeFailed = true;
    const translated = translateRuntimeError(err, fileName);
    diagnostics.push(translated);
    runtimeErrorMessage = translated.originalMessage;
    pushConsole('error', [translated.originalMessage]);
  }

  const stdoutText = normalizeLineEndings(stdoutLines.join('\n'));

  const testResults: TestResult[] = assertions.map((assertion) => {
    if (assertion.kind === 'expression-equals' || assertion.kind === 'custom-script') {
      const found = evalAssertionMap.get(assertion.id);
      if (found) return found;
      return {
        assertionId: assertion.id,
        description: assertion.description,
        passed: false,
        message: runtimeFailed
          ? `Vor der Prüfung abgebrochen: ${runtimeErrorMessage}`
          : 'Ausdruck konnte nicht ausgewertet werden.',
        ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
      };
    }
    return evaluateStdoutOrCodeAssertion(assertion, stdoutText, files);
  });

  const allTestsPassed = !runtimeFailed && testResults.every((r) => r.passed);
  return {
    status: allTestsPassed ? 'success' : 'error',
    language: 'typescript',
    durationMs: Math.max(0, Date.now() - startedAt),
    console: consoleEntries,
    diagnostics,
    testResults,
    allTestsPassed,
  };
}

/**
 * Führt TypeScript-Konsolenaufgaben im Browser in einem dedizierten Web Worker
 * mit 5-Sekunden-Watchdog aus. Bei Timeout wird der Worker hart beendet (`worker.terminate()`).
 */
export async function runTypeScriptConsole(
  files: CodeFiles,
  assertions: TestAssertion[],
  options?: RunTypeScriptOptions,
): Promise<RunResult> {
  const startedAt = Date.now();
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TS_TIMEOUT_MS;
  const useWorker =
    !options?.forceDirect &&
    (typeof options?.workerFactory === 'function' ||
      (typeof Worker !== 'undefined' && !isJsdomEnvironment()));

  if (!useWorker) {
    return runTypeScriptDirect(files, assertions);
  }

  const runId = createRunId();
  const { fileName, code } = findPrimaryTsFile(files);
  const { jsCode, diagnostics: transpileDiagnostics } = await transpileTypeScript(code, fileName);
  const hasTranspileErrors = transpileDiagnostics.some((d) => d.severity === 'error');

  if (hasTranspileErrors) {
    return {
      status: 'error',
      language: 'typescript',
      durationMs: Math.max(0, Date.now() - startedAt),
      console: transpileDiagnostics.map((d, idx) => ({
        id: `${runId}-td-${idx}`,
        level: 'error',
        text: d.originalMessage,
        timestamp: Date.now(),
      })),
      diagnostics: transpileDiagnostics,
      testResults: assertions.map((a) => ({
        assertionId: a.id,
        description: a.description,
        passed: false,
        message: 'Bitte behebe zuerst den TypeScript-Syntaxhinweis.',
        ...(a.failureHint ? { hint: a.failureHint } : {}),
      })),
      allTestsPassed: false,
    };
  }

  return new Promise<RunResult>((resolve) => {
    let worker: Worker;
    try {
      worker = options?.workerFactory
        ? options.workerFactory()
        : new Worker(new URL('./ts.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      void runTypeScriptDirect(files, assertions).then(resolve);
      return;
    }

    let settled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      worker.onmessage = null;
      worker.onerror = null;
      worker.terminate();
    };

    const finish = (result: RunResult) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    timerId = setTimeout(() => {
      const timeoutDiagnostic = buildTimeoutDiagnostic(fileName, timeoutMs);
      finish({
        status: 'timeout',
        language: 'typescript',
        durationMs: Math.max(0, Date.now() - startedAt),
        console: [
          {
            id: `${runId}-timeout`,
            level: 'error',
            text: timeoutDiagnostic.germanExplanation,
            timestamp: Date.now(),
          },
        ],
        diagnostics: [...transpileDiagnostics, timeoutDiagnostic],
        testResults: assertions.map((a) => ({
          assertionId: a.id,
          description: a.description,
          passed: false,
          message: timeoutDiagnostic.germanExplanation,
          ...(a.failureHint ? { hint: a.failureHint } : {}),
        })),
        allTestsPassed: false,
      });
    }, timeoutMs);

    worker.onmessage = (event: MessageEvent<TsWorkerResponse>) => {
      const data = event.data;
      if (!data || data.runId !== runId) return;

      const combinedDiagnostics = [...transpileDiagnostics, ...(data.diagnostics ?? [])];
      const allTestsPassed =
        data.status === 'success' && (data.testResults ?? []).every((r) => r.passed);

      finish({
        status: allTestsPassed ? 'success' : 'error',
        language: 'typescript',
        durationMs: Math.max(0, Date.now() - startedAt),
        console: data.console ?? [],
        diagnostics: combinedDiagnostics,
        testResults: data.testResults ?? [],
        allTestsPassed,
      });
    };

    worker.onerror = (event: ErrorEvent) => {
      const translated = translateRuntimeError(
        {
          name: 'Error',
          message: event.message || 'Fehler im TypeScript-Worker',
          line: event.lineno,
          column: event.colno,
        },
        fileName,
      );
      finish({
        status: 'error',
        language: 'typescript',
        durationMs: Math.max(0, Date.now() - startedAt),
        console: [
          {
            id: `${runId}-werr`,
            level: 'error',
            text: translated.originalMessage,
            timestamp: Date.now(),
          },
        ],
        diagnostics: [...transpileDiagnostics, translated],
        testResults: assertions.map((a) => ({
          assertionId: a.id,
          description: a.description,
          passed: false,
          message: translated.originalMessage,
          ...(a.failureHint ? { hint: a.failureHint } : {}),
        })),
        allTestsPassed: false,
      });
    };

    const payload: TsWorkerRequest = {
      runId,
      jsCode,
      files,
      assertions,
      fileName,
    };
    worker.postMessage(payload);
  });
}

/* -------------------------------------------------------------------------- */
/* TypeScript Web-/DOM-Runner (Unit 5 & Mini-Projekt `ts-project-todo`)        */
/* -------------------------------------------------------------------------- */

function serializeJsonForScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function isValidTestResultArray(value: unknown): value is TestResult[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as TestResult).assertionId === 'string' &&
        typeof (item as TestResult).description === 'string' &&
        typeof (item as TestResult).passed === 'boolean',
    )
  );
}

/**
 * Erzeugt das kombinierte Inline-Skript (Benutzer-JS + Assertions) für das
 * isolierte `<iframe sandbox="allow-scripts">` in `runTypeScriptWeb`.
 */
function buildWebTsAssertionScript(
  runId: string,
  jsCode: string,
  files: CodeFiles,
  assertions: TestAssertion[],
): string {
  const safeSource = serializeJsonForScript(SANDBOX_MESSAGE_SOURCE);
  const safeRunId = serializeJsonForScript(runId);
  const safeFiles = serializeJsonForScript(files);
  const safeAssertions = serializeJsonForScript(assertions);

  return `
var __codepfadStdout__ = [];
var __codepfadRuntimeError__ = null;
(function () {
  var origLog = console.log;
  var origInfo = console.info;
  function capture(orig) {
    return function () {
      var parts = [];
      for (var i = 0; i < arguments.length; i++) {
        var v = arguments[i];
        if (typeof v === 'string') parts.push(v);
        else {
          try { parts.push(JSON.stringify(v)); } catch (_e) { parts.push(String(v)); }
        }
      }
      __codepfadStdout__.push(parts.join(' '));
      return orig.apply(console, arguments);
    };
  }
  if (typeof origLog === 'function') console.log = capture(origLog);
  if (typeof origInfo === 'function') console.info = capture(origInfo);
})();

try {
${jsCode}
} catch (__userErr__) {
  __codepfadRuntimeError__ = __userErr__ instanceof Error
    ? { name: __userErr__.name, message: __userErr__.message }
    : { name: 'Error', message: String(__userErr__) };
  console.error(__codepfadRuntimeError__.name + ': ' + __codepfadRuntimeError__.message);
}

(function () {
  var SOURCE = ${safeSource};
  var RUN_ID = ${safeRunId};
  var FILES = ${safeFiles};
  var ASSERTIONS = ${safeAssertions};

  function collapseWs(s) {
    return String(s || '').replace(/\\s+/g, ' ').trim();
  }

  function deepEq(a, b) {
    if (Object.is(a, b)) return true;
    if (typeof a !== typeof b || a === null || b === null) return false;
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false;
      for (var i = 0; i < a.length; i++) if (!deepEq(a[i], b[i])) return false;
      return true;
    }
    if (Array.isArray(a) || Array.isArray(b)) return false;
    if (typeof a === 'object' && typeof b === 'object') {
      var ka = Object.keys(a);
      var kb = Object.keys(b);
      if (ka.length !== kb.length) return false;
      for (var j = 0; j < ka.length; j++) {
        if (!Object.prototype.hasOwnProperty.call(b, ka[j])) return false;
        if (!deepEq(a[ka[j]], b[ka[j]])) return false;
      }
      return true;
    }
    return false;
  }

  function runChecks() {
    var stdoutText = __codepfadStdout__.join('\\n');
    var results = [];
    for (var i = 0; i < ASSERTIONS.length; i++) {
      var a = ASSERTIONS[i];
      try {
        if (a.kind === 'dom-exists') {
          var minCount = typeof a.minCount === 'number' ? a.minCount : 1;
          var found = document.querySelectorAll(a.selector);
          var ok = found.length >= minCount;
          results.push({
            assertionId: a.id,
            description: a.description,
            passed: ok,
            expected: minCount === 1 ? 'Mindestens 1× ' + a.selector : 'Mindestens ' + minCount + '× ' + a.selector,
            actual: found.length + ' gefunden',
            hint: !ok ? a.failureHint : undefined
          });
        } else if (a.kind === 'dom-text-contains') {
          var els = document.querySelectorAll(a.selector);
          if (els.length === 0) {
            results.push({
              assertionId: a.id,
              description: a.description,
              passed: false,
              expected: a.expected,
              actual: 'Kein Element für „' + a.selector + '“ gefunden',
              hint: a.failureHint
            });
          } else {
            var exp = collapseWs(a.expected);
            var expCmp = a.caseInsensitive ? exp.toLowerCase() : exp;
            var hit = false;
            var firstText = '';
            for (var j = 0; j < els.length; j++) {
              var txt = collapseWs(els[j].textContent);
              if (j === 0) firstText = txt;
              var cmp = a.caseInsensitive ? txt.toLowerCase() : txt;
              if (cmp.indexOf(expCmp) !== -1) { hit = true; break; }
            }
            results.push({
              assertionId: a.id,
              description: a.description,
              passed: hit,
              expected: a.expected,
              actual: firstText || '(leer)',
              hint: !hit ? a.failureHint : undefined
            });
          }
        } else if (a.kind === 'dom-attribute') {
          var aEls = document.querySelectorAll(a.selector);
          if (aEls.length === 0) {
            results.push({
              assertionId: a.id,
              description: a.description,
              passed: false,
              expected: a.attribute + '="' + a.expected + '"',
              actual: 'Kein Element für „' + a.selector + '“ gefunden',
              hint: a.failureHint
            });
          } else {
            var attrHit = false;
            var expAttr = String(a.expected || '').trim();
            var isClass = String(a.attribute || '').toLowerCase() === 'class';
            for (var m = 0; m < aEls.length; m++) {
              var rawAttr = aEls[m].getAttribute(a.attribute);
              if (rawAttr !== null) {
                var trimmedAttr = rawAttr.trim();
                if (trimmedAttr === expAttr) { attrHit = true; break; }
                if (isClass && expAttr.length > 0) {
                  var have = trimmedAttr.split(/\\s+/);
                  var want = expAttr.split(/\\s+/);
                  var allIn = true;
                  for (var cIdx = 0; cIdx < want.length; cIdx++) {
                    if (have.indexOf(want[cIdx]) === -1) { allIn = false; break; }
                  }
                  if (allIn) { attrHit = true; break; }
                }
              }
            }
            var firstRaw = aEls[0].getAttribute(a.attribute);
            results.push({
              assertionId: a.id,
              description: a.description,
              passed: attrHit,
              expected: a.attribute + '="' + a.expected + '"',
              actual: firstRaw !== null ? a.attribute + '="' + firstRaw + '"' : 'Attribut „' + a.attribute + '“ fehlt',
              hint: !attrHit ? a.failureHint : undefined
            });
          }
        } else if (a.kind === 'css-computed-style') {
          var sEls = document.querySelectorAll(a.selector);
          if (sEls.length === 0) {
            results.push({
              assertionId: a.id,
              description: a.description,
              passed: false,
              expected: a.expected,
              actual: 'Kein Element für „' + a.selector + '“ gefunden',
              hint: a.failureHint
            });
          } else {
            var prop = String(a.property || '').trim().toLowerCase();
            var styleOk = false;
            var firstVal = '';
            for (var sIdx = 0; sIdx < sEls.length; sIdx++) {
              var comp = window.getComputedStyle(sEls[sIdx]).getPropertyValue(prop).trim();
              if (sIdx === 0) firstVal = comp;
              if (comp.toLowerCase() === String(a.expected || '').trim().toLowerCase()) {
                styleOk = true;
                break;
              }
            }
            results.push({
              assertionId: a.id,
              description: a.description,
              passed: styleOk,
              expected: a.expected,
              actual: firstVal || '(nicht gesetzt)',
              hint: !styleOk ? a.failureHint : undefined
            });
          }
        } else if (a.kind === 'code-matches') {
          var src = a.file !== undefined ? (FILES[a.file] || '') : Object.keys(FILES).map(function (k) { return FILES[k] || ''; }).join('\\n');
          var re = new RegExp(a.pattern, a.flags || '');
          var matched = re.test(src);
          var cmOk = a.negate ? !matched : matched;
          results.push({
            assertionId: a.id,
            description: a.description,
            passed: cmOk,
            expected: a.negate ? 'Muster darf nicht vorkommen (' + a.pattern + ')' : 'Muster vorhanden (' + a.pattern + ')',
            actual: matched ? 'Im Code gefunden' : 'Nicht im Code gefunden',
            hint: !cmOk ? a.failureHint : undefined
          });
        } else if (a.kind === 'stdout-contains') {
          var okContains = a.caseInsensitive
            ? stdoutText.toLowerCase().indexOf(String(a.expected || '').toLowerCase()) !== -1
            : stdoutText.indexOf(String(a.expected || '')) !== -1;
          results.push({
            assertionId: a.id,
            description: a.description,
            passed: okContains,
            expected: a.expected,
            actual: stdoutText || '(keine Ausgabe)',
            hint: !okContains ? a.failureHint : undefined
          });
        } else if (a.kind === 'stdout-equals') {
          var trim = a.trim !== false;
          var actOut = trim ? stdoutText.trim() : stdoutText;
          var expOut = trim ? String(a.expected || '').trim() : String(a.expected || '');
          var okEq = a.caseInsensitive
            ? actOut.toLowerCase() === expOut.toLowerCase()
            : actOut === expOut;
          results.push({
            assertionId: a.id,
            description: a.description,
            passed: okEq,
            expected: a.expected,
            actual: actOut || '(keine Ausgabe)',
            hint: !okEq ? a.failureHint : undefined
          });
        } else if (a.kind === 'expression-equals') {
          var actualVal = (0, eval)('(' + a.expression + ')');
          var exprOk = deepEq(actualVal, a.expected);
          results.push({
            assertionId: a.id,
            description: a.description,
            passed: exprOk,
            expected: String(a.expected),
            actual: String(actualVal),
            hint: !exprOk ? a.failureHint : undefined
          });
        } else if (a.kind === 'custom-script') {
          var fn = (0, eval)('(function() {\\n' + a.script + '\\n})');
          var ret = fn();
          var csOk = ret !== false;
          results.push({
            assertionId: a.id,
            description: a.description,
            passed: csOk,
            hint: !csOk ? a.failureHint : undefined
          });
        } else {
          results.push({
            assertionId: a.id,
            description: a.description,
            passed: false,
            message: 'Prüftyp „' + a.kind + '“ wird im Web-Runner nicht unterstützt.',
            hint: a.failureHint
          });
        }
      } catch (err) {
        results.push({
          assertionId: a.id,
          description: a.description,
          passed: false,
          message: err && err.message ? String(err.message) : 'Fehler bei der Prüfung',
          hint: a.failureHint
        });
      }
    }

    window.parent.postMessage({
      source: SOURCE,
      runId: RUN_ID,
      type: 'ts-web-results',
      results: results,
      runtimeError: __codepfadRuntimeError__,
      timestamp: Date.now()
    }, '*');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      setTimeout(runChecks, 0);
    }, { once: true });
  } else {
    setTimeout(runChecks, 0);
  }
})();
`;
}

/**
 * Deterministischer In-Process-DOM-Runner für `jsdom` (Vitest & `contentIntegrity.test.ts`):
 * Führt transpiliertes JS gegen ein frisches `Document` aus und wertet danach sowohl
 * DOM-/CSS-Assertions als auch `custom-script`, `stdout-*` und `expression-equals` aus.
 */
function runTypeScriptWebInDocument(
  files: CodeFiles,
  jsCode: string,
  fileName: string,
  assertions: TestAssertion[],
  transpileDiagnostics: DiagnosticItem[],
  startedAt: number,
  runId: string,
): RunResult {
  const html = files['index.html'] ?? '';
  const css = files['styles.css'] ?? '';
  const srcDoc = buildHtmlCssSrcDoc({ html, css, runId });

  const doc =
    typeof DOMParser !== 'undefined'
      ? new DOMParser().parseFromString(srcDoc, 'text/html')
      : document.implementation.createHTMLDocument('CodePfad TS Web Test');

  if (typeof DOMParser === 'undefined') {
    doc.documentElement.innerHTML = srcDoc;
  }

  const consoleEntries: ConsoleEntry[] = [];
  const stdoutLines: string[] = [];
  const diagnostics: DiagnosticItem[] = [...transpileDiagnostics];
  let entryCounter = 0;

  const pushConsole = (level: 'log' | 'info' | 'warn' | 'error', args: unknown[]) => {
    entryCounter += 1;
    const text = args.map((arg) => formatConsoleValue(arg)).join(' ');
    consoleEntries.push({
      id: `${runId}-wc-${entryCounter}`,
      level,
      text,
      timestamp: Date.now(),
    });
    if (level === 'log' || level === 'info') {
      stdoutLines.push(text);
    }
  };

  const sandboxConsole = {
    log: (...args: unknown[]) => pushConsole('log', args),
    info: (...args: unknown[]) => pushConsole('info', args),
    warn: (...args: unknown[]) => pushConsole('warn', args),
    error: (...args: unknown[]) => pushConsole('error', args),
  };

  const runtimeAssertions = assertions.filter(
    (a) => a.kind === 'expression-equals' || a.kind === 'custom-script',
  );
  const evalAssertionMap = new Map<string, TestResult>();

  const runnerBody = `
"use strict";
${jsCode}
;
try {
  if (typeof Event !== 'undefined') {
    document.dispatchEvent(new Event('DOMContentLoaded'));
  }
} catch (_e) {}

const __results__ = [];
for (const __a__ of __runtimeAssertions__) {
  if (__a__.kind === 'expression-equals') {
    try {
      let __actual__;
      try {
        __actual__ = eval('(' + __a__.expression + ')');
      } catch (__parenErr__) {
        if (__parenErr__ instanceof SyntaxError) {
          __actual__ = eval(__a__.expression);
        } else {
          throw __parenErr__;
        }
      }
      const __ok__ = __deepEqual__(__actual__, __a__.expected);
      __results__.push({
        assertionId: __a__.id,
        description: __a__.description,
        passed: __ok__,
        expected: __formatValue__(__a__.expected),
        actual: __formatValue__(__actual__),
        hint: !__ok__ ? __a__.failureHint : undefined
      });
    } catch (__err__) {
      const __msg__ = __err__ instanceof Error ? (__err__.name + ': ' + __err__.message) : String(__err__);
      __results__.push({
        assertionId: __a__.id,
        description: __a__.description,
        passed: false,
        expected: __formatValue__(__a__.expected),
        actual: __msg__,
        message: __msg__,
        hint: __a__.failureHint
      });
    }
  } else if (__a__.kind === 'custom-script') {
    try {
      const __scriptFn__ = eval('(function() {\\n' + __a__.script + '\\n})');
      const __ret__ = __scriptFn__();
      const __ok__ = __ret__ !== false;
      __results__.push({
        assertionId: __a__.id,
        description: __a__.description,
        passed: __ok__,
        hint: !__ok__ ? __a__.failureHint : undefined
      });
    } catch (__err__) {
      const __msg__ = __err__ instanceof Error ? __err__.message : String(__err__);
      __results__.push({
        assertionId: __a__.id,
        description: __a__.description,
        passed: false,
        message: __msg__,
        hint: __a__.failureHint
      });
    }
  }
}
return __results__;
`;

  let runtimeFailed = false;
  let runtimeErrorMessage = '';

  try {
    const compiledFn = new Function(
      'document',
      'console',
      '__runtimeAssertions__',
      '__deepEqual__',
      '__formatValue__',
      runnerBody,
    ) as (
      docArg: Document,
      consoleObj: typeof sandboxConsole,
      list: TestAssertion[],
      eq: typeof deepEqual,
      fmt: typeof formatConsoleValue,
    ) => TestResult[];

    const evalResults = compiledFn(
      doc,
      sandboxConsole,
      runtimeAssertions,
      deepEqual,
      formatConsoleValue,
    );

    for (const res of evalResults) {
      evalAssertionMap.set(res.assertionId, res);
    }
  } catch (err) {
    runtimeFailed = true;
    const translated = translateRuntimeError(err, fileName);
    diagnostics.push(translated);
    runtimeErrorMessage = translated.originalMessage;
    pushConsole('error', [translated.originalMessage]);
  }

  // DOM-/CSS-/Code-Assertions gegen das vom JS bereits aktualisierte `Document` auswerten
  const domAssertions = assertions.filter(
    (a) =>
      a.kind === 'dom-exists' ||
      a.kind === 'dom-text-contains' ||
      a.kind === 'dom-attribute' ||
      a.kind === 'css-computed-style' ||
      a.kind === 'code-matches',
  );
  const domResults = evaluateHtmlCssAssertionsInDocument(doc, files, domAssertions);
  const domResultMap = new Map(domResults.map((r) => [r.assertionId, r]));

  const stdoutText = normalizeLineEndings(stdoutLines.join('\n'));

  const testResults: TestResult[] = assertions.map((assertion) => {
    const domHit = domResultMap.get(assertion.id);
    if (domHit) return domHit;

    if (assertion.kind === 'expression-equals' || assertion.kind === 'custom-script') {
      const evalHit = evalAssertionMap.get(assertion.id);
      if (evalHit) return evalHit;
      return {
        assertionId: assertion.id,
        description: assertion.description,
        passed: false,
        message: runtimeFailed
          ? `Vor der Prüfung abgebrochen: ${runtimeErrorMessage}`
          : 'Skript-Prüfung konnte nicht ausgewertet werden.',
        ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
      };
    }

    return evaluateStdoutOrCodeAssertion(assertion, stdoutText, files);
  });

  const allTestsPassed = !runtimeFailed && testResults.every((r) => r.passed);
  return {
    status: allTestsPassed ? 'success' : 'error',
    language: 'web',
    durationMs: Math.max(0, Date.now() - startedAt),
    console: consoleEntries,
    diagnostics,
    testResults,
    allTestsPassed,
  };
}

/**
 * Führt TypeScript-Web-/DOM-Aufgaben (`index.html` + `styles.css` + `main.ts`) aus:
 * - Im Browser in einem unsichtbaren `<iframe sandbox="allow-scripts">` (OHNE `allow-same-origin`!)
 * - In Vitest/jsdom über `runTypeScriptWebInDocument`
 */
export async function runTypeScriptWeb(
  files: CodeFiles,
  assertions: TestAssertion[],
  options?: RunTypeScriptOptions,
): Promise<RunResult> {
  const startedAt = Date.now();
  const runId = createRunId();
  const { fileName, code } = findPrimaryTsFile(files);
  const { jsCode, diagnostics: transpileDiagnostics } = await transpileTypeScript(code, fileName);
  const hasTranspileErrors = transpileDiagnostics.some((d) => d.severity === 'error');

  if (hasTranspileErrors) {
    return {
      status: 'error',
      language: 'web',
      durationMs: Math.max(0, Date.now() - startedAt),
      console: transpileDiagnostics.map((d, idx) => ({
        id: `${runId}-td-${idx}`,
        level: 'error',
        text: d.originalMessage,
        timestamp: Date.now(),
      })),
      diagnostics: transpileDiagnostics,
      testResults: assertions.map((a) => ({
        assertionId: a.id,
        description: a.description,
        passed: false,
        message: 'Bitte behebe zuerst den TypeScript-Syntaxhinweis.',
        ...(a.failureHint ? { hint: a.failureHint } : {}),
      })),
      allTestsPassed: false,
    };
  }

  if (
    typeof document === 'undefined' ||
    !document.body ||
    isJsdomEnvironment() ||
    options?.forceDirect
  ) {
    return runTypeScriptWebInDocument(
      files,
      jsCode,
      fileName,
      assertions,
      transpileDiagnostics,
      startedAt,
      runId,
    );
  }

  const timeoutMs = options?.timeoutMs ?? DEFAULT_TS_TIMEOUT_MS;
  const html = files['index.html'] ?? '';
  const css = files['styles.css'] ?? '';
  const consoleEntries: ConsoleEntry[] = [];

  return new Promise<RunResult>((resolve) => {
    const iframe = document.createElement('iframe');
    // KRITISCHE SICHERHEITSREGEL: Niemals `allow-same-origin` hinzufügen!
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.tabIndex = -1;
    iframe.style.position = 'fixed';
    iframe.style.left = '-99999px';
    iframe.style.top = '-99999px';
    iframe.style.width = '1280px';
    iframe.style.height = '720px';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    iframe.style.pointerEvents = 'none';

    let settled = false;
    let timerId: number | null = null;

    const cleanup = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      window.removeEventListener('message', handleMessage);
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    };

    const finish = (result: RunResult) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const handleMessage = (event: MessageEvent) => {
      if (!iframe.contentWindow || event.source !== iframe.contentWindow) {
        return;
      }

      const raw = event.data as Record<string, unknown> | null;
      if (
        raw &&
        typeof raw === 'object' &&
        raw.source === SANDBOX_MESSAGE_SOURCE &&
        raw.runId === runId &&
        raw.type === 'ts-web-results' &&
        isValidTestResultArray(raw.results)
      ) {
        const diagnostics = [...transpileDiagnostics];
        let hadRuntimeError = false;
        if (raw.runtimeError && typeof raw.runtimeError === 'object') {
          hadRuntimeError = true;
          diagnostics.push(translateRuntimeError(raw.runtimeError, fileName));
        }

        // Normalisierte CSS-Werte nachprüfen, falls Browser-`getComputedStyle` Farben als `rgb(...)` ausgab
        const finalResults = raw.results.map((res, idx) => {
          const assertion = assertions[idx];
          if (
            !res.passed &&
            assertion?.kind === 'css-computed-style' &&
            typeof res.actual === 'string'
          ) {
            const normExp = normalizeCssValue(assertion.property, assertion.expected);
            const normAct = normalizeCssValue(assertion.property, res.actual);
            if (
              normExp === normAct ||
              normalizeCssColor(assertion.expected) === normalizeCssColor(res.actual)
            ) {
              return { ...res, passed: true, hint: undefined };
            }
          }
          return res;
        });

        const allTestsPassed = !hadRuntimeError && finalResults.every((r) => r.passed);
        finish({
          status: allTestsPassed ? 'success' : 'error',
          language: 'web',
          durationMs: Math.max(0, Date.now() - startedAt),
          console: consoleEntries,
          diagnostics,
          testResults: finalResults,
          allTestsPassed,
        });
        return;
      }

      const sandboxMsg = parseSandboxMessageEvent(event, runId, iframe.contentWindow);
      if (sandboxMsg) {
        const entry = sandboxMessageToConsoleEntry(sandboxMsg);
        if (entry) {
          consoleEntries.push(entry);
        }
      }
    };

    window.addEventListener('message', handleMessage);

    timerId = window.setTimeout(() => {
      const timeoutDiagnostic = buildTimeoutDiagnostic(fileName, timeoutMs);
      finish({
        status: 'timeout',
        language: 'web',
        durationMs: Math.max(0, Date.now() - startedAt),
        console: [
          ...consoleEntries,
          {
            id: `${runId}-timeout`,
            level: 'error',
            text: timeoutDiagnostic.germanExplanation,
            timestamp: Date.now(),
          },
        ],
        diagnostics: [...transpileDiagnostics, timeoutDiagnostic],
        testResults: assertions.map((a) => ({
          assertionId: a.id,
          description: a.description,
          passed: false,
          message: timeoutDiagnostic.germanExplanation,
          ...(a.failureHint ? { hint: a.failureHint } : {}),
        })),
        allTestsPassed: false,
      });
    }, timeoutMs);

    const extraScript = buildWebTsAssertionScript(runId, jsCode, files, assertions);
    iframe.srcdoc = buildHtmlCssSrcDoc({ html, css, runId, extraScript });
    document.body.appendChild(iframe);
  });
}

/**
 * Einheitlicher Einstiegspunkt für alle TypeScript-Aufgaben und -Projektschritte:
 * Wählt bei `previewMode === 'web'` oder vorhandener `index.html` den DOM-Web-Runner,
 * sonst den isolierten Konsolen-Web-Worker-Runner.
 */
export async function runTypeScriptTests(
  files: CodeFiles,
  assertions: TestAssertion[],
  previewMode?: 'web' | 'console' | 'table' | 'none',
  options?: RunTypeScriptOptions,
): Promise<RunResult> {
  const isWebMode =
    previewMode === 'web' ||
    (previewMode === undefined && typeof files['index.html'] === 'string');

  if (isWebMode) {
    return runTypeScriptWeb(files, assertions, options);
  }
  return runTypeScriptConsole(files, assertions, options);
}
