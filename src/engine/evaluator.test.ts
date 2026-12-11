import { describe, expect, it } from 'vitest';
import type {
  CodeWriteTask,
  DebugTask,
  FillBlankTask,
  MultipleChoiceTask,
  ParsonsTask,
  PredictOutputTask,
} from '@/types/content';
import {
  evaluateAssertions,
  evaluateCodeTask,
  evaluateFillBlank,
  evaluateMultipleChoice,
  evaluateParsons,
  evaluatePredictOutput,
} from '@/engine/evaluator';

describe('Aufgaben-Evaluator (alle 7 Aufgabentypen)', () => {
  describe('evaluatePredictOutput', () => {
    const task: PredictOutputTask = {
      id: 'po-1',
      type: 'predict-output',
      title: 'Ausgabe vorhersagen',
      prompt: 'Was steht auf der Seite?',
      conceptTag: 'html:headings',
      hints: ['Achte auf den Text zwischen den Tags.'],
      explanation: 'Der Text zwischen <h1> und </h1> wird als Überschrift angezeigt.',
      language: 'html',
      code: '<h1>Hallo\nWelt</h1>',
      expectedOutput: 'Hallo\nWelt',
      acceptCaseInsensitive: true,
    };

    it('akzeptiert passende Antworten trotz Zeilenenden/Leerzeichen und Groß-/Kleinschreibung', () => {
      const res = evaluatePredictOutput(task, '  hallo  \r\nwelt  ');
      expect(res.passed).toBe(true);
      expect(res.details).toContain('Überschrift');
    });

    it('gibt bei Abweichung ermutigendes Feedback samt Erwartet/Antwort-Vergleich', () => {
      const res = evaluatePredictOutput(task, 'Tschüss');
      expect(res.passed).toBe(false);
      expect(res.feedback.toLowerCase()).not.toContain('falsch');
      expect(res.details).toContain('Erwartet: Hallo\nWelt');
      expect(res.details).toContain('Deine Antwort: Tschüss');
    });

    it('reagiert freundlich auf eine leere Eingabe', () => {
      const res = evaluatePredictOutput(task, '   ');
      expect(res.passed).toBe(false);
      expect(res.feedback).toContain('Vermutung');
    });
  });

  describe('evaluateParsons', () => {
    const task: ParsonsTask = {
      id: 'par-1',
      type: 'parsons',
      title: 'HTML-Liste ordnen',
      prompt: 'Bringe die Zeilen in die richtige Reihenfolge.',
      conceptTag: 'html:lists',
      hints: ['Zuerst öffnet <ul>, danach folgen die <li>-Einträge.'],
      explanation: 'Jede Liste startet mit <ul> und endet mit </ul>.',
      language: 'html',
      blocks: [
        { id: 'b1', code: '<ul>', indentLevel: 0 },
        { id: 'b2', code: '<li>Kaffee</li>', indentLevel: 1 },
        { id: 'b3', code: '</ul>', indentLevel: 0 },
        { id: 'd1', code: '<ol>', indentLevel: 0, isDistractor: true },
      ],
      solutionOrder: ['b1', 'b2', 'b3'],
      checkIndentation: true,
    };

    it('besteht bei richtiger Reihenfolge und Einrückung', () => {
      const res = evaluateParsons(task, [
        { id: 'b1', indentLevel: 0 },
        { id: 'b2', indentLevel: 1 },
        { id: 'b3', indentLevel: 0 },
      ]);
      expect(res.passed).toBe(true);
      expect(res.details).toContain('<ul>');
    });

    it('weist gezielt auf einen verwendeten Ablenkungs-Baustein hin', () => {
      const res = evaluateParsons(task, [
        { id: 'd1', indentLevel: 0 },
        { id: 'b2', indentLevel: 1 },
        { id: 'b3', indentLevel: 0 },
      ]);
      expect(res.passed).toBe(false);
      expect(res.feedback).toContain('Ablenkungs-Baustein');
      expect(res.details).toContain('<ol>');
    });

    it('meldet eine falsche Einrückung, wenn die Reihenfolge bereits stimmt', () => {
      const res = evaluateParsons(task, [
        { id: 'b1', indentLevel: 0 },
        { id: 'b2', indentLevel: 0 },
        { id: 'b3', indentLevel: 0 },
      ]);
      expect(res.passed).toBe(false);
      expect(res.feedback).toContain('Einrückung');
      expect(res.feedback).toContain('Zeile 2');
    });

    it('meldet falsche Reihenfolge ab der ersten abweichenden Position', () => {
      const res = evaluateParsons(task, [
        { id: 'b2', indentLevel: 1 },
        { id: 'b1', indentLevel: 0 },
        { id: 'b3', indentLevel: 0 },
      ]);
      expect(res.passed).toBe(false);
      expect(res.feedback).toContain('Position 1');
    });
  });

  describe('evaluateMultipleChoice', () => {
    const task: MultipleChoiceTask = {
      id: 'mc-1',
      type: 'multiple-choice',
      title: 'Semantische Tags erkennen',
      prompt: 'Welche Tags beschreiben Seitenbereiche semantisch?',
      conceptTag: 'html:semantics',
      hints: ['Überlege, welche Tags eine klare Bedeutung tragen.'],
      explanation: '<header> und <main> beschreiben Struktur und Bedeutung eindeutig.',
      allowMultiple: true,
      options: [
        { id: 'o1', label: '<header>', feedback: 'Richtig – <header> markiert den Kopfbereich.' },
        { id: 'o2', label: '<main>', feedback: 'Richtig – <main> umschließt den Hauptinhalt.' },
        {
          id: 'o3',
          label: '<div>',
          feedback: '<div> ist nur ein neutraler Container ohne eigene Bedeutung.',
        },
      ],
      correctOptionIds: ['o1', 'o2'],
    };

    it('besteht bei exakter Übereinstimmung aller richtigen Optionen', () => {
      const res = evaluateMultipleChoice(task, ['o2', 'o1']);
      expect(res.passed).toBe(true);
      expect(res.optionFeedback?.o1).toContain('Kopfbereich');
      expect(res.optionFeedback?.o2).toContain('Hauptinhalt');
    });

    it('liefert spezifisches Feedback zu einer falsch gewählten Option', () => {
      const res = evaluateMultipleChoice(task, ['o1', 'o3']);
      expect(res.passed).toBe(false);
      expect(res.optionFeedback?.o3).toContain('neutraler Container');
    });

    it('weist bei Teilauswahl darauf hin, dass noch eine richtige Antwort fehlt', () => {
      const res = evaluateMultipleChoice(task, ['o1']);
      expect(res.passed).toBe(false);
      expect(res.feedback).toContain('weitere Antwort');
    });
  });

  describe('evaluateFillBlank', () => {
    const task: FillBlankTask = {
      id: 'fb-1',
      type: 'fill-blank',
      title: 'Flexbox aktivieren',
      prompt: 'Ergänze die CSS-Eigenschaft und den Wert.',
      conceptTag: 'css:flexbox',
      hints: ['Nutze display und flex.'],
      explanation: 'Mit display: flex wird ein Container zum Flex-Container.',
      language: 'css',
      codeTemplate: '.container { {{prop}}: {{val}}; }',
      blanks: [
        { id: 'prop', acceptedAnswers: ['display'], caseSensitive: false },
        { id: 'val', acceptedAnswers: ['flex'], caseSensitive: true },
      ],
    };

    it('prüft jede Lücke einzeln und beachtet caseSensitive', () => {
      const partial = evaluateFillBlank(task, { prop: 'DISPLAY', val: 'FLEX' });
      expect(partial.passed).toBe(false);
      expect(partial.blankResults).toEqual({ prop: true, val: false });
      expect(partial.feedback).toContain('1 von 2');

      const full = evaluateFillBlank(task, { prop: 'display', val: 'flex' });
      expect(full.passed).toBe(true);
      expect(full.blankResults).toEqual({ prop: true, val: true });
    });
  });

  describe('evaluateCodeTask & evaluateAssertions', () => {
    const codeTask: CodeWriteTask = {
      id: 'cw-1',
      type: 'code-write',
      title: 'Karte gestalten',
      prompt: 'Gib der Karte abgerundete Ecken und eine Überschrift.',
      conceptTag: 'css:border-radius',
      hints: ['Verwende border-radius: 12px auf .karte.'],
      explanation: 'border-radius rundet alle vier Ecken einer Box gleichmäßig ab.',
      language: 'css',
      starterFiles: {
        'index.html': '<div class="karte"><h2>Hallo</h2></div>',
        'styles.css': '.karte { padding: 16px; }',
      },
      solutionFiles: {
        'index.html': '<div class="karte"><h2>Hallo</h2></div>',
        'styles.css': '.karte { padding: 16px; border-radius: 12px; }',
      },
      assertions: [
        {
          id: 'a1',
          kind: 'dom-text-contains',
          description: 'Überschrift „Hallo“ vorhanden',
          selector: '.karte h2',
          expected: 'Hallo',
        },
        {
          id: 'a2',
          kind: 'css-computed-style',
          description: 'Karte hat border-radius: 12px',
          selector: '.karte',
          property: 'border-radius',
          expected: '12px',
          failureHint: 'Ergänze border-radius: 12px; in der .karte-Regel.',
        },
      ],
    };

    it('besteht eine Code-Write-Aufgabe mit passender Lösung', async () => {
      const res = await evaluateCodeTask(codeTask, codeTask.solutionFiles);
      expect(res.passed).toBe(true);
      expect(res.testResults).toHaveLength(2);
      expect(res.testResults?.every((t) => t.passed)).toBe(true);
      expect(res.diagnostics).toEqual([]);
    });

    it('nennt bei Teil-Erfolg den ersten fehlgeschlagenen Check samt Hinweis', async () => {
      const res = await evaluateCodeTask(codeTask, codeTask.starterFiles);
      expect(res.passed).toBe(false);
      expect(res.feedback).toContain('1 von 2');
      expect(res.feedback).toContain('border-radius: 12px');
      expect(res.details).toContain('border-radius: 12px');
    });

    it('wertet auch Debug-Aufgaben inkl. Syntax-Diagnosen aus', async () => {
      const debugTask: DebugTask = {
        id: 'dbg-1',
        type: 'debug',
        title: 'Tag schließen',
        prompt: 'Schließe das <h1>-Tag sauber.',
        conceptTag: 'html:headings',
        hints: ['Ergänze </h1> am Ende.'],
        explanation: 'Jedes öffnende <h1> braucht ein schließendes </h1>.',
        language: 'html',
        starterFiles: { 'index.html': '<h1>Hallo Welt' },
        solutionFiles: { 'index.html': '<h1>Hallo Welt</h1>' },
        assertions: [
          {
            id: 'd1',
            kind: 'code-matches',
            description: 'Schließendes </h1> vorhanden',
            file: 'index.html',
            pattern: '</h1>',
          },
        ],
      };

      const failRes = await evaluateCodeTask(debugTask, debugTask.starterFiles);
      expect(failRes.passed).toBe(false);
      expect((failRes.diagnostics ?? []).length).toBeGreaterThan(0);

      const passRes = await evaluateCodeTask(debugTask, debugTask.solutionFiles);
      expect(passRes.passed).toBe(true);
      expect(passRes.diagnostics).toEqual([]);
    });

    it('stellt evaluateAssertions für Mini-Projekt-Schritte bereit', async () => {
      const results = await evaluateAssertions(
        'html',
        { 'index.html': '<header><nav><a href="#info">Info</a></nav></header>' },
        [
          {
            id: 'step-1',
            kind: 'dom-exists',
            description: 'Navigation innerhalb des Headers',
            selector: 'header nav a',
          },
        ],
      );

      expect(results).toHaveLength(1);
      expect(results[0].passed).toBe(true);
    });

    it('wertet TypeScript-Code-Aufgaben inkl. Konsole und expression-equals aus', async () => {
      const tsTask: CodeWriteTask = {
        id: 'ts-cw-1',
        type: 'code-write',
        title: 'Summe berechnen',
        prompt: 'Schreibe eine Funktion summe(a, b) und gib summe(3, 4) aus.',
        conceptTag: 'ts:functions',
        hints: ['Gib a + b mit return zurück.'],
        explanation: 'Funktionen liefern ihr Ergebnis über return zurück.',
        language: 'typescript',
        previewMode: 'console',
        starterFiles: {
          'main.ts': 'function summe(a: number, b: number): number {\n  return 0;\n}\n',
        },
        solutionFiles: {
          'main.ts':
            'function summe(a: number, b: number): number {\n  return a + b;\n}\nconsole.log(summe(3, 4));\n',
        },
        assertions: [
          {
            id: 'ts-a1',
            kind: 'expression-equals',
            description: 'summe(3, 4) ergibt 7',
            expression: 'summe(3, 4)',
            expected: 7,
          },
          {
            id: 'ts-a2',
            kind: 'stdout-contains',
            description: 'Gibt 7 in der Konsole aus',
            expected: '7',
          },
        ],
      };

      const passRes = await evaluateCodeTask(tsTask, tsTask.solutionFiles);
      expect(passRes.passed).toBe(true);
      expect(passRes.console?.map((c) => c.text)).toContain('7');
      expect(passRes.testResults?.every((t) => t.passed)).toBe(true);

      const failRes = await evaluateCodeTask(tsTask, tsTask.starterFiles);
      expect(failRes.passed).toBe(false);
      expect(failRes.testResults?.[0].passed).toBe(false);

      const projResults = await evaluateAssertions(
        'typescript',
        tsTask.solutionFiles,
        tsTask.assertions,
      );
      expect(projResults.every((r) => r.passed)).toBe(true);
    });
  });
});
