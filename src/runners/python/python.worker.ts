/**
 * Dedizierter Module-Web-Worker für die 100 % lokale Python-Ausführung via Pyodide (WebAssembly).
 *
 * Sicherheits- und Architekturprinzipien:
 * 1. ZERO CDN: Pyodide wird ausschließlich lokal über `${self.location.origin}/pyodide/pyodide.mjs`
 *    geladen (vom Vite-Middleware-Plugin bzw. `dist/pyodide/` ausgeliefert).
 * 2. Echtes blockierendes `input()` über `SharedArrayBuffer` + `Atomics.wait`:
 *    Der Worker pausiert sauber, während der Nutzer im Terminal tippt, und der Watchdog im
 *    Hauptthread pausiert seinen 5-Sekunden-Countdown während der Wartezeit.
 * 3. Sauberer Namespace pro Durchlauf: Der geladene Python-Interpreter bleibt warm (schnelle
 *    Folgeläufe), aber jeder Durchlauf bekommt ein frisches `globals`-Dictionary.
 */

import type { TestAssertion } from '@/types/content';
import type { CodeFiles, ConsoleEntry, DiagnosticItem, TestResult } from '@/types/runner';
import { translatePythonError } from '@/engine/errorTranslator/python';

const INPUT_HEADER_BYTES = 8;
const INPUT_STATUS_WAITING = 0;
const INPUT_STATUS_READY = 1;
const INPUT_STATUS_CANCELLED = 2;

interface PyodideRuntime {
  globals: {
    get: (name: string) => unknown;
    set: (name: string, value: unknown) => void;
    delete: (name: string) => void;
  };
  runPython: (code: string) => unknown;
  runPythonAsync: (code: string) => Promise<unknown>;
}

export interface PythonWorkerRunRequest {
  type: 'run';
  runId: string;
  code: string;
  files: CodeFiles;
  fileName: string;
  assertions: TestAssertion[];
  presetInputs?: string[];
  inputBuffer?: SharedArrayBuffer;
}

export type PythonWorkerMessage =
  | { type: 'status'; runId: string; phase: 'booting' | 'running' }
  | { type: 'console'; runId: string; entry: ConsoleEntry }
  | { type: 'input-request'; runId: string; prompt: string }
  | {
      type: 'result';
      runId: string;
      status: 'success' | 'error';
      console: ConsoleEntry[];
      diagnostics: DiagnosticItem[];
      testResults: TestResult[];
      allTestsPassed: boolean;
    };

let pyodideInstance: PyodideRuntime | null = null;
let pyodideInitPromise: Promise<PyodideRuntime> | null = null;

function decodeSharedUtf8(sab: SharedArrayBuffer, byteLength: number): string {
  const safeLen = Math.max(0, Math.min(byteLength, sab.byteLength - INPUT_HEADER_BYTES));
  // Wichtig: `TextDecoder.decode()` akzeptiert in Browsern keine SharedArrayBuffer-View direkt ->
  // zuerst in ein reguläres Uint8Array kopieren!
  const copy = new Uint8Array(safeLen);
  copy.set(new Uint8Array(sab, INPUT_HEADER_BYTES, safeLen));
  return new TextDecoder().decode(copy);
}

