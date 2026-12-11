import type { DiagnosticItem } from '@/types/runner';
import { normalizeMarkerSeverity, type RawEditorMarker } from './htmlCss';

/**
 * Extrahiert eine numerische TypeScript-Fehlercodenummer (z. B. `2322` aus `2322`, `'2322'` oder `'TS2322'`).
 */
function parseTsErrorCode(
  rawCode?: string | number | { value: string },
): { numeric?: number; normalized?: string | number } {
  if (rawCode === undefined) {
    return {};
  }

  const rawValue = typeof rawCode === 'object' && rawCode !== null ? rawCode.value : rawCode;
  if (typeof rawValue === 'number' && Number.isFinite(rawValue)) {
    return { numeric: rawValue, normalized: rawValue };
  }

  const text = String(rawValue).trim();
  const tsMatch = text.match(/^(?:TS)?(\d+)$/i);
  if (tsMatch) {
    const parsed = Number.parseInt(tsMatch[1], 10);
    return { numeric: parsed, normalized: parsed };
  }

  return { normalized: text };
}

/**
 * Übersetzt einen TypeScript- oder JavaScript-Compiler-Marker (aus Monaco oder `typescript`)
 * in eine warme, ermutigende deutsche Lernhilfe (`DiagnosticItem`).
 *
 * Didaktischer Grundsatz:
 * Wir behandeln jeden Fehler als Lernmoment, erklären ruhig das „Warum“
 * und geben einen konkreten nächsten Schritt an die Hand.
 */
