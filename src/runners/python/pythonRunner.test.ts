import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PYTHON_INPUT_BUFFER_BYTES,
  PYTHON_INPUT_STATUS,
  cancelPythonRun,
  createPythonInputBuffer,
  readPythonInputFromBuffer,
  runPythonCode,
  submitPythonInput,
  terminatePythonWorker,
  writePythonCancelToBuffer,
  writePythonInputToBuffer,
} from '@/runners/python/pythonRunner';
import type { PythonWorkerMessage, PythonWorkerRunRequest } from '@/runners/python/python.worker';

afterEach(() => {
  terminatePythonWorker();
});

describe('Python Runner – SharedArrayBuffer Protokoll & Watchdog', () => {
  describe('SharedArrayBuffer Eingabe-Kodierung/-Dekodierung', () => {
    it('kodiert und dekodiert UTF-8-Text (inkl. Umlaute & Sonderzeichen) verlustfrei', () => {
      const buffer = createPythonInputBuffer() ?? new ArrayBuffer(PYTHON_INPUT_BUFFER_BYTES);

      const byteLen = writePythonInputToBuffer(buffer, 'Hallo Grüße – ÄÖÜß 🐍');
      expect(byteLen).toBeGreaterThan(20);

      const decoded = readPythonInputFromBuffer(buffer);
      expect(decoded.status).toBe(PYTHON_INPUT_STATUS.READY);
      expect(decoded.value).toBe('Hallo Grüße – ÄÖÜß 🐍');
    });

    it('setzt Status CANCELLED sauber bei Abbruch der Eingabe', () => {
      const buffer = createPythonInputBuffer() ?? new ArrayBuffer(PYTHON_INPUT_BUFFER_BYTES);
      writePythonCancelToBuffer(buffer);

      const decoded = readPythonInputFromBuffer(buffer);
      expect(decoded.status).toBe(PYTHON_INPUT_STATUS.CANCELLED);
      expect(decoded.value).toBe('');
    });
  });

  describe('Smart Watchdog & Worker-Lebenszyklus', () => {
    it('startet den Timeout NICHT während booting, sondern erst bei phase: running und terminiert bei Endlosschleife', async () => {
      const terminateSpy = vi.fn();
      const phases: string[] = [];
      let workerRef: {
        onmessage: ((ev: MessageEvent<PythonWorkerMessage>) => void) | null;
        onerror: ((ev: ErrorEvent) => void) | null;
        postMessage: (data: PythonWorkerRunRequest) => void;
        terminate: () => void;
      } | null = null;

      const mockWorkerFactory = () => {
        workerRef = {
          onmessage: null,
          onerror: null,
          postMessage: (req: PythonWorkerRunRequest) => {
            // 1. Zuerst booting melden – darf den kurzen 60ms-Timeout NICHT auslösen!
            workerRef?.onmessage?.({
              data: { type: 'status', runId: req.runId, phase: 'booting' },
            } as MessageEvent<PythonWorkerMessage>);

            // 2. Nach 90ms (länger als timeoutMs = 60ms!) meldet Worker erst `running` -> danach Endlosschleife
            setTimeout(() => {
              workerRef?.onmessage?.({
                data: { type: 'status', runId: req.runId, phase: 'running' },
              } as MessageEvent<PythonWorkerMessage>);
            }, 90);
          },
          terminate: terminateSpy,
        };
        return workerRef as unknown as Worker;
      };

      const result = await runPythonCode(
        {
          code: 'while True:\n    pass',
          timeoutMs: 60,
          workerFactory: mockWorkerFactory,
        },
        {
          onStatus: (p) => phases.push(p),
        },
      );

      expect(phases).toEqual(['booting', 'running']);
      expect(terminateSpy).toHaveBeenCalledTimes(1);
      expect(result.status).toBe('timeout');
      expect(result.allTestsPassed).toBe(false);
      expect(result.diagnostics[0].germanExplanation).toContain('Endlosschleife vermutet');
    });

    it('pausiert den Watchdog während input-request und setzt nach submitPythonInput sauber fort', async () => {
      const terminateSpy = vi.fn();
      const prompts: string[] = [];
      const streamedLines: string[] = [];
      let capturedRunId = '';
      let capturedBuffer: SharedArrayBuffer | undefined;

      let workerRef: {
        onmessage: ((ev: MessageEvent<PythonWorkerMessage>) => void) | null;
        onerror: ((ev: ErrorEvent) => void) | null;
        postMessage: (data: PythonWorkerRunRequest) => void;
        terminate: () => void;
      } | null = null;

      const mockWorkerFactory = () => {
        workerRef = {
          onmessage: null,
          onerror: null,
          postMessage: (req: PythonWorkerRunRequest) => {
            capturedRunId = req.runId;
            capturedBuffer = req.inputBuffer;

            // Worker startet sofort und fragt nach Eingabe
            workerRef?.onmessage?.({
              data: { type: 'status', runId: req.runId, phase: 'running' },
            } as MessageEvent<PythonWorkerMessage>);

            workerRef?.onmessage?.({
              data: { type: 'input-request', runId: req.runId, prompt: 'Wie heißt du? ' },
            } as MessageEvent<PythonWorkerMessage>);
          },
          terminate: terminateSpy,
        };
        return workerRef as unknown as Worker;
      };

      const runPromise = runPythonCode(
        {
          code: 'name = input("Wie heißt du? ")\nprint(f"Hallo {name}")',
          timeoutMs: 80,
          workerFactory: mockWorkerFactory,
        },
        {
          onConsoleEntry: (entry) => streamedLines.push(entry.text),
          onInputRequest: (prompt) => {
            prompts.push(prompt);
            // Warte 110ms (länger als timeoutMs=80ms!) bevor der Nutzer tippt -> Watchdog muss pausiert bleiben!
            setTimeout(() => {
              const submitted = submitPythonInput('Ada');
              expect(submitted).toBe(true);
              if (capturedBuffer) {
                expect(readPythonInputFromBuffer(capturedBuffer).value).toBe('Ada');
              }

              // Worker liefert danach Ausgabe und Ergebnis
              workerRef?.onmessage?.({
                data: {
                  type: 'console',
                  runId: capturedRunId,
                  entry: {
                    id: 'c-1',
                    level: 'stdout',
                    text: 'Hallo Ada',
                    timestamp: Date.now(),
                  },
                },
              } as MessageEvent<PythonWorkerMessage>);

              workerRef?.onmessage?.({
                data: {
                  type: 'result',
                  runId: capturedRunId,
                  status: 'success',
                  console: [
                    { id: 'c-1', level: 'stdout', text: 'Hallo Ada', timestamp: Date.now() },
                  ],
                  diagnostics: [],
                  testResults: [],
                  allTestsPassed: true,
                },
              } as unknown as MessageEvent<PythonWorkerMessage>);
            }, 110);
          },
        },
      );

      const result = await runPromise;
      expect(prompts).toEqual(['Wie heißt du? ']);
      expect(streamedLines).toEqual(['Hallo Ada']);
      expect(terminateSpy).not.toHaveBeenCalled();
      expect(result.status).toBe('success');
      expect(result.allTestsPassed).toBe(true);
    });

    it('bricht eine laufende Ausführung per cancelPythonRun sauber ab', async () => {
      const terminateSpy = vi.fn();
      const mockWorkerFactory = () =>
        ({
          onmessage: null,
          onerror: null,
          postMessage: () => {
            setTimeout(() => cancelPythonRun(), 20);
          },
          terminate: terminateSpy,
        }) as unknown as Worker;

      const result = await runPythonCode({
        code: 'import time',
        timeoutMs: 5000,
        workerFactory: mockWorkerFactory,
      });

      expect(terminateSpy).toHaveBeenCalledTimes(1);
      expect(result.status).toBe('error');
      expect(result.diagnostics[0].code).toBe('Cancelled');
    });
  });
});
