import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker';
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';

/**
 * Namen der beiden ruhigen, lesefreundlichen CodePfad-Themes für Monaco.
 * Die Farben folgen dem macOS-Terminal-Graphite- (Dark) und Apple-Web-App-Farbsystem (Light)
 * aus `src/index.css`.
 */
export const CODEPFAD_LIGHT_THEME = 'codepfad-light';
export const CODEPFAD_DARK_THEME = 'codepfad-dark';

/**
 * Hilfstyp für den sicheren Zugriff auf `self.MonacoEnvironment` ohne `any`.
 * Monaco liest diese Eigenschaft beim Starten der Sprach-Worker automatisch aus.
 */
interface MonacoGlobalScope {
  MonacoEnvironment?: monaco.Environment;
}

/**
 * Schutz-Flag für Idempotenz:
 * Auch wenn mehrere `CodeEditor`-Komponenten gleichzeitig oder nacheinander
 * gerendert werden (z. B. im React StrictMode), läuft das Setup genau einmal.
 */
let isMonacoConfigured = false;

/**
 * Gibt den passenden Monaco-Theme-Namen für den gewünschten Hell-/Dunkelmodus zurück.
 */
export function getMonacoThemeName(theme: 'light' | 'dark'): string {
  return theme === 'dark' ? CODEPFAD_DARK_THEME : CODEPFAD_LIGHT_THEME;
}

/**
 * Konfiguriert Monaco Editor komplett lokal (100 % ohne CDN) und registriert
 * die CodePfad-Farbthemes.
 *
 * Warum lokale `?worker`-Imports?
 * Vite bündelt damit alle Sprach-Worker (HTML, CSS, TypeScript, JSON und Basis-Editor)
 * direkt in die lokale Anwendung. So funktioniert CodePfad auch komplett offline
 * und ohne externe Server-Abhängigkeiten.
 */
export function ensureMonacoSetup(): void {
  if (isMonacoConfigured) {
    return;
  }

  if (typeof self !== 'undefined') {
    const globalScope = self as unknown as MonacoGlobalScope;

    globalScope.MonacoEnvironment = {
      getWorker(_workerId: string, label: string): Worker {
        if (label === 'json') {
          return new jsonWorker();
        }
        if (label === 'css' || label === 'scss' || label === 'less') {
          return new cssWorker();
        }
        if (label === 'html' || label === 'handlebars' || label === 'razor') {
          return new htmlWorker();
        }
        if (label === 'typescript' || label === 'javascript') {
          return new tsWorker();
        }
        return new editorWorker();
      },
    };
  }

  // Lokale TypeScript-Sprachprüfung im Monaco-Editor (strikte Typen + ES2022/ESNext + DOM-Bibliothek)
  monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
    target: monaco.languages.typescript.ScriptTarget.ESNext,
    module: monaco.languages.typescript.ModuleKind.None,
    strict: true,
    noEmit: true,
    allowNonTsExtensions: true,
    lib: ['es2022', 'dom'],
  });
  monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: false,
    noSyntaxValidation: false,
  });

  // Helles Apple-Web-App-Theme – ruhiges Weiß (#ffffff), feine Hairlines & klares Apple-Blau (#0071e3)
  monaco.editor.defineTheme(CODEPFAD_LIGHT_THEME, {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '6e6e73' },
      { token: 'keyword', foreground: '0071e3' },
      { token: 'tag', foreground: '0071e3' },
      { token: 'attribute.name', foreground: 'b25000' },
      { token: 'attribute.value', foreground: '1e8e3e' },
      { token: 'attribute.value.html', foreground: '1e8e3e' },
      { token: 'string', foreground: '1e8e3e' },
      { token: 'number', foreground: 'b25000' },
      { token: 'delimiter.html', foreground: '6e6e73' },
      { token: 'metatag.html', foreground: '515154' },
      { token: 'attribute.name.css', foreground: '8944ab' },
      { token: 'attribute.value.css', foreground: '0071e3' },
      { token: 'attribute.value.number.css', foreground: 'b25000' },
      { token: 'attribute.value.unit.css', foreground: 'b25000' },
      { token: 'tag.css', foreground: '0071e3' },
    ],
    colors: {
      'editor.background': '#ffffff',
      'editor.foreground': '#1d1d1f',
      'editorGutter.background': '#f5f5f7',
      'editorLineNumber.foreground': '#8e8e93',
      'editorLineNumber.activeForeground': '#1d1d1f',
      'editor.lineHighlightBackground': '#f5f5f7',
      'editor.lineHighlightBorder': '#e5e5ea',
      'editor.selectionBackground': '#0071e322',
      'editor.inactiveSelectionBackground': '#e5e5ea',
      'editorCursor.foreground': '#0071e3',
      'editorIndentGuide.background1': '#e5e5ea',
      'editorIndentGuide.activeBackground1': '#d1d1d6',
      'editorWidget.background': '#f5f5f7',
      'editorWidget.border': '#d1d1d6',
      'editorSuggestWidget.background': '#ffffff',
      'editorSuggestWidget.border': '#d1d1d6',
      'editorSuggestWidget.selectedBackground': '#0071e318',
      'editorBracketMatch.background': '#0071e31a',
      'editorBracketMatch.border': '#0071e3',
    },
  });

  // Dunkles macOS-Terminal-Graphite-Theme – neutrales Graphit (#141415) mit klaren Xcode-/Terminal-Tokens
  monaco.editor.defineTheme(CODEPFAD_DARK_THEME, {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '7c7c82' },
      { token: 'keyword', foreground: '64d2ff' },
      { token: 'tag', foreground: '64d2ff' },
      { token: 'attribute.name', foreground: 'ff9f0a' },
      { token: 'attribute.value', foreground: '30d158' },
      { token: 'attribute.value.html', foreground: '30d158' },
      { token: 'string', foreground: '30d158' },
      { token: 'number', foreground: 'ff9f0a' },
      { token: 'delimiter.html', foreground: '7c7c82' },
      { token: 'metatag.html', foreground: 'a1a1a6' },
      { token: 'attribute.name.css', foreground: 'bf5af2' },
      { token: 'attribute.value.css', foreground: '64d2ff' },
      { token: 'attribute.value.number.css', foreground: 'ff9f0a' },
      { token: 'attribute.value.unit.css', foreground: 'ff9f0a' },
      { token: 'tag.css', foreground: '64d2ff' },
    ],
    colors: {
      'editor.background': '#141415',
      'editor.foreground': '#f5f5f7',
      'editorGutter.background': '#141415',
      'editorLineNumber.foreground': '#6e6e73',
      'editorLineNumber.activeForeground': '#f5f5f7',
      'editor.lineHighlightBackground': '#1c1c1e',
      'editor.lineHighlightBorder': '#262629',
      'editor.selectionBackground': '#2c2c30',
      'editor.inactiveSelectionBackground': '#262629',
      'editorCursor.foreground': '#0a84ff',
      'editorIndentGuide.background1': '#262629',
      'editorIndentGuide.activeBackground1': '#3a3a3f',
      'editorWidget.background': '#1c1c1e',
      'editorWidget.border': '#323236',
      'editorSuggestWidget.background': '#1c1c1e',
      'editorSuggestWidget.border': '#323236',
      'editorSuggestWidget.selectedBackground': '#2c2c30',
      'editorBracketMatch.background': '#2c2c30',
      'editorBracketMatch.border': '#0a84ff',
    },
  });

  isMonacoConfigured = true;
}
