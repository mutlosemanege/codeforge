/**
 * Hauptthread-Steuerung für den lokalen Python-Runner (Pyodide im Web Worker).
 *
 * Wichtige Architekturmerkmale:
 * 1. **Intelligenter 5-Sekunden-Watchdog**:
 *    - Startet ERST, sobald Pyodide fertig gebootet hat (`phase: 'running'`) – niemals während
 *      des erstmaligen WASM-Ladens!
 *    - Pausiert automatisch, sobald Python auf `input()` wartet (`input-request`), und läuft
 *      nach `submitPythonInput(...)` mit dem verbleibenden Zeitbudget weiter.
 *    - Beendet Endlosschleifen sauber via `worker.terminate()` und verwirft die gecachte
 *      Worker-Instanz, damit der nächste Lauf sofort wieder mit frischem Python startet.
 * 2. **SharedArrayBuffer-Eingabekanal**:
 *    - 8-Byte `Int32Array`-Header (`[status, byteLen]`) + 4088-Byte UTF-8-Payload.
 *    - Funktioniert dank COOP/COEP-Headern in `vite.config.ts` komplett synchron in Python (`input()`).
 */

import type { TestAssertion } from '@/types/content';
import type { CodeFiles, ConsoleEntry, DiagnosticItem, RunResult } from '@/types/runner';
import { createRunId } from '@/runners/htmlCss/htmlCssRunner';
import type { PythonWorkerMessage, PythonWorkerRunRequest } from './python.worker';

export const DEFAULT_PYTHON_TIMEOUT_MS = 5000;
export const PYTHON_INPUT_BUFFER_BYTES = 4096;
export const PYTHON_INPUT_HEADER_BYTES = 8;

export const PYTHON_INPUT_STATUS = {
  WAITING: 0,
  READY: 1,
  CANCELLED: 2,
} as const;

export interface RunPythonOptions {
  /** Python-Quelltext (alternativ zu `files`). */
  code?: string;
  /** Virtuelle Projektdateien (z. B. `{ 'main.py': '...' }`). */
  files?: CodeFiles;
  /** Dateiname für Diagnose-Meldungen (Standard: `'main.py'`). */
  fileName?: string;
  /** Optionale automatisierte Prüfregeln für Python-Aufgaben. */
  assertions?: TestAssertion[];
  /** Vorab festgelegte Eingaben für `input()` (z. B. für automatisierte Tests). */
  presetInputs?: string[];
  /** Maximale Laufzeit des Python-Codes in ms nach dem Boot (Standard: 5000 ms). */
  timeoutMs?: number;
  /** Optionaler Worker-Konstruktor für Unit-Tests. */
  workerFactory?: () => Worker;
}

export interface PythonRunCallbacks {
  onConsoleEntry?: (entry: ConsoleEntry) => void;
  onStatus?: (phase: 'booting' | 'running' | 'waiting-input') => void;
  onInputRequest?: (prompt: string) => void;
}

/**
 * Erzeugt einen `SharedArrayBuffer` für interaktives `input()`, sofern der Browser
 * Cross-Origin-Isolation (COOP/COEP) aktiv hat. Gibt sonst `undefined` zurück.
 */
export function createPythonInputBuffer(): SharedArrayBuffer | undefined {
  if (typeof SharedArrayBuffer === 'undefined' || typeof Atomics === 'undefined') {
    return undefined;
  }
  return new SharedArrayBuffer(PYTHON_INPUT_BUFFER_BYTES);
}

/**
 * Schreibt eine Benutzereingabe als UTF-8 in den Eingabe-Buffer und weckt den Worker
 * (wenn es sich um einen `SharedArrayBuffer` handelt) via `Atomics.notify` auf.
 */
export function writePythonInputToBuffer(
  buffer: SharedArrayBuffer | ArrayBuffer,
  value: string,
): number {
  const maxPayload = buffer.byteLength - PYTHON_INPUT_HEADER_BYTES;
  const encoded = new TextEncoder().encode(value);
  const byteLength = Math.min(encoded.byteLength, maxPayload);

  const payload = new Uint8Array(buffer, PYTHON_INPUT_HEADER_BYTES, maxPayload);
  payload.set(encoded.subarray(0, byteLength));

  const ctrl = new Int32Array(buffer, 0, 2);
  if (typeof SharedArrayBuffer !== 'undefined' && buffer instanceof SharedArrayBuffer) {
    Atomics.store(ctrl, 1, byteLength);
    Atomics.store(ctrl, 0, PYTHON_INPUT_STATUS.READY);
    Atomics.notify(ctrl, 0, 1);
  } else {
    ctrl[1] = byteLength;
    ctrl[0] = PYTHON_INPUT_STATUS.READY;
  }

  return byteLength;
}

