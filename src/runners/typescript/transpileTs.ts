/**
 * Lokaler TypeScript-zu-JavaScript-Transpiler (100 % ohne CDN!).
 *
 * Architekturentscheidung:
 * - `typescript` wird per dynamischem `import('typescript')` erst bei Bedarf geladen,
 *   damit der Start von CodePfad für HTML/CSS-Lektionen blitzschnell bleibt.
 * - Führende `export`-Schlüsselwörter werden zeilentreu entfernt, damit Lern-Code
 *   sowohl im dedizierten Web Worker als auch in klassischen `<script>`-Tags im
 *   Vorschau-Iframe ohne Modul-Wrapper läuft.
 */

import type * as TypeScript from 'typescript';
import type { DiagnosticItem } from '@/types/runner';
import { translateTypeScriptDiagnostic } from '@/engine/errorTranslator/typescript';

let cachedTsPromise: Promise<typeof TypeScript> | null = null;

async function loadTypeScript(): Promise<typeof TypeScript> {
  if (!cachedTsPromise) {
    cachedTsPromise = import('typescript').then((mod) => {
      const candidate = (mod as unknown as { default?: typeof TypeScript }).default;
      return candidate ?? mod;
    });
  }
  return cachedTsPromise;
}

/**
 * Entfernt führende `export`-Schlüsselwörter auf oberster Ebene zeilentreu,
 * damit sowohl `function add(...)` als auch `export function add(...)` im
 * Nicht-Modul-Sandbox-Kontext (Worker & Iframe) direkt ausführbar bleiben.
 */
function stripTopLevelExports(code: string): string {
  return code
    .replace(
      /^([ \t]*)export\s+default\s+(?=(?:async\s+)?(?:function|class)\b)/gm,
      '$1',
    )
    .replace(
      /^([ \t]*)export\s+(?=(?:async\s+)?(?:function|const|let|var|class|interface|type|enum)\b)/gm,
      '$1',
    );
}

function offsetToLineColumn(source: string, offset: number): { line: number; column: number } {
  let line = 1;
  let lastNewline = -1;
  const clamped = Math.max(0, Math.min(offset, source.length));

  for (let i = 0; i < clamped; i += 1) {
    if (source[i] === '\n') {
      line += 1;
      lastNewline = i;
    }
  }

  return {
    line,
    column: clamped - lastNewline,
  };
}

export interface TranspileTypeScriptResult {
  jsCode: string;
  diagnostics: DiagnosticItem[];
}

/**
 * Transpiliert TypeScript-Quelltext lokal in modernes ES2022-JavaScript und
 * übersetzt eventuelle Syntax-Diagnosen in anfängerfreundliches Deutsch.
 */
export async function transpileTypeScript(
  tsCode: string,
  fileName = 'main.ts',
): Promise<TranspileTypeScriptResult> {
  const ts = await loadTypeScript();
  const preparedCode = stripTopLevelExports(tsCode);

  const output = ts.transpileModule(preparedCode, {
    fileName,
    reportDiagnostics: true,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.None,
      strict: true,
      noImplicitAny: true,
      removeComments: false,
      newLine: ts.NewLineKind.LineFeed,
    },
  });

  const diagnostics: DiagnosticItem[] = (output.diagnostics ?? []).map((diag) => {
    const message = ts.flattenDiagnosticMessageText(diag.messageText, '\n');
    let line = 1;
    let column = 1;

    if (diag.file && typeof diag.start === 'number') {
      const pos = diag.file.getLineAndCharacterOfPosition(diag.start);
      line = pos.line + 1;
      column = pos.character + 1;
    } else if (typeof diag.start === 'number') {
      const pos = offsetToLineColumn(preparedCode, diag.start);
      line = pos.line;
      column = pos.column;
    }

    // TypeScript DiagnosticCategory: Error = 1, Warning = 0, Message = 3, Suggestion = 2
    const severity =
      diag.category === ts.DiagnosticCategory.Error
        ? 8
        : diag.category === ts.DiagnosticCategory.Warning
          ? 4
          : 2;

    return translateTypeScriptDiagnostic(
      {
        severity,
        message,
        startLineNumber: line,
        startColumn: column,
        code: diag.code,
      },
      fileName,
    );
  });

  return {
    jsCode: output.outputText,
    diagnostics,
  };
}
