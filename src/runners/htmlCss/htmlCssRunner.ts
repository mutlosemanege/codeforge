/**
 * Reine Hilfsfunktionen und Typen zum Auswerten eingehender Nachrichten aus der
 * HTML/CSS-Vorschau-Sandbox (`postMessage`).
 *
 * Warum ist strenge Validierung hier so wichtig?
 * Jedes Browser-Plugin, DevTools oder andere Iframes können ebenfalls `message`-Events
 * an `window` senden. Außerdem kann ein langsam ladendes vorheriges Iframe noch
 * verspätete Nachrichten schicken, nachdem der Code bereits geändert wurde.
 *
 * Deshalb prüfen wir dreifach:
 * 1. Optional: Stammt das Event wirklich vom aktuellen Vorschau-Iframe (`event.source`)?
 * 2. Enthält die Nachricht exakt `source === 'codepfad-sandbox'`?
 * 3. Stimmt `runId` exakt mit dem aktuell aktiven Durchlauf überein?
 */

import type { ConsoleEntry } from '@/types/runner';
import {
  SANDBOX_MESSAGE_SOURCE,
  buildHtmlCssSrcDoc,
  escapeScriptContent,
  escapeStyleContent,
  type BuildHtmlCssSrcDocOptions,
} from './buildSrcDoc';

export {
  SANDBOX_MESSAGE_SOURCE,
  buildHtmlCssSrcDoc,
  escapeScriptContent,
  escapeStyleContent,
  type BuildHtmlCssSrcDocOptions,
};

/** Erlaubte Konsolen-Schweregrade, die aus der Sandbox kommen dürfen. */
export type SandboxConsoleLevel = 'log' | 'info' | 'warn' | 'error';

const ALLOWED_CONSOLE_LEVELS = new Set<SandboxConsoleLevel>([
  'log',
  'info',
  'warn',
  'error',
]);

/** Nachricht einer `console.log`/`info`/`warn`/`error`-Ausgabe aus dem Iframe. */
export interface SandboxConsoleMessage {
  source: typeof SANDBOX_MESSAGE_SOURCE;
  runId: string;
  type: 'console';
  level: SandboxConsoleLevel;
  message: string;
  args: string[];
  timestamp: number;
}

/** Nachricht über einen Laufzeitfehler (`window.onerror` oder `unhandledrejection`). */
export interface SandboxErrorMessage {
  source: typeof SANDBOX_MESSAGE_SOURCE;
  runId: string;
  type: 'error';
  message: string;
  line?: number;
  column?: number;
  timestamp: number;
}

/** Lebenszyklus-Signal, sobald das Vorschau-Dokument geladen ist. */
export interface SandboxReadyMessage {
  source: typeof SANDBOX_MESSAGE_SOURCE;
  runId: string;
  type: 'ready';
  timestamp: number;
}

/** Diskriminierte Union aller gültigen Nachrichten aus der HTML/CSS-Sandbox. */
export type SandboxMessage =
  | SandboxConsoleMessage
  | SandboxErrorMessage
  | SandboxReadyMessage;

let fallbackRunCounter = 0;

/**
 * Erzeugt eine eindeutige `runId` für jeden neuen Vorschau-Durchlauf.
 * Nutzt `crypto.randomUUID()`, wenn verfügbar, und fällt sonst auf eine
 * Zeitstempel-Zähler-Kombination zurück.
 */
export function createRunId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  fallbackRunCounter += 1;
  return `run-${Date.now()}-${fallbackRunCounter}`;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSandboxConsoleLevel(value: unknown): value is SandboxConsoleLevel {
  return (
    typeof value === 'string' &&
    ALLOWED_CONSOLE_LEVELS.has(value as SandboxConsoleLevel)
  );
}

function readTimestamp(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : Date.now();
}

function readPositiveInteger(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.trunc(value)
    : undefined;
}

/**
 * Validiert ein rohes `postMessage`-Datenobjekt streng gegen:
 * - `source === 'codepfad-sandbox'`
 * - exakte Übereinstimmung mit `activeRunId` (filtert veraltete Iframe-Nachrichten)
 * - gültigen Nachrichtentyp (`'console'`, `'error'` oder `'ready'`)
 *
 * Gibt `null` zurück, wenn die Nachricht fremd, beschädigt oder veraltet ist.
 */
