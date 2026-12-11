import type { LanguageId, TestCaseResult } from '../types/domain';

export interface GermanErrorFeedback {
  code: string;
  headline: string;
  explanation: string;
  tip: string;
  original: string;
}

export interface GermanTestSummary {
  headline: string;
  summaryText: string;
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  errorFeedbacks: GermanErrorFeedback[];
  tips: string[];
}

interface ErrorPatternRule {
  code: string;
  test: RegExp;
  headline: string;
  explain: (match: RegExpMatchArray, language: LanguageId) => string;
  tip: (language: LanguageId) => string;
}

const ERROR_RULES: readonly ErrorPatternRule[] = [
  {
    code: 'TIMEOUT',
    test: /timeout|timed out|zeitüberschreitung|endlosschleife|infinite loop|execution aborted/i,
    headline: 'Zeitüberschreitung (mögliche Endlosschleife)',
    explain: () =>
      'Die Ausführung wurde abgebrochen, weil dein Code zu lange gelaufen ist – meistens steckt eine Schleife ohne gültige Abbruchbedingung dahinter.',
    tip: () =>
      'Prüfe alle `while`- und `for`-Schleifen: Ändert sich die Zählvariable in jedem Durchlauf und wird die Abbruchbedingung sicher erreicht?',
  },
  {
    code: 'TS2322',
    test: /TS2322|Type '([^']+)' is not assignable to type '([^']+)'/i,
    headline: 'TypeScript-Typfehler (TS2322): Typ passt nicht',
    explain: (m) =>
      m[1] && m[2]
        ? `Der Wert vom Typ „${m[1]}“ lässt sich nicht einer Variable oder Rückgabe vom Typ „${m[2]}“ zuweisen.`
        : 'Ein Wert oder Rückgabetyp stimmt nicht mit dem erwarteten TypeScript-Typ überein.',
    tip: () =>
      'Vergleiche den erwarteten Zieltyp mit deinem Rückgabewert. Prüfe auch, ob `undefined` oder `null` ausgeschlossen werden müssen.',
  },
  {
    code: 'TS2345',
    test: /TS2345|Argument of type '([^']+)' is not assignable to parameter of type '([^']+)'/i,
    headline: 'TypeScript-Typfehler (TS2345): Ungültiges Funktionsargument',
    explain: (m) =>
      m[1] && m[2]
        ? `Das übergebene Argument hat den Typ „${m[1]}“, die Funktion erwartet hier jedoch „${m[2]}“.`
        : 'Ein Funktionsaufruf erhält ein Argument mit einem nicht kompatiblen Typ.',
    tip: () =>
      'Prüfe die Parameterliste der aufgerufenen Funktion und konvertiere oder verenge (Narrowing) den Eingabewert vor dem Aufruf.',
  },
  {
    code: 'TS2339',
    test: /TS2339|Property '([^']+)' does not exist on type '([^']+)'/i,
    headline: 'TypeScript-Typfehler (TS2339): Eigenschaft unbekannt',
    explain: (m) =>
      m[1] && m[2]
        ? `Die Eigenschaft „${m[1]}“ existiert nicht auf dem Typ „${m[2]}“.`
        : 'Du greifst auf eine Eigenschaft oder Methode zu, die auf diesem Typ nicht definiert ist.',
    tip: () =>
      'Achte auf Tippfehler im Eigenschaftsnamen oder grenze Union-Typen vorab per `in`, `typeof` oder Discriminated Union ein.',
  },
  {
    code: 'TS2304',
    test: /TS2304|Cannot find name '([^']+)'/i,
    headline: 'TypeScript-Typfehler (TS2304): Name nicht gefunden',
    explain: (m) =>
      m[1]
        ? `Der Bezeichner oder Typ „${m[1]}“ ist im aktuellen Gültigkeitsbereich nicht bekannt.`
        : 'Ein verwendeter Variablen-, Funktions- oder Typname wurde nicht deklariert.',
    tip: () =>
      'Prüfe die Schreibweise und stelle sicher, dass der Typ, das Interface oder die Variable oberhalb definiert ist.',
  },
  {
    code: 'ReferenceError',
    test: /ReferenceError:\s*([^\n]+)|(\S+) is not defined/i,
    headline: 'Referenzfehler (ReferenceError): Unbekannter Bezeichner',
    explain: (m) => {
      const symbol = m[2] ?? m[1];
      return symbol
        ? `Der Name „${symbol.replace(/\s+is not defined/i, '').trim()}“ wurde verwendet, bevor er deklariert wurde.`
        : 'Eine Variable oder Funktion wurde aufgerufen, existiert aber in diesem Scope nicht.';
    },
    tip: () =>
      'Kontrolliere Schreibweise und Groß-/Kleinschreibung und prüfe, ob `const`/`let`/`function` im richtigen Block steht.',
  },
  {
    code: 'TypeError',
    test: /TypeError:\s*([^\n]+)|Cannot read propert|is not a function|Assignment to constant variable/i,
    headline: 'Typfehler (TypeError): Ungültige Operation auf Wert',
    explain: (m) => {
      if (/Assignment to constant variable/i.test(m[0])) {
        return 'Eine mit `const` deklarierte Variable kann nicht neu zugewiesen werden.';
      }
      if (/is not a function/i.test(m[0])) {
        return 'Etwas wurde wie eine Funktion aufgerufen `()`, ist aber keine Funktion (z. B. `undefined`, Objekt oder Zahl).';
      }
      if (/Cannot read propert/i.test(m[0])) {
        return 'Zugriff auf eine Eigenschaft von `undefined` oder `null` – der Wert existiert an dieser Stelle nicht.';
      }
      return `Ungültige Typoperation zur Laufzeit: ${m[1] ?? m[0]}.`;
    },
    tip: () =>
      'Prüfe Rückgabewerte (z. B. von `querySelector` oder `find`) auf `null`/`undefined` oder nutze Optional Chaining (`?.`).',
  },
  {
    code: 'SyntaxError',
    test: /SyntaxError:\s*([^\n]+)|Unexpected token|Unexpected end of input|Missing initializer/i,
    headline: 'Syntaxfehler (SyntaxError): Ungültige Code-Struktur',
    explain: (m) =>
      `Der Code konnte nicht geparst werden (${m[1] ?? m[0]}). Oft fehlt eine Klammer, ein Komma oder ein Anführungszeichen.`,
    tip: () =>
      'Prüfe paarige Klammern `()`, `{}`, `[]`, schließende JSX-/HTML-Tags und fehlende Doppelpunkte/Semikolons.',
  },
  {
    code: 'RangeError',
    test: /RangeError:\s*([^\n]+)|Maximum call stack size exceeded|Invalid array length/i,
    headline: 'Bereichsfehler (RangeError): Wert außerhalb des gültigen Bereichs',
    explain: (m) =>
      /Maximum call stack/i.test(m[0])
        ? 'Der Aufrufstapel ist übergelaufen – vermutlich ruft sich eine Funktion endlos rekursiv selbst auf.'
        : `Ein numerischer Wert oder eine Array-Länge liegt außerhalb des erlaubten Bereichs (${m[1] ?? m[0]}).`,
    tip: () =>
      'Stelle bei Rekursion eine erreichbare Basisfall-Bedingung (`return`) sicher und prüfe Array-Größen auf negative Werte.',
  },
  {
    code: 'DOM_CSS_MISMATCH',
    test: /querySelector|getComputedStyle|Erwartet|Expected|Element .* nicht gefunden|fehlt|missing element|style|display|flex|grid/i,
    headline: 'DOM- oder CSS-Prüfung nicht erfüllt',
    explain: (m) =>
      `Ein erwartetes HTML-Element, Attribut oder berechneter CSS-Wert wurde nicht wie gefordert gefunden (${m[0]}).`,
    tip: (language) => {
      if (language === 'css') {
        return 'Prüfe Selektor-Spezifität, exakte Eigenschaftsnamen (z. B. `display: flex`) und Einheiten (`px`, `rem`, `%`).';
      }
      if (language === 'html') {
        return 'Prüfe exakte Tag-Namen, Attribute (`for`, `id`, `type`, `aria-*`) und Verschachtelung im `#sandbox-root`.';
      }
      return 'Prüfe, ob die Komponente das erwartete Element rendert und Textinhalte sowie Attribute exakt übereinstimmen.';
    },
  },
];

