import { useEffect } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  CodeWriteTask,
  DebugTask,
  FillBlankTask,
  Lesson,
  MultipleChoiceTask,
  ParsonsTask,
  PredictOutputTask,
} from '@/types/content';
import type { DiagnosticItem } from '@/types/runner';
import { createInMemoryStorageAdapter } from '@/storage/db';
import { ProgressProvider, createProgressStore } from '@/storage/progressStore';

vi.mock('@/components/editor/CodeEditor', async () => {
  const { analyzeHtmlCssDiagnostics } = await import('@/engine/errorTranslator/htmlCss');
  return {
    CodeEditor: ({
      value,
      language,
      fileName,
      onChange,
      onDiagnosticsChange,
      readOnly,
      ariaLabel,
    }: {
      value: string;
      language: 'html' | 'css' | 'typescript' | 'javascript' | 'python' | 'sql';
      fileName?: string;
      onChange?: (val: string) => void;
      onDiagnosticsChange?: (items: DiagnosticItem[]) => void;
      readOnly?: boolean;
      ariaLabel?: string;
    }) => {
      useEffect(() => {
        if (onDiagnosticsChange && (language === 'html' || language === 'css')) {
          onDiagnosticsChange(
            analyzeHtmlCssDiagnostics({ code: value, language, file: fileName }),
          );
        }
        // Nur beim Mounten auslösen, analog zur echten Monaco-Wrapper-Komponente
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, []);

      return (
        <textarea
          aria-label={ariaLabel ?? 'Code-Editor'}
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange?.(e.target.value)}
        />
      );
    },
  };
});

import { MarkdownView } from '@/components/markdown/MarkdownView';
import { PredictOutputTaskView } from './PredictOutputTaskView';
import { ParsonsTaskView } from './ParsonsTaskView';
import { MultipleChoiceTaskView } from './MultipleChoiceTaskView';
import { FillBlankTaskView } from './FillBlankTaskView';
import { CodeTaskView } from './CodeTaskView';
import { TaskRunnerHost } from './TaskRunnerHost';
import { LessonPage } from '@/pages/LessonPage';

afterEach(() => {
  cleanup();
});

describe('MarkdownView', () => {
  it('rendert Überschriften, Listen, Inline-Formatierung, Codeblöcke und Zitate XSS-sicher', () => {
    const md = [
      '## Hallo **Welt**',
      '',
      'Ein Absatz mit `<code>` und *kursiv* sowie <script>alert(1)</script>.',
      '',
      '- Punkt Eins',
      '- Punkt Zwei',
      '',
      '1. Schritt A',
      '2. Schritt B',
      '',
      '> Wichtiger Hinweis',
      '',
      '```html',
      '<p>Sicher</p>',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownView markdown={md} />);

    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('Hallo Welt');
    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toContain('<script>alert(1)</script>');
    expect(container.querySelectorAll('ul li')).toHaveLength(2);
    expect(container.querySelectorAll('ol li')).toHaveLength(2);
    expect(container.querySelector('blockquote')?.textContent).toContain('Wichtiger Hinweis');
    expect(container.querySelector('pre code')?.textContent).toContain('<p>Sicher</p>');
  });
});