export function translateTypeScriptDiagnostic(
  marker: RawEditorMarker,
  file?: string,
): DiagnosticItem {
  const severity = normalizeMarkerSeverity(marker.severity);
  const { numeric: tsCode, normalized: code } = parseTsErrorCode(marker.code);
  const message = marker.message.trim();
  const line = marker.startLineNumber;
  const column = marker.startColumn;

  const base: Omit<DiagnosticItem, 'germanExplanation' | 'hint'> = {
    severity,
    ...(file !== undefined ? { file } : {}),
    line,
    column,
    ...(code !== undefined ? { code } : {}),
    originalMessage: message,
  };

  switch (tsCode) {
    // TS2322: Type 'X' is not assignable to type 'Y'.
    case 2322: {
      const match = message.match(/Type '(.+?)' is not assignable to type '(.+?)'/i);
      const actual = match?.[1];
      const expected = match?.[2];
      let hint =
        'Prüfe, ob der Wert rechts vom Gleichheitszeichen zum angegebenen Typ passt.';
      if (actual === 'string' && expected === 'number') {
        hint =
          'Wenn du eine Zahl meinst, entferne die Anführungszeichen (z. B. 42 statt "42").';
      } else if (actual === 'number' && expected === 'string') {
        hint = 'Wenn du Text meinst, setze den Wert in Anführungszeichen (z. B. "42").';
      } else if (actual === 'null' || actual === 'undefined') {
        hint = `Wenn auch ${actual} erlaubt sein soll, nutze einen Union-Typ wie „${expected ?? 'string'} | ${actual}“.`;
      }
      return {
        ...base,
        germanExplanation:
          actual && expected
            ? `Du weist einem Wert vom Typ „${expected}“ gerade „${actual}“ zu – die beiden Datentypen passen nicht zusammen.`
            : 'Der zugewiesene Wert passt nicht zum erwarteten Datentyp.',
        hint,
      };
    }

    // TS2304: Cannot find name 'X'.
    case 2304: {
      const match = message.match(/Cannot find name '(.+?)'/i);
      const name = match?.[1];
      return {
        ...base,
        germanExplanation: name
          ? `TypeScript kennt den Namen „${name}“ an dieser Stelle noch nicht.`
          : 'TypeScript kennt diesen Variablen- oder Funktionsnamen nicht.',
        hint: name
          ? `Prüfe die Groß- und Kleinschreibung von „${name}“ und ob die Variable oder Funktion weiter oben angelegt wurde.`
          : 'Prüfe die genaue Schreibweise (Groß-/Kleinschreibung) und ob der Name vorher mit const, let oder function definiert wurde.',
      };
    }

    // TS2339: Property 'X' does not exist on type 'Y'.
    case 2339: {
      const match = message.match(/Property '(.+?)' does not exist on type '(.+?)'/i);
      const prop = match?.[1];
      const targetType = match?.[2];
      const isInputValueHint =
        prop === 'value' && targetType && /element/i.test(targetType);
      return {
        ...base,
        germanExplanation:
          prop && targetType
            ? `Die Eigenschaft oder Methode „${prop}“ gibt es auf dem Typ „${targetType}“ nicht.`
            : 'Diese Eigenschaft oder Methode existiert auf diesem Wert leider nicht.',
        hint: isInputValueHint
          ? 'Bei einem Eingabefeld hilft ein Typ-Hinweis: const input = document.querySelector("#...") as HTMLInputElement | null;'
          : 'Prüfe die Schreibweise der Eigenschaft (oft ist es nur ein Tippfehler) oder ob das Feld in deinem Interface definiert ist.',
      };
    }

    // TS2554: Expected N arguments, but got M.
    case 2554: {
      const match = message.match(/Expected (\d+(?:-\d+)?) arguments?, but got (\d+)/i);
      const expected = match?.[1];
      const actual = match?.[2];
      return {
        ...base,
        germanExplanation:
          expected && actual
            ? `Die Funktion erwartet ${expected} Argumente, wurde hier aber mit ${actual} aufgerufen.`
            : 'Die Anzahl der übergebenen Argumente passt nicht zur Funktion.',
        hint: 'Vergleiche deinen Funktionsaufruf mit den Parametern in den runden Klammern der Funktionsdefinition.',
      };
    }

    // TS1005: 'X' expected.
    case 1005: {
      const match = message.match(/'(.+?)' expected/i);
      const token = match?.[1];
      return {
        ...base,
        germanExplanation: token
          ? `An dieser Stelle fehlt vermutlich das Zeichen „${token}“.`
          : 'An dieser Stelle fehlt ein erwartetes Syntax-Zeichen.',
        hint: 'Schau dir diese Zeile und die Zeile direkt darüber an – oft fehlt eine schließende Klammer, ein Komma, ein Doppelpunkt oder ein Semikolon.',
      };
    }

    // TS2588: Cannot assign to 'X' because it is a constant.
    case 2588: {
      const match = message.match(/Cannot assign to '(.+?)'/i);
      const name = match?.[1];
      return {
        ...base,
        germanExplanation: name
          ? `Die Variable „${name}“ wurde mit const angelegt und kann nachträglich nicht neu zugewiesen werden.`
          : 'Eine mit const angelegte Variable lässt sich später nicht neu zuweisen.',
        hint: name
          ? `Wenn sich „${name}“ später ändern soll, lege sie stattdessen mit let an: let ${name} = ...`
          : 'Verwende let statt const, wenn sich der Wert einer Variable im Programmverlauf ändern soll.',
      };
    }

    // TS7006: Parameter 'X' implicitly has an 'any' type.
    case 7006: {
      const match = message.match(/Parameter '(.+?)'/i);
      const param = match?.[1];
      return {
        ...base,
        germanExplanation: param
          ? `Beim Parameter „${param}“ fehlt noch eine Typ-Angabe – TypeScript weiß daher nicht, welche Art Wert übergeben wird.`
          : 'Bei einem Funktionsparameter fehlt noch die Typ-Angabe.',
        hint: param
          ? `Schreibe den Typ direkt mit Doppelpunkt dahinter, z. B.: (${param}: string) oder (${param}: number).`
          : 'Ergänze hinter jedem Parameter einen Doppelpunkt und den passenden Typ (z. B. name: string).',
      };
    }

    // TS2345: Argument of type 'X' is not assignable to parameter of type 'Y'.
    case 2345: {
      const match = message.match(
        /Argument of type '(.+?)' is not assignable to parameter of type '(.+?)'/i,
      );
      const actual = match?.[1];
      const expected = match?.[2];
      return {
        ...base,
        germanExplanation:
          actual && expected
            ? `Du übergibst der Funktion einen Wert vom Typ „${actual}“, sie erwartet an dieser Stelle aber „${expected}“.`
            : 'Ein übergebenes Argument hat nicht den Datentyp, den die Funktion erwartet.',
        hint: 'Prüfe Reihenfolge und Datentyp der Werte innerhalb der runden Klammern deines Funktionsaufrufs.',
      };
    }

    // TS2531: Object is possibly 'null' / 'X' is possibly 'null'.
    case 2531: {
      const match = message.match(/'(.+?)' is possibly 'null'/i);
      const name = match?.[1];
      return {
        ...base,
        germanExplanation: name
          ? `„${name}“ könnte zur Laufzeit null sein (z. B. wenn document.querySelector kein passendes Element findet).`
          : 'Dieser Wert könnte zur Laufzeit null sein (also leer/nicht gefunden).',
        hint: 'Prüfe zuerst mit if (wert !== null) { ... } oder nutze Optional Chaining (?.), bevor du auf Eigenschaften zugreifst.',
      };
    }

    // TS2532: Object is possibly 'undefined' / 'X' is possibly 'undefined'.
    case 2532: {
      const match = message.match(/'(.+?)' is possibly 'undefined'/i);
      const name = match?.[1];
      return {
        ...base,
        germanExplanation: name
          ? `„${name}“ könnte zur Laufzeit undefined sein (also eventuell keinen Wert enthalten).`
          : 'Dieser Wert könnte undefined sein, also eventuell gar nicht gesetzt.',
        hint: 'Prüfe zuerst mit if (wert !== undefined) { ... } oder gib mit ?? einen Ersatzwert an.',
      };
    }

    // TS2365: Operator 'X' cannot be applied to types 'Y' and 'Z'.
    case 2365: {
      const match = message.match(
        /Operator '(.+?)' cannot be applied to types '(.+?)' and '(.+?)'/i,
      );
      const op = match?.[1];
      const left = match?.[2];
      const right = match?.[3];
      return {
        ...base,
        germanExplanation:
          op && left && right
            ? `Der Operator „${op}“ funktioniert nicht zwischen den Typen „${left}“ und „${right}“.`
            : 'Dieser Operator passt nicht zu den beiden beteiligten Datentypen.',
        hint: 'Achte darauf, passende Typen miteinander zu verrechnen oder zu vergleichen – z. B. zwei Zahlen (number) statt Zahl und Text.',
      };
    }

    // TS2451: Cannot redeclare block-scoped variable 'X'.
    case 2451: {
      const match = message.match(/Cannot redeclare block-scoped variable '(.+?)'/i);
      const name = match?.[1];
      return {
        ...base,
        germanExplanation: name
          ? `Die Variable „${name}“ wurde in diesem Bereich schon einmal mit let oder const angelegt.`
          : 'Diese Variable wurde im selben Bereich doppelt deklariert.',
        hint: name
          ? `Wenn du „${name}“ nur ändern möchtest, lass let/const einfach weg (${name} = ...). Sonst wähle einen neuen Namen.`
          : 'Lass let/const weg, wenn du eine bestehende Variable nur neu belegen möchtest.',
      };
    }

    // TS1109: Expression expected.
    case 1109:
      return {
        ...base,
        germanExplanation:
          'An dieser Stelle erwartet TypeScript einen Wert oder Ausdruck, hat aber etwas Unerwartetes gefunden.',
        hint: 'Prüfe, ob hinter einem Gleichheitszeichen (=), Operator oder Komma noch ein Wert fehlt oder ein Zeichen zu viel steht.',
      };

    // TS2741: Property 'X' is missing in type 'Y' but required in type 'Z'.
    case 2741: {
      const match = message.match(
        /Property '(.+?)' is missing in type '(.+?)' but required in type '(.+?)'/i,
      );
      const prop = match?.[1];
      const target = match?.[3];
      return {
        ...base,
        germanExplanation:
          prop && target
            ? `In deinem Objekt fehlt noch die Pflicht-Eigenschaft „${prop}“ aus dem Typ „${target}“.`
            : 'In deinem Objekt fehlt noch eine vorgeschriebene Eigenschaft.',
        hint: prop
          ? `Ergänze das fehlende Feld „${prop}: ...“ in deinem Objekt und prüfe die genaue Schreibweise.`
          : 'Vergleiche die Felder deines Objekts mit der zugehörigen interface-Definition.',
      };
    }

    // TS2355: A function whose declared type is neither 'undefined', 'void', nor 'any' must return a value.
    case 2355:
      return {
        ...base,
        germanExplanation:
          'Deine Funktion verspricht einen Rückgabewert, gibt aber noch nicht auf jedem Weg ein Ergebnis mit return zurück.',
        hint: 'Ergänze eine return-Anweisung mit passendem Wert – und prüfe bei if/else, ob jeder Zweig etwas zurückgibt.',
      };

    // TS2307: Cannot find module 'X'.
    case 2307: {
      const match = message.match(/Cannot find module '(.+?)'/i);
      const mod = match?.[1];
      return {
        ...base,
        germanExplanation: mod
          ? `Das Modul „${mod}“ konnte lokal nicht gefunden werden.`
          : 'Das angegebene Modul wurde nicht gefunden.',
        hint: 'In den CodePfad-Übungen brauchst du kein import – schreibe deinen Code direkt in die Übungsdatei.',
      };
    }

    // TS1003: Identifier expected.
    case 1003:
      return {
        ...base,
        germanExplanation:
          'An dieser Stelle erwartet TypeScript einen gültigen Namen (z. B. für eine Variable, Funktion oder Eigenschaft).',
        hint: 'Namen dürfen Buchstaben, Zahlen und Unterstriche enthalten, aber nicht mit einer Zahl beginnen und kein reserviertes Schlüsselwort sein.',
      };

    default:
      return {
        ...base,
        germanExplanation: `In Zeile ${line} hat TypeScript einen Hinweis zu Typen oder Syntax entdeckt.`,
        hint: 'Klappe unten die technische Originalmeldung auf und prüfe besonders Datentypen, Schreibweisen und Klammern rund um diese Zeile.',
      };
  }
}

