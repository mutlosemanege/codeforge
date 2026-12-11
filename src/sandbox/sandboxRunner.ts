import { transform } from 'sucrase';
import type {
  CodeChallenge,
  LanguageId,
  SandboxExecutionResult,
  TestCaseResult,
} from '../types/domain';
import { buildGermanTestSummary } from '../domain/feedbackEngine';
import { REACT_SANDBOX_RUNTIME } from './generated-react-runtime';
import { checkTypeScriptCode } from './tsTypeChecker';

export interface RunSandboxOptions {
  challenge: CodeChallenge;
  code: string;
  previewContainer?: HTMLElement | null;
  timeoutMs?: number;
}

interface SandboxMessagePayload {
  type: 'codeforge-sandbox-result';
  runId: string;
  results: TestCaseResult[];
  runtimeError: string | null;
  logs: string[];
}

const activeRunsByContainer = new WeakMap<HTMLElement, () => void>();

function escapeScriptClose(source: string): string {
  return source.replace(/<\/script/gi, '<\\/script');
}

function safeJsonForInlineScript(value: unknown): string {
  return escapeScriptClose(JSON.stringify(value));
}

function createFailureResult(
  language: LanguageId,
  params: {
    compileErrors?: string[];
    runtimeError?: string | null;
    results?: TestCaseResult[];
    logs?: string[];
    durationMs: number;
  },
): SandboxExecutionResult {
  const compileErrors = params.compileErrors ?? [];
  const runtimeError = params.runtimeError ?? null;
  const results = params.results ?? [];
  const logs = params.logs ?? [];
  const summary = buildGermanTestSummary(results, compileErrors, runtimeError, language);

  return {
    passed: false,
    results,
    compileErrors,
    runtimeError,
    logs,
    durationMs: params.durationMs,
    germanSummary: `${summary.headline}: ${summary.summaryText}`,
  };
}

interface RewriteResult {
  code: string;
  compileErrors: string[];
  reactDefaultExpr: string | null;
  reactCandidateNames: string[];
}

function rewriteReactImports(source: string): { code: string; errors: string[] } {
  const errors: string[] = [];

  // 1. Side-effect-Imports: import 'react';
  let rewritten = source.replace(
    /^[ \t]*import[ \t]+['"]([^'"]+)['"][ \t]*;?[ \t]*$/gm,
    (_full, pkg: string) => {
      if (pkg === 'react' || pkg === 'react-dom' || pkg === 'react-dom/client') {
        return '';
      }
      errors.push(`Externe Imports wie "${pkg}" werden in der Offline-Sandbox nicht unterstützt.`);
      return '';
    },
  );

  // 2. Einzeilige & mehrzeilige Imports: import ... from '...'
  rewritten = rewritten.replace(
    /^[ \t]*import[ \t]+([\s\S]*?)[ \t]+from[ \t]+['"]([^'"]+)['"][ \t]*;?/gm,
    (_full, rawClause: string, pkg: string) => {
      const clause = rawClause.trim();
      if (clause.startsWith('type ')) {
        return '';
      }

      let targetGlobal: string | null = null;
      if (pkg === 'react') {
        targetGlobal = 'window.__SandboxReact';
      } else if (pkg === 'react-dom/client') {
        targetGlobal = 'window.__SandboxReactDOMClient';
      } else if (pkg === 'react-dom') {
        targetGlobal = 'window.__SandboxReactDOM';
      } else {
        errors.push(`Externe Imports wie "${pkg}" werden in der Offline-Sandbox nicht unterstützt.`);
        return '';
      }

      const mappedStatements: string[] = [];
      const namespaceMatch = clause.match(/^\*\s+as\s+([A-Za-z_$][\w$]*)$/);
      if (namespaceMatch) {
        mappedStatements.push(`const ${namespaceMatch[1]} = ${targetGlobal};`);
      } else {
        const braceStart = clause.indexOf('{');
        const braceEnd = clause.lastIndexOf('}');
        if (braceStart !== -1 && braceEnd > braceStart) {
          const beforeBraces = clause.slice(0, braceStart).replace(/,\s*$/, '').trim();
          if (beforeBraces) {
            mappedStatements.push(`const ${beforeBraces} = ${targetGlobal};`);
          }
          const namedPart = clause
            .slice(braceStart + 1, braceEnd)
            .split(',')
            .map((item) => item.trim())
            .filter((item) => item.length > 0 && !item.startsWith('type '))
            .map((item) => {
              const aliasMatch = item.match(/^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/);
              if (aliasMatch) {
                return `${aliasMatch[1]}: ${aliasMatch[2]}`;
              }
              return item;
            });
          if (namedPart.length > 0) {
            mappedStatements.push(`const { ${namedPart.join(', ')} } = ${targetGlobal};`);
          }
        } else {
          mappedStatements.push(`const ${clause} = ${targetGlobal};`);
        }
      }

      return mappedStatements.join(' ');
    },
  );

  return { code: rewritten, errors };
}