/**
 * Signalisiert dem wartenden Python-Worker, dass die Eingabe abgebrochen wurde.
 */
export function writePythonCancelToBuffer(buffer: SharedArrayBuffer | ArrayBuffer): void {
  const ctrl = new Int32Array(buffer, 0, 2);
  if (typeof SharedArrayBuffer !== 'undefined' && buffer instanceof SharedArrayBuffer) {
    Atomics.store(ctrl, 1, 0);
    Atomics.store(ctrl, 0, PYTHON_INPUT_STATUS.CANCELLED);
    Atomics.notify(ctrl, 0, 1);
  } else {
    ctrl[1] = 0;
    ctrl[0] = PYTHON_INPUT_STATUS.CANCELLED;
  }
}

/**
 * Liest Status und UTF-8-Text sauber aus dem Eingabe-Buffer aus.
 * Kopiert bei `SharedArrayBuffer` zuvor in ein reguläres `Uint8Array`,
 * damit `TextDecoder.decode()` in allen Browsern fehlerfrei arbeitet.
 */
export function readPythonInputFromBuffer(buffer: SharedArrayBuffer | ArrayBuffer): {
  status: number;
  value: string;
} {
  const ctrl = new Int32Array(buffer, 0, 2);
  const isShared =
    typeof SharedArrayBuffer !== 'undefined' && buffer instanceof SharedArrayBuffer;

  const status = isShared ? Atomics.load(ctrl, 0) : ctrl[0];
  const rawLen = isShared ? Atomics.load(ctrl, 1) : ctrl[1];
  const safeLen = Math.max(0, Math.min(rawLen, buffer.byteLength - PYTHON_INPUT_HEADER_BYTES));

  const copy = new Uint8Array(safeLen);
  copy.set(new Uint8Array(buffer, PYTHON_INPUT_HEADER_BYTES, safeLen));
  const value = new TextDecoder().decode(copy);

  return { status, value };
}

interface ActivePythonRun {
  runId: string;
  fileName: string;
  worker: Worker;
  inputBuffer?: SharedArrayBuffer;
  waitingForInput: boolean;
  callbacks?: PythonRunCallbacks;
  remainingMs: number;
  segmentStartedAt: number | null;
  timerId: ReturnType<typeof setTimeout> | null;
  consoleEntries: ConsoleEntry[];
  startedAt: number;
  assertions: TestAssertion[];
  onTimeout: () => void;
  onCancel: () => void;
}

let cachedWorker: Worker | null = null;
let activeRun: ActivePythonRun | null = null;

function resolvePythonSource(options: RunPythonOptions): {
  code: string;
  files: CodeFiles;
  fileName: string;
} {
  const fileName = options.fileName ?? 'main.py';
  if (typeof options.code === 'string') {
    const files: CodeFiles = {
      ...(options.files ?? {}),
      [fileName]: options.code,
    };
    return { code: options.code, files, fileName };
  }

  const files: CodeFiles = options.files ?? {};
  if (typeof files[fileName] === 'string') {
    return { code: files[fileName], files, fileName };
  }

  const firstPyKey = Object.keys(files).find((k) => k.endsWith('.py'));
  if (firstPyKey) {
    return { code: files[firstPyKey] ?? '', files, fileName: firstPyKey };
  }

  return { code: '', files, fileName };
}

function startOrResumeWatchdog(run: ActivePythonRun): void {
  if (run.timerId !== null) {
    clearTimeout(run.timerId);
    run.timerId = null;
  }
  run.segmentStartedAt = Date.now();
  const delay = Math.max(10, run.remainingMs);
  run.timerId = setTimeout(() => {
    run.timerId = null;
    run.onTimeout();
  }, delay);
}

function pauseWatchdog(run: ActivePythonRun): void {
  if (run.timerId !== null) {
    clearTimeout(run.timerId);
    run.timerId = null;
  }
  if (run.segmentStartedAt !== null) {
    const elapsed = Math.max(0, Date.now() - run.segmentStartedAt);
    run.remainingMs = Math.max(50, run.remainingMs - elapsed);
    run.segmentStartedAt = null;
  }
}

function buildPythonTimeoutDiagnostic(fileName: string, timeoutMs: number): DiagnosticItem {
  const seconds = Math.max(1, Math.round(timeoutMs / 1000));
  const secondsLabel = seconds === 1 ? '1 Sekunde' : `${seconds} Sekunden`;
  return {
    severity: 'error',
    file: fileName,
    code: 'TimeoutError',
    originalMessage: `Python execution timed out after ${timeoutMs}ms`,
    germanExplanation: `Endlosschleife vermutet – Python-Ausführung nach ${secondsLabel} gestoppt`,
    hint: 'Prüfe deine while- oder for-Schleife: Verändert sich deine Bedingung in jedem Schritt so, dass die Schleife enden kann?',
  };
}

