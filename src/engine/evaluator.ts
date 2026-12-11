/**
 * Zentraler Aufgaben-Evaluator für alle 7 Aufgabentypen in CodePfad:
 * 1. `predict-output` (Ausgabe vorhersagen)
 * 2. `parsons` (Code-Bausteine sortieren & einrücken)
 * 3. `multiple-choice` (Verständnisfragen mit spezifischem Options-Feedback)
 * 4. `fill-blank` (Lückentext im Code)
 * 5. `debug`, 6. `code-write`, 7. `code-extend` (echte Code-Aufgaben + Mini-Projekt-Schritte)
 *
 * Didaktischer Grundsatz:
 * Jedes Feedback ist warm, ermutigend und auf verständlichem Deutsch (`du`-Form).
 * Fehler werden nie nur als „Falsch“ abgestempelt, sondern als konkreter nächster Lernschritt erklärt.
 */

import type {
  CodeExtendTask,
  CodeWriteTask,
  CourseId,
  DebugTask,
  FillBlankTask,
  MultipleChoiceTask,
  ParsonsTask,
  PredictOutputTask,
  TestAssertion,
} from '@/types/content';
import type { CodeFiles, ConsoleEntry, DiagnosticItem, TestResult } from '@/types/runner';
import { analyzeHtmlCssDiagnostics } from '@/engine/errorTranslator/htmlCss';
import { runHtmlCssTests } from '@/runners/htmlCss/htmlCssTestRunner';
import { runTypeScriptTests } from '@/runners/typescript/tsRunner';

/** Einheitliches Auswertungsergebnis für alle Aufgabentypen. */
export interface TaskEvaluationResult {
  passed: boolean;
  /** Kurzes, ermutigendes Haupt-Feedback für die Lernperson. */
  feedback: string;
  /** Optionale weiterführende Erklärung (z. B. `task.explanation` oder Vorher/Nachher-Vergleich). */
  details?: string;
  /** Einzelergebnisse bei automatisierten Code-Prüfungen (`debug`, `code-write`, `code-extend`). */
  testResults?: TestResult[];
  /** Spezifisches Feedback pro gewählter Antwort-ID bei `multiple-choice`. */
  optionFeedback?: Record<string, string>;
  /** Ergebnis pro Lücken-ID bei `fill-blank`. */
  blankResults?: Record<string, boolean>;
  /** Übersetzte Syntax-Diagnosen aus dem Code. */
  diagnostics?: DiagnosticItem[];
  /** Gesammelte Konsolenausgaben aus Code-Aufgaben (z. B. `console.log` bei TypeScript). */
  console?: ConsoleEntry[];
  /** `true`, wenn die Ausführung durch den Watchdog wegen einer vermuteten Endlosschleife gestoppt wurde. */
  timedOut?: boolean;
}

/** Eingabeformat eines platzierten Bausteins bei Parsons-Aufgaben. */
export interface OrderedParsonsItem {
  id: string;
  indentLevel?: number;
}

/**
 * Normalisiert mehrzeilige Textausgaben (Zeilenenden `\r\n` -> `\n`,
 * überflüssige Leerzeichen am Zeilenende und an den äußeren Rändern).
 */
function normalizeOutputText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

/**
 * 1. Wertet eine `predict-output`-Aufgabe aus.
 */
export function evaluatePredictOutput(
  task: PredictOutputTask,
  userAnswer: string,
): TaskEvaluationResult {
  const normalizedUser = normalizeOutputText(userAnswer);
  if (normalizedUser.length === 0) {
    return {
      passed: false,
      feedback: 'Gib zuerst deine Vermutung ein – schon das kurze Mitdenken hilft beim Lernen.',
    };
  }

  const normalizedExpected = normalizeOutputText(task.expectedOutput);
  const passed = task.acceptCaseInsensitive
    ? normalizedUser.toLowerCase() === normalizedExpected.toLowerCase()
    : normalizedUser === normalizedExpected;

  if (passed) {
    return {
      passed: true,
      feedback: 'Genau richtig vorhergesagt.',
      details: task.explanation,
    };
  }

  return {
    passed: false,
    feedback:
      'Noch nicht ganz – schau dir den Code noch einmal Zeile für Zeile an und vergleiche deine Vermutung.',
    details: `Erwartet: ${normalizedExpected}\nDeine Antwort: ${normalizedUser}\n\n${task.explanation}`,
  };
}