function rewriteTopLevelExports(code: string): {
  code: string;
  defaultExportExpr: string | null;
} {
  let defaultExportExpr: string | null = null;
  let rewritten = code;

  // export default async function Name(...)
  rewritten = rewritten.replace(
    /(^|\n)\s*export\s+default\s+async\s+function\s+([A-Za-z_$][\w$]*)/g,
    (_m, lead: string, name: string) => {
      defaultExportExpr = name;
      return `${lead}async function ${name}`;
    },
  );

  // export default function Name(...)
  rewritten = rewritten.replace(
    /(^|\n)\s*export\s+default\s+function\s+([A-Za-z_$][\w$]*)/g,
    (_m, lead: string, name: string) => {
      defaultExportExpr = name;
      return `${lead}function ${name}`;
    },
  );

  // export default class Name
  rewritten = rewritten.replace(
    /(^|\n)\s*export\s+default\s+class\s+([A-Za-z_$][\w$]*)/g,
    (_m, lead: string, name: string) => {
      defaultExportExpr = name;
      return `${lead}class ${name}`;
    },
  );

  // Anonymer Default-Export: export default ...
  rewritten = rewritten.replace(
    /(^|\n)\s*export\s+default\s+/g,
    (_m, lead: string) => {
      defaultExportExpr = '__sandboxDefaultExport';
      return `${lead}const __sandboxDefaultExport = `;
    },
  );

  // Named Exports: export async function / function / const / let / var / class
  rewritten = rewritten.replace(
    /(^|\n)\s*export\s+(?=(async\s+function|function|const|let|var|class)\b)/g,
    (_m, lead: string) => lead,
  );

  // Re-export / Export-Listen: export { a, b as c };
  rewritten = rewritten.replace(
    /(^|\n)\s*export\s*\{([^}]*)\}\s*;?/g,
    (_m, lead: string, inner: string) => {
      const aliases = inner
        .split(',')
        .map((part) => part.trim())
        .map((part) => {
          const aliasMatch = part.match(/^([A-Za-z_$][\w$]*)\s+as\s+([A-Za-z_$][\w$]*)$/);
          if (!aliasMatch) return '';
          return aliasMatch[2] === 'default'
            ? `const __sandboxDefaultExport = ${aliasMatch[1]};`
            : `const ${aliasMatch[2]} = ${aliasMatch[1]};`;
        })
        .filter(Boolean);
      if (aliases.some((a) => a.includes('__sandboxDefaultExport'))) {
        defaultExportExpr = '__sandboxDefaultExport';
      }
      return aliases.length > 0 ? `${lead}${aliases.join(' ')}` : lead;
    },
  );

  return { code: rewritten, defaultExportExpr };
}

function findPascalCaseCandidates(code: string): string[] {
  const names = new Set<string>();
  const declRegex = /\b(?:function|class|const|let|var)\s+([A-Z][A-Za-z0-9_$]*)\b/g;
  let match: RegExpExecArray | null = declRegex.exec(code);
  while (match !== null) {
    if (match[1]) {
      names.add(match[1]);
    }
    match = declRegex.exec(code);
  }
  return Array.from(names);
}

