import type { CodeChallenge } from '../../types/domain';

export const REACT_CHALLENGES: readonly CodeChallenge[] = [
  // =========================================================================
  // 1. ASPIRANT
  // =========================================================================
  {
    id: 'react-ch-aspirant',
    language: 'react',
    level: 'aspirant',
    difficulty: 1,
    topic: 'JSX, Listen & State-Immutability',
    title: 'Aufgabenliste ohne 0-Falle & mit stabilem State',
    description:
      'Baue eine interaktive Todo-Liste mit kontrolliertem Eingabefeld, stabilem key-Rendering, leerem Zustand ohne „0“-Falle und immutablem Toggle.',
    instructions: [
      'Verwalte das Eingabefeld (`data-testid="todo-input"`) kontrolliert per `useState("")` und die Aufgabenliste per `useState([])`.',
      'Zeige bei 0 Aufgaben `<p data-testid="empty-msg">Keine Aufgaben vorhanden</p>` an – achte darauf, dass niemals eine „0“ gerendert wird!',
      'Bei Klick auf `data-testid="add-btn"` (nur wenn getrimmter Text nicht leer ist) füge ein neues Item `{ id, text, done: false }` immutabel hinzu und leere das Input-Feld.',
      'Rendere jede Aufgabe als `<li data-testid="todo-item">` mit stabilem `key={item.id}`, einem `<button data-testid="toggle-btn">` (mit `data-done={String(item.done)}`) zum Umschalten von `done`, sowie `<p data-testid="open-count">Offen: {openCount}</p>`.',
    ],
    starterCode: `import { useState } from 'react';

interface Todo {
  id: number;
  text: string;
  done: boolean;
}

let nextId = 1;

export default function TodoStarter() {
  const [text, setText] = useState('');
  const [todos, setTodos] = useState<Todo[]>([]);

  function handleAdd() {
    // TODO: getrimmten Text prüfen, immutabel an todos anhängen, text leeren
  }

  function handleToggle(id: number) {
    // TODO: done-Flag für das passende Todo immutabel umschalten
  }

  const openCount = todos.filter((t) => !t.done).length;

  return (
    <div>
      <input
        data-testid="todo-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Neue Aufgabe..."
      />
      <button type="button" data-testid="add-btn" onClick={handleAdd}>
        Hinzufügen
      </button>
      <p data-testid="open-count">Offen: {openCount}</p>
      {/* TODO: empty-msg oder ul mit li[data-testid="todo-item"] */}
    </div>
  );
}`,
    solutionCode: `import { useState } from 'react';

interface Todo {
  id: number;
  text: string;
  done: boolean;
}

let nextId = 1;

export default function TodoStarter() {
  const [text, setText] = useState('');
  const [todos, setTodos] = useState<Todo[]>([]);

  function handleAdd() {
    const trimmed = text.trim();
    if (!trimmed) return;
    setTodos((prev) => [...prev, { id: nextId++, text: trimmed, done: false }]);
    setText('');
  }

  function handleToggle(id: number) {
    setTodos((prev) =>
      prev.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)),
    );
  }

  const openCount = todos.filter((t) => !t.done).length;

  return (
    <div>
      <input
        data-testid="todo-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Neue Aufgabe..."
      />
      <button type="button" data-testid="add-btn" onClick={handleAdd}>
        Hinzufügen
      </button>
      <p data-testid="open-count">Offen: {openCount}</p>
      {todos.length === 0 ? (
        <p data-testid="empty-msg">Keine Aufgaben vorhanden</p>
      ) : (
        <ul data-testid="todo-list">
          {todos.map((todo) => (
            <li key={todo.id} data-testid="todo-item">
              <button
                type="button"
                data-testid="toggle-btn"
                data-done={String(todo.done)}
                onClick={() => handleToggle(todo.id)}
              >
                {todo.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}`,
    hints: [
      'Nutze einen Ternary `todos.length === 0 ? <p data-testid="empty-msg">...</p> : <ul>...</ul>`, um die `&&`-`0`-Falle sicher auszuschließen.',
      'Verwende `setTodos((prev) => [...prev, newTodo])` zum Hinzufügen und `prev.map(...)` mit `{ ...todo, done: !todo.done }` zum Umschalten.',
    ],
    relatedCardIds: ['react-asp-06', 'react-asp-07', 'react-asp-08', 'react-asp-09', 'react-asp-10'],
    docUrl: 'https://react.dev/learn/updating-arrays-in-state',
    specVersion: 'React 19',
    verified: true,
    testScript: `
test('empty-state', 'Zeigt Leer-Meldung ohne 0-Falle im Text', async () => {
  const emptyMsg = root.querySelector('[data-testid="empty-msg"]');
  assertTrue(emptyMsg !== null, 'Element data-testid="empty-msg" fehlt bei leerer Liste');
  assertEqual(root.querySelector('[data-testid="open-count"]')?.textContent?.trim(), 'Offen: 0');
  const withoutCounter = (root.textContent ?? '').replace('Offen: 0', '');
  assertTrue(!withoutCounter.includes('0'), 'Es darf keine versehentliche 0 (&&-Falle) gerendert werden');
});

test('add-todo', 'Fügt neue Aufgabe immutabel hinzu und leert Input', async () => {
  const input = root.querySelector('[data-testid="todo-input"]');
  const addBtn = root.querySelector('[data-testid="add-btn"]');
  assertTrue(input !== null && addBtn !== null, 'Input oder Add-Button fehlt');

  fireEvent.input(input, 'React lernen');
  await waitFrame();
  fireEvent.click(addBtn);
  await waitFrame();

  const items = root.querySelectorAll('[data-testid="todo-item"]');
  assertEqual(items.length, 1, 'Es muss genau 1 Todo-Element gerendert werden');
  assertTrue(items[0].textContent.includes('React lernen'), 'Text der Aufgabe fehlt');
  assertEqual(input.value, '', 'Input muss nach Hinzufügen geleert werden');
  assertEqual(root.querySelector('[data-testid="open-count"]')?.textContent?.trim(), 'Offen: 1');
});

test('ignore-blank', 'Ignoriert leere oder nur aus Leerzeichen bestehende Eingaben', async () => {
  const input = root.querySelector('[data-testid="todo-input"]');
  const addBtn = root.querySelector('[data-testid="add-btn"]');
  fireEvent.input(input, '   ');
  await waitFrame();
  fireEvent.click(addBtn);
  await waitFrame();
  assertEqual(root.querySelectorAll('[data-testid="todo-item"]').length, 1);
});

test('toggle-done', 'Schaltet erledigt-Status immutabel um und aktualisiert Offen-Zähler', async () => {
  const toggleBtn = root.querySelector('[data-testid="toggle-btn"]');
  assertTrue(toggleBtn !== null, 'Button data-testid="toggle-btn" fehlt');
  assertEqual(toggleBtn.getAttribute('data-done'), 'false');

  fireEvent.click(toggleBtn);
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="toggle-btn"]')?.getAttribute('data-done'), 'true');
  assertEqual(root.querySelector('[data-testid="open-count"]')?.textContent?.trim(), 'Offen: 0');
});
`,
  },

  // =========================================================================
  // 2. APPRENTICE
  // =========================================================================
  {
    id: 'react-ch-apprentice',
    language: 'react',
    level: 'apprentice',
    difficulty: 1,
    topic: 'Funktionale Updates, Lifting State Up & key-Reset',
    title: 'Match-Tracker mit Lifting State Up & key-Reset',
    description:
      'Kombiniere Lifting State Up mit funktionalen State-Updates und dem key-Reset-Pattern, um einen Rundenzähler sauber zurückzusetzen, während der Gesamtstand erhalten bleibt.',
    instructions: [
      'Implementiere `RoundCounter` mit lokalem `count`-State (`useState(0)`), Anzeige `<p data-testid="round-score">Runde: {count}</p>` und Button `data-testid="inc-btn"`, der per funktionalem Update (`prev => prev + 1`) hochzählt und `onPoint()` aufruft.',
      'Implementiere zusätzlich Button `data-testid="burst-btn"` („+2 Punkte“), der `setCount((p) => p + 1)` zweimal hintereinander aufruft und `onPoint(2)` meldet (testet funktionale Updater-Queue!).',
      'Implementiere `MatchTracker` (Default-Export) mit `round` (`useState(1)`) und `totalPoints` (`useState(0)`).',
      'Zeige `<p data-testid="round-label">Runde #{round}</p>`, `<p data-testid="total-score">Gesamt: {totalPoints}</p>` sowie Button `data-testid="next-round-btn"` („Nächste Runde“).',
      'Übergib `key={round}` an `<RoundCounter key={round} ... />`, damit sich der lokale Rundenzähler beim Rundenwechsel automatisch auf `0` zurücksetzt.',
    ],
    starterCode: `import { useState } from 'react';

function RoundCounter({ onPoint }: { onPoint: (delta: number) => void }) {
  const [count, setCount] = useState(0);

  function addOne() {
    // TODO: funktionales Update + onPoint(1)
  }

  function addTwo() {
    // TODO: zweimal funktionales Update hintereinander + onPoint(2)
  }

  return (
    <div>
      <p data-testid="round-score">Runde: {count}</p>
      <button type="button" data-testid="inc-btn" onClick={addOne}>+1 Punkt</button>
      <button type="button" data-testid="burst-btn" onClick={addTwo}>+2 Punkte</button>
    </div>
  );
}

export default function MatchTracker() {
  const [round, setRound] = useState(1);
  const [totalPoints, setTotalPoints] = useState(0);

  return (
    <div>
      <p data-testid="round-label">Runde #{round}</p>
      <p data-testid="total-score">Gesamt: {totalPoints}</p>
      {/* TODO: RoundCounter mit key={round} einbinden */}
      <button
        type="button"
        data-testid="next-round-btn"
        onClick={() => setRound((r) => r + 1)}
      >
        Nächste Runde
      </button>
    </div>
  );
}`,
    solutionCode: `import { useState } from 'react';

function RoundCounter({ onPoint }: { onPoint: (delta: number) => void }) {
  const [count, setCount] = useState(0);

  function addOne() {
    setCount((prev) => prev + 1);
    onPoint(1);
  }

  function addTwo() {
    setCount((prev) => prev + 1);
    setCount((prev) => prev + 1);
    onPoint(2);
  }

  return (
    <div>
      <p data-testid="round-score">Runde: {count}</p>
      <button type="button" data-testid="inc-btn" onClick={addOne}>+1 Punkt</button>
      <button type="button" data-testid="burst-btn" onClick={addTwo}>+2 Punkte</button>
    </div>
  );
}

export default function MatchTracker() {
  const [round, setRound] = useState(1);
  const [totalPoints, setTotalPoints] = useState(0);

  function handlePoint(delta: number) {
    setTotalPoints((prev) => prev + delta);
  }

  return (
    <div>
      <p data-testid="round-label">Runde #{round}</p>
      <p data-testid="total-score">Gesamt: {totalPoints}</p>
      <RoundCounter key={round} onPoint={handlePoint} />
      <button
        type="button"
        data-testid="next-round-btn"
        onClick={() => setRound((r) => r + 1)}
      >
        Nächste Runde
      </button>
    </div>
  );
}`,
    hints: [
      'Bei `addTwo` führt zweimaliges `setCount(count + 1)` nur zu +1 – nur `setCount((prev) => prev + 1)` zählt zweimal hoch!',
      'Durch `<RoundCounter key={round} onPoint={handlePoint} />` zerstört React beim Wechsel von `round` die alte Instanz und setzt `count` automatisch wieder auf `0`.',
    ],
    relatedCardIds: ['react-app-01', 'react-app-02', 'react-app-08', 'react-app-10'],
    docUrl: 'https://react.dev/learn/preserving-and-resetting-state#resetting-state-with-a-key',
    specVersion: 'React 19',
    verified: true,
    testScript: `
test('initial-state', 'Startet in Runde #1 mit 0 Punkten', async () => {
  assertEqual(root.querySelector('[data-testid="round-label"]')?.textContent?.trim(), 'Runde #1');
  assertEqual(root.querySelector('[data-testid="total-score"]')?.textContent?.trim(), 'Gesamt: 0');
  assertEqual(root.querySelector('[data-testid="round-score"]')?.textContent?.trim(), 'Runde: 0');
});

test('functional-updates', '+1 und +2 nutzen funktionale State-Updates und Lifting State Up', async () => {
  fireEvent.click(root.querySelector('[data-testid="inc-btn"]'));
  await waitFrame();
  fireEvent.click(root.querySelector('[data-testid="burst-btn"]'));
  await waitFrame();

  assertEqual(root.querySelector('[data-testid="round-score"]')?.textContent?.trim(), 'Runde: 3');
  assertEqual(root.querySelector('[data-testid="total-score"]')?.textContent?.trim(), 'Gesamt: 3');
});

test('key-reset-pattern', 'Rundenwechsel setzt RoundCounter via key zurück, Gesamtstand bleibt', async () => {
  fireEvent.click(root.querySelector('[data-testid="next-round-btn"]'));
  await waitFrame();

  assertEqual(root.querySelector('[data-testid="round-label"]')?.textContent?.trim(), 'Runde #2');
  assertEqual(root.querySelector('[data-testid="round-score"]')?.textContent?.trim(), 'Runde: 0');
  assertEqual(root.querySelector('[data-testid="total-score"]')?.textContent?.trim(), 'Gesamt: 3');

  fireEvent.click(root.querySelector('[data-testid="inc-btn"]'));
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="round-score"]')?.textContent?.trim(), 'Runde: 1');
  assertEqual(root.querySelector('[data-testid="total-score"]')?.textContent?.trim(), 'Gesamt: 4');
});
`,
  },

  // =========================================================================
  // 3. ADEPT
  // =========================================================================
  {
    id: 'react-ch-adept',
    language: 'react',
    level: 'adept',
    difficulty: 2,
    topic: 'useReducer, Context & useMemo',
    title: 'Warenkorb mit useReducer, Context & useMemo',
    description:
      'Kapsle eine Warenkorb-Logik in einem Reducer, teile Zustand + Dispatch über Context an Kindkomponenten und berechne Gesamtsumme sowie Stückzahl mit useMemo.',
    instructions: [
      'Implementiere `cartReducer(state, action)` mit den Actions `{ type: "ADD", item: { id, name, price } }`, `{ type: "DEC", id }` (reduziert `qty` um 1 oder entfernt bei `qty === 1`) und `{ type: "CLEAR" }`.',
      'Erstelle einen Context mit `createContext` und stelle in `CartProvider` `{ items, totalPrice, totalCount, dispatch }` bereit (`totalPrice` und `totalCount` mit `useMemo` berechnen).',
      'Lies den Context in `CartSummary` per `useContext` aus und rendere `<span data-testid="item-count">{totalCount}</span>`, `<span data-testid="total-price">{totalPrice} €</span>` sowie `<button data-testid="clear-btn">Leeren</button>`.',
      'In `CartApp` (Default-Export) bindest du `<CartProvider>` um Produkt-Buttons (`data-testid="add-book"` = 29 €, `data-testid="add-mug"` = 12 €, `data-testid="dec-book"`) und `<CartSummary />`.',
    ],
    starterCode: `import { createContext, useContext, useMemo, useReducer } from 'react';

interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

type CartAction =
  | { type: 'ADD'; item: { id: string; name: string; price: number } }
  | { type: 'DEC'; id: string }
  | { type: 'CLEAR' };

function cartReducer(state: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case 'ADD':
      // TODO: vorhandenes Item erhöhen oder neu mit qty: 1 anfügen
      return state;
    case 'DEC':
      // TODO: qty reduzieren oder bei 1 entfernen
      return state;
    case 'CLEAR':
      return [];
  }
}

const CartContext = createContext<{
  items: CartItem[];
  totalPrice: number;
  totalCount: number;
  dispatch: (action: CartAction) => void;
} | null>(null);

function CartSummary() {
  const ctx = useContext(CartContext);
  if (!ctx) return null;

  return (
    <div>
      <span data-testid="item-count">{ctx.totalCount}</span>
      <span data-testid="total-price">{ctx.totalPrice} €</span>
      <button type="button" data-testid="clear-btn" onClick={() => ctx.dispatch({ type: 'CLEAR' })}>
        Leeren
      </button>
    </div>
  );
}

export default function CartApp() {
  const [items, dispatch] = useReducer(cartReducer, []);
  const totalPrice = useMemo(() => items.reduce((s, i) => s + i.price * i.qty, 0), [items]);
  const totalCount = useMemo(() => items.reduce((s, i) => s + i.qty, 0), [items]);

  return (
    <CartContext.Provider value={{ items, totalPrice, totalCount, dispatch }}>
      <button
        type="button"
        data-testid="add-book"
        onClick={() => dispatch({ type: 'ADD', item: { id: 'book', name: 'React Buch', price: 29 } })}
      >
        + Buch (29 €)
      </button>
      <button
        type="button"
        data-testid="add-mug"
        onClick={() => dispatch({ type: 'ADD', item: { id: 'mug', name: 'Code Tasse', price: 12 } })}
      >
        + Tasse (12 €)
      </button>
      <button
        type="button"
        data-testid="dec-book"
        onClick={() => dispatch({ type: 'DEC', id: 'book' })}
      >
        - Buch
      </button>
      <CartSummary />
    </CartContext.Provider>
  );
}`,
    solutionCode: `import { createContext, useContext, useMemo, useReducer } from 'react';

interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

type CartAction =
  | { type: 'ADD'; item: { id: string; name: string; price: number } }
  | { type: 'DEC'; id: string }
  | { type: 'CLEAR' };

function cartReducer(state: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case 'ADD': {
      const exists = state.some((item) => item.id === action.item.id);
      if (exists) {
        return state.map((item) =>
          item.id === action.item.id ? { ...item, qty: item.qty + 1 } : item,
        );
      }
      return [...state, { ...action.item, qty: 1 }];
    }
    case 'DEC':
      return state
        .map((item) => (item.id === action.id ? { ...item, qty: item.qty - 1 } : item))
        .filter((item) => item.qty > 0);
    case 'CLEAR':
      return [];
  }
}

const CartContext = createContext<{
  items: CartItem[];
  totalPrice: number;
  totalCount: number;
  dispatch: (action: CartAction) => void;
} | null>(null);

function CartSummary() {
  const ctx = useContext(CartContext);
  if (!ctx) return null;

  return (
    <div>
      <span data-testid="item-count">{ctx.totalCount}</span>
      <span data-testid="total-price">{ctx.totalPrice} €</span>
      <button type="button" data-testid="clear-btn" onClick={() => ctx.dispatch({ type: 'CLEAR' })}>
        Leeren
      </button>
    </div>
  );
}

export default function CartApp() {
  const [items, dispatch] = useReducer(cartReducer, []);
  const totalPrice = useMemo(() => items.reduce((s, i) => s + i.price * i.qty, 0), [items]);
  const totalCount = useMemo(() => items.reduce((s, i) => s + i.qty, 0), [items]);

  return (
    <CartContext.Provider value={{ items, totalPrice, totalCount, dispatch }}>
      <button
        type="button"
        data-testid="add-book"
        onClick={() => dispatch({ type: 'ADD', item: { id: 'book', name: 'React Buch', price: 29 } })}
      >
        + Buch (29 €)
      </button>
      <button
        type="button"
        data-testid="add-mug"
        onClick={() => dispatch({ type: 'ADD', item: { id: 'mug', name: 'Code Tasse', price: 12 } })}
      >
        + Tasse (12 €)
      </button>
      <button
        type="button"
        data-testid="dec-book"
        onClick={() => dispatch({ type: 'DEC', id: 'book' })}
      >
        - Buch
      </button>
      <CartSummary />
    </CartContext.Provider>
  );
}`,
    hints: [
      'Prüfe bei `ADD` zuerst mit `state.some(...)`, ob die `id` schon im Warenkorb liegt, und aktualisiere per `.map()` immutabel `qty: item.qty + 1`.',
      'Bei `DEC` kannst du erst per `.map()` um 1 reduzieren und anschließend `.filter((i) => i.qty > 0)` anhängen.',
    ],
    relatedCardIds: ['react-adp-01', 'react-adp-02', 'react-adp-04'],
    docUrl: 'https://react.dev/learn/scaling-up-with-reducer-and-context',
    specVersion: 'React 19',
    verified: true,
    testScript: `
test('empty-cart', 'Warenkorb startet mit 0 Artikeln und 0 €', async () => {
  assertEqual(root.querySelector('[data-testid="item-count"]')?.textContent?.trim(), '0');
  assertEqual(root.querySelector('[data-testid="total-price"]')?.textContent?.trim(), '0 €');
});

test('add-and-increment', 'ADD legt Items an und erhöht qty vorhandener Produkte', async () => {
  fireEvent.click(root.querySelector('[data-testid="add-book"]'));
  await waitFrame();
  fireEvent.click(root.querySelector('[data-testid="add-book"]'));
  await waitFrame();
  fireEvent.click(root.querySelector('[data-testid="add-mug"]'));
  await waitFrame();

  assertEqual(root.querySelector('[data-testid="item-count"]')?.textContent?.trim(), '3');
  assertEqual(root.querySelector('[data-testid="total-price"]')?.textContent?.trim(), '70 €');
});

test('dec-and-clear', 'DEC reduziert Stückzahl und CLEAR leert den Warenkorb', async () => {
  fireEvent.click(root.querySelector('[data-testid="dec-book"]'));
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="item-count"]')?.textContent?.trim(), '2');
  assertEqual(root.querySelector('[data-testid="total-price"]')?.textContent?.trim(), '41 €');

  fireEvent.click(root.querySelector('[data-testid="clear-btn"]'));
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="item-count"]')?.textContent?.trim(), '0');
  assertEqual(root.querySelector('[data-testid="total-price"]')?.textContent?.trim(), '0 €');
});
`,
  },

  // =========================================================================
  // 4. SPECIALIST
  // =========================================================================
  {
    id: 'react-ch-specialist',
    language: 'react',
    level: 'specialist',
    difficulty: 2,
    topic: 'Compound Components, useTransition & useId',
    title: 'Compound Tabs mit useTransition-Filter & ARIA',
    description:
      'Baue eine wiederverwendbare Compound-Component `Tabs` mit internem Context, ARIA-Attributen via `useId` und einer mit `useTransition` entkoppelten Live-Filterung.',
    instructions: [
      'Implementiere `Tabs` als Compound Component (`Tabs.List`, `Tabs.Tab`, `Tabs.Panel`) mit eigenem Context (`activeId`, `setActiveId`, `baseId` via `useId()`).',
      '`Tabs.Tab` (`id`, `children`) rendert `<button role="tab" aria-selected={activeId === id} aria-controls={`${baseId}-panel-${id}`} data-testid={`tab-${id}`}>`.',
      '`Tabs.Panel` (`id`, `children`) rendert nur wenn `activeId === id` ein `<div role="tabpanel" id={`${baseId}-panel-${id}`} data-testid="active-panel">`.',
      'Implementiere in `CatalogExplorer` (Default-Export) ein Suchfeld `data-testid="filter-input"`, das `query` sofort setzt und `filterTerm` innerhalb von `startTransition(() => setFilterTerm(val))` aktualisiert.',
      'Rendere die gefilterten Einträge im jeweiligen Panel und zeige `<p data-testid="result-count">Treffer: {filtered.length}</p>`.',
    ],
    starterCode: `import { createContext, useContext, useId, useState, useTransition, type ReactNode } from 'react';

const TabsContext = createContext<{
  activeId: string;
  setActiveId: (id: string) => void;
  baseId: string;
} | null>(null);

function Tabs({ defaultTab, children }: { defaultTab: string; children: ReactNode }) {
  const [activeId, setActiveId] = useState(defaultTab);
  const baseId = useId();
  return (
    <TabsContext.Provider value={{ activeId, setActiveId, baseId }}>
      <div>{children}</div>
    </TabsContext.Provider>
  );
}

Tabs.List = function TabsList({ children }: { children: ReactNode }) {
  return <div role="tablist">{children}</div>;
};

Tabs.Tab = function Tab({ id, children }: { id: string; children: ReactNode }) {
  // TODO: TabsContext auslesen und role="tab" Button mit aria-selected + aria-controls rendern
  return <button type="button" data-testid={\`tab-\${id}\`}>{children}</button>;
};

Tabs.Panel = function Panel({ id, children }: { id: string; children: ReactNode }) {
  // TODO: nur aktives Panel mit role="tabpanel" und data-testid="active-panel" rendern
  return null;
};

const CATALOG = [
  { id: 'hooks', title: 'React Hooks', fav: true },
  { id: 'fiber', title: 'Fiber Architektur', fav: true },
  { id: 'portal', title: 'Create Portal', fav: false },
  { id: 'memo', title: 'React Memo', fav: false },
];

export default function CatalogExplorer() {
  const [query, setQuery] = useState('');
  const [filterTerm, setFilterTerm] = useState('');
  const [isPending, startTransition] = useTransition();

  function handleSearch(next: string) {
    setQuery(next);
    // TODO: setFilterTerm(next) in startTransition ausführen
  }

  const matches = CATALOG.filter((entry) =>
    entry.title.toLowerCase().includes(filterTerm.trim().toLowerCase()),
  );
  const favMatches = matches.filter((entry) => entry.fav);

  return (
    <div>
      <input
        data-testid="filter-input"
        value={query}
        onChange={(e) => handleSearch(e.target.value)}
        placeholder="Thema filtern..."
      />
      {isPending && <span data-testid="pending-indicator">Filtert…</span>}
      <Tabs defaultTab="all">
        <Tabs.List>
          <Tabs.Tab id="all">Alle</Tabs.Tab>
          <Tabs.Tab id="fav">Favoriten</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel id="all">
          <p data-testid="result-count">Treffer: {matches.length}</p>
        </Tabs.Panel>
        <Tabs.Panel id="fav">
          <p data-testid="result-count">Treffer: {favMatches.length}</p>
        </Tabs.Panel>
      </Tabs>
    </div>
  );
}`,
    solutionCode: `import { createContext, useContext, useId, useState, useTransition, type ReactNode } from 'react';

const TabsContext = createContext<{
  activeId: string;
  setActiveId: (id: string) => void;
  baseId: string;
} | null>(null);

function useTabsContext() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error('Tabs-Unterkomponente muss innerhalb von <Tabs> gerendert werden.');
  return ctx;
}

function Tabs({ defaultTab, children }: { defaultTab: string; children: ReactNode }) {
  const [activeId, setActiveId] = useState(defaultTab);
  const baseId = useId();
  return (
    <TabsContext.Provider value={{ activeId, setActiveId, baseId }}>
      <div>{children}</div>
    </TabsContext.Provider>
  );
}

Tabs.List = function TabsList({ children }: { children: ReactNode }) {
  return <div role="tablist">{children}</div>;
};

Tabs.Tab = function Tab({ id, children }: { id: string; children: ReactNode }) {
  const { activeId, setActiveId, baseId } = useTabsContext();
  const isSelected = activeId === id;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isSelected}
      aria-controls={\`\${baseId}-panel-\${id}\`}
      data-testid={\`tab-\${id}\`}
      onClick={() => setActiveId(id)}
    >
      {children}
    </button>
  );
};

Tabs.Panel = function Panel({ id, children }: { id: string; children: ReactNode }) {
  const { activeId, baseId } = useTabsContext();
  if (activeId !== id) return null;
  return (
    <div role="tabpanel" id={\`\${baseId}-panel-\${id}\`} data-testid="active-panel">
      {children}
    </div>
  );
};

const CATALOG = [
  { id: 'hooks', title: 'React Hooks', fav: true },
  { id: 'fiber', title: 'Fiber Architektur', fav: true },
  { id: 'portal', title: 'Create Portal', fav: false },
  { id: 'memo', title: 'React Memo', fav: false },
];

export default function CatalogExplorer() {
  const [query, setQuery] = useState('');
  const [filterTerm, setFilterTerm] = useState('');
  const [isPending, startTransition] = useTransition();

  function handleSearch(next: string) {
    setQuery(next);
    startTransition(() => {
      setFilterTerm(next);
    });
  }

  const matches = CATALOG.filter((entry) =>
    entry.title.toLowerCase().includes(filterTerm.trim().toLowerCase()),
  );
  const favMatches = matches.filter((entry) => entry.fav);

  return (
    <div>
      <input
        data-testid="filter-input"
        value={query}
        onChange={(e) => handleSearch(e.target.value)}
        placeholder="Thema filtern..."
      />
      {isPending && <span data-testid="pending-indicator">Filtert…</span>}
      <Tabs defaultTab="all">
        <Tabs.List>
          <Tabs.Tab id="all">Alle</Tabs.Tab>
          <Tabs.Tab id="fav">Favoriten</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel id="all">
          <p data-testid="result-count">Treffer: {matches.length}</p>
        </Tabs.Panel>
        <Tabs.Panel id="fav">
          <p data-testid="result-count">Treffer: {favMatches.length}</p>
        </Tabs.Panel>
      </Tabs>
    </div>
  );
}`,
    hints: [
      'Achte darauf, dass `Tabs.Tab` `aria-controls` auf exakt dieselbe ID zeigt wie `Tabs.Panel` (`${baseId}-panel-${id}`).',
      'Aktualisiere `query` synchron fürs Eingabefeld und nur `setFilterTerm(next)` innerhalb von `startTransition(() => ...)`.',
    ],
    relatedCardIds: ['react-spc-03', 'react-spc-05', 'react-spc-08', 'react-adp-06'],
    docUrl: 'https://react.dev/reference/react/useTransition',
    specVersion: 'React 19',
    verified: true,
    testScript: `
test('compound-aria', 'Compound Tabs setzen role="tab", aria-selected und aria-controls korrekt', async () => {
  const tabAll = root.querySelector('[data-testid="tab-all"]');
  const tabFav = root.querySelector('[data-testid="tab-fav"]');
  const panel = root.querySelector('[data-testid="active-panel"]');
  assertTrue(tabAll !== null && tabFav !== null && panel !== null, 'Tabs oder aktives Panel fehlen');
  assertEqual(tabAll.getAttribute('aria-selected'), 'true');
  assertEqual(tabFav.getAttribute('aria-selected'), 'false');
  assertEqual(tabAll.getAttribute('aria-controls'), panel.getAttribute('id'));
  assertEqual(root.querySelector('[data-testid="result-count"]')?.textContent?.trim(), 'Treffer: 4');
});

test('tab-switch', 'Wechsel auf Favoriten-Tab aktualisiert aria-selected und Panel-Inhalt', async () => {
  fireEvent.click(root.querySelector('[data-testid="tab-fav"]'));
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="tab-fav"]')?.getAttribute('aria-selected'), 'true');
  assertEqual(root.querySelector('[data-testid="tab-all"]')?.getAttribute('aria-selected'), 'false');
  assertEqual(root.querySelector('[data-testid="result-count"]')?.textContent?.trim(), 'Treffer: 2');
});

test('transition-filter', 'Filterung via useTransition aktualisiert Trefferzahl im aktiven Tab', async () => {
  const input = root.querySelector('[data-testid="filter-input"]');
  fireEvent.input(input, 'react');
  await waitFrame();
  await waitFrame();
  assertEqual(input.value, 'react');
  assertEqual(root.querySelector('[data-testid="result-count"]')?.textContent?.trim(), 'Treffer: 1');

  fireEvent.click(root.querySelector('[data-testid="tab-all"]'));
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="result-count"]')?.textContent?.trim(), 'Treffer: 2');
});
`,
  },

  // =========================================================================
  // 5. MASTER
  // =========================================================================
  {
    id: 'react-ch-master',
    language: 'react',
    level: 'master',
    difficulty: 3,
    topic: 'React 19 useOptimistic & Transitions',
    title: 'Optimistische Like-Liste mit Rollback (useOptimistic)',
    description:
      'Implementiere mit React 19 `useOptimistic` und einer asynchronen Transition eine Like-Liste, die sofort optimistisch hochzählt und bei fehlgeschlagener Speicherung automatisch zurückrollt.',
    instructions: [
      'Verwalte den autoritativen Beitrags-State `posts` (`[{ id: "p1", title: "React 19 Actions", likes: 4 }, { id: "p2", title: "Compiler Deep Dive", likes: 7 }]`).',
      'Leite mit `useOptimistic(posts, (current, targetId) => ...)` `optimisticPosts` ab.',
      'Halte ein Fehler-Simulations-Flag `simulateError` (`useState(false)`), umschaltbar über Button `data-testid="toggle-error"`.',
      'Bei Klick auf `data-testid="like-p1"` oder `like-p2`: starte `startTransition(async () => { ... })`, rufe sofort `addOptimistic(id)` auf, warte 40ms (`await new Promise(r => setTimeout(r, 40))`) und aktualisiere `posts` nur, wenn `simulateError` false ist; bei `simulateError === true` setze `<p data-testid="error-msg">Speichern fehlgeschlagen</p>`.',
      'Zeige für jeden Beitrag die Like-Anzahl in `<span data-testid={`likes-${post.id}`}>{post.likes}</span>`.',
    ],
    starterCode: `import { useOptimistic, useState, useTransition } from 'react';

interface Post {
  id: string;
  title: string;
  likes: number;
}

const INITIAL_POSTS: Post[] = [
  { id: 'p1', title: 'React 19 Actions', likes: 4 },
  { id: 'p2', title: 'Compiler Deep Dive', likes: 7 },
];

export default function OptimisticLikes() {
  const [posts, setPosts] = useState<Post[]>(INITIAL_POSTS);
  const [simulateError, setSimulateError] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // TODO: useOptimistic einrichten
  const optimisticPosts = posts;

  function handleLike(id: string) {
    setErrorMsg(null);
    // TODO: startTransition(async () => { addOptimistic(id); await 40ms; if (simulateError) ... else setPosts(...) })
  }

  return (
    <div>
      <button
        type="button"
        data-testid="toggle-error"
        onClick={() => setSimulateError((v) => !v)}
      >
        Fehler-Modus: {simulateError ? 'AN' : 'AUS'}
      </button>
      {errorMsg && <p data-testid="error-msg">{errorMsg}</p>}
      <ul>
        {optimisticPosts.map((post) => (
          <li key={post.id}>
            <span>{post.title}</span>
            <span data-testid={\`likes-\${post.id}\`}>{post.likes}</span>
            <button type="button" data-testid={\`like-\${post.id}\`} onClick={() => handleLike(post.id)}>
              Like
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}`,
    solutionCode: `import { useOptimistic, useState, useTransition } from 'react';

interface Post {
  id: string;
  title: string;
  likes: number;
}

const INITIAL_POSTS: Post[] = [
  { id: 'p1', title: 'React 19 Actions', likes: 4 },
  { id: 'p2', title: 'Compiler Deep Dive', likes: 7 },
];

export default function OptimisticLikes() {
  const [posts, setPosts] = useState<Post[]>(INITIAL_POSTS);
  const [simulateError, setSimulateError] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const [optimisticPosts, addOptimistic] = useOptimistic(
    posts,
    (current: Post[], targetId: string) =>
      current.map((post) => (post.id === targetId ? { ...post, likes: post.likes + 1 } : post)),
  );

  function handleLike(id: string) {
    setErrorMsg(null);
    const shouldFail = simulateError;
    startTransition(async () => {
      addOptimistic(id);
      await new Promise((resolve) => setTimeout(resolve, 40));
      if (shouldFail) {
        setErrorMsg('Speichern fehlgeschlagen');
        return;
      }
      setPosts((prev) =>
        prev.map((post) => (post.id === id ? { ...post, likes: post.likes + 1 } : post)),
      );
    });
  }

  return (
    <div>
      <button
        type="button"
        data-testid="toggle-error"
        onClick={() => setSimulateError((v) => !v)}
      >
        Fehler-Modus: {simulateError ? 'AN' : 'AUS'}
      </button>
      {errorMsg && <p data-testid="error-msg">{errorMsg}</p>}
      <ul>
        {optimisticPosts.map((post) => (
          <li key={post.id}>
            <span>{post.title}</span>
            <span data-testid={\`likes-\${post.id}\`}>{post.likes}</span>
            <button type="button" data-testid={\`like-\${post.id}\`} onClick={() => handleLike(post.id)}>
              Like
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}`,
    hints: [
      'Rufe `addOptimistic(id)` direkt am Anfang der async Callback-Funktion innerhalb von `startTransition(...)` auf.',
      'Sobald die async Transition ohne `setPosts(...)` endet, setzt React `optimisticPosts` automatisch auf `posts` zurück.',
    ],
    relatedCardIds: ['react-mst-01', 'react-mst-02', 'react-mst-07'],
    docUrl: 'https://react.dev/reference/react/useOptimistic',
    specVersion: 'React 19',
    verified: true,
    testScript: `
test('optimistic-success', 'Zählt sofort optimistisch hoch und übernimmt nach Abschluss', async () => {
  assertEqual(root.querySelector('[data-testid="likes-p1"]')?.textContent?.trim(), '4');
  fireEvent.click(root.querySelector('[data-testid="like-p1"]'));
  await waitFrame();
  // Sofortiges optimistisches Feedback noch vor den 40ms
  assertEqual(root.querySelector('[data-testid="likes-p1"]')?.textContent?.trim(), '5');

  await new Promise((r) => setTimeout(r, 70));
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="likes-p1"]')?.textContent?.trim(), '5');
  assertEqual(root.querySelector('[data-testid="error-msg"]'), null);
});

test('optimistic-rollback', 'Zeigt bei Fehler kurz optimistisch +1 und rollt danach automatisch zurück', async () => {
  fireEvent.click(root.querySelector('[data-testid="toggle-error"]'));
  await waitFrame();

  fireEvent.click(root.querySelector('[data-testid="like-p2"]'));
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="likes-p2"]')?.textContent?.trim(), '8');

  await new Promise((r) => setTimeout(r, 70));
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="likes-p2"]')?.textContent?.trim(), '7');
  assertEqual(root.querySelector('[data-testid="error-msg"]')?.textContent?.trim(), 'Speichern fehlgeschlagen');
});
`,
  },

  // =========================================================================
  // 6. GRANDMASTER
  // =========================================================================
  {
    id: 'react-ch-grandmaster',
    language: 'react',
    level: 'grandmaster',
    difficulty: 3,
    topic: 'useSyncExternalStore & Concurrent Konsistenz',
    title: 'Tearing-freier externer Store mit useSyncExternalStore',
    description:
      'Entwickle einen externen Store außerhalb von React und binde zwei unabhängige Consumer-Komponenten mit `useSyncExternalStore` tearing-frei inklusive sauberem Listener-Cleanup an.',
    instructions: [
      'Implementiere `createExternalStore(initialValue)` außerhalb von React mit einem `Set<() => void>` für Listener, `getSnapshot()`, `subscribe(listener)` (gibt Unsubscribe-Funktion zurück!), `increment()`, `reset()` und `getListenerCount()`.',
      'Schreibe zwei getrennte Komponenten `HeaderBadge` (`data-testid="header-count"`) und `ControlPanel` (`data-testid="panel-count"`), die beide per `useSyncExternalStore(store.subscribe, store.getSnapshot)` lesen.',
      'In `ControlPanel` löst Button `data-testid="ext-inc"` `store.increment()` und `data-testid="ext-reset"` `store.reset()` aus.',
      'In `ExternalStoreDemo` (Default-Export) zeigt `<span data-testid="listener-count">{listeners}</span>` nach Klick auf `data-testid="refresh-meta"` (oder beim Toggle) die aktuelle Listener-Anzahl von `store.getListenerCount()`, und Button `data-testid="toggle-panel"` blendet `ControlPanel` ein/aus, um Unsubscribe beim Unmount zu prüfen.',
    ],
    starterCode: `import { useState, useSyncExternalStore } from 'react';

function createExternalStore(initialValue = 0) {
  let value = initialValue;
  const listeners = new Set<() => void>();

  return {
    getSnapshot() {
      return value;
    },
    subscribe(listener: () => void) {
      // TODO: listener registrieren & Unsubscribe-Funktion zurückgeben
      return () => {};
    },
    increment() {
      // TODO: value erhöhen und alle Listener benachrichtigen
    },
    reset() {
      // TODO: auf initialValue zurücksetzen und Listener benachrichtigen
    },
    getListenerCount() {
      return listeners.size;
    },
  };
}

const counterStore = createExternalStore(0);

function HeaderBadge() {
  const count = useSyncExternalStore(counterStore.subscribe, counterStore.getSnapshot);
  return <span data-testid="header-count">{count}</span>;
}

function ControlPanel() {
  const count = useSyncExternalStore(counterStore.subscribe, counterStore.getSnapshot);
  return (
    <div>
      <span data-testid="panel-count">{count}</span>
      <button type="button" data-testid="ext-inc" onClick={() => counterStore.increment()}>
        +1 Extern
      </button>
      <button type="button" data-testid="ext-reset" onClick={() => counterStore.reset()}>
        Reset
      </button>
    </div>
  );
}

export default function ExternalStoreDemo() {
  const [showPanel, setShowPanel] = useState(true);
  const [reportedListeners, setReportedListeners] = useState(0);

  return (
    <div>
      <HeaderBadge />
      {showPanel && <ControlPanel />}
      <button
        type="button"
        data-testid="toggle-panel"
        onClick={() => setShowPanel((s) => !s)}
      >
        Panel umschalten
      </button>
      <button
        type="button"
        data-testid="read-listeners"
        onClick={() => setReportedListeners(counterStore.getListenerCount())}
      >
        Listener prüfen
      </button>
      <span data-testid="listener-count">{reportedListeners}</span>
    </div>
  );
}`,
    solutionCode: `import { useState, useSyncExternalStore } from 'react';

function createExternalStore(initialValue = 0) {
  let value = initialValue;
  const listeners = new Set<() => void>();

  function emit() {
    for (const listener of listeners) {
      listener();
    }
  }

  return {
    getSnapshot() {
      return value;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    increment() {
      value += 1;
      emit();
    },
    reset() {
      value = initialValue;
      emit();
    },
    getListenerCount() {
      return listeners.size;
    },
  };
}

const counterStore = createExternalStore(0);

function HeaderBadge() {
  const count = useSyncExternalStore(counterStore.subscribe, counterStore.getSnapshot);
  return <span data-testid="header-count">{count}</span>;
}

function ControlPanel() {
  const count = useSyncExternalStore(counterStore.subscribe, counterStore.getSnapshot);
  return (
    <div>
      <span data-testid="panel-count">{count}</span>
      <button type="button" data-testid="ext-inc" onClick={() => counterStore.increment()}>
        +1 Extern
      </button>
      <button type="button" data-testid="ext-reset" onClick={() => counterStore.reset()}>
        Reset
      </button>
    </div>
  );
}

export default function ExternalStoreDemo() {
  const [showPanel, setShowPanel] = useState(true);
  const [reportedListeners, setReportedListeners] = useState(0);

  return (
    <div>
      <HeaderBadge />
      {showPanel && <ControlPanel />}
      <button
        type="button"
        data-testid="toggle-panel"
        onClick={() => setShowPanel((s) => !s)}
      >
        Panel umschalten
      </button>
      <button
        type="button"
        data-testid="read-listeners"
        onClick={() => setReportedListeners(counterStore.getListenerCount())}
      >
        Listener prüfen
      </button>
      <span data-testid="listener-count">{reportedListeners}</span>
    </div>
  );
}`,
    hints: [
      '`subscribe` muss eine Funktion zurückgeben, die genau diesen `listener` wieder aus `listeners` entfernt (`listeners.delete(listener)`).',
      'Sowohl `increment()` als auch `reset()` müssen alle registrierten Listener aufrufen, damit React den neuen Snapshot abholt.',
    ],
    relatedCardIds: ['react-mst-05', 'react-gm-01', 'react-gm-02'],
    docUrl: 'https://react.dev/reference/react/useSyncExternalStore',
    specVersion: 'React 19',
    verified: true,
    testScript: `
test('sync-initial-and-listeners', 'Beide Consumer sind synchron und haben 2 aktive Listener', async () => {
  assertEqual(root.querySelector('[data-testid="header-count"]')?.textContent?.trim(), '0');
  assertEqual(root.querySelector('[data-testid="panel-count"]')?.textContent?.trim(), '0');
  fireEvent.click(root.querySelector('[data-testid="read-listeners"]'));
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="listener-count"]')?.textContent?.trim(), '2');
});

test('no-tearing-on-update', 'Externe Updates synchronisieren alle Consumer ohne Tearing', async () => {
  fireEvent.click(root.querySelector('[data-testid="ext-inc"]'));
  await waitFrame();
  fireEvent.click(root.querySelector('[data-testid="ext-inc"]'));
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="header-count"]')?.textContent?.trim(), '2');
  assertEqual(root.querySelector('[data-testid="panel-count"]')?.textContent?.trim(), '2');

  fireEvent.click(root.querySelector('[data-testid="ext-reset"]'));
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="header-count"]')?.textContent?.trim(), '0');
  assertEqual(root.querySelector('[data-testid="panel-count"]')?.textContent?.trim(), '0');
});

test('cleanup-on-unmount', 'Unmount des Panels räumt den Store-Listener sauber auf', async () => {
  fireEvent.click(root.querySelector('[data-testid="toggle-panel"]'));
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="panel-count"]'), null);

  fireEvent.click(root.querySelector('[data-testid="read-listeners"]'));
  await waitFrame();
  assertEqual(root.querySelector('[data-testid="listener-count"]')?.textContent?.trim(), '1');
});
`,
  },
] as const;