/**
 * Beendet den gecachten Python-Worker hart und räumt alle laufenden Timer auf.
 */
export function terminatePythonWorker(): void {
  if (activeRun) {
    if (activeRun.timerId !== null) {
      clearTimeout(activeRun.timerId);
      activeRun.timerId = null;
    }
    activeRun = null;
  }
  if (cachedWorker) {
    cachedWorker.onmessage = null;
    cachedWorker.onerror = null;
    cachedWorker.terminate();
    cachedWorker = null;
  }
}

/**
 * Übermittelt eine Benutzereingabe an eine laufende `input()`-Abfrage in Python
 * und setzt den Watchdog-Timer sauber fort.
 */
export function submitPythonInput(value: string): boolean {
  if (!activeRun || !activeRun.waitingForInput || !activeRun.inputBuffer) {
    return false;
  }

  activeRun.waitingForInput = false;
  writePythonInputToBuffer(activeRun.inputBuffer, value);
  activeRun.callbacks?.onStatus?.('running');
  startOrResumeWatchdog(activeRun);
  return true;
}

/**
 * Bricht eine aktuell laufende oder auf Eingabe wartende Python-Ausführung ab.
 */
export function cancelPythonRun(): void {
  if (!activeRun) {
    return;
  }

  if (activeRun.waitingForInput && activeRun.inputBuffer) {
    activeRun.waitingForInput = false;
    writePythonCancelToBuffer(activeRun.inputBuffer);
    startOrResumeWatchdog(activeRun);
    return;
  }

  activeRun.onCancel();
}

/**
 * Führt Python-Code lokal in einem dedizierten Pyodide-Web-Worker aus.
 */