function prepareScriptCode(code: string, language: LanguageId): RewriteResult {
  if (language === 'react') {
    const importRewrite = rewriteReactImports(code);
    if (importRewrite.errors.length > 0) {
      return {
        code: '',
        compileErrors: importRewrite.errors,
        reactDefaultExpr: null,
        reactCandidateNames: [],
      };
    }

    try {
      const transpiled = transform(importRewrite.code, {
        transforms: ['typescript', 'jsx'],
        jsxRuntime: 'classic',
        production: true,
        disableESTransforms: true,
      }).code;
      const exportRewrite = rewriteTopLevelExports(transpiled);
      const candidates = findPascalCaseCandidates(exportRewrite.code);
      return {
        code: exportRewrite.code,
        compileErrors: [],
        reactDefaultExpr: exportRewrite.defaultExportExpr,
        reactCandidateNames: candidates,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        code: '',
        compileErrors: [`SyntaxError: ${msg}`],
        reactDefaultExpr: null,
        reactCandidateNames: [],
      };
    }
  }

  // JavaScript & TypeScript
  try {
    const transpiled = transform(code, {
      transforms: ['typescript'],
      disableESTransforms: true,
    }).code;
    const exportRewrite = rewriteTopLevelExports(transpiled);
    return {
      code: exportRewrite.code,
      compileErrors: [],
      reactDefaultExpr: null,
      reactCandidateNames: [],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      code: '',
      compileErrors: [`SyntaxError: ${msg}`],
      reactDefaultExpr: null,
      reactCandidateNames: [],
    };
  }
}