/**
 * 2. Wertet eine `parsons`-Aufgabe (Reihenfolge, Distraktoren & optionale Einrückung) aus.
 */
export function evaluateParsons(
  task: ParsonsTask,
  orderedItems: OrderedParsonsItem[],
): TaskEvaluationResult {
  if (orderedItems.length === 0) {
    return {
      passed: false,
      feedback: 'Ziehe oder wähle zuerst die Code-Bausteine in deine Lösung.',
    };
  }

  const blockById = new Map(task.blocks.map((block) => [block.id, block]));

  // 1. Prüfen, ob ein Ablenkungs-Baustein (Distraktor) hineingerutscht ist
  const usedDistractor = orderedItems.find((item) => blockById.get(item.id)?.isDistractor);
  if (usedDistractor) {
    const block = blockById.get(usedDistractor.id);
    return {
      passed: false,
      feedback:
        'In deiner Lösung steckt ein Ablenkungs-Baustein, der hier nicht benötigt wird.',
      details: block
        ? `Prüfe den Baustein „${block.code.trim()}“ – passt er wirklich zur Aufgabe?`
        : task.hints[0],
    };
  }

  // 2. Prüfen, ob Bausteine fehlen oder zu viele platziert wurden
  if (orderedItems.length < task.solutionOrder.length) {
    const missing = task.solutionOrder.length - orderedItems.length;
    return {
      passed: false,
      feedback:
        missing === 1
          ? 'Dir fehlt noch 1 Baustein in deiner Lösung.'
          : `Dir fehlen noch ${missing} Bausteine in deiner Lösung.`,
      details: task.hints[0],
    };
  }

  if (orderedItems.length > task.solutionOrder.length) {
    return {
      passed: false,
      feedback: 'Du hast mehr Bausteine platziert als für die Lösung nötig sind.',
      details: 'Prüfe, ob ein Baustein doppelt oder überflüssig ist.',
    };
  }

  // 3. Reihenfolge Zeile für Zeile prüfen
  for (let i = 0; i < task.solutionOrder.length; i += 1) {
    if (orderedItems[i].id !== task.solutionOrder[i]) {
      return {
        passed: false,
        feedback: `Die Reihenfolge passt ab Position ${i + 1} noch nicht ganz.`,
        details: task.hints[0] ?? 'Lies die Zeilen von oben nach unten und prüfe, was zuerst stehen muss.',
      };
    }
  }

  // 4. Einrückung prüfen (wenn explizit aktiviert oder bei Python als Standard)
  const shouldCheckIndent = task.checkIndentation ?? task.language === 'python';
  if (shouldCheckIndent) {
    for (let i = 0; i < orderedItems.length; i += 1) {
      const placed = orderedItems[i];
      const expectedIndent = blockById.get(placed.id)?.indentLevel ?? 0;
      const actualIndent = placed.indentLevel ?? 0;

      if (actualIndent !== expectedIndent) {
        return {
          passed: false,
          feedback: `Die Reihenfolge stimmt schon – schau dir nur die Einrückung in Zeile ${i + 1} noch einmal an.`,
          details:
            actualIndent < expectedIndent
              ? `Zeile ${i + 1} gehört etwas weiter nach rechts eingerückt (Ebene ${expectedIndent}).`
              : `Zeile ${i + 1} ist etwas zu weit eingerückt (erwartet: Ebene ${expectedIndent}).`,
        };
      }
    }
  }

  return {
    passed: true,
    feedback: 'Perfekt zusammengesetzt – Reihenfolge und Struktur stimmen.',
    details: task.explanation,
  };
}

/**
 * 3. Wertet eine `multiple-choice`-Aufgabe aus und liefert zu jeder gewählten Option
 * das passende Erklär-Feedback mit.
 */