export async function runPythonCode(
  options: RunPythonOptions,
  callbacks?: PythonRunCallbacks,
): Promise<RunResult> {
  const startedAt = Date.now();
  const runId = createRunId();
  const timeoutMs = options.timeoutMs ?? DEFAULT_PYTHON_TIMEOUT_MS;
  const assertions = options.assertions ?? [];
  const { code, files, fileName } = resolvePythonSource(options);

  // Falls noch ein vorheriger Lauf aktiv ist, sauber abbrechen
  if (activeRun) {
    cancelPythonRun();
  }

  const useCustomFactory = typeof options.workerFactory === 'function';
  if (!useCustomFactory && typeof Worker === 'undefined') {
    const unavailableDiag: DiagnosticItem = {
      severity: 'error',
      file: fileName,
      code: 'WorkerUnavailable',
      originalMessage: 'Web Worker API is not available in this environment.',
      germanExplanation:
        'Der lokale Python-Runner benötigt einen Browser mit Web-Worker-Unterstützung.',
      hint: 'Starte CodePfad in einem modernen Browser (z. B. Chrome, Safari oder Firefox).',
    };
    return {
      status: 'error',
      language: 'python',
      durationMs: Math.max(0, Date.now() - startedAt),
      console: [],
      diagnostics: [unavailableDiag],
      testResults: assertions.map((a) => ({
        assertionId: a.id,
        description: a.description,
        passed: false,
        message: unavailableDiag.germanExplanation,
        ...(a.failureHint ? { hint: a.failureHint } : {}),
      })),
      allTestsPassed: false,
    };
  }

  let worker: Worker;
  if (useCustomFactory && options.workerFactory) {
    worker = options.workerFactory();
  } else {
    if (!cachedWorker) {
      cachedWorker = new Worker(new URL('./python.worker.ts', import.meta.url), {
        type: 'module',
      });
    }
    worker = cachedWorker;
  }

  const inputBuffer = createPythonInputBuffer();

  return new Promise<RunResult>((resolve) => {
    let settled = false;

    const detachRun = (terminateWorker: boolean) => {
      if (runState.timerId !== null) {
        clearTimeout(runState.timerId);
        runState.timerId = null;
      }
      worker.onmessage = null;
      worker.onerror = null;

      if (activeRun?.runId === runId) {
        activeRun = null;
      }

      if (terminateWorker) {
        worker.terminate();
        if (cachedWorker === worker) {
          cachedWorker = null;
        }
      }
    };

    const finish = (result: RunResult, terminateWorker: boolean) => {
      if (settled) return;
      settled = true;
      detachRun(terminateWorker);
      resolve(result);
    };

    const runState: ActivePythonRun = {
      runId,
      fileName,
      worker,
      inputBuffer,
      waitingForInput: false,
      callbacks,
      remainingMs: timeoutMs,
      segmentStartedAt: null,
      timerId: null,
      consoleEntries: [],
      startedAt,
      assertions,
      onTimeout: () => {
        const timeoutDiag = buildPythonTimeoutDiagnostic(fileName, timeoutMs);
        const timeoutEntry: ConsoleEntry = {
          id: `${runId}-timeout`,
          level: 'error',
          text: timeoutDiag.germanExplanation,
          timestamp: Date.now(),
        };
        runState.consoleEntries.push(timeoutEntry);
        callbacks?.onConsoleEntry?.(timeoutEntry);

        finish(
          {
            status: 'timeout',
            language: 'python',
            durationMs: Math.max(0, Date.now() - startedAt),
            console: runState.consoleEntries,
            diagnostics: [timeoutDiag],
            testResults: assertions.map((a) => ({
              assertionId: a.id,
              description: a.description,
              passed: false,
              message: timeoutDiag.germanExplanation,
              ...(a.failureHint ? { hint: a.failureHint } : {}),
            })),
            allTestsPassed: false,
          },
          true,
        );
      },
      onCancel: () => {
        const cancelDiag: DiagnosticItem = {
          severity: 'info',
          file: fileName,
          code: 'Cancelled',
          originalMessage: 'Python execution cancelled by user',
          germanExplanation: 'Die Python-Ausführung wurde gestoppt.',
          hint: 'Klicke erneut auf „Ausführen“, sobald du weitertesten möchtest.',
        };
        const cancelEntry: ConsoleEntry = {
          id: `${runId}-cancel`,
          level: 'system',
          text: cancelDiag.germanExplanation,
          timestamp: Date.now(),
        };
        runState.consoleEntries.push(cancelEntry);
        callbacks?.onConsoleEntry?.(cancelEntry);

        finish(
          {
            status: 'error',
            language: 'python',
            durationMs: Math.max(0, Date.now() - startedAt),
            console: runState.consoleEntries,
            diagnostics: [cancelDiag],
            testResults: assertions.map((a) => ({
              assertionId: a.id,
              description: a.description,
              passed: false,
              message: cancelDiag.germanExplanation,
              ...(a.failureHint ? { hint: a.failureHint } : {}),
            })),
            allTestsPassed: false,
          },
          true,
        );
      },
    };

    activeRun = runState;

    worker.onmessage = (event: MessageEvent<PythonWorkerMessage>) => {
      const msg = event.data;
      if (!msg || msg.runId !== runId) {
        return;
      }

      if (msg.type === 'status') {
        callbacks?.onStatus?.(msg.phase);
        if (msg.phase === 'running') {
          startOrResumeWatchdog(runState);
        }
        return;
      }

      if (msg.type === 'console') {
        runState.consoleEntries.push(msg.entry);
        callbacks?.onConsoleEntry?.(msg.entry);
        return;
      }

      if (msg.type === 'input-request') {
        runState.waitingForInput = true;
        pauseWatchdog(runState);
        callbacks?.onStatus?.('waiting-input');
        callbacks?.onInputRequest?.(msg.prompt);
        return;
      }

      if (msg.type === 'result') {
        finish(
          {
            status: msg.status,
            language: 'python',
            durationMs: Math.max(0, Date.now() - startedAt),
            console: msg.console ?? runState.consoleEntries,
            diagnostics: msg.diagnostics ?? [],
            testResults: msg.testResults ?? [],
            allTestsPassed: msg.allTestsPassed,
          },
          false,
        );
      }
    };

    worker.onerror = (event: ErrorEvent) => {
      const rawMsg = event.message || 'Unbekannter Fehler im Python-Worker';
      const diag: DiagnosticItem = {
        severity: 'error',
        file: fileName,
        code: 'PythonWorkerError',
        originalMessage: rawMsg,
        germanExplanation: 'Im Python-Worker ist ein unerwarteter Fehler aufgetreten.',
        hint: 'Starte den Lauf noch einmal – der Worker wird automatisch frisch neu gestartet.',
      };
      finish(
        {
          status: 'error',
          language: 'python',
          durationMs: Math.max(0, Date.now() - startedAt),
          console: runState.consoleEntries,
          diagnostics: [diag],
          testResults: assertions.map((a) => ({
            assertionId: a.id,
            description: a.description,
            passed: false,
            message: diag.germanExplanation,
            ...(a.failureHint ? { hint: a.failureHint } : {}),
          })),
          allTestsPassed: false,
        },
        true,
      );
    };

    const request: PythonWorkerRunRequest = {
      type: 'run',
      runId,
      code,
      files,
      fileName,
      assertions,
      ...(options.presetInputs ? { presetInputs: options.presetInputs } : {}),
      ...(inputBuffer ? { inputBuffer } : {}),
    };
    worker.postMessage(request);
  });
}