/**
 * Übersetzt englische oder technische Laufzeit-, Compiler- und Testfehler in
 * verständliches Deutsch inklusive konkretem Lerntipp.
 */
export function translateErrorToGerman(
  errorMsg: string,
  language: LanguageId,
): GermanErrorFeedback {
  const trimmed = errorMsg.trim();

  for (const rule of ERROR_RULES) {
    const match = trimmed.match(rule.test);
    if (match) {
      return {
        code: rule.code,
        headline: rule.headline,
        explanation: rule.explain(match, language),
        tip: rule.tip(language),
        original: trimmed,
      };
    }
  }

  return {
    code: 'GENERIC',
    headline: 'Fehler bei der Code-Ausführung',
    explanation: trimmed || 'Es ist ein unerwarteter Fehler aufgetreten.',
    tip:
      language === 'typescript'
        ? 'Prüfe Typannotationen, Rückgabetypen und mögliche `undefined`-Fälle Schritt für Schritt.'
        : 'Lies die Fehlermeldung zeilenweise und prüfe die Eingabewerte sowie Rückgaben deiner Funktion.',
    original: trimmed,
  };
}

/**
 * Erstellt eine strukturierte deutsche Gesamtauswertung aus Testergebnissen,
 * Compiler-Fehlern und Laufzeitfehlern.
 */