interface RuntimeErrorLike {
  name?: string;
  message?: string;
  line?: number;
  column?: number;
}

function extractRuntimeErrorInfo(error: unknown): {
  name: string;
  message: string;
  line?: number;
  column?: number;
} {
  if (error instanceof Error) {
    return {
      name: error.name || 'Error',
      message: error.message || String(error),
    };
  }

  if (typeof error === 'object' && error !== null) {
    const rec = error as RuntimeErrorLike;
    return {
      name: typeof rec.name === 'string' && rec.name ? rec.name : 'Error',
      message: typeof rec.message === 'string' ? rec.message : String(error),
      ...(typeof rec.line === 'number' && rec.line > 0 ? { line: rec.line } : {}),
      ...(typeof rec.column === 'number' && rec.column > 0 ? { column: rec.column } : {}),
    };
  }

  const text = String(error ?? 'Unbekannter Laufzeitfehler');
  const prefixed = text.match(/^(ReferenceError|TypeError|SyntaxError|RangeError):\s*(.*)$/);
  if (prefixed) {
    return {
      name: prefixed[1],
      message: prefixed[2],
    };
  }

  return {
    name: 'Error',
    message: text,
  };
}

/**
 * Übersetzt JavaScript-/TypeScript-Laufzeitfehler (`ReferenceError`, `TypeError`,
 * `SyntaxError`, `RangeError`) in ruhige, verständliche deutsche Lernhinweise.
 */