function buildSharedTestHarnessScript(runId: string): string {
  return `
    const __sandboxRunId = ${safeJsonForInlineScript(runId)};
    const __logs = [];
    const __results = [];
    let __testChain = Promise.resolve();
    let __posted = false;

    function __formatVal(val, depth) {
      const d = depth || 0;
      if (val === null) return 'null';
      if (val === undefined) return 'undefined';
      if (typeof val === 'string') return d === 0 ? val : JSON.stringify(val);
      if (typeof val === 'number' || typeof val === 'boolean' || typeof val === 'bigint') return String(val);
      if (typeof val === 'function') return '[Function ' + (val.name || 'anonymous') + ']';
      if (val instanceof Error) return val.name + ': ' + val.message;
      if (val instanceof RegExp) return val.toString();
      if (val instanceof Date) return val.toISOString();
      if (d > 3) return '[...]';
      try {
        if (Array.isArray(val)) {
          return '[' + val.map((item) => __formatVal(item, d + 1)).join(', ') + ']';
        }
        if (val instanceof Set) {
          return 'Set(' + Array.from(val).map((item) => __formatVal(item, d + 1)).join(', ') + ')';
        }
        if (val instanceof Map) {
          return 'Map(' + Array.from(val.entries()).map(([k, v]) => __formatVal(k, d + 1) + ' => ' + __formatVal(v, d + 1)).join(', ') + ')';
        }
        if (typeof Element !== 'undefined' && val instanceof Element) {
          return '<' + val.tagName.toLowerCase() + '>';
        }
        return JSON.stringify(val);
      } catch (_e) {
        return String(val);
      }
    }

    function __captureLog(prefix, args) {
      const formatted = Array.prototype.map.call(args, (item) => __formatVal(item, 0)).join(' ');
      __logs.push(prefix ? prefix + ' ' + formatted : formatted);
    }

    const __origLog = console.log.bind(console);
    const __origWarn = console.warn.bind(console);
    const __origError = console.error.bind(console);
    console.log = function () { __captureLog('', arguments); __origLog.apply(console, arguments); };
    console.info = function () { __captureLog('[info]', arguments); __origLog.apply(console, arguments); };
    console.warn = function () { __captureLog('[warn]', arguments); __origWarn.apply(console, arguments); };
    console.error = function () { __captureLog('[error]', arguments); __origError.apply(console, arguments); };

    class __AssertionError extends Error {
      constructor(message, expected, actual) {
        super(message);
        this.name = 'AssertionError';
        this.expected = expected;
        this.actual = actual;
      }
    }

    function __isSameValue(a, b) {
      if (a === b) return true;
      return typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b);
    }

    function __deepEqual(a, b, seen) {
      if (__isSameValue(a, b)) return true;
      if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
        return false;
      }
      if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
      if (a instanceof RegExp && b instanceof RegExp) return a.source === b.source && a.flags === b.flags;

      const visited = seen || new WeakMap();
      if (visited.get(a) === b) return true;
      visited.set(a, b);

      if (Array.isArray(a) || Array.isArray(b)) {
        if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
        for (let i = 0; i < a.length; i += 1) {
          if (!__deepEqual(a[i], b[i], visited)) return false;
        }
        return true;
      }

      if (a instanceof Set && b instanceof Set) {
        if (a.size !== b.size) return false;
        for (const v of a) {
          if (!b.has(v)) return false;
        }
        return true;
      }

      if (a instanceof Map && b instanceof Map) {
        if (a.size !== b.size) return false;
        for (const [k, v] of a) {
          if (!b.has(k) || !__deepEqual(v, b.get(k), visited)) return false;
        }
        return true;
      }

      const keysA = Object.keys(a);
      const keysB = Object.keys(b);
      if (keysA.length !== keysB.length) return false;
      for (const key of keysA) {
        if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
        if (!__deepEqual(a[key], b[key], visited)) return false;
      }
      return true;
    }

    window.assertEqual = function assertEqual(actual, expected, msg) {
      if (!__isSameValue(actual, expected)) {
        const expText = __formatVal(expected, 1);
        const actText = __formatVal(actual, 1);
        throw new __AssertionError(
          msg || ('Erwartet: ' + expText + ', erhalten: ' + actText),
          expText,
          actText
        );
      }
    };

    window.assertDeepEqual = function assertDeepEqual(actual, expected, msg) {
      if (!__deepEqual(actual, expected)) {
        const expText = __formatVal(expected, 1);
        const actText = __formatVal(actual, 1);
        throw new __AssertionError(
          msg || ('Erwartet: ' + expText + ', erhalten: ' + actText),
          expText,
          actText
        );
      }
    };

    window.assertTrue = function assertTrue(cond, msg) {
      if (!cond) {
        throw new __AssertionError(
          msg || 'Bedingung war nicht erfüllt (erwartet: true)',
          'true',
          __formatVal(cond, 1)
        );
      }
    };

    window.assertThrows = function assertThrows(fn, msg) {
      let threw = false;
      try {
        fn();
      } catch (_err) {
        threw = true;
      }
      if (!threw) {
        throw new __AssertionError(
          msg || 'Erwartet wurde ein Fehler (throw), es wurde aber keiner geworfen',
          'Error',
          'kein Fehler'
        );
      }
    };

    window.test = function test(id, name, fn) {
      const next = __testChain.then(async () => {
        const tStart = performance.now();
        try {
          await fn();
          __results.push({
            id: String(id),
            name: String(name),
            passed: true,
            durationMs: Math.round(performance.now() - tStart),
          });
        } catch (err) {
          __results.push({
            id: String(id),
            name: String(name),
            passed: false,
            message: err && err.message ? String(err.message) : String(err),
            expected: err && err.expected !== undefined ? String(err.expected) : undefined,
            actual: err && err.actual !== undefined ? String(err.actual) : undefined,
            durationMs: Math.round(performance.now() - tStart),
          });
        }
      });
      __testChain = next;
      return next;
    };

    window.getBoundingClientRect = function getBoundingClientRect(el) {
      if (!el || typeof el.getBoundingClientRect !== 'function') {
        throw new Error('Element für getBoundingClientRect nicht gefunden.');
      }
      return el.getBoundingClientRect();
    };

    window.waitFrame = function waitFrame() {
      return new Promise((resolve) => {
        if (typeof MessageChannel === 'function') {
          let hops = 0;
          const nextHop = () => {
            hops += 1;
            if (hops >= 3) {
              resolve();
              return;
            }
            const ch = new MessageChannel();
            ch.port1.onmessage = () => {
              ch.port1.close();
              ch.port2.close();
              nextHop();
            };
            ch.port2.postMessage(null);
          };
          nextHop();
          return;
        }
        setTimeout(resolve, 16);
      });
    };

    window.fireEvent = {
      click(el) {
        if (!el) throw new Error('fireEvent.click: Element ist null/undefined.');
        if (typeof el.click === 'function') {
          el.click();
        } else {
          el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        }
      },
      input(el, value) {
        if (!el) throw new Error('fireEvent.input: Element ist null/undefined.');
        const strVal = value === undefined || value === null ? '' : String(value);
        const proto =
          typeof HTMLTextAreaElement !== 'undefined' && el instanceof HTMLTextAreaElement
            ? HTMLTextAreaElement.prototype
            : typeof HTMLSelectElement !== 'undefined' && el instanceof HTMLSelectElement
              ? HTMLSelectElement.prototype
              : HTMLInputElement.prototype;
        const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
        if (descriptor && typeof descriptor.set === 'function') {
          descriptor.set.call(el, strVal);
        } else {
          el.value = strVal;
        }
        el.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
        el.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
      },
    };

    function __postResult(runtimeError) {
      if (__posted) return;
      __posted = true;
      window.parent.postMessage(
        {
          type: 'codeforge-sandbox-result',
          runId: __sandboxRunId,
          results: __results,
          runtimeError: runtimeError ? String(runtimeError) : null,
          logs: __logs,
        },
        '*'
      );
    }

    window.addEventListener('error', (event) => {
      if (!__posted) {
        __postResult(event.error ? (event.error.name + ': ' + event.error.message) : event.message);
      }
    });

    window.addEventListener('unhandledrejection', (event) => {
      if (!__posted) {
        const reason = event.reason;
        __postResult(reason instanceof Error ? (reason.name + ': ' + reason.message) : String(reason));
      }
    });
  `;
}