export function buildGermanTestSummary(
  results: readonly TestCaseResult[],
  compileErrors: readonly string[],
  runtimeError: string | null,
  language: LanguageId,
): GermanTestSummary {
  const totalCount = results.length;
  const passedCount = results.filter((item) => item.passed).length;
  const errorFeedbacks: GermanErrorFeedback[] = [];
  const tipSet = new Set<string>();

  for (const compileErr of compileErrors) {
    const translated = translateErrorToGerman(compileErr, language);
    errorFeedbacks.push(translated);
    tipSet.add(translated.tip);
  }

  if (runtimeError) {
    const translated = translateErrorToGerman(runtimeError, language);
    errorFeedbacks.push(translated);
    tipSet.add(translated.tip);
  }

  for (const testCase of results) {
    if (!testCase.passed && testCase.message) {
      const translated = translateErrorToGerman(testCase.message, language);
      errorFeedbacks.push(translated);
      tipSet.add(translated.tip);
    }
  }

  if (compileErrors.length > 0) {
    return {
      headline: `Kompilierungsfehler (${compileErrors.length})`,
      summaryText:
        'Dein Code konnte noch nicht fehlerfrei übersetzt werden. Behebe zuerst die markierten Syntax- oder Typfehler.',
      allPassed: false,
      passedCount,
      totalCount,
      errorFeedbacks,
      tips: Array.from(tipSet),
    };
  }

  if (runtimeError) {
    return {
      headline: 'Laufzeitfehler während der Testausführung',
      summaryText:
        'Der Code wurde übersetzt, ist aber während der Ausführung abgebrochen.',
      allPassed: false,
      passedCount,
      totalCount,
      errorFeedbacks,
      tips: Array.from(tipSet),
    };
  }

  const allPassed = totalCount > 0 && passedCount === totalCount;

  if (allPassed) {
    return {
      headline: `Alle ${totalCount} Tests bestanden!`,
      summaryText:
        'Stark! Deine Lösung erfüllt alle Anforderungen und Grenzfälle dieser Aufgabe.',
      allPassed: true,
      passedCount,
      totalCount,
      errorFeedbacks: [],
      tips: [],
    };
  }

  if (totalCount === 0) {
    return {
      headline: 'Keine Testfälle ausgeführt',
      summaryText:
        'Es wurden keine Prüffälle ausgewertet. Kontrolliere, ob deine Funktion oder Komponente korrekt exportiert wird.',
      allPassed: false,
      passedCount: 0,
      totalCount: 0,
      errorFeedbacks,
      tips:
        tipSet.size > 0
          ? Array.from(tipSet)
          : ['Stelle sicher, dass der geforderte Funktions- oder Komponentenname exakt übereinstimmt.'],
    };
  }

  return {
    headline: `${passedCount} von ${totalCount} Tests bestanden`,
    summaryText: `Noch ${totalCount - passedCount} Test${totalCount - passedCount === 1 ? 'fall' : 'fälle'} offen. Sieh dir die Abweichungen zwischen erwartetem und tatsächlichem Ergebnis an.`,
    allPassed: false,
    passedCount,
    totalCount,
    errorFeedbacks,
    tips: Array.from(tipSet),
  };
}