export function parseSandboxPayload(
  raw: unknown,
  activeRunId: string,
): SandboxMessage | null {
  if (!activeRunId || !isPlainRecord(raw)) {
    return null;
  }

  if (raw.source !== SANDBOX_MESSAGE_SOURCE) {
    return null;
  }

  if (typeof raw.runId !== 'string' || raw.runId !== activeRunId) {
    return null;
  }

  const timestamp = readTimestamp(raw.timestamp);

  switch (raw.type) {
    case 'ready':
      return {
        source: SANDBOX_MESSAGE_SOURCE,
        runId: raw.runId,
        type: 'ready',
        timestamp,
      };

    case 'console': {
      if (!isSandboxConsoleLevel(raw.level)) {
        return null;
      }

      const rawArgs = Array.isArray(raw.args)
        ? raw.args.filter((item): item is string => typeof item === 'string')
        : null;

      let message: string;
      if (typeof raw.message === 'string') {
        message = raw.message;
      } else if (rawArgs !== null) {
        message = rawArgs.join(' ');
      } else {
        return null;
      }

      return {
        source: SANDBOX_MESSAGE_SOURCE,
        runId: raw.runId,
        type: 'console',
        level: raw.level,
        message,
        args: rawArgs ?? [message],
        timestamp,
      };
    }

    case 'error': {
      if (typeof raw.message !== 'string' || raw.message.trim().length === 0) {
        return null;
      }

      const line = readPositiveInteger(raw.line);
      const column = readPositiveInteger(raw.column);

      return {
        source: SANDBOX_MESSAGE_SOURCE,
        runId: raw.runId,
        type: 'error',
        message: raw.message,
        ...(line !== undefined ? { line } : {}),
        ...(column !== undefined ? { column } : {}),
        timestamp,
      };
    }

    default:
      return null;
  }
}

/**
 * Prüft ein vollständiges Browser-`MessageEvent` aus `window.addEventListener('message', ...)`.
 *
 * Wenn `expectedSourceWindow` (also `iframeRef.current?.contentWindow`) übergeben wird,
 * akzeptiert die Funktion ausschließlich Nachrichten aus genau diesem Iframe.
 */
export function parseSandboxMessageEvent(
  event: Pick<MessageEvent, 'data' | 'source'>,
  activeRunId: string,
  expectedSourceWindow?: MessageEventSource | null,
): SandboxMessage | null {
  if (expectedSourceWindow !== undefined) {
    if (!expectedSourceWindow || event.source !== expectedSourceWindow) {
      return null;
    }
  }

  return parseSandboxPayload(event.data, activeRunId);
}

let consoleEntryCounter = 0;

function createConsoleEntryId(runId: string): string {
  consoleEntryCounter += 1;
  return `${runId}-entry-${consoleEntryCounter}`;
}

/**
 * Formatiert eine validierte Sandbox-Nachricht als standardisierten `ConsoleEntry`
 * (siehe `src/types/runner.ts`), damit die UI alle Sprachen einheitlich darstellen kann.
 *
 * Für `'ready'`-Nachrichten wird `null` zurückgegeben, da dies ein reines Status-Signal ist.
 */
export function sandboxMessageToConsoleEntry(
  message: SandboxMessage,
  entryId?: string,
): ConsoleEntry | null {
  if (message.type === 'ready') {
    return null;
  }

  const id = entryId ?? createConsoleEntryId(message.runId);

  if (message.type === 'console') {
    return {
      id,
      level: message.level,
      text: message.message,
      timestamp: message.timestamp,
    };
  }

  const locationParts: string[] = [];
  if (message.line !== undefined) {
    locationParts.push(`Zeile ${message.line}`);
  }
  if (message.column !== undefined) {
    locationParts.push(`Spalte ${message.column}`);
  }

  const prefix = locationParts.length > 0 ? `${locationParts.join(', ')}: ` : '';

  return {
    id,
    level: 'error',
    text: `${prefix}${message.message}`,
    timestamp: message.timestamp,
  };
}
