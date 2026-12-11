import { describe, expect, it } from 'vitest';
import { translatePythonError } from '@/engine/errorTranslator/python';

describe('Python Fehlerübersetzer (translatePythonError)', () => {
  it('extrahiert Zeilennummer, Spalte und Übersetzung für SyntaxError (fehlender Doppelpunkt)', () => {
    const traceback = `  File "<exec>", line 2
    if alter >= 18
                  ^
SyntaxError: expected ':'`;

    const diag = translatePythonError(traceback, 'main.py');

    expect(diag.severity).toBe('error');
    expect(diag.file).toBe('main.py');
    expect(diag.line).toBe(2);
    expect(diag.column).toBe(15);
    expect(diag.code).toBe('SyntaxError');
    expect(diag.germanExplanation).toContain('Doppelpunkt');
    expect(diag.hint).toContain(':');
    expect(diag.germanExplanation.toLowerCase()).not.toContain('falsch');
  });

  it('übersetzt IndentationError, TabError, NameError und TypeError ermutigend', () => {
    const indentDiag = translatePythonError(
      `  File "<exec>", line 3\n    print("Hi")\nIndentationError: expected an indented block after 'if' statement on line 2`,
      'main.py',
    );
    expect(indentDiag.code).toBe('IndentationError');
    expect(indentDiag.line).toBe(3);
    expect(indentDiag.germanExplanation).toContain('eingerückt');

    const tabDiag = translatePythonError(
      `  File "<exec>", line 4\nTabError: inconsistent use of tabs and spaces in indentation`,
    );
    expect(tabDiag.code).toBe('TabError');
    expect(tabDiag.germanExplanation).toContain('Tabulatoren');

    const nameDiag = translatePythonError(
      `Traceback (most recent call last):\n  File "<exec>", line 1, in <module>\nNameError: name 'gruesse' is not defined`,
      'main.py',
    );
    expect(nameDiag.code).toBe('NameError');
    expect(nameDiag.line).toBe(1);
    expect(nameDiag.germanExplanation).toContain('gruesse');
    expect(nameDiag.hint).toContain('"gruesse"');

    const typeDiag = translatePythonError(
      `Traceback (most recent call last):\n  File "<exec>", line 5, in <module>\nTypeError: can only concatenate str (not "int") to str`,
    );
    expect(typeDiag.code).toBe('TypeError');
    expect(typeDiag.line).toBe(5);
    expect(typeDiag.hint).toContain('f-String');
  });

  it('übersetzt ValueError, ZeroDivisionError, IndexError, KeyError, AttributeError, RecursionError und EOFError', () => {
    const valDiag = translatePythonError(
      `File "<exec>", line 2\nValueError: invalid literal for int() with base 10: 'abc'`,
    );
    expect(valDiag.code).toBe('ValueError');
    expect(valDiag.germanExplanation).toContain('Zahl');

    const zeroDiag = translatePythonError(
      `File "<exec>", line 3\nZeroDivisionError: division by zero`,
    );
    expect(zeroDiag.code).toBe('ZeroDivisionError');
    expect(zeroDiag.germanExplanation).toContain('0');

    const idxDiag = translatePythonError(
      `File "<exec>", line 4\nIndexError: list index out of range`,
    );
    expect(idxDiag.code).toBe('IndexError');
    expect(idxDiag.hint).toContain('ab 0');

    const keyDiag = translatePythonError(
      `File "<exec>", line 6\nKeyError: 'alter'`,
    );
    expect(keyDiag.code).toBe('KeyError');
    expect(keyDiag.germanExplanation).toContain('alter');
    expect(keyDiag.hint).toContain('.get("alter"');

    const attrDiag = translatePythonError(
      `File "<exec>", line 7\nAttributeError: 'list' object has no attribute 'push'`,
    );
    expect(attrDiag.code).toBe('AttributeError');
    expect(attrDiag.germanExplanation).toContain('push');
    expect(attrDiag.hint).toContain('.append(...)');

    const recDiag = translatePythonError(
      `File "<exec>", line 2\nRecursionError: maximum recursion depth exceeded`,
    );
    expect(recDiag.code).toBe('RecursionError');
    expect(recDiag.hint).toContain('Abbruchbedingung');

    const eofDiag = translatePythonError(
      `File "<exec>", line 1\nEOFError: EOF when reading a line`,
    );
    expect(eofDiag.code).toBe('EOFError');
    expect(eofDiag.germanExplanation).toContain('input()');
  });

  it('bevorzugt Benutzer-Zeilen (<exec>) gegenüber internen Pyodide-Frames und bietet Fallback', () => {
    const multiFrame = `Traceback (most recent call last):
  File "/lib/python3.12/pyodide/_base.py", line 412, in eval_code
  File "<exec>", line 9, in <module>
CustomMysteryError: something unexpected`;

    const diag = translatePythonError(multiFrame, 'main.py');
    expect(diag.line).toBe(9);
    expect(diag.code).toBe('CustomMysteryError');
    expect(diag.germanExplanation).toContain('Zeile 9');
  });
});