function buildSrcdocHtml(params: {
  runId: string;
  challenge: CodeChallenge;
  userCode: string;
  preparedScript: RewriteResult | null;
}): string {
  const { runId, challenge, userCode, preparedScript } = params;
  const language = challenge.language;

  let bodyHtml = '<div id="sandbox-root"></div>';
  let setupScript = '';
  let reactRuntimeTag = '';
  let executionScript = '';

  if (language === 'html') {
    setupScript = `
      window.root = document.getElementById('sandbox-root');
      window.root.innerHTML = ${safeJsonForInlineScript(userCode)};
    `;
    executionScript = `
      (async () => {
        try {
          ${escapeScriptClose(challenge.testScript)}
          await __testChain;
          __postResult(null);
        } catch (err) {
          __postResult(err instanceof Error ? (err.name + ': ' + err.message) : String(err));
        }
      })();
    `;
  } else if (language === 'css') {
    bodyHtml = '<style id="user-style"></style><div id="sandbox-root"></div>';
    setupScript = `
      window.root = document.getElementById('sandbox-root');
      window.root.innerHTML = ${safeJsonForInlineScript(challenge.htmlFixture ?? '')};
      document.getElementById('user-style').textContent = ${safeJsonForInlineScript(userCode)};
    `;
    executionScript = `
      (async () => {
        try {
          await window.waitFrame();
          ${escapeScriptClose(challenge.testScript)}
          await __testChain;
          __postResult(null);
        } catch (err) {
          __postResult(err instanceof Error ? (err.name + ': ' + err.message) : String(err));
        }
      })();
    `;
  } else if (language === 'react') {
    reactRuntimeTag = `<script>${escapeScriptClose(REACT_SANDBOX_RUNTIME)}</script>`;
    const hookFallbackScript = `
      if (!window.__SandboxReact || !window.__SandboxReactDOMClient) {
        throw new Error('React-Sandbox-Runtime konnte nicht geladen werden.');
      }
      window.React = window.__SandboxReact;
      const __reactHookKeys = [
        'useState', 'useEffect', 'useReducer', 'useRef', 'useMemo', 'useCallback',
        'useContext', 'createContext', 'useId', 'useTransition', 'useDeferredValue',
        'useSyncExternalStore', 'useOptimistic', 'useActionState', 'use',
        'Fragment', 'createElement', 'cloneElement', 'createRef', 'Component',
        'PureComponent', 'StrictMode', 'Suspense', 'forwardRef', 'memo', 'lazy',
        'startTransition', 'isValidElement', 'cache'
      ];
      for (const __key of __reactHookKeys) {
        if (window.__SandboxReact[__key] !== undefined && window[__key] === undefined) {
          window[__key] = window.__SandboxReact[__key];
        }
      }
      window.root = document.getElementById('sandbox-root');
    `;

    const candidateList = preparedScript?.reactCandidateNames ?? [];
    const defaultExpr = preparedScript?.reactDefaultExpr;
    const candidateLookups = [
      ...(defaultExpr ? [`typeof ${defaultExpr} !== 'undefined' ? ${defaultExpr} : null`] : []),
      ...candidateList.map((name) => `typeof ${name} !== 'undefined' ? ${name} : null`),
    ];

    const mountCode = `
      if (window.root && window.root.childNodes.length === 0) {
        const __candidates = [${candidateLookups.join(', ')}];
        const __Component = __candidates.find((c) => typeof c === 'function');
        if (!__Component) {
          throw new Error('Keine React-Komponente gefunden. Exportiere eine Komponente (z. B. export default function App() { ... }).');
        }
        const __reactRoot = window.__SandboxReactDOMClient.createRoot(window.root);
        if (typeof window.__SandboxReactDOMClient.flushSync === 'function') {
          window.__SandboxReactDOMClient.flushSync(() => {
            __reactRoot.render(window.__SandboxReact.createElement(__Component));
          });
        } else {
          __reactRoot.render(window.__SandboxReact.createElement(__Component));
        }
      }
      await window.waitFrame();
    `;

    setupScript = hookFallbackScript;
    executionScript = `
      (async () => {
        try {
          ${escapeScriptClose(preparedScript?.code ?? '')}
          ;
          ${mountCode}
          ;
          ${escapeScriptClose(challenge.testScript)}
          await __testChain;
          __postResult(null);
        } catch (err) {
          __postResult(err instanceof Error ? (err.name + ': ' + err.message) : String(err));
        }
      })();
    `;
  } else {
    // JavaScript & TypeScript
    executionScript = `
      (async () => {
        try {
          ${escapeScriptClose(preparedScript?.code ?? '')}
          ;
          ${escapeScriptClose(challenge.testScript)}
          await __testChain;
          __postResult(null);
        } catch (err) {
          __postResult(err instanceof Error ? (err.name + ': ' + err.message) : String(err));
        }
      })();
    `;
  }

  return `<!doctype html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:;" />
  <style>
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #ffffff;
      color: #0f172a;
    }
  </style>
</head>
<body>
  ${bodyHtml}
  <script>
    ${buildSharedTestHarnessScript(runId)}
  </script>
  ${reactRuntimeTag}
  <script>
    try {
      ${setupScript}
      ${executionScript}
    } catch (err) {
      __postResult(err instanceof Error ? (err.name + ': ' + err.message) : String(err));
    }
  </script>
</body>
</html>`;
}

