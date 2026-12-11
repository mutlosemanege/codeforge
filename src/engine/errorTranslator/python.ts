import type { DiagnosticItem } from '@/types/runner';

/**
 * Extrahiert die relevanteste 1-basierte Zeilennummer aus einem Python-Traceback.
 * Bevorzugt Benutzer-Frames (`<exec>`, `<string>`, `main.py`) gegenüber internen Pyodide-Frames.
 */
function extractPythonLineNumber(traceback: string): number | undefined {
  const userMatches = Array.from(
    traceback.matchAll(/File "(?:<exec>|<string>|main\.py)", line (\d+)/g),
  );
  if (userMatches.length > 0) {
    const lastUser = userMatches[userMatches.length - 1];
    const parsed = Number.parseInt(lastUser[1], 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
  }

  const anyMatches = Array.from(traceback.matchAll(/File "[^"]+", line (\d+)/g));
  if (anyMatches.length > 0) {
    const lastAny = anyMatches[anyMatches.length - 1];
    const parsed = Number.parseInt(lastAny[1], 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
  }

  const fallbackMatch = traceback.match(/\bline (\d+)\b/);
  if (fallbackMatch) {
    const parsed = Number.parseInt(fallbackMatch[1], 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
  }

  return undefined;
}

/**
 * Extrahiert die optionale 1-basierte Spaltennummer aus einer Python-Caret-Zeile (`    ^`).
 */
function extractPythonColumn(traceback: string): number | undefined {
  const lines = traceback.split(/\r?\n/);
  for (let i = 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\s*\^+\s*$/.test(line)) {
      const caretIdx = line.indexOf('^');
      // Python rückt die Codezeile im Traceback standardmäßig um 4 Leerzeichen ein
      const prevLine = lines[i - 1] ?? '';
      const leadingIndent = prevLine.startsWith('    ') ? 4 : 0;
      const col = caretIdx - leadingIndent + 1;
      if (col > 0) {
        return col;
      }
    }
  }
  return undefined;
}

/**
 * Liest den Fehlertyp (z. B. `NameError`) und die Detailmeldung aus der letzten
 * nicht-leeren Zeile eines Python-Tracebacks.
 */
function extractPythonErrorHeader(traceback: string): {
  errorType: string;
  detail: string;
  lastLine: string;
} {
  const nonEmptyLines = traceback
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const lastLine = nonEmptyLines[nonEmptyLines.length - 1] ?? traceback.trim();
  const match = lastLine.match(/^([A-Za-z_][A-Za-z0-9_]*)(?::\s*(.*))?$/);

  if (match) {
    return {
      errorType: match[1],
      detail: (match[2] ?? '').trim(),
      lastLine,
    };
  }

  return {
    errorType: 'PythonError',
    detail: lastLine,
    lastLine,
  };
}

/**
 * Übersetzt Python-Tracebacks und -Fehlermeldungen in warme, ermutigende deutsche
 * Lernhilfen (`DiagnosticItem`).
 *
 * Didaktischer Grundsatz:
 * Kein kaltes „Falsch“, sondern eine klare Erklärung, was Python erwartet hat,
 * und ein konkreter Tipp zur Lösung.
 */
export function translatePythonError(errorText: string, file?: string): DiagnosticItem {
  const trimmed = errorText.trim();
  const line = extractPythonLineNumber(trimmed);
  const column = extractPythonColumn(trimmed);
  const { errorType, detail, lastLine } = extractPythonErrorHeader(trimmed);
  const lowerDetail = detail.toLowerCase();

  const base: Omit<DiagnosticItem, 'germanExplanation' | 'hint'> = {
    severity: 'error',
    ...(file !== undefined ? { file } : {}),
    ...(line !== undefined ? { line } : {}),
    ...(column !== undefined ? { column } : {}),
    code: errorType,
    originalMessage: lastLine || trimmed,
  };

  switch (errorType) {
    case 'SyntaxError': {
      if (lowerDetail.includes("expected ':'")) {
        return {
          ...base,
          germanExplanation:
            'In Python fehlt am Ende dieser Zeile ein Doppelpunkt (:).',
          hint: 'Nach if, elif, else, for, while, def und class steht in Python immer ein Doppelpunkt, z. B.: if alter >= 18:',
        };
      }
      if (
        lowerDetail.includes('unterminated string') ||
        lowerDetail.includes('eol while scanning string')
      ) {
        return {
          ...base,
          germanExplanation:
            'Ein Text (String) wurde mit Anführungszeichen begonnen, aber nicht wieder geschlossen.',
          hint: 'Prüfe, ob am Ende des Textes dasselbe Anführungszeichen (" oder \') steht wie am Anfang.',
        };
      }
      if (
        lowerDetail.includes('was never closed') ||
        lowerDetail.includes('unexpected eof')
      ) {
        return {
          ...base,
          germanExplanation:
            'Eine Klammer wurde geöffnet, aber bis zum Ende nicht wieder geschlossen.',
          hint: 'Zähle kurz alle runden (...), eckigen [...] und geschweiften {...} Klammern – jede braucht ein Gegenstück.',
        };
      }
      if (lowerDetail.includes('missing parentheses in call to')) {
        return {
          ...base,
          germanExplanation:
            'In Python 3 braucht print(...) immer runde Klammern um den Inhalt.',
          hint: 'Schreibe zum Beispiel: print("Hallo Welt")',
        };
      }
      return {
        ...base,
        germanExplanation:
          'Python hat in dieser Zeile einen Syntax-Hinweis gefunden und konnte den Code noch nicht starten.',
        hint: 'Prüfe diese Zeile (und die Zeile direkt darüber) auf Doppelpunkte (:), paarweise Klammern und Anführungszeichen.',
      };
    }

    case 'IndentationError': {
      if (lowerDetail.includes('expected an indented block')) {
        return {
          ...base,
          germanExplanation:
            'Nach einem Doppelpunkt (:) erwartet Python, dass die nächste Zeile eingerückt ist.',
          hint: 'Rücke alle Zeilen, die zum Block gehören, gleichmäßig um 4 Leerzeichen nach rechts ein.',
        };
      }
      if (lowerDetail.includes('unexpected indent')) {
        return {
          ...base,
          germanExplanation:
            'Diese Zeile ist weiter eingerückt, als Python es an dieser Stelle erwartet.',
          hint: 'Entferne überflüssige Leerzeichen am Zeilenanfang, damit zusammengehörige Zeilen genau untereinander stehen.',
        };
      }
      return {
        ...base,
        germanExplanation:
          'Die Einrückung (Leerzeichen am Zeilenanfang) passt an dieser Stelle nicht zu den umliegenden Zeilen.',
        hint: 'In Python bestimmen Einrückungen, welche Zeilen zusammengehören. Nutze konsistent 4 Leerzeichen pro Ebene.',
      };
    }

    case 'TabError':
      return {
        ...base,
        germanExplanation:
          'In dieser Datei wurden Tabulatoren (Tab) und normale Leerzeichen bei der Einrückung gemischt.',
        hint: 'Verwende einheitlich Leerzeichen (4 Leerzeichen pro Ebene), damit Python die Blöcke eindeutig erkennt.',
      };

    case 'NameError': {
      const nameMatch = detail.match(/name '([^']+)' is not defined/i);
      const identifier = nameMatch?.[1];
      return {
        ...base,
        germanExplanation: identifier
          ? `Python kennt den Namen „${identifier}“ an dieser Stelle noch nicht.`
          : 'Python kennt eine verwendete Variable oder Funktion an dieser Stelle nicht.',
        hint: identifier
          ? `Prüfe die Groß-/Kleinschreibung von „${identifier}“, ob sie vorher angelegt wurde – oder ob du eigentlich einen Text in Anführungszeichen ("${identifier}") meintest.`
          : 'Prüfe Schreibweise (Groß-/Kleinschreibung), Reihenfolge der Definitionen und fehlende Anführungszeichen bei Texten.',
      };
    }

    case 'TypeError': {
      if (
        lowerDetail.includes('can only concatenate str') ||
        lowerDetail.includes('unsupported operand type')
      ) {
        return {
          ...base,
          germanExplanation:
            'Du kombinierst hier zwei Datentypen, die nicht direkt miteinander verrechnet oder verbunden werden können (z. B. Text und Zahl).',
          hint: 'Wandle Zahlen mit str(zahl) in Text um, nutze einen f-String wie f"Alter: {alter}" oder wandle Text mit int(...) in eine Zahl um.',
        };
      }
      if (lowerDetail.includes('not callable')) {
        return {
          ...base,
          germanExplanation:
            'Du rufst hier etwas mit runden Klammern (...) wie eine Funktion auf, obwohl es keine Funktion ist.',
          hint: 'Prüfe, ob eine Variable denselben Namen wie eine Funktion (z. B. print oder sum) überschrieben hat oder ob du eckige Klammern [...] für einen Listen-Zugriff meintest.',
        };
      }
      if (
        lowerDetail.includes('positional argument') ||
        lowerDetail.includes('unexpected keyword argument')
      ) {
        return {
          ...base,
          germanExplanation:
            'Die übergebenen Argumente passen in Anzahl oder Namen nicht zur Funktionsdefinition.',
          hint: 'Vergleiche die Werte in deinen runden Klammern mit den Parametern der def-Zeile.',
        };
      }
      if (lowerDetail.includes('not iterable')) {
        return {
          ...base,
          germanExplanation:
            'Du versuchst über einen einzelnen Wert (z. B. eine Zahl oder None) zu schleifen, statt über eine Sammlung.',
          hint: 'Für eine Zählschleife über Zahlen nutze range(...), z. B.: for i in range(5):',
        };
      }
      return {
        ...base,
        germanExplanation:
          'Ein Wert hat hier einen anderen Datentyp als Python für diese Operation erwartet.',
        hint: 'Prüfe mit print(type(wert)), welchen Datentyp deine Variable tatsächlich hat.',
      };
    }

    case 'ValueError': {
      if (lowerDetail.includes('invalid literal for int') || lowerDetail.includes('could not convert string to float')) {
        return {
          ...base,
          germanExplanation:
            'Der Text konnte nicht in eine Zahl umgewandelt werden, weil er keine gültige Zahl enthält.',
          hint: 'Prüfe, ob die Eingabe wirklich nur Ziffern enthält (und bei Kommazahlen einen Punkt statt Komma, z. B. "3.5").',
        };
      }
      return {
        ...base,
        germanExplanation:
          'Der Datentyp stimmt zwar, aber der konkrete Wert passt nicht für diese Funktion.',
        hint: 'Schau dir den Wert kurz mit print(...) an und prüfe, ob Format oder Wertebereich gültig sind.',
      };
    }

    case 'ZeroDivisionError':
      return {
        ...base,
        germanExplanation:
          'Du teilst in dieser Zeile durch 0 – das ist mathematisch nicht definiert.',
        hint: 'Prüfe den Nenner vorher mit if teiler != 0:, bevor du durch ihn teilst.',
      };

    case 'IndexError':
      return {
        ...base,
        germanExplanation:
          'Der verwendete Index liegt außerhalb der Liste oder des Textes.',
        hint: 'Denke daran: Python zählt ab 0! Bei einer Liste mit 3 Elementen sind nur die Indizes 0, 1 und 2 gültig (oder -1 für das letzte Element).',
      };

    case 'KeyError': {
      const keyMatch = detail.match(/^['"]?([^'"]+)['"]?$/);
      const keyName = keyMatch?.[1];
      return {
        ...base,
        germanExplanation: keyName
          ? `Im Dictionary gibt es keinen Schlüssel mit dem Namen „${keyName}“.`
          : 'Der gesuchte Schlüssel existiert in diesem Dictionary nicht.',
        hint: keyName
          ? `Prüfe die genaue Schreibweise von „${keyName}“ oder nutze .get("${keyName}", "Standard"), um sicher nachzuschlagen.`
          : 'Prüfe mit print(mein_dict.keys()), welche Schlüssel vorhanden sind, oder nutze .get(...).',
      };
    }

    case 'AttributeError': {
      const attrMatch = detail.match(/'([^']+)' object has no attribute '([^']+)'/i);
      const objType = attrMatch?.[1];
      const attrName = attrMatch?.[2];

      let hint =
        'Prüfe die Schreibweise der Methode und ob deine Variable wirklich den erwarteten Typ hat.';
      if (objType === 'list' && attrName === 'push') {
        hint = 'In Python fügst du Elemente mit .append(...) zu einer Liste hinzu (nicht .push).';
      } else if (attrName === 'length') {
        hint = 'In Python fragst du die Länge mit der Funktion len(variable) ab (nicht .length).';
      }

      return {
        ...base,
        germanExplanation:
          objType && attrName
            ? `Objekte vom Typ „${objType}“ kennen die Methode oder Eigenschaft „${attrName}“ nicht.`
            : 'Diese Methode oder Eigenschaft gibt es für diesen Datentyp in Python nicht.',
        hint,
      };
    }

    case 'RecursionError':
      return {
        ...base,
        germanExplanation:
          'Eine Funktion ruft sich selbst endlos oft auf, sodass die maximale Verschachtelungstiefe erreicht wurde.',
        hint: 'Prüfe, ob deine rekursive Funktion eine klare Abbruchbedingung (Basisfall) hat, die auch wirklich erreicht wird.',
      };

    case 'EOFError':
      return {
        ...base,
        germanExplanation:
          'input() hat auf eine weitere Eingabe gewartet, aber es lagen keine Eingaben mehr vor.',
        hint: 'Prüfe, wie oft dein Programm input() aufruft und ob zu jeder Abfrage eine Eingabe bereitsteht.',
      };

    case 'KeyboardInterrupt':
      return {
        ...base,
        germanExplanation: 'Die Python-Ausführung wurde abgebrochen.',
        hint: 'Du kannst dein Programm jederzeit erneut über „Ausführen“ starten.',
      };

    default:
      return {
        ...base,
        germanExplanation:
          line !== undefined
            ? `In Zeile ${line} ist bei der Python-Ausführung ein Hinweis (${errorType}) aufgetreten.`
            : `Bei der Python-Ausführung ist ein Hinweis (${errorType}) aufgetreten.`,
        hint: 'Klappe unten die technische Originalmeldung auf und nutze print(...), um Zwischenwerte Schritt für Schritt sichtbar zu machen.',
      };
  }
}