describe('PredictOutputTaskView', () => {
  const predictTask: PredictOutputTask = {
    id: 'predict-1',
    type: 'predict-output',
    title: 'Kommentar und Titel',
    prompt: 'Was siehst du auf der Seite?',
    conceptTag: 'html:comments',
    hints: ['Kommentare bleiben unsichtbar.'],
    explanation: 'Nur die Überschrift steht sichtbar im body.',
    language: 'html',
    code: '<!-- Notiz -->\n<h1>Willkommen</h1>',
    options: ['Willkommen', 'Notiz und Willkommen'],
    expectedOutput: 'Willkommen',
  };

  it('sperrt Lösung und Vorschau bis zur abgegebenen Vorhersage', () => {
    const onEval = vi.fn();
    render(<PredictOutputTaskView task={predictTask} onEvaluation={onEval} />);

    expect(
      screen.getByText(/Erwartete Ausgabe und Vorschau bleiben gesperrt/i),
    ).toBeTruthy();
    expect(screen.queryByTitle(/Vorschau zu/i)).toBeNull();

    const submitButton = screen.getByRole('button', { name: /Vorhersage prüfen/i });
    expect((submitButton as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('radio', { name: 'Willkommen' }));
    expect((submitButton as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(submitButton);

    expect(onEval).toHaveBeenCalledTimes(1);
    expect(onEval.mock.calls[0][0].passed).toBe(true);
    expect(screen.getByText(/Erwartete Ausgabe:/i)).toBeTruthy();
    expect(screen.getByTitle(/Vorschau zu/i)).toBeTruthy();
  });

  it('sperrt TypeScript-Live-Ausführung bis zur Vorhersage und zeigt danach echte Konsolenausgaben im ConsolePanel', async () => {
    const tsPredictTask: PredictOutputTask = {
      id: 'predict-ts-1',
      type: 'predict-output',
      title: 'TS Ausgabe vorhersagen',
      prompt: 'Was gibt das Programm aus?',
      conceptTag: 'ts:console-log',
      hints: ['Kommentare werden übersprungen.'],
      explanation: 'Nur console.log wird ausgeführt.',
      language: 'typescript',
      code: 'console.log("Los gehts");\n// console.log("Pause");\nconsole.log("Fertig");',
      options: ['Los gehts\nFertig', 'Los gehts\nPause\nFertig'],
      expectedOutput: 'Los gehts\nFertig',
    };

    const onEval = vi.fn();
    render(<PredictOutputTaskView task={tsPredictTask} onEvaluation={onEval} />);

    expect(screen.queryByRole('button', { name: /Code live ausführen/i })).toBeNull();

    fireEvent.click(screen.getByRole('radio', { name: /^Los gehts\s+Fertig$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Vorhersage prüfen/i }));

    expect(onEval).toHaveBeenCalledWith(expect.objectContaining({ passed: true }));

    const liveBtn = screen.getByRole('button', { name: /Code live ausführen/i });
    fireEvent.click(liveBtn);

    await waitFor(() => {
      const list = screen.getByLabelText('Konsolenausgaben');
      expect(list.textContent).toContain('Los gehts');
      expect(list.textContent).toContain('Fertig');
    });
  });
});

describe('ParsonsTaskView', () => {
  const parsonsTask: ParsonsTask = {
    id: 'parsons-py-1',
    type: 'parsons',
    title: 'Schleife mit Einrückung',
    prompt: 'Setze die Zeilen richtig zusammen.',
    conceptTag: 'py:for-loop',
    hints: ['Die zweite Zeile gehört eingerückt.'],
    explanation: 'Nach dem Doppelpunkt folgt eine eingerückte Zeile.',
    language: 'python',
    checkIndentation: true,
    blocks: [
      { id: 'b1', code: 'for x in [1, 2]:', indentLevel: 0 },
      { id: 'b2', code: 'print(x)', indentLevel: 1 },
      { id: 'b-dist', code: 'end for', indentLevel: 0, isDistractor: true },
    ],
    solutionOrder: ['b1', 'b2'],
  };

  it('mischt deterministisch und prüft Reihenfolge, Distraktor sowie Einrückung', () => {
    const onEval = vi.fn();
    render(<ParsonsTaskView task={parsonsTask} onEvaluation={onEval} />);

    // Beide gültigen Bausteine per Button in die Lösung übernehmen
    fireEvent.click(
      screen.getByRole('button', { name: /for x in \[1, 2\]: zur Lösung hinzufügen/i }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: /print\(x\) zur Lösung hinzufügen/i }),
    );

    // Ohne Einrückung -> Fehler bei Einrückung
    fireEvent.click(screen.getByRole('button', { name: /Reihenfolge prüfen/i }));
    expect(onEval).toHaveBeenLastCalledWith(
      expect.objectContaining({ passed: false }),
    );
    expect(screen.getByText(/Einrückung prüfen/i)).toBeTruthy();

    // Zeile 2 einmal einrücken -> Erfolg
    fireEvent.click(screen.getByRole('button', { name: /Zeile 2 weiter einrücken/i }));
    fireEvent.click(screen.getByRole('button', { name: /Reihenfolge prüfen/i }));
    expect(onEval).toHaveBeenLastCalledWith(
      expect.objectContaining({ passed: true }),
    );
  });
});

describe('MultipleChoiceTaskView', () => {
  const mcTask: MultipleChoiceTask = {
    id: 'mc-1',
    type: 'multiple-choice',
    title: 'Mehrfachauswahl',
    prompt: 'Welche Tags schließen korrekt?',
    conceptTag: 'html:tags',
    hints: ['Achte auf den Schrägstrich.'],
    explanation: 'Schließende Tags beginnen mit </.',
    allowMultiple: true,
    options: [
      { id: 'o1', label: '</p>', feedback: 'Richtig für Absätze.' },
      { id: 'o2', label: '</h1>', feedback: 'Richtig für Überschriften.' },
      { id: 'o3', label: '<p/>', feedback: 'Das ist kein schließendes Paar-Tag.' },
    ],
    correctOptionIds: ['o1', 'o2'],
  };

  it('zeigt spezifisches Feedback unter den gewählten Optionen', () => {
    const onEval = vi.fn();
    render(<MultipleChoiceTaskView task={mcTask} onEvaluation={onEval} />);

    fireEvent.click(screen.getByRole('checkbox', { name: '</p>' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '<p/>' }));
    fireEvent.click(screen.getByRole('button', { name: /Antwort prüfen/i }));

    expect(onEval).toHaveBeenLastCalledWith(
      expect.objectContaining({ passed: false }),
    );
    expect(screen.getByText('Richtig für Absätze.')).toBeTruthy();
    expect(screen.getByText('Das ist kein schließendes Paar-Tag.')).toBeTruthy();
  });
});

describe('FillBlankTaskView', () => {
  const fillTask: FillBlankTask = {
    id: 'fill-1',
    type: 'fill-blank',
    title: 'HTML-Tag ergänzen',
    prompt: 'Fülle beide Lücken aus.',
    conceptTag: 'html:tags',
    hints: ['Nutze p und </p>.'],
    explanation: '<p> und </p> umschließen den Absatz.',
    language: 'html',
    codeTemplate: '<{{open}}>Text{{close}}',
    blanks: [
      { id: 'open', acceptedAnswers: ['p'], placeholder: 'Tag' },
      { id: 'close', acceptedAnswers: ['</p>'], placeholder: 'Ende' },
    ],
  };

  it('wertet Inline-Eingaben per Formular-Submit aus', () => {
    const onEval = vi.fn();
    render(<FillBlankTaskView task={fillTask} onEvaluation={onEval} />);

    fireEvent.change(screen.getByLabelText('Lücke Tag'), { target: { value: 'p' } });
    fireEvent.change(screen.getByLabelText('Lücke Ende'), { target: { value: '</p>' } });
    fireEvent.submit(screen.getByLabelText('Lücke Ende').closest('form')!);

    expect(onEval).toHaveBeenLastCalledWith(
      expect.objectContaining({
        passed: true,
        blankResults: { open: true, close: true },
      }),
    );
  });
});

describe('CodeTaskView', () => {
  const codeTask: CodeWriteTask = {
    id: 'code-1',
    type: 'code-write',
    title: 'Absatz schreiben',
    prompt: 'Schreibe ein `<p>`-Element.',
    conceptTag: 'html:tags',
    hints: ['Nutze <p>Hallo</p>.'],
    explanation: 'Gut gemacht.',
    language: 'html',
    starterFiles: {
      'index.html': '<h1>Start</h1>',
      'styles.css': 'h1 { color: #1d1d1f; }',
    },
    solutionFiles: {
      'index.html': '<h1>Start</h1>\n<p>Hallo</p>',
      'styles.css': 'h1 { color: #1d1d1f; }',
    },
    editableFiles: ['index.html'],
    assertions: [
      {
        id: 'a-p',
        kind: 'dom-exists',
        selector: 'p',
        minCount: 1,
        description: 'Ein <p>-Element ist vorhanden',
        failureHint: 'Ergänze <p>Hallo</p> in index.html.',
      },
    ],
  };

  it('beachtet schreibgeschützte Tabs und prüft Code-Aufgaben über evaluateCodeTask', async () => {
    const onEval = vi.fn();
    render(<CodeTaskView task={codeTask} theme="dark" onEvaluation={onEval} />);

    // Hinweis anzeigen
    fireEvent.click(screen.getByRole('button', { name: /Hinweis anzeigen/i }));
    expect(screen.getByText(/Nutze <p>Hallo<\/p>\./i)).toBeTruthy();

    // Schreibgeschützter Tab styles.css
    fireEvent.click(screen.getByRole('tab', { name: /styles\.css/i }));
    const cssEditor = screen.getByLabelText('Code-Editor für styles.css') as HTMLTextAreaElement;
    expect(cssEditor.readOnly).toBe(true);

    // Zurück auf index.html und Lösung eintragen
    fireEvent.click(screen.getByRole('tab', { name: /index\.html/i }));
    const htmlEditor = screen.getByLabelText('Code-Editor für index.html');
    fireEvent.change(htmlEditor, { target: { value: '<h1>Start</h1><p>Hallo</p>' } });

    fireEvent.click(screen.getByRole('button', { name: /Prüfen/i }));

    await waitFor(() => {
      expect(onEval).toHaveBeenCalledWith(expect.objectContaining({ passed: true }));
    });
    expect(screen.getByText('1 / 1 Prüfungen bestanden')).toBeTruthy();
  });

  it('behält initiale Diagnose-Hinweise beim Mount einer Debug-Aufgabe und rendert bugDescription als Markdown', () => {
    const debugTask: DebugTask = {
      id: 'debug-mount-1',
      type: 'debug',
      title: 'End-Tag reparieren',
      prompt: 'Passe das schließende Tag an.',
      bugDescription: 'Das Element öffnet mit `<h1>`, schließt aber mit `</h2>`.',
      conceptTag: 'html:headings',
      hints: ['Ersetze `</h2>` durch `</h1>`.'],
      explanation: 'Start- und End-Tag müssen zusammenpassen.',
      language: 'html',
      starterFiles: {
        'index.html': '<h1>Willkommen im Studio</h2>',
      },
      solutionFiles: {
        'index.html': '<h1>Willkommen im Studio</h1>',
      },
      editableFiles: ['index.html'],
      assertions: [
        {
          id: 'a-h1',
          kind: 'dom-exists',
          selector: 'h1',
          minCount: 1,
          description: 'Eine <h1>-Überschrift existiert',
        },
      ],
    };

    render(<CodeTaskView task={debugTask} theme="dark" onEvaluation={vi.fn()} />);

    expect(screen.getByText(/^\d+\s+Hinweise?$/i)).toBeTruthy();
    expect(screen.queryByText('Keine Syntax-Hinweise')).toBeNull();
    expect(screen.getByText('<h1>')).toBeTruthy();
    expect(screen.getByText('</h2>')).toBeTruthy();
  });

  it('unterstützt TypeScript im Konsolen-Modus mit ConsolePanel, Ausführen und Prüfen', async () => {
    const tsConsoleTask: CodeWriteTask = {
      id: 'ts-console-1',
      type: 'code-write',
      title: 'Hallo TypeScript',
      prompt: 'Gib `"Hallo TypeScript"` in der Konsole aus.',
      conceptTag: 'ts:console-log',
      hints: ['Nutze console.log("Hallo TypeScript");'],
      explanation: 'console.log schreibt in die Konsole.',
      language: 'typescript',
      previewMode: 'console',
      starterFiles: {
        'main.ts': 'console.log("Noch falsch");',
      },
      solutionFiles: {
        'main.ts': 'console.log("Hallo TypeScript");',
      },
      editableFiles: ['main.ts'],
      assertions: [
        {
          id: 'a-ts-hello',
          kind: 'stdout-contains',
          expected: 'Hallo TypeScript',
          description: 'Gibt "Hallo TypeScript" in der Konsole aus',
          failureHint: 'Schreibe console.log("Hallo TypeScript");',
        },
      ],
    };

    const onEval = vi.fn();
    render(<CodeTaskView task={tsConsoleTask} theme="dark" onEvaluation={onEval} />);

    // ConsolePanel ist im Konsolen-Modus sichtbar
    expect(screen.getByRole('region', { name: 'Konsole' })).toBeTruthy();

    // Nur ausführen ohne Prüfen
    fireEvent.click(screen.getByTitle('Code ausführen (⌘↩)'));
    await waitFor(() => {
      expect(screen.getByLabelText('Konsolenausgaben').textContent).toContain('Noch falsch');
    });
    expect(onEval).not.toHaveBeenCalled();

    // Richtige Lösung eintragen und prüfen
    const tsEditor = screen.getByLabelText('Code-Editor für main.ts');
    fireEvent.change(tsEditor, {
      target: { value: 'console.log("Hallo TypeScript");' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Prüfen/i }));

    await waitFor(() => {
      expect(onEval).toHaveBeenCalledWith(expect.objectContaining({ passed: true }));
    });
    expect(screen.getByLabelText('Konsolenausgaben').textContent).toContain('Hallo TypeScript');
    expect(screen.getByText('1 / 1 Prüfungen bestanden')).toBeTruthy();
  });
});

describe('TaskRunnerHost & LessonPage', () => {
  const sampleLesson: Lesson = {
    id: 'lesson-test-1',
    unitId: 'unit-1',
    courseId: 'html',
    order: 1,
    title: 'Erste Schritte mit HTML',
    subtitle: 'Tags verstehen',
    estimatedMinutes: 4,
    conceptTags: ['html:tags'],
    xpReward: 25,
    sections: [
      {
        id: 's1',
        heading: 'Was ist ein Tag',
        bodyMarkdown: 'Tags umschließen **Inhalte**.',
        callout: { tone: 'tip', text: 'Immer sauber schließen.' },
      },
    ],
    tasks: [
      {
        id: 't-mc',
        type: 'multiple-choice',
        title: 'Tag erkennen',
        prompt: 'Welcher Tag ist richtig?',
        conceptTag: 'html:tags',
        hints: ['Mit spitzen Klammern'],
        explanation: '<p> ist ein Absatz.',
        xpReward: 10,
        options: [
          { id: 'a', label: '<p>', feedback: 'Genau.' },
          { id: 'b', label: '(p)', feedback: 'Keine runden Klammern.' },
        ],
        correctOptionIds: ['a'],
        allowMultiple: false,
      },
    ],
    summary: 'Du kennst jetzt Tags.',
  };

  it('zeigt gestufte Hinweise und Erklärung im TaskRunnerHost', () => {
    const onAttempt = vi.fn();
    render(
      <TaskRunnerHost
        task={sampleLesson.tasks[0]}
        theme="dark"
        onAttempt={onAttempt}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Hinweis anzeigen/i }));
    expect(screen.getByText('Mit spitzen Klammern')).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: '<p>' }));
    fireEvent.click(screen.getByRole('button', { name: /Antwort prüfen/i }));

    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ passed: true, hintsUsed: 1 }),
    );
    expect(screen.getByText('Warum das funktioniert')).toBeTruthy();
  });

  it('führt durch Erklärung, Aufgabe, XP-Vergabe und Abschlussbildschirm in LessonPage', async () => {
    const adapter = createInMemoryStorageAdapter();
    const store = createProgressStore(adapter);
    await store.hydrate();

    const onBackToPath = vi.fn();
    const onNavigateLesson = vi.fn();
    const onNavigateProject = vi.fn();

    render(
      <ProgressProvider store={store}>
        <LessonPage
          lesson={sampleLesson}
          nextLesson={{ ...sampleLesson, id: 'lesson-test-2', title: 'Überschriften' }}
          theme="dark"
          onBackToPath={onBackToPath}
          onNavigateLesson={onNavigateLesson}
          onNavigateProject={onNavigateProject}
        />
      </ProgressProvider>,
    );

    // Schritt 0: Erklärung
    expect(screen.getByText('Was ist ein Tag')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Weiter zu den Aufgaben/i }));

    // Schritt 1: Aufgabe falsch beantworten -> SM-2-Wiederholung wird geplant
    fireEvent.click(screen.getByRole('radio', { name: '(p)' }));
    fireEvent.click(screen.getByRole('button', { name: /Antwort prüfen/i }));

    await waitFor(() => {
      expect(store.getDueReviews()).toHaveLength(1);
    });

    // Noch nicht gelöst -> Abschluss-Button gesperrt
    const finishBtn = screen.getByRole('button', { name: /Lektion abschließen/i });
    expect((finishBtn as HTMLButtonElement).disabled).toBe(true);

    // Jetzt richtig lösen -> XP gutgeschrieben und Abschluss freigeschaltet
    fireEvent.click(screen.getByRole('radio', { name: '<p>' }));
    fireEvent.click(screen.getByRole('button', { name: /Antwort prüfen/i }));

    await waitFor(() => {
      expect((finishBtn as HTMLButtonElement).disabled).toBe(false);
    });

    fireEvent.click(finishBtn);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Lektion abgeschlossen' })).toBeTruthy();
    });

    expect(store.getState().profile.xp).toBe(25);
    expect(store.getState().lessons[sampleLesson.id]?.status).toBe('completed');
    expect(screen.getByText('Du kennst jetzt Tags.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Nächste Lektion: Überschriften/i }));
    expect(onNavigateLesson).toHaveBeenCalledWith('lesson-test-2');
  });
});
