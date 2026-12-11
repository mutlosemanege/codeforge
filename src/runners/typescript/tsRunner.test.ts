import { describe, expect, it, vi } from 'vitest';
import type { TestAssertion } from '@/types/content';
import { transpileTypeScript } from '@/runners/typescript/transpileTs';
import {
  runTypeScriptConsole,
  runTypeScriptDirect,
  runTypeScriptTests,
  runTypeScriptWeb,
} from '@/runners/typescript/tsRunner';

describe('TypeScript Transpiler & Runner', () => {
  describe('transpileTypeScript', () => {
    it('transpiliert typisiertes TypeScript (inkl. export & interface) sauber zu ES2022-JS', async () => {
      const code = `
interface Todo {
  title: string;
  done: boolean;
}

export function formatTodo(item: Todo): string {
  return item.done ? '[x] ' + item.title : '[ ] ' + item.title;
}
`;
      const { jsCode, diagnostics } = await transpileTypeScript(code, 'main.ts');
      expect(diagnostics).toEqual([]);
      expect(jsCode).toContain('function formatTodo(item)');
      expect(jsCode).not.toContain('interface Todo');
      expect(jsCode).not.toMatch(/^\s*export\s+/m);
    });

    it('meldet TypeScript-Syntaxfehler übersetzt als deutsche DiagnosticItems', async () => {
      const { diagnostics } = await transpileTypeScript('const x: number = ;', 'main.ts');
      expect(diagnostics.length).toBeGreaterThan(0);
      expect(diagnostics[0].file).toBe('main.ts');
      expect(diagnostics[0].germanExplanation.length).toBeGreaterThan(5);
    });
  });

  describe('runTypeScriptConsole / runTypeScriptDirect', () => {
    it('erfasst console.log und prüft stdout-contains, stdout-equals, expression-equals und custom-script', async () => {
      const files = {
        'main.ts': `
const name: string = "Ada";
function verdoppeln(n: number): number {
  return n * 2;
}
console.log("Hallo", name);
console.log(verdoppeln(4));
`,
      };

      const assertions: TestAssertion[] = [
        {
          id: 'a1',
          kind: 'stdout-contains',
          description: 'Gibt Hallo Ada aus',
          expected: 'Hallo Ada',
        },
        {
          id: 'a2',
          kind: 'stdout-equals',
          description: 'Exakte Gesamtausgabe stimmt',
          expected: 'Hallo Ada\n8',
        },
        {
          id: 'a3',
          kind: 'expression-equals',
          description: 'verdoppeln(6) ergibt 12',
          expression: 'verdoppeln(6)',
          expected: 12,
        },
        {
          id: 'a4',
          kind: 'expression-equals',
          description: 'name hat den Wert Ada',
          expression: 'name',
          expected: 'Ada',
        },
        {
          id: 'a5',
          kind: 'custom-script',
          description: 'verdoppeln(0) ergibt 0',
          script: 'if (verdoppeln(0) !== 0) throw new Error("Erwartet 0"); return true;',
        },
      ];

      const result = await runTypeScriptDirect(files, assertions);
      expect(result.status).toBe('success');
      expect(result.allTestsPassed).toBe(true);
      expect(result.console.map((c) => c.text)).toEqual(['Hallo Ada', '8']);
      expect(result.testResults.every((t) => t.passed)).toBe(true);
    });

    it('fängt Laufzeitfehler sauber ab und liefert deutsche Diagnostics', async () => {
      const result = await runTypeScriptConsole(
        {
          'main.ts': `
const x: number = 1;
console.log(unbekannteVariable);
`,
        },
        [
          {
            id: 'a1',
            kind: 'stdout-contains',
            description: 'Gibt etwas aus',
            expected: '1',
          },
        ],
      );

      expect(result.status).toBe('error');
      expect(result.allTestsPassed).toBe(false);
      expect(result.diagnostics.length).toBeGreaterThan(0);
      expect(result.diagnostics[0].code).toBe('ReferenceError');
      expect(result.diagnostics[0].germanExplanation).toContain('unbekannteVariable');
    });

    it('stoppt hängende Worker über den Watchdog-Timeout, ruft worker.terminate() auf und meldet Endlosschleife', async () => {
      const terminateSpy = vi.fn();
      const postMessageSpy = vi.fn();

      // Simuliert einen Worker, der durch eine Endlosschleife niemals antwortet
      const mockWorkerFactory = () =>
        ({
          onmessage: null,
          onerror: null,
          postMessage: postMessageSpy,
          terminate: terminateSpy,
        }) as unknown as Worker;

      const result = await runTypeScriptConsole(
        { 'main.ts': 'while (true) {}' },
        [
          {
            id: 't-loop',
            kind: 'stdout-contains',
            description: 'Schleife endet sauber',
            expected: 'Fertig',
          },
        ],
        {
          timeoutMs: 40,
          workerFactory: mockWorkerFactory,
        },
      );

      expect(postMessageSpy).toHaveBeenCalledTimes(1);
      expect(terminateSpy).toHaveBeenCalledTimes(1);
      expect(result.status).toBe('timeout');
      expect(result.allTestsPassed).toBe(false);
      expect(result.diagnostics[0].germanExplanation).toContain('Endlosschleife vermutet');
    });
  });

  describe('runTypeScriptWeb & runTypeScriptTests', () => {
    it('führt DOM-Code (Formular-Submit, Click, createElement) deterministisch aus und prüft custom-script + DOM', async () => {
      const files = {
        'index.html': `
<form id="todo-form">
  <input id="todo-input" type="text" />
  <button id="add-btn" type="submit">Hinzufügen</button>
</form>
<ul id="todo-list"></ul>
<p id="todo-count">0</p>
`,
        'styles.css': '.done { text-decoration: line-through; }',
        'main.ts': `
const form = document.querySelector('#todo-form') as HTMLFormElement;
const input = document.querySelector('#todo-input') as HTMLInputElement;
const list = document.querySelector('#todo-list') as HTMLUListElement;
const countEl = document.querySelector('#todo-count') as HTMLElement;

const todos: string[] = [];

function render(): void {
  list.innerHTML = '';
  for (const item of todos) {
    const li = document.createElement('li');
    li.textContent = item;
    list.appendChild(li);
  }
  countEl.textContent = String(todos.length);
}

form.addEventListener('submit', (event: Event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  todos.push(text);
  input.value = '';
  render();
});

render();
`,
      };

      const assertions: TestAssertion[] = [
        {
          id: 'dom-1',
          kind: 'dom-exists',
          description: 'Formular vorhanden',
          selector: '#todo-form',
        },
        {
          id: 'dom-2',
          kind: 'custom-script',
          description: 'Submit fügt neuen Eintrag hinzu und leert Eingabefeld',
          script: `
            const input = document.querySelector('#todo-input');
            const form = document.querySelector('#todo-form');
            input.value = 'TypeScript lernen';
            form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            const items = document.querySelectorAll('#todo-list li');
            if (items.length !== 1) throw new Error('Erwartet 1 Eintrag, gefunden: ' + items.length);
            if (items[0].textContent !== 'TypeScript lernen') throw new Error('Falscher Text');
            if (input.value !== '') throw new Error('Input wurde nicht geleert');
            if (document.querySelector('#todo-count').textContent !== '1') throw new Error('Zähler nicht aktualisiert');
            return true;
          `,
        },
      ];

      const result = await runTypeScriptWeb(files, assertions);
      expect(result.status).toBe('success');
      expect(result.allTestsPassed).toBe(true);
      expect(result.testResults.every((t) => t.passed)).toBe(true);

      // Dispatch über runTypeScriptTests erkennt Web-Modus automatisch anhand von index.html
      const dispatched = await runTypeScriptTests(files, assertions, 'web');
      expect(dispatched.allTestsPassed).toBe(true);
    });
  });
});
