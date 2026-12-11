import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ConsoleEntry } from '@/types/runner';
import { ConsolePanel } from './ConsolePanel';

afterEach(() => {
  cleanup();
});

const SAMPLE_ENTRIES: ConsoleEntry[] = [
  { id: 'e-1', level: 'log', text: 'Hallo TypeScript', timestamp: 1700000000000 },
  { id: 'e-2', level: 'info', text: 'Hinweis-Zeile', timestamp: 1700000000100 },
  { id: 'e-3', level: 'warn', text: 'Achtung Wert', timestamp: 1700000000200 },
  { id: 'e-4', level: 'error', text: 'TypeError: undefiniert', timestamp: 1700000000300 },
];

describe('ConsolePanel', () => {
  it('zeigt im Leerzustand den Standard-Hinweis und bindet Ausführen sowie Leeren an', () => {
    const onRun = vi.fn();
    const onClear = vi.fn();

    render(<ConsolePanel entries={[]} onRun={onRun} onClear={onClear} />);

    expect(
      screen.getByText('Noch keine Konsolenausgabe – klicke auf Ausführen'),
    ).toBeTruthy();

    const runButton = screen.getByRole('button', { name: /Ausführen/i });
    const clearButton = screen.getByRole('button', { name: /Leeren/i });

    expect((clearButton as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(runButton);
    expect(onRun).toHaveBeenCalledTimes(1);
  });

  it('rendert alle Konsolen-Level mit Präfixen, Zähler und Laufzeit in ms', () => {
    const onClear = vi.fn();

    render(
      <ConsolePanel
        entries={SAMPLE_ENTRIES}
        status="success"
        durationMs={12.4}
        onClear={onClear}
      />,
    );

    expect(screen.getByText('Hallo TypeScript')).toBeTruthy();
    expect(screen.getByText('Hinweis-Zeile')).toBeTruthy();
    expect(screen.getByText('Achtung Wert')).toBeTruthy();
    expect(screen.getByText('TypeError: undefiniert')).toBeTruthy();
    expect(screen.getByText('›')).toBeTruthy();
    expect(screen.getByText('ℹ')).toBeTruthy();
    expect(screen.getByText('⚠')).toBeTruthy();
    expect(screen.getByText('✕')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.getByText('12 ms')).toBeTruthy();

    const clearButton = screen.getByRole('button', { name: /Leeren/i });
    expect((clearButton as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(clearButton);
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('zeigt bei status="timeout" den ruhigen Endlosschleifen-Hinweis an', () => {
    render(<ConsolePanel entries={[]} status="timeout" />);

    expect(
      screen.getByText(
        'Ausführung nach 5 Sekunden gestoppt – prüfe, ob eine Schleife endlos läuft',
      ),
    ).toBeTruthy();
  });

  it('deaktiviert Ausführen und zeigt Stopp sowie statusText während isRunning=true', () => {
    const onRun = vi.fn();
    const onCancel = vi.fn();

    render(
      <ConsolePanel
        entries={[]}
        statusText="Python wird geladen…"
        onRun={onRun}
        onCancel={onCancel}
        isRunning
      />,
    );

    expect(screen.getByText('Python wird geladen…')).toBeTruthy();
    const runButton = screen.getByRole('button', { name: /Läuft/i });
    expect((runButton as HTMLButtonElement).disabled).toBe(true);

    const stopButton = screen.getByRole('button', { name: /Stopp/i });
    fireEvent.click(stopButton);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('zeigt die Inline-Eingabezeile für pendingInputPrompt und sendet Eingaben per Enter/Submit', () => {
    const onSubmitInput = vi.fn();

    render(
      <ConsolePanel
        entries={[]}
        pendingInputPrompt="Wie heißt du?"
        onSubmitInput={onSubmitInput}
      />,
    );

    const input = screen.getByLabelText('Wie heißt du?') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Ada' } });
    fireEvent.submit(input.closest('form')!);

    expect(onSubmitInput).toHaveBeenCalledTimes(1);
    expect(onSubmitInput).toHaveBeenCalledWith('Ada');
    expect(input.value).toBe('');
  });

  it('schaltet den optionalen Auto-Schalter über onAutoRunChange um', () => {
    const onAutoRunChange = vi.fn();

    render(
      <ConsolePanel
        entries={[]}
        autoRun={false}
        onAutoRunChange={onAutoRunChange}
      />,
    );

    const autoSwitch = screen.getByRole('switch', { name: /Auto/i });
    expect(autoSwitch.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(autoSwitch);
    expect(onAutoRunChange).toHaveBeenCalledWith(true);
  });
});