export function translateRuntimeError(error: unknown, file?: string): DiagnosticItem {
  const { name, message, line, column } = extractRuntimeErrorInfo(error);
  const originalMessage = message ? `${name}: ${message}` : name;
  const lower = message.toLowerCase();

  const base: Omit<DiagnosticItem, 'germanExplanation' | 'hint'> = {
    severity: 'error',
    ...(file !== undefined ? { file } : {}),
    ...(line !== undefined ? { line } : {}),
    ...(column !== undefined ? { column } : {}),
    code: name,
    originalMessage,
  };

  if (name === 'ReferenceError') {
    const notDefMatch = message.match(/([a-zA-Z_$][\w$]*) is not defined/i);
    const identifier = notDefMatch?.[1];
    return {
      ...base,
      germanExplanation: identifier
        ? `Beim Ausführen war der Name „${identifier}“ nicht bekannt.`
        : 'Beim Ausführen wurde eine Variable oder Funktion verwendet, die nicht definiert ist.',
      hint: identifier
        ? `Prüfe die Groß-/Kleinschreibung von „${identifier}“ und ob sie weiter oben mit const, let oder function erstellt wurde.`
        : 'Prüfe, ob alle verwendeten Variablen und Funktionen richtig geschrieben und vorher angelegt wurden.',
    };
  }

  if (name === 'TypeError') {
    if (lower.includes('assignment to constant variable')) {
      return {
        ...base,
        germanExplanation:
          'Du hast versucht, einer const-Variable einen neuen Wert zuzuweisen – Konstanten lassen sich nicht überschreiben.',
        hint: 'Ändere const in let, wenn sich dieser Wert im Programm verändern soll.',
      };
    }

    if (lower.includes('is not a function')) {
      const fnMatch = message.match(/(.+?)\s+is not a function/i);
      const target = fnMatch?.[1]?.trim();
      return {
        ...base,
        germanExplanation: target
          ? `Du rufst „${target}“ mit runden Klammern wie eine Funktion auf, aber dieser Wert ist keine Funktion.`
          : 'Hier wurde etwas wie eine Funktion aufgerufen, das eigentlich keine Funktion ist.',
        hint: 'Prüfe die Schreibweise des Methoden- oder Funktionsnamens (z. B. console.log oder push) und ob wirklich eine Funktion gemeint ist.',
      };
    }

    if (
      lower.includes('of null') ||
      lower.includes('is null') ||
      lower.includes('null is not an object')
    ) {
      return {
        ...base,
        germanExplanation:
          'Du greifst auf eine Eigenschaft oder Methode eines Werts zu, der aktuell null ist (nichts gefunden).',
        hint: 'Bei DOM-Abfragen (document.querySelector) liegt das oft an einem Tippfehler im Selektor (#id oder .klasse). Prüfe auch mit if (el !== null).',
      };
    }

    if (
      lower.includes('of undefined') ||
      lower.includes('is undefined') ||
      lower.includes('undefined is not an object')
    ) {
      return {
        ...base,
        germanExplanation:
          'Du greifst auf eine Eigenschaft eines Werts zu, der aktuell undefined (nicht vorhanden) ist.',
        hint: 'Prüfe, ob ein Array-Index existiert (Index startet bei 0) oder ob deine Variable schon einen Wert erhalten hat.',
      };
    }

    return {
      ...base,
      germanExplanation:
        'Ein Wert hatte beim Ausführen einen anderen Typ als erwartet (TypeError).',
      hint: 'Gib die beteiligten Variablen kurz mit console.log(...) aus, um zu sehen, welcher Wert wirklich darin steckt.',
    };
  }

  if (name === 'SyntaxError') {
    return {
      ...base,
      germanExplanation:
        'Der Code konnte wegen eines Syntax-Fehlers noch nicht gestartet werden.',
      hint: 'Prüfe besonders paarweise Klammern (), {}, [], Anführungszeichen ("...", \'...\', `...`) und Kommas.',
    };
  }

  if (name === 'RangeError') {
    if (lower.includes('call stack') || lower.includes('recursion')) {
      return {
        ...base,
        germanExplanation:
          'Eine Funktion ruft sich selbst endlos oft auf, sodass der Aufruf-Stapel (Call Stack) voll gelaufen ist.',
        hint: 'Prüfe, ob deine Funktion eine klare Abbruchbedingung hat, bevor sie sich erneut aufruft.',
      };
    }

    return {
      ...base,
      germanExplanation:
        'Ein Zahlenwert oder eine Größe lag außerhalb des erlaubten Bereichs (RangeError).',
      hint: 'Prüfe Array-Längen, Wiederholungszahlen oder Zahlenwerte rund um die fehlerhafte Stelle.',
    };
  }

  return {
    ...base,
    germanExplanation:
      'Beim Ausführen deines TypeScript-Codes ist ein unerwarteter Laufzeitfehler aufgetreten.',
    hint: 'Klappe die Originalmeldung auf und nutze console.log(...), um die Werte Schritt für Schritt zu überprüfen.',
  };
}
