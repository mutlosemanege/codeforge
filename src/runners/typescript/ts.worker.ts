/**
 * Dedizierter Web Worker für die isolierte Ausführung von TypeScript-/JavaScript-Konsolenaufgaben.
 *
 * Warum ein eigener Web Worker?
 * 1. Der Code der lernenden Person läuft abseits des UI-Hauptthreads – selbst bei einer
 *    versehentlichen Endlosschleife (`while (true) {}`) bleibt CodePfad bedienbar!
 * 2. Nach 5 Sekunden beendet der Watchdog in `tsRunner.ts` diesen Worker hart per `worker.terminate()`.
 * 3. Top-Level-Funktionen und -Variablen bleiben im lokalen Auswertungsbereich sichtbar,
 *    sodass `expression-equals` und `custom-script`-Assertions direkt darauf zugreifen können.
 */

import type { TestAssertion } from '@/types/content';
import type { CodeFiles, ConsoleEntry, DiagnosticItem, TestResult } from '@/types/runner';
import { translateRuntimeError } from '@/engine/errorTranslator/typescript';

export interface TsWorkerRequest {
  runId: string;
  jsCode: string;
  files: CodeFiles;
  assertions: TestAssertion[];
  fileName: string;
}

export interface TsWorkerResponse {
  runId: string;
  status: 'success' | 'error';
  console: ConsoleEntry[];
  diagnostics: DiagnosticItem[];
  testResults: TestResult[];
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

function executeWorkerRequest(request: TsWorkerRequest): TsWorkerResponse {
  const { runId, jsCode, files, assertions, fileName } = request;
  const consoleEntries: ConsoleEntry[] = [];
  const stdoutLines: string[] = [];
  const diagnostics: DiagnosticItem[] = [];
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

  const evalAssertionMap = new Map<string, TestResult>();
  const runtimeAssertions = assertions.filter(
    (a) => a.kind === 'expression-equals' || a.kind === 'custom-script',
  );

  // Benutzer-Code und Ausdrucks-/Skript-Assertions laufen im selben lexikalischen Funktions-Scope,
  // sodass Top-Level `const`/`let`/`function`-Definitionen für Tests direkt erreichbar sind.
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
  });

  const allPassed = !runtimeFailed && testResults.every((r) => r.passed);
  return {
    runId,
    status: allPassed ? 'success' : 'error',
    console: consoleEntries,
    diagnostics,
    testResults,
  };
}

// Worker-Message-Handler registrieren
self.onmessage = (event: MessageEvent<TsWorkerRequest>) => {
  const response = executeWorkerRequest(event.data);
  self.postMessage(response);
};