export function evaluateMultipleChoice(
  task: MultipleChoiceTask,
  selectedIds: string[],
): TaskEvaluationResult {
  const uniqueSelected = Array.from(new Set(selectedIds));
  if (uniqueSelected.length === 0) {
    return {
      passed: false,
      feedback: 'Wähle zuerst eine Antwort aus, bevor du prüfst.',
    };
  }

  const correctSet = new Set(task.correctOptionIds);
  const selectedSet = new Set(uniqueSelected);

  const optionFeedback: Record<string, string> = {};
  for (const option of task.options) {
    if (!selectedSet.has(option.id)) {
      continue;
    }
    if (option.feedback && option.feedback.trim().length > 0) {
      optionFeedback[option.id] = option.feedback;
    } else if (correctSet.has(option.id)) {
      optionFeedback[option.id] = 'Diese Antwort trifft zu.';
    } else {
      optionFeedback[option.id] =
        'Diese Option passt hier noch nicht – vergleiche sie kurz mit der Erklärung aus dem Abschnitt oben.';
    }
  }

  const allSelectedAreCorrect = uniqueSelected.every((id) => correctSet.has(id));
  const allCorrectAreSelected = task.correctOptionIds.every((id) => selectedSet.has(id));
  const passed = allSelectedAreCorrect && allCorrectAreSelected;

  if (passed) {
    return {
      passed: true,
      feedback: 'Genau richtig erkannt.',
      details: task.explanation,
      optionFeedback,
    };
  }

  if (allSelectedAreCorrect && !allCorrectAreSelected) {
    return {
      passed: false,
      feedback:
        'Deine bisherige Auswahl stimmt schon – es gehört aber mindestens noch eine weitere Antwort dazu.',
      details: task.hints[0],
      optionFeedback,
    };
  }

  return {
    passed: false,
    feedback:
      'Guter Versuch – lies dir den Hinweis unter deiner gewählten Antwort durch und probiere es noch einmal.',
    details: task.hints[0],
    optionFeedback,
  };
}

/**
 * 4. Wertet eine `fill-blank`-Aufgabe Lücke für Lücke aus.
 */
export function evaluateFillBlank(
  task: FillBlankTask,
  answers: Record<string, string>,
): TaskEvaluationResult {
  const blankResults: Record<string, boolean> = {};
  let correctCount = 0;

  for (const blank of task.blanks) {
    const rawUser = (answers[blank.id] ?? '').trim();
    const isCaseSensitive = blank.caseSensitive === true;

    const matched = blank.acceptedAnswers.some((accepted) => {
      const cleanAccepted = accepted.trim();
      return isCaseSensitive
        ? rawUser === cleanAccepted
        : rawUser.toLowerCase() === cleanAccepted.toLowerCase();
    });

    blankResults[blank.id] = matched;
    if (matched) {
      correctCount += 1;
    }
  }

  const total = task.blanks.length;
  const passed = total > 0 && correctCount === total;

  if (passed) {
    return {
      passed: true,
      feedback:
        total === 1
          ? 'Stark – die Lücke ist genau richtig ausgefüllt.'
          : 'Stark – alle Lücken sind genau richtig ausgefüllt.',
      details: task.explanation,
      blankResults,
    };
  }

  if (correctCount > 0) {
    return {
      passed: false,
      feedback: `Schon ${correctCount} von ${total} Lücken passt – schau dir die noch offenen Stellen kurz an.`,
      details: task.hints[0],
      blankResults,
    };
  }

  return {
    passed: false,
    feedback:
      'Das passt noch nicht ganz – wirf einen kurzen Blick auf den Tipp und versuche es noch einmal.',
    details: task.hints[0],
    blankResults,
  };
}

/**
 * Führt eine Liste von `TestAssertion`s für eine Kurssprache aus (z. B. für Mini-Projekt-Schritte).
 */
export async function evaluateAssertions(
  language: CourseId,
  files: CodeFiles,
  assertions: TestAssertion[],
): Promise<TestResult[]> {
  if (language === 'html' || language === 'css') {
    const runResult = await runHtmlCssTests(files, assertions);
    return runResult.testResults;
  }

  if (language === 'typescript') {
    const runResult = await runTypeScriptTests(files, assertions);
    return runResult.testResults;
  }

  return assertions.map((assertion) => ({
    assertionId: assertion.id,
    description: assertion.description,
    passed: false,
    message: `Der lokale Runner für ${language.toUpperCase()} wird in einer der nächsten Ausbaustufen aktiviert.`,
    ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
  }));
}

