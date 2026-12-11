import { describe, expect, it } from 'vitest';
import type { Task, TestAssertion } from '@/types/content';
import type { ProjectDraft, ReviewItem, UserProfile } from '@/types/progress';
import type { DiagnosticItem, RunResult } from '@/types/runner';

describe('CodePfad Grundgerüst & Domänentypen (Smoke-Test)', () => {
  it('unterstützt alle 7 Aufgabentypen in der Task-Union', () => {
    const tasks: Task[] = [
      {
        id: 't-1',
        type: 'predict-output',
        title: 'Ausgabe vorhersagen',
        prompt: 'Was gibt dieser Code aus?',
        conceptTag: 'py:print',
        hints: ['Achte auf die Anführungszeichen.'],
        explanation: '`print()` gibt den Text direkt in der Konsole aus.',
        language: 'python',
        code: 'print("Hallo CodePfad")',
        expectedOutput: 'Hallo CodePfad',
      },
      {
        id: 't-2',
        type: 'parsons',
        title: 'Zeilen ordnen',
        prompt: 'Bringe die Zeilen in die richtige Reihenfolge.',
        conceptTag: 'py:variables',
        hints: ['Zuerst wird die Variable angelegt.'],
        explanation: 'Eine Variable muss definiert sein, bevor sie ausgegeben wird.',
        language: 'python',
        blocks: [
          { id: 'b1', code: 'name = "Ada"', indentLevel: 0 },
          { id: 'b2', code: 'print(name)', indentLevel: 0 },
        ],
        solutionOrder: ['b1', 'b2'],
        checkIndentation: true,
      },
      {
        id: 't-3',
        type: 'debug',
        title: 'Fehler beheben',
        prompt: 'Repariere das fehlende schließende Tag.',
        conceptTag: 'html:headings',
        hints: ['Schau ans Ende der Überschrift.'],
        explanation: 'Jedes `<h1>`-Tag braucht ein passendes `</h1>`.',
        language: 'html',
        starterFiles: { 'index.html': '<h1>Hallo Welt' },
        solutionFiles: { 'index.html': '<h1>Hallo Welt</h1>' },
        assertions: [
          {
            id: 'a-1',
            kind: 'dom-text-contains',
            description: 'Überschrift enthält Hallo Welt',
            selector: 'h1',
            expected: 'Hallo Welt',
          },
        ],
      },
      {
        id: 't-4',
        type: 'multiple-choice',
        title: 'Typen verstehen',
        prompt: 'Welcher Typ passt zu `42` in TypeScript?',
        conceptTag: 'ts:primitives',
        hints: ['Zahlen haben in TypeScript einen gemeinsamen Typ.'],
        explanation: 'In TypeScript haben ganze Zahlen und Kommazahlen den Typ `number`.',
        options: [
          { id: 'o1', label: 'number' },
          { id: 'o2', label: 'string' },
        ],
        correctOptionIds: ['o1'],
      },
      {
        id: 't-5',
        type: 'fill-blank',
        title: 'Lücke ergänzen',
        prompt: 'Ergänze das SQL-Schlüsselwort.',
        conceptTag: 'sql:select',
        hints: ['Damit wählst du Spalten aus einer Tabelle aus.'],
        explanation: '`SELECT` bestimmt, welche Spalten ausgegeben werden.',
        language: 'sql',
        codeTemplate: '{{kw}} name FROM kurse;',
        blanks: [{ id: 'kw', acceptedAnswers: ['SELECT', 'select'] }],
      },
      {
        id: 't-6',
        type: 'code-write',
        title: 'Funktion schreiben',
        prompt: 'Schreibe eine Funktion `verdoppeln(n)`.',
        conceptTag: 'ts:functions',
        hints: ['Multipliziere `n` mit `2`.'],
        explanation: 'Mit `return n * 2;` gibt die Funktion das Ergebnis zurück.',
        language: 'typescript',
        starterFiles: { 'main.ts': 'export function verdoppeln(n: number): number {\n  return 0;\n}' },
        solutionFiles: { 'main.ts': 'export function verdoppeln(n: number): number {\n  return n * 2;\n}' },
        assertions: [
          {
            id: 'a-2',
            kind: 'expression-equals',
            description: 'verdoppeln(4) ergibt 8',
            expression: 'verdoppeln(4)',
            expected: 8,
          },
        ],
      },
      {
        id: 't-7',
        type: 'code-extend',
        title: 'CSS erweitern',
        prompt: 'Gib dem Button abgerundete Ecken.',
        conceptTag: 'css:border-radius',
        hints: ['Nutze die Eigenschaft `border-radius`.'],
        explanation: '`border-radius` rundet die Ecken einer Box ab.',
        language: 'css',
        starterFiles: { 'styles.css': '.btn {\n  padding: 8px 16px;\n}' },
        solutionFiles: { 'styles.css': '.btn {\n  padding: 8px 16px;\n  border-radius: 8px;\n}' },
        assertions: [
          {
            id: 'a-3',
            kind: 'css-computed-style',
            description: 'Button hat border-radius: 8px',
            selector: '.btn',
            property: 'border-radius',
            expected: '8px',
          },
        ],
      },
    ];

    expect(tasks).toHaveLength(7);
    expect(new Set(tasks.map((task) => task.type)).size).toBe(7);
  });

  it('bildet Fortschritts-, Review- und Runner-Daten konsistent ab', () => {
    const profile: UserProfile = {
      id: 'default',
      xp: 120,
      streakDays: 3,
      lastActiveDate: '2026-12-02',
      dailyGoalXp: 50,
      todayXp: 20,
      theme: 'system',
      autoRunPythonSql: false,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-02T10:00:00.000Z',
    };

    const review: ReviewItem = {
      id: 'py-01:t-1',
      conceptTag: 'py:print',
      courseId: 'python',
      lessonId: 'py-01',
      taskId: 't-1',
      easeFactor: 2.5,
      intervalDays: 1,
      repetitions: 1,
      nextReviewAt: '2026-12-03T10:00:00.000Z',
      lastReviewedAt: '2026-12-02T10:00:00.000Z',
      errorCount: 0,
    };

    const draft: ProjectDraft = {
      projectId: 'proj-html-visitenkarte',
      courseId: 'html',
      files: { 'index.html': '<h1>Meine Seite</h1>' },
      attemptCount: 1,
      solutionUnlocked: false,
      completedSteps: ['step-1'],
      updatedAt: '2026-12-02T10:00:00.000Z',
    };

    const diagnostic: DiagnosticItem = {
      severity: 'error',
      file: 'main.ts',
      line: 1,
      column: 7,
      code: 2322,
      originalMessage: "Type 'string' is not assignable to type 'number'.",
      germanExplanation: 'Du weist einer Zahl-Variable gerade einen Text zu.',
      hint: 'Entferne die Anführungszeichen, wenn du eine Zahl meinst.',
    };

    const assertion: TestAssertion = {
      id: 'assert-sql-1',
      kind: 'sql-row-count',
      description: 'Liefert genau 3 Zeilen zurück',
      expectedCount: 3,
    };

    const runResult: RunResult = {
      status: 'success',
      language: 'typescript',
      durationMs: 12,
      console: [{ id: 'c-1', level: 'log', text: 'OK', timestamp: 1700000000000 }],
      diagnostics: [diagnostic],
      testResults: [
        {
          assertionId: assertion.id,
          description: assertion.description,
          passed: true,
        },
      ],
      allTestsPassed: true,
    };

    expect(profile.autoRunPythonSql).toBe(false);
    expect(review.easeFactor).toBeGreaterThanOrEqual(1.3);
    expect(draft.completedSteps).toContain('step-1');
    expect(runResult.allTestsPassed).toBe(true);
  });
});
