import type { DiagnosticItem } from '@/types/runner';

/**
 * Übersetzer für SQLite-Fehlermeldungen (aus `sql.js`) in ruhiges,
 * anfängerfreundliches Deutsch.
 *
 * Didaktisches Prinzip:
 * Die originale SQLite-Meldung bleibt immer in `originalMessage` erhalten,
 * damit Lernende schrittweise echte Datenbankfehler lesen lernen – ergänzt um
 * eine klare Erklärung und einen konkreten nächsten Schritt.
 */

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.trim();
  }
  if (typeof error === 'string' && error.trim().length > 0) {
    return error.trim();
  }
  return 'Unbekannter SQL-Fehler';
}

/**
 * Übersetzt einen SQLite-Fehler in ein strukturiertes `DiagnosticItem`.
 */
export function translateSqlError(
  error: unknown,
  file = 'query.sql',
): DiagnosticItem {
  const originalMessage = extractErrorMessage(error);
  const lower = originalMessage.toLowerCase();

  // 1. Tabelle nicht gefunden
  const noSuchTable = originalMessage.match(/no such table:\s*([^\s;]+)/i);
  if (noSuchTable) {
    const tableName = noSuchTable[1];
    return {
      severity: 'error',
      file,
      code: 'SQL_NO_SUCH_TABLE',
      originalMessage,
      germanExplanation: `Die Tabelle „${tableName}“ gibt es in dieser Datenbank nicht.`,
      hint: 'Prüfe die Schreibweise des Tabellennamens – im Bereich „Tabellen & Schema“ rechts siehst du alle vorhandenen Tabellen.',
    };
  }

  // 2. Spalte nicht gefunden
  const noSuchColumn = originalMessage.match(/no such column:\s*([^\s;]+)/i);
  if (noSuchColumn) {
    const columnName = noSuchColumn[1];
    return {
      severity: 'error',
      file,
      code: 'SQL_NO_SUCH_COLUMN',
      originalMessage,
      germanExplanation: `Die Spalte „${columnName}“ wurde in der abgefragten Tabelle nicht gefunden.`,
      hint: 'Vergleiche den Spaltennamen mit dem Schema. Falls du statt einer Spalte einen Textwert meinst, setze ihn in einfache Anführungszeichen (z. B. \'Berlin\').',
    };
  }

  // 3. Mehrdeutiger Spaltenname (z. B. bei JOIN ohne Tabellenpräfix)
  const ambiguousColumn = originalMessage.match(/ambiguous column name:\s*([^\s;]+)/i);
  if (ambiguousColumn) {
    const columnName = ambiguousColumn[1];
    return {
      severity: 'error',
      file,
      code: 'SQL_AMBIGUOUS_COLUMN',
      originalMessage,
      germanExplanation: `Die Spalte „${columnName}“ kommt in mehr als einer verbundenen Tabelle vor – SQLite weiß nicht, welche gemeint ist.`,
      hint: `Schreibe den Tabellennamen oder Alias davor, zum Beispiel „tabelle.${columnName}“.`,
    };
  }

  // 4. Syntaxfehler an einer bestimmten Stelle
  const nearSyntax = originalMessage.match(/near\s+"([^"]*)":\s*syntax error/i);
  if (nearSyntax) {
    const token = nearSyntax[1];
    return {
      severity: 'error',
      file,
      code: 'SQL_SYNTAX_ERROR',
      originalMessage,
      germanExplanation: `Rund um „${token}“ stimmt die SQL-Schreibweise noch nicht ganz.`,
      hint: 'Prüfe direkt davor und an dieser Stelle auf fehlende Kommas zwischen Spalten, Tippfehler in Schlüsselwörtern (SELECT, FROM, WHERE) oder ein fehlendes Semikolon zwischen zwei Abfragen.',
    };
  }

  // 5. Unvollständige Eingabe (offene Klammer oder offener Text)
  if (lower.includes('incomplete input')) {
    return {
      severity: 'error',
      file,
      code: 'SQL_INCOMPLETE_INPUT',
      originalMessage,
      germanExplanation: 'Deine SQL-Abfrage wirkt noch unvollständig – am Ende fehlt etwas.',
      hint: 'Prüfe, ob alle einfachen Anführungszeichen (\'...\') und runden Klammern (...) wieder geschlossen wurden.',
    };
  }

  // 6. UNIQUE-Einschränkung verletzt
  const uniqueConstraint = originalMessage.match(/UNIQUE constraint failed:\s*(.+)/i);
  if (uniqueConstraint) {
    const target = uniqueConstraint[1].trim();
    return {
      severity: 'error',
      file,
      code: 'SQL_UNIQUE_CONSTRAINT',
      originalMessage,
      germanExplanation: `Der Wert für „${target}“ muss eindeutig sein, existiert aber bereits in der Tabelle.`,
      hint: 'Wähle einen anderen, noch nicht vergebenen Wert (z. B. eine neue ID oder eine andere E-Mail-Adresse).',
    };
  }

  // 7. NOT-NULL-Einschränkung verletzt
  const notNullConstraint = originalMessage.match(/NOT NULL constraint failed:\s*(.+)/i);
  if (notNullConstraint) {
    const target = notNullConstraint[1].trim();
    return {
      severity: 'error',
      file,
      code: 'SQL_NOT_NULL_CONSTRAINT',
      originalMessage,
      germanExplanation: `Die Pflichtspalte „${target}“ darf nicht leer (NULL) sein.`,
      hint: 'Gib beim Einfügen oder Aktualisieren einen gültigen Wert für diese Spalte an.',
    };
  }

  // 8. Fremdschlüssel verletzt
  if (lower.includes('foreign key constraint failed')) {
    return {
      severity: 'error',
      file,
      code: 'SQL_FOREIGN_KEY_CONSTRAINT',
      originalMessage,
      germanExplanation: 'Ein Verweis (Fremdschlüssel) zeigt auf eine ID, die es in der verknüpften Tabelle nicht gibt.',
      hint: 'Prüfe zuerst mit einem SELECT auf die verknüpfte Tabelle, welche IDs dort tatsächlich existieren.',
    };
  }

  // 9. Aggregatfunktion am falschen Ort (z. B. COUNT() in WHERE statt HAVING)
  if (lower.includes('misuse of aggregate')) {
    return {
      severity: 'error',
      file,
      code: 'SQL_MISUSE_OF_AGGREGATE',
      originalMessage,
      germanExplanation: 'Eine Aggregatfunktion wie COUNT(), SUM() oder AVG() steht an einer Stelle, an der SQL sie nicht direkt erlaubt (oft in WHERE).',
      hint: 'Filtere einzelne Zeilen mit WHERE und gruppierte Ergebnisse wie COUNT(*) > 2 mit HAVING nach GROUP BY.',
    };
  }

  // 10. Unbekannte SQL-Funktion (z. B. MySQL/Postgres-Funktion wie CONCAT)
  const noSuchFunction = originalMessage.match(/no such function:\s*([^\s;(]+)/i);
  if (noSuchFunction) {
    const fnName = noSuchFunction[1];
    const fnLower = fnName.toLowerCase();
    let hint =
      'Prüfe die Schreibweise der Funktion. In SQLite funktionieren u. a. COUNT, SUM, AVG, MIN, MAX, LOWER, UPPER, LENGTH und ROUND.';
    if (fnLower === 'concat') {
      hint = 'SQLite kennt kein CONCAT() – verkette Texte stattdessen mit ||, zum Beispiel vorname || \' \' || nachname.';
    } else if (fnLower === 'now') {
      hint = 'In SQLite nutzt man date(\'now\') oder datetime(\'now\') statt NOW().';
    }
    return {
      severity: 'error',
      file,
      code: 'SQL_NO_SUCH_FUNCTION',
      originalMessage,
      germanExplanation: `Die Funktion „${fnName}()“ gibt es im lokalen SQLite-Dialekt nicht.`,
      hint,
    };
  }

  // 11. Freundlicher Fallback für sonstige SQLite-Meldungen
  return {
    severity: 'error',
    file,
    code: 'SQL_ERROR',
    originalMessage,
    germanExplanation: 'SQLite konnte diese Abfrage noch nicht ausführen.',
    hint: 'Lies die technische Meldung unten Schritt für Schritt und prüfe Tabellennamen, Spaltennamen sowie Satzzeichen.',
  };
}