/**
 * 5–7. Wertet eine Code-Aufgabe (`debug`, `code-write`, `code-extend`) asynchron aus.
 * Kombiniert anfängerfreundliche Syntax-Diagnosen mit den automatisierten Sprach-Tests.
 */
export async function evaluateCodeTask(
  task: DebugTask | CodeWriteTask | CodeExtendTask,
  files: CodeFiles,
): Promise<TaskEvaluationResult> {
  if (task.language === 'html' || task.language === 'css') {
    const html = files['index.html'] ?? '';
    const css = files['styles.css'] ?? '';

    const diagnostics: DiagnosticItem[] = [
      ...(html.trim().length > 0
        ? analyzeHtmlCssDiagnostics({ code: html, language: 'html', file: 'index.html' })
        : []),
      ...(css.trim().length > 0
        ? analyzeHtmlCssDiagnostics({ code: css, language: 'css', file: 'styles.css' })
        : []),
    ];

    const runResult = await runHtmlCssTests(files, task.assertions);
    const { testResults, allTestsPassed } = runResult;

    if (allTestsPassed) {
      return {
        passed: true,
        feedback: 'Klasse gelöst – alle Prüfungen sind grün.',
        details: task.explanation,
        testResults,
        diagnostics,
        console: runResult.console,
      };
    }

    const passedCount = testResults.filter((r) => r.passed).length;
    const firstFailure = testResults.find((r) => !r.passed);
    const helpfulHint = firstFailure?.hint ?? task.hints[0];

    const progressPrefix =
      passedCount > 0
        ? `${passedCount} von ${testResults.length} Prüfungen klappen schon. `
        : '';

    const failureFocus = firstFailure
      ? `Nächster Schritt: „${firstFailure.description}“.`
      : 'Schau dir die Checkliste kurz an und probiere es noch einmal.';

    return {
      passed: false,
      feedback: `${progressPrefix}${failureFocus}`,
      ...(helpfulHint ? { details: helpfulHint } : {}),
      testResults,
      diagnostics,
      console: runResult.console,
    };
  }

  if (task.language === 'typescript') {
    const runResult = await runTypeScriptTests(files, task.assertions, task.previewMode);
    const { testResults, allTestsPassed, diagnostics, console: consoleEntries } = runResult;

    if (runResult.status === 'timeout') {
      return {
        passed: false,
        timedOut: true,
        feedback: 'Endlosschleife vermutet – Ausführung nach 5 Sekunden gestoppt.',
        details:
          diagnostics[0]?.hint ??
          'Prüfe deine Schleifenbedingung – verändert sich die Zählvariable in jedem Durchlauf?',
        testResults,
        diagnostics,
        console: consoleEntries,
      };
    }

    if (allTestsPassed) {
      return {
        passed: true,
        feedback: 'Klasse gelöst – alle Prüfungen sind grün.',
        details: task.explanation,
        testResults,
        diagnostics,
        console: consoleEntries,
      };
    }

    const passedCount = testResults.filter((r) => r.passed).length;
    const firstFailure = testResults.find((r) => !r.passed);
    const firstDiag = diagnostics.find((d) => d.severity === 'error');
    const helpfulHint = firstFailure?.hint ?? firstDiag?.hint ?? task.hints[0];

    const progressPrefix =
      passedCount > 0
        ? `${passedCount} von ${testResults.length} Prüfungen klappen schon. `
        : '';

    const failureFocus = firstDiag
      ? firstDiag.germanExplanation
      : firstFailure
        ? `Nächster Schritt: „${firstFailure.description}“.`
        : 'Schau dir Konsole und Checkliste kurz an und probiere es noch einmal.';

    return {
      passed: false,
      feedback: `${progressPrefix}${failureFocus}`,
      ...(helpfulHint ? { details: helpfulHint } : {}),
      testResults,
      diagnostics,
      console: consoleEntries,
    };
  }

  const testResults = await evaluateAssertions(task.language, files, task.assertions);
  return {
    passed: false,
    feedback: `Der automatische Code-Runner für ${task.language.toUpperCase()} folgt in der nächsten Phase.`,
    testResults,
  };
}