/**
 * Führt eine Code-Challenge sicher in einem isolierten `<iframe sandbox="allow-scripts">`
 * (ohne `allow-same-origin`, mit strikter CSP) aus und liefert strukturierte deutsche Ergebnisse.
 */
export async function runChallengeInSandbox(
  options: RunSandboxOptions,
): Promise<SandboxExecutionResult> {
  const { challenge, code, previewContainer, timeoutMs = 3000 } = options;
  const startedAt = performance.now();

  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return createFailureResult(challenge.language, {
      runtimeError: 'Sandbox benötigt eine Browser-Umgebung mit DOM-Unterstützung.',
      durationMs: Math.round(performance.now() - startedAt),
    });
  }

  // Vorherigen Lauf im gleichen Vorschau-Container sauber beenden
  if (previewContainer) {
    const cancelPrevious = activeRunsByContainer.get(previewContainer);
    if (cancelPrevious) {
      cancelPrevious();
    }
    previewContainer.innerHTML = '';
  }

  // 1. Bei TypeScript zuerst echte Typprüfung (inkl. typeCheckSnippets) ausführen
  if (challenge.language === 'typescript') {
    try {
      const typeCheck = await checkTypeScriptCode(code, challenge, 'typescript');
      if (!typeCheck.passed) {
        return createFailureResult('typescript', {
          compileErrors: typeCheck.diagnostics,
          durationMs: Math.round(performance.now() - startedAt),
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return createFailureResult('typescript', {
        compileErrors: [`TypeScript-Prüfung fehlgeschlagen: ${msg}`],
        durationMs: Math.round(performance.now() - startedAt),
      });
    }
  }

  // 2. JS / TS / React mit Sucrase transpilieren & Top-Level-Exports umwandeln
  let preparedScript: RewriteResult | null = null;
  if (
    challenge.language === 'javascript' ||
    challenge.language === 'typescript' ||
    challenge.language === 'react'
  ) {
    preparedScript = prepareScriptCode(code, challenge.language);
    if (preparedScript.compileErrors.length > 0) {
      return createFailureResult(challenge.language, {
        compileErrors: preparedScript.compileErrors,
        durationMs: Math.round(performance.now() - startedAt),
      });
    }
  }

  // 3. Isoliertes Iframe vorbereiten (`allow-scripts` OHNE `allow-same-origin`)
  const runId = `cf-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const iframe = document.createElement('iframe');
  iframe.setAttribute('sandbox', 'allow-scripts');
  iframe.title = `Sandbox-Vorschau: ${challenge.title}`;

  const keepPreview = Boolean(
    previewContainer &&
      (challenge.language === 'html' ||
        challenge.language === 'css' ||
        challenge.language === 'react'),
  );

  if (keepPreview && previewContainer) {
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.minHeight = '220px';
    iframe.style.border = 'none';
    iframe.style.display = 'block';
    iframe.style.background = '#ffffff';
    previewContainer.appendChild(iframe);
  } else {
    iframe.style.position = 'fixed';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    iframe.style.left = '-9999px';
    document.body.appendChild(iframe);
  }

  return new Promise<SandboxExecutionResult>((resolve) => {
    let settled = false;
    let timerId: number | null = null;

    const removeIframe = () => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    };

    const cleanupListeners = (removeFrameFromDom: boolean) => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      window.removeEventListener('message', handleMessage);
      if (removeFrameFromDom) {
        removeIframe();
      }
    };

    const cancelRun = () => {
      if (settled) return;
      settled = true;
      cleanupListeners(true);
      resolve(
        createFailureResult(challenge.language, {
          runtimeError: 'Ausführung durch einen neuen Testlauf abgebrochen.',
          durationMs: Math.round(performance.now() - startedAt),
        }),
      );
    };

    if (previewContainer) {
      activeRunsByContainer.set(previewContainer, cancelRun);
    }

    const handleMessage = (event: MessageEvent<unknown>) => {
      if (settled) return;
      if (event.source !== iframe.contentWindow) return;

      const data = event.data as Partial<SandboxMessagePayload> | null;
      if (!data || data.type !== 'codeforge-sandbox-result' || data.runId !== runId) {
        return;
      }

      settled = true;
      if (previewContainer && activeRunsByContainer.get(previewContainer) === cancelRun) {
        activeRunsByContainer.delete(previewContainer);
      }
      // Bei Vorschau-Modi bleibt das gerenderte iframe im previewContainer sichtbar
      cleanupListeners(!keepPreview);

      const results = Array.isArray(data.results) ? data.results : [];
      const runtimeError = data.runtimeError ?? null;
      const logs = Array.isArray(data.logs) ? data.logs : [];
      const durationMs = Math.round(performance.now() - startedAt);
      const summary = buildGermanTestSummary(
        results,
        [],
        runtimeError,
        challenge.language,
      );
      const passed = runtimeError === null && summary.allPassed;

      resolve({
        passed,
        results,
        compileErrors: [],
        runtimeError,
        logs,
        durationMs,
        germanSummary: `${summary.headline}: ${summary.summaryText}`,
      });
    };

    window.addEventListener('message', handleMessage);

    timerId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      if (previewContainer && activeRunsByContainer.get(previewContainer) === cancelRun) {
        activeRunsByContainer.delete(previewContainer);
      }
      // Bei Timeout das Iframe entfernen (Endlosschleife stoppen)
      cleanupListeners(true);
      resolve(
        createFailureResult(challenge.language, {
          runtimeError: `Zeitüberschreitung nach ${timeoutMs} ms (mögliche Endlosschleife)`,
          durationMs: Math.round(performance.now() - startedAt),
        }),
      );
    }, timeoutMs);

    iframe.srcdoc = buildSrcdocHtml({
      runId,
      challenge,
      userCode: code,
      preparedScript,
    });
  });
}
