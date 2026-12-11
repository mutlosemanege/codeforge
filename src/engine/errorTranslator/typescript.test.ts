import { describe, expect, it } from 'vitest';
import {
  translateRuntimeError,
  translateTypeScriptDiagnostic,
} from '@/engine/errorTranslator/typescript';

describe('TypeScript Fehlerübersetzer', () => {
  describe('translateTypeScriptDiagnostic', () => {
    it('übersetzt alle 17 häufigen TypeScript-Fehlercodes ermutigend auf Deutsch', () => {
      const cases: Array<{
        code: number | string;
        message: string;
        expectExplanation: string;
        expectHint: string;
      }> = [
        {
          code: 2322,
          message: "Type 'string' is not assignable to type 'number'.",
          expectExplanation: 'number',
          expectHint: 'Anführungszeichen',
        },
        {
          code: 'TS2304',
          message: "Cannot find name 'alter'.",
          expectExplanation: 'alter',
          expectHint: 'Groß- und Kleinschreibung',
        },
        {
          code: 2339,
          message: "Property 'value' does not exist on type 'Element'.",
          expectExplanation: 'value',
          expectHint: 'HTMLInputElement',
        },
        {
          code: 2554,
          message: 'Expected 2 arguments, but got 1.',
          expectExplanation: '2 Argumente',
          expectHint: 'Parametern',
        },
        {
          code: 1005,
          message: "')' expected.",
          expectExplanation: ')',
          expectHint: 'Klammer',
        },
        {
          code: 2588,
          message: "Cannot assign to 'punkte' because it is a constant.",
          expectExplanation: 'const',
          expectHint: 'let punkte',
        },
        {
          code: 7006,
          message: "Parameter 'name' implicitly has an 'any' type.",
          expectExplanation: 'name',
          expectHint: 'name: string',
        },
        {
          code: 2345,
          message: "Argument of type 'boolean' is not assignable to parameter of type 'string'.",
          expectExplanation: 'boolean',
          expectHint: 'Datentyp',
        },
        {
          code: 2531,
          message: "'btn' is possibly 'null'.",
          expectExplanation: 'null',
          expectHint: '?.',
        },
        {
          code: 2532,
          message: "'item' is possibly 'undefined'.",
          expectExplanation: 'undefined',
          expectHint: '??',
        },
        {
          code: 2365,
          message: "Operator '+' cannot be applied to types 'boolean' and 'number'.",
          expectExplanation: '+',
          expectHint: 'Typen',
        },
        {
          code: 2451,
          message: "Cannot redeclare block-scoped variable 'count'.",
          expectExplanation: 'count',
          expectHint: 'let/const',
        },
        {
          code: 1109,
          message: 'Expression expected.',
          expectExplanation: 'Ausdruck',
          expectHint: 'Gleichheitszeichen',
        },
        {
          code: 2741,
          message: "Property 'done' is missing in type '{ title: string; }' but required in type 'Todo'.",
          expectExplanation: 'done',
          expectHint: 'done:',
        },
        {
          code: 2355,
          message:
            "A function whose declared type is neither 'undefined', 'void', nor 'any' must return a value.",
          expectExplanation: 'return',
          expectHint: 'if/else',
        },
        {
          code: 2307,
          message: "Cannot find module './helper'.",
          expectExplanation: './helper',
          expectHint: 'import',
        },
        {
          code: 1003,
          message: 'Identifier expected.',
          expectExplanation: 'gültigen Namen',
          expectHint: 'Zahl',
        },
      ];

      for (const testCase of cases) {
        const item = translateTypeScriptDiagnostic(
          {
            severity: 8,
            code: testCase.code,
            message: testCase.message,
            startLineNumber: 3,
            startColumn: 5,
          },
          'main.ts',
        );

        expect(item.file).toBe('main.ts');
        expect(item.line).toBe(3);
        expect(item.column).toBe(5);
        expect(item.originalMessage).toBe(testCase.message);
        expect(item.germanExplanation).toContain(testCase.expectExplanation);
        expect(item.hint).toContain(testCase.expectHint);
        expect(item.germanExplanation.toLowerCase()).not.toContain('falsch');
      }
    });

    it('bietet einen freundlichen Fallback für unbekannte TypeScript-Codes', () => {
      const item = translateTypeScriptDiagnostic(
        {
          severity: 8,
          code: { value: '9999' },
          message: 'Some exotic compiler message',
          startLineNumber: 12,
          startColumn: 2,
        },
        'main.ts',
      );

      expect(item.code).toBe(9999);
      expect(item.germanExplanation).toContain('Zeile 12');
      expect(item.originalMessage).toBe('Some exotic compiler message');
    });
  });

  describe('translateRuntimeError', () => {
    it('übersetzt ReferenceError, TypeError, SyntaxError und RangeError anfängerfreundlich', () => {
      const refErr = translateRuntimeError(new ReferenceError('score is not defined'), 'main.ts');
      expect(refErr.code).toBe('ReferenceError');
      expect(refErr.germanExplanation).toContain('score');

      const constErr = translateRuntimeError(
        new TypeError('Assignment to constant variable.'),
        'main.ts',
      );
      expect(constErr.code).toBe('TypeError');
      expect(constErr.germanExplanation).toContain('const');
      expect(constErr.hint).toContain('let');

      const nullErr = translateRuntimeError(
        new TypeError("Cannot read properties of null (reading 'textContent')"),
        'main.ts',
      );
      expect(nullErr.germanExplanation).toContain('null');
      expect(nullErr.hint).toContain('querySelector');

      const fnErr = translateRuntimeError(
        new TypeError('liste.psh is not a function'),
        'main.ts',
      );
      expect(fnErr.germanExplanation).toContain('liste.psh');

      const synErr = translateRuntimeError(new SyntaxError('Unexpected token )'), 'main.ts');
      expect(synErr.code).toBe('SyntaxError');
      expect(synErr.germanExplanation).toContain('Syntax');

      const rangeErr = translateRuntimeError(
        new RangeError('Maximum call stack size exceeded'),
        'main.ts',
      );
      expect(rangeErr.code).toBe('RangeError');
      expect(rangeErr.germanExplanation).toContain('endlos');
    });
  });
});