function normalizeLineEndings(text: string): string {
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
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

function formatExpectedActual(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/**
 * Python-Bootstrap-Helfer, der einmalig beim Laden von Pyodide installiert wird.
 * - Leitet `sys.stdout` / `sys.stderr` live an JS weiter
 * - Überschreibt `builtins.input` für `presetInputs` und `SharedArrayBuffer`
 * - Führt Benutzercode in einem frischen `dict`-Namespace (`<exec>`) aus
 */
const PYTHON_BOOTSTRAP_CODE = `
import sys
import builtins
import json
import traceback

class _CodePfadStream:
    def __init__(self, emit_fn):
        self._emit = emit_fn
        self._buf = ""

    def write(self, text):
        if not text:
            return 0
        self._buf += str(text)
        while "\\n" in self._buf:
            line, self._buf = self._buf.split("\\n", 1)
            self._emit(line)
        return len(text)

    def flush(self):
        if self._buf:
            self._emit(self._buf)
            self._buf = ""

_cp_stdout = _CodePfadStream(lambda line: __codepfad_emit_stdout__(line))
_cp_stderr = _CodePfadStream(lambda line: __codepfad_emit_stderr__(line))
sys.stdout = _cp_stdout
sys.stderr = _cp_stderr

def _codepfad_input(prompt=""):
    _cp_stdout.flush()
    _cp_stderr.flush()
    prompt_str = "" if prompt is None else str(prompt)
    result = json.loads(__codepfad_request_input__(prompt_str))
    status = result["status"]
    if status == "ok":
        return result["value"]
    if status == "cancelled":
        raise KeyboardInterrupt("Eingabe abgebrochen")
    if status == "unsupported":
        raise RuntimeError("Interaktives input() benötigt Cross-Origin-Isolation (COOP/COEP).")
    raise EOFError("Keine weiteren Eingaben verfügbar.")

builtins.input = _codepfad_input

def _codepfad_run(user_code, assertions_json):
    assertions = json.loads(assertions_json)
    user_ns = {"__name__": "__main__"}
    error_traceback = None
    assertion_results = {}

    try:
        compiled = compile(user_code, "<exec>", "exec")
        exec(compiled, user_ns)
    except BaseException:
        error_traceback = traceback.format_exc()
    finally:
        _cp_stdout.flush()
        _cp_stderr.flush()

    if error_traceback is None:
        for a in assertions:
            kind = a.get("kind")
            aid = a.get("id")
            if kind == "expression-equals":
                try:
                    val = eval(a["expression"], user_ns)
                    try:
                        val_json = json.dumps(val)
                        assertion_results[aid] = {"ok": True, "json": val_json}
                    except TypeError:
                        assertion_results[aid] = {"ok": True, "repr": str(val)}
                except BaseException as exc:
                    assertion_results[aid] = {
                        "ok": False,
                        "error": f"{type(exc).__name__}: {exc}",
                    }
            elif kind == "custom-script":
                try:
                    script_compiled = compile(a["script"], "<test>", "exec")
                    exec(script_compiled, user_ns)
                    assertion_results[aid] = {"ok": True}
                except BaseException as exc:
                    assertion_results[aid] = {
                        "ok": False,
                        "error": str(exc) or type(exc).__name__,
                    }

    return json.dumps({
        "errorTraceback": error_traceback,
        "assertionResults": assertion_results,
    })
`;

async function ensurePyodideLoaded(runId: string): Promise<PyodideRuntime> {
  if (pyodideInstance) {
    return pyodideInstance;
  }

  self.postMessage({
    type: 'status',
    runId,
    phase: 'booting',
  } satisfies PythonWorkerMessage);

  if (!pyodideInitPromise) {
    pyodideInitPromise = (async () => {
      const origin = self.location.origin;
      const pyodideUrl = `${origin}/pyodide/pyodide.mjs`;
      const mod = (await import(/* @vite-ignore */ pyodideUrl)) as {
        loadPyodide: (config: { indexURL: string }) => Promise<PyodideRuntime>;
      };
      const runtime = await mod.loadPyodide({
        indexURL: `${origin}/pyodide/`,
      });

      // Platzhalter-Callbacks vor dem Bootstrap setzen (werden pro Run aktualisiert)
      runtime.globals.set('__codepfad_emit_stdout__', () => {});
      runtime.globals.set('__codepfad_emit_stderr__', () => {});
      runtime.globals.set('__codepfad_request_input__', () => JSON.stringify({ status: 'eof' }));
      runtime.runPython(PYTHON_BOOTSTRAP_CODE);

      pyodideInstance = runtime;
      return runtime;
    })().catch((err) => {
      pyodideInitPromise = null;
      throw err;
    });
  }

  return pyodideInitPromise;
}

async function handleRunRequest(request: PythonWorkerRunRequest): Promise<void> {
  const { runId, code, files, fileName, assertions, presetInputs, inputBuffer } = request;
  const consoleEntries: ConsoleEntry[] = [];
  const stdoutLines: string[] = [];
  const diagnostics: DiagnosticItem[] = [];
  let entryCounter = 0;

  const emitConsole = (level: ConsoleEntry['level'], text: string) => {
    entryCounter += 1;
    const entry: ConsoleEntry = {
      id: `${runId}-py-${entryCounter}`,
      level,
      text,
      timestamp: Date.now(),
    };
    consoleEntries.push(entry);
    if (level === 'stdout' || level === 'log') {
      stdoutLines.push(text);
    }
    self.postMessage({
      type: 'console',
      runId,
      entry,
    } satisfies PythonWorkerMessage);
  };

  let pyodide: PyodideRuntime;
  try {
    pyodide = await ensurePyodideLoaded(runId);
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const bootDiag: DiagnosticItem = {
      severity: 'error',
      file: fileName,
      code: 'PyodideBootError',
      originalMessage: rawMsg,
      germanExplanation:
        'Die lokale Python-Laufzeitumgebung (Pyodide) konnte nicht geladen werden.',
      hint: 'Prüfe, ob die Anwendung lokal über den Entwicklungs- oder Vorschau-Server läuft und /pyodide/ erreichbar ist.',
    };
    diagnostics.push(bootDiag);
    emitConsole('error', bootDiag.germanExplanation);
    self.postMessage({
      type: 'result',
      runId,
      status: 'error',
      console: consoleEntries,
      diagnostics,
      testResults: assertions.map((a) => ({
        assertionId: a.id,
        description: a.description,
        passed: false,
        message: bootDiag.germanExplanation,
        ...(a.failureHint ? { hint: a.failureHint } : {}),
      })),
      allTestsPassed: false,
    } satisfies PythonWorkerMessage);
    return;
  }

  // Erst NACH dem Laden von Pyodide melden wir `running`, damit der 5-Sekunden-Timeout fair startet!
  self.postMessage({
    type: 'status',
    runId,
    phase: 'running',
  } satisfies PythonWorkerMessage);

  const presetQueue = Array.isArray(presetInputs) ? [...presetInputs] : [];

  pyodide.globals.set('__codepfad_emit_stdout__', (line: string) => {
    emitConsole('stdout', String(line));
  });

  pyodide.globals.set('__codepfad_emit_stderr__', (line: string) => {
    emitConsole('error', String(line));
  });

  pyodide.globals.set('__codepfad_request_input__', (prompt: string) => {
    if (presetQueue.length > 0) {
      const answer = presetQueue.shift() ?? '';
      emitConsole('stdin', prompt ? `${prompt}${answer}` : answer);
      return JSON.stringify({ status: 'ok', value: answer });
    }

    if (inputBuffer && typeof SharedArrayBuffer !== 'undefined' && typeof Atomics !== 'undefined') {
      const ctrl = new Int32Array(inputBuffer, 0, 2);
      Atomics.store(ctrl, 0, INPUT_STATUS_WAITING);
      Atomics.store(ctrl, 1, 0);

      self.postMessage({
        type: 'input-request',
        runId,
        prompt,
      } satisfies PythonWorkerMessage);

      // Blockiert den Worker sauber, bis der Hauptthread `Atomics.notify` aufruft
      Atomics.wait(ctrl, 0, INPUT_STATUS_WAITING);

      const status = Atomics.load(ctrl, 0);
      if (status === INPUT_STATUS_READY) {
        const byteLength = Atomics.load(ctrl, 1);
        const answer = decodeSharedUtf8(inputBuffer, byteLength);
        emitConsole('stdin', prompt ? `${prompt}${answer}` : answer);
        return JSON.stringify({ status: 'ok', value: answer });
      }
      if (status === INPUT_STATUS_CANCELLED) {
        return JSON.stringify({ status: 'cancelled' });
      }
      return JSON.stringify({ status: 'eof' });
    }

    return JSON.stringify({ status: 'unsupported' });
  });

  pyodide.globals.set('__codepfad_user_code__', code);
  pyodide.globals.set(
    '__codepfad_assertions_json__',
    JSON.stringify(
      assertions.filter(
        (a) => a.kind === 'expression-equals' || a.kind === 'custom-script',
      ),
    ),
  );

  let errorTraceback: string | null = null;
  let pyAssertionMap: Record<string, { ok: boolean; json?: string; repr?: string; error?: string }> =
    {};

  try {
    const rawJson = String(
      pyodide.runPython('_codepfad_run(__codepfad_user_code__, __codepfad_assertions_json__)'),
    );
    const parsed = JSON.parse(rawJson) as {
      errorTraceback: string | null;
      assertionResults: typeof pyAssertionMap;
    };
    errorTraceback = parsed.errorTraceback;
    pyAssertionMap = parsed.assertionResults ?? {};
  } catch (err) {
    errorTraceback = err instanceof Error ? err.message : String(err);
  } finally {
    pyodide.globals.delete('__codepfad_user_code__');
    pyodide.globals.delete('__codepfad_assertions_json__');
  }

  let runtimeFailed = false;
  if (errorTraceback) {
    runtimeFailed = true;
    const translated = translatePythonError(errorTraceback, fileName);
    diagnostics.push(translated);
    emitConsole('error', translated.originalMessage);
  }

  const stdoutText = normalizeLineEndings(stdoutLines.join('\n'));

  const testResults: TestResult[] = assertions.map((assertion) => {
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

    if (assertion.kind === 'expression-equals') {
      const entry = pyAssertionMap[assertion.id];
      if (!entry) {
        return {
          assertionId: assertion.id,
          description: assertion.description,
          passed: false,
          message: runtimeFailed
            ? 'Vor der Prüfung durch einen Python-Fehler abgebrochen.'
            : 'Ausdruck konnte nicht ausgewertet werden.',
          ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
        };
      }
      if (!entry.ok) {
        return {
          assertionId: assertion.id,
          description: assertion.description,
          passed: false,
          expected: formatExpectedActual(assertion.expected),
          actual: entry.error ?? 'Fehler',
          message: entry.error,
          ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
        };
      }
      const actualVal: unknown =
        entry.json !== undefined ? (JSON.parse(entry.json) as unknown) : entry.repr;
      const passed = deepEqual(actualVal, assertion.expected);
      return {
        assertionId: assertion.id,
        description: assertion.description,
        passed,
        expected: formatExpectedActual(assertion.expected),
        actual: formatExpectedActual(actualVal),
        ...(!passed && assertion.failureHint ? { hint: assertion.failureHint } : {}),
      };
    }

    if (assertion.kind === 'custom-script') {
      const entry = pyAssertionMap[assertion.id];
      if (!entry) {
        return {
          assertionId: assertion.id,
          description: assertion.description,
          passed: false,
          message: runtimeFailed
            ? 'Vor der Prüfung durch einen Python-Fehler abgebrochen.'
            : 'Prüf-Skript konnte nicht ausgeführt werden.',
          ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
        };
      }
      return {
        assertionId: assertion.id,
        description: assertion.description,
        passed: entry.ok,
        ...(entry.error ? { message: entry.error } : {}),
        ...(!entry.ok && assertion.failureHint ? { hint: assertion.failureHint } : {}),
      };
    }

    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed: false,
      message: `Prüftyp „${assertion.kind}“ wird vom Python-Runner nicht unterstützt.`,
      ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
    };
  });

  const allTestsPassed = !runtimeFailed && testResults.every((r) => r.passed);
  self.postMessage({
    type: 'result',
    runId,
    status: allTestsPassed ? 'success' : 'error',
    console: consoleEntries,
    diagnostics,
    testResults,
    allTestsPassed,
  } satisfies PythonWorkerMessage);
}

self.onmessage = (event: MessageEvent<PythonWorkerRunRequest>) => {
  if (event.data?.type === 'run') {
    void handleRunRequest(event.data);
  }
};
