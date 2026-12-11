import type { Flashcard } from '../../types/domain';

export const REACT_CARDS: readonly Flashcard[] = [
  // =========================================================================
  // ASPIRANT (10 Karten, difficulty: 1)
  // =========================================================================
  {
    id: 'react-asp-01',
    language: 'react',
    level: 'aspirant',
    topic: 'JSX-Grundlagen',
    title: 'JSX-Regeln: className, htmlFor & {}',
    prompt: 'Welche drei wichtigsten Syntax-Unterschiede gelten in JSX gegenüber normalem HTML?',
    readAloud:
      '„Gib dem Element className statt class, verbinde ein Label mit htmlFor statt for, und werte JavaScript-Ausdrücke in geschweiften Klammern aus.“',
    whyItMatters:
      'JSX wird in JavaScript-Funktionsaufrufe kompiliert. Reservierte JS-Wörter wie class oder for würden Syntaxfehler erzeugen, und geschweifte Klammern öffnen das Fenster zu dynamischen Daten.',
    syntax: '<label htmlFor="email" className="field-label">{labelText}</label>',
    answer:
      '1) Alle Tags müssen geschlossen werden (auch selbstschließende wie `<img />` oder `<input />`). 2) Attribute werden in camelCase geschrieben, insbesondere `className` (statt `class`) und `htmlFor` (statt `for`). 3) Dynamische JavaScript-Ausdrücke stehen in geschweiften Klammern `{ausdruck}`.',
    codeExample: `export function LoginField() {
  const fieldId = 'user-email';
  const labelText = 'E-Mail-Adresse';

  return (
    <div className="form-row">
      {/* htmlFor verknüpft das Label barrierefrei mit dem Input */}
      <label htmlFor={fieldId}>{labelText}</label>
      <input id={fieldId} type="email" required />
    </div>
  );
}`,
    pitfalls: [
      'Innerhalb von `{}` sind nur Ausdrücke (Expressions) erlaubt, keine Anweisungen wie `if` oder `for` – dafür nutzt man Ternary-Operatoren oder `.map()`.',
      'HTML-Kommentare `<!-- ... -->` sind in JSX ungültig; Kommentare schreibt man als `{/* Kommentar */}`.',
      'Inline-Styles erwarten ein JavaScript-Objekt in doppelten Klammern `style={{ backgroundColor: "cyan" }}` statt eines CSS-Strings.',
    ],
    tags: ['jsx', 'className', 'htmlFor', 'syntax', 'basics'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/writing-markup-with-jsx',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-asp-02',
    language: 'react',
    level: 'aspirant',
    topic: 'JSX-Grundlagen',
    title: 'Fragmente (<>...</> & <Fragment>)',
    prompt: 'Warum verlangt JSX ein einzelnes Wurzelelement und wie vermeidest du unnötige Wrapper-<div>s?',
    readAloud:
      '„Gruppiere mehrere Geschwisterelemente in einem unsichtbaren Fragment-Tag spitze-Klammer-auf spitze-Klammer-zu, ohne zusätzlichen DOM-Knoten zu erzeugen.“',
    whyItMatters:
      'Überflüssige `<div>`-Wrapper brechen oft Flexbox-, Grid- oder Tabellen-Layouts (`<tr>` darf nur `<td>` enthalten) und blähen den DOM unnötig auf.',
    syntax: '<> <ChildA /> <ChildB /> </>  |  <Fragment key={id}>...</Fragment>',
    answer:
      'Da JSX zu einem einzelnen `React.createElement(...)`-Aufruf pro Rückgabe kompiliert wird, muss eine Komponente genau ein Wurzelelement zurückgeben. Mit der Kurzform `<>...</>` (oder `<Fragment>` aus `react`) gruppierst du Elemente ohne echtes DOM-Element.',
    codeExample: `import { Fragment } from 'react';

export function KeyValueRows({ items }: { items: { id: string; label: string; value: string }[] }) {
  return (
    <dl>
      {items.map((item) => (
        // Die Langform <Fragment key={...}> wird benötigt, sobald ein key nötig ist
        <Fragment key={item.id}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}`,
    pitfalls: [
      'Die Kurzsyntax `<>...</>` akzeptiert keine Props – auch kein `key`! In `.map()`-Listen muss zwingend `<Fragment key={...}>` verwendet werden.',
      'Ein leeres Fragment rendert nichts ins HTML; CSS-Selektoren wie `:first-child` wirken direkt auf die darin enthaltenen Kindelemente.',
    ],
    tags: ['fragment', 'jsx', 'dom', 'key'],
    difficulty: 1,
    docUrl: 'https://react.dev/reference/react/Fragment',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-asp-03',
    language: 'react',
    level: 'aspirant',
    topic: 'Komponenten',
    title: 'Funktionskomponenten & PascalCase',
    prompt: 'Was zeichnet eine React-Funktionskomponente aus und warum muss ihr Name groß beginnen?',
    readAloud:
      '„Definiere eine Funktion mit großem Anfangsbuchstaben, die UI als JSX zurückgibt – so erkennt React sie als eigene Komponente und nicht als HTML-Tag.“',
    whyItMatters:
      'Komponenten sind die wiederverwendbaren Bausteine jeder React-UI. Ein falscher Anfangsbuchstabe führt dazu, dass der Browser ein unbekanntes HTML-Element rendert und Props ignoriert.',
    syntax: 'export function ProfileCard() { return <article>...</article>; }',
    answer:
      'Eine React-Komponente ist eine JavaScript-Funktion, die JSX zurückgibt und zwingend mit einem Großbuchstaben (PascalCase, z. B. `UserBadge`) beginnt. Kleinbuchstaben wie `<badge />` interpretiert JSX als eingebautes HTML-/SVG-Tag.',
    codeExample: `function StatusBadge() {
  return <span className="badge">Aktiv</span>;
}

export default function DashboardHeader() {
  return (
    <header>
      <h1>Willkommen</h1>
      {/* Groß geschrieben -> React ruft die Funktion StatusBadge auf */}
      <StatusBadge />
    </header>
  );
}`,
    pitfalls: [
      'Komponenten niemals innerhalb einer anderen Komponente definieren (`function Parent() { function Child() {} }`)! Bei jedem Render wird sonst eine neue Funktion erzeugt und der gesamte State von `Child` geht verloren.',
      'Dateinamen dürfen kleingeschrieben sein, aber die Funktions- und JSX-Tag-Namen müssen PascalCase nutzen.',
    ],
    tags: ['component', 'pascalcase', 'function', 'architecture'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/your-first-component',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-asp-04',
    language: 'react',
    level: 'aspirant',
    topic: 'Props',
    title: 'Props übergeben & destrukturieren',
    prompt: 'Wie übergibst du Daten an eine Kindkomponente und vergibst sichere Standardwerte?',
    readAloud:
      '„Entpacke die übergebenen Eigenschaften direkt im Funktionsparameter als Objekt und gib optionalen Werten mit Gleichheitszeichen einen Fallback.“',
    whyItMatters:
      'Props machen Komponenten konfigurierbar und wiederverwendbar. Destructuring direkt in der Parameterliste macht sofort sichtbar, welche Eingaben eine Komponente erwartet.',
    syntax: 'function Alert({ title, variant = "info" }: AlertProps) { ... }',
    answer:
      'React bündelt alle JSX-Attribute einer Komponente in einem einzigen `props`-Objekt und übergibt es als erstes Argument. Per Objekt-Destructuring `{ title, variant = "info" }` liest du einzelne Felder samt Default-Wert direkt aus. Props sind schreibgeschützt (read-only).',
    codeExample: `interface AlertProps {
  message: string;
  severity?: 'info' | 'warning';
}

export function Alert({ message, severity = 'info' }: AlertProps) {
  return (
    <div role="status" data-severity={severity}>
      {message}
    </div>
  );
}

// Aufruf: <Alert message="Gespeichert!" /> -> severity ist 'info'`,
    pitfalls: [
      'Props dürfen innerhalb der Komponente niemals mutiert werden (`props.count = 2` ist verboten); für veränderliche Werte nutzt man State.',
      'Ein Attribut ohne Wert wie `<Button disabled />` entspricht `disabled={true}`, nicht einem leeren String.',
    ],
    tags: ['props', 'destructuring', 'defaults', 'readonly'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/passing-props-to-a-component',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-asp-05',
    language: 'react',
    level: 'aspirant',
    topic: 'Props',
    title: 'Die children-Prop für Verschachtelung',
    prompt: 'Wie baust du Container-Komponenten wie Cards oder Dialoge, die beliebigen JSX-Inhalt umschließen?',
    readAloud:
      '„Nimm die spezielle Prop children entgegen und rendert sie dort, wo der innere Inhalt der umschließenden Komponente erscheinen soll.“',
    whyItMatters:
      'Mit `children` bleiben Layout-Hüllen komplett unabhängig von ihrem Inhalt – genau wie native HTML-Tags wie `<div>` oder `<section>`.',
    syntax: 'function Card({ title, children }: { title: string; children: React.ReactNode })',
    answer:
      'Alles, was zwischen öffnendem und schließendem JSX-Tag einer Komponente steht (`<Card>...</Card>`), übergibt React automatisch als Prop namens `children`. Die Hüllen-Komponente platziert `{children}` an der gewünschten Stelle im eigenen JSX.',
    codeExample: `import type { ReactNode } from 'react';

export function Panel({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="panel">
      <h2>{heading}</h2>
      {/* Alles zwischen <Panel> und </Panel> landet hier */}
      <div className="panel-body">{children}</div>
    </section>
  );
}

// Verwendung:
// <Panel heading="Profil"><p>Inhalt hier</p></Panel>`,
    pitfalls: [
      '`children` kann `undefined`, ein String, ein einzelnes Element oder ein Array sein – niemals direkt `.length` oder `.map()` ohne Prüfung aufrufen.',
      'In TypeScript ist `React.ReactNode` der passende Typ für `children`, nicht `JSX.Element` (das würde Strings, Zahlen und `null` ausschließen).',
    ],
    tags: ['children', 'composition', 'props', 'reactnode'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/passing-props-to-a-component#passing-jsx-as-children',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-asp-06',
    language: 'react',
    level: 'aspirant',
    topic: 'Bedingtes Rendering',
    title: 'Ternary ?: & die &&-0-Falle vermeiden',
    prompt: 'Warum rendert `{items.length && <List />}` bei einem leeren Array plötzlich eine sichtbare `0` im UI?',
    readAloud:
      '„Prüfe bei && immer explizit auf einen Wahrheitswert wie length > 0, weil React die Zahl 0 sichtbar ins HTML schreibt, false oder null aber ausblendet.“',
    whyItMatters:
      'Die `0`-Falle ist einer der häufigsten sichtbaren UI-Bugs in React-Apps – besonders bei Zählern, Listenlängen oder API-Antworten.',
    syntax: '{count > 0 && <Badge count={count} />}  |  {isReady ? <View /> : <Loader />}',
    answer:
      'React rendert `true`, `false`, `null` und `undefined` als „nichts“, aber die Zahl `0` als Text `"0"`. Bei `items.length && <List />` ergibt `0 && ...` den Wert `0`, den React in den DOM schreibt. Lösung: einen echten Boolean erzwingen (`items.length > 0 && ...`) oder den Ternary `items.length > 0 ? <List /> : null` nutzen.',
    codeExample: `export function NotificationBell({ unread }: { unread: number }) {
  return (
    <div>
      <span>Posteingang</span>
      {/* FALSCH: {unread && <span>{unread}</span>} -> zeigt "0" wenn unread === 0 */}
      {/* RICHTIG: expliziter Boolean-Vergleich */}
      {unread > 0 && <span className="badge">{unread}</span>}
    </div>
  );
}`,
    pitfalls: [
      'Auch leere Strings `""` können in älteren/bestimmten Kontexten tückisch sein – mit `Boolean(text)` oder `text.length > 0` bleibt der Ausdruck eindeutig.',
      'Wenn es zwei unterschiedliche Ansichten gibt (Laden vs. Inhalt), ist der Ternary `isLoading ? <Spinner /> : <Content />` klarer als zwei getrennte `&&`-Bedingungen.',
    ],
    tags: ['conditional', 'jsx', 'pitfall', 'ternary', 'boolean'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/conditional-rendering',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-asp-07',
    language: 'react',
    level: 'aspirant',
    topic: 'Listen & Keys',
    title: 'Listen mit .map() & stabile key-Props',
    prompt: 'Warum braucht jedes Element einer `.map()`-Liste ein stabiles `key` und warum ist der Array-Index oft gefährlich?',
    readAloud:
      '„Verwandle jedes Datenelement mit map in ein JSX-Element und gib dem äußersten Tag eine eindeutige, unveränderliche Daten-ID als key.“',
    whyItMatters:
      'React nutzt `key`, um Elemente zwischen Renders wiederzuerkennen. Instabile Keys wie `index` vermischen Eingabefelder, Checkboxen oder Animationen, sobald Einträge sortiert oder eingefügt werden.',
    syntax: '{items.map((item) => <TodoRow key={item.id} item={item} />)}',
    answer:
      'In `.map()` erhält das direkt zurückgegebene JSX-Element eine `key`-Prop mit einer eindeutigen, über Re-Renders hinweg stabilen ID aus den Daten (z. B. `item.id`). Der Array-Index verschiebt sich beim Einfügen, Löschen oder Sortieren und verknüpft so den lokalen DOM-/Komponenten-State mit dem falschen Datensatz.',
    codeExample: `interface Task {
  id: string;
  title: string;
}

export function TaskList({ tasks }: { tasks: Task[] }) {
  return (
    <ul>
      {tasks.map((task) => (
        // key gehört auf das äußerste Element im map-Callback
        <li key={task.id}>{task.title}</li>
      ))}
    </ul>
  );
}`,
    pitfalls: [
      'Niemals `Math.random()` oder `crypto.randomUUID()` im Render als `key` generieren – sonst zerstört und erstellt React jedes Listenelement bei jedem Render komplett neu.',
      '`key` wird nicht als normale Prop an die Kindkomponente weitergereicht (`props.key` ist `undefined`); bei Bedarf zusätzlich `id={task.id}` übergeben.',
    ],
    tags: ['lists', 'map', 'key', 'reconciliation'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/rendering-lists',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-asp-08',
    language: 'react',
    level: 'aspirant',
    topic: 'Interaktivität',
    title: 'Event-Handler: onClick & onChange richtig übergeben',
    prompt: 'Was ist der Unterschied zwischen `onClick={handleClick}` und `onClick={handleClick()}`?',
    readAloud:
      '„Übergib die Handler-Funktion als Referenz ohne runde Klammern, oder verpacke einen Aufruf mit Argumenten in eine Pfeilfunktion.“',
    whyItMatters:
      'Ein versehentlicher direkter Aufruf im JSX führt die Aktion sofort beim Rendern aus – und wenn sie State ändert, entsteht eine Endlosschleife.',
    syntax: '<button onClick={handleSave}>...</button>  |  <button onClick={() => onDelete(id)}>...</button>',
    answer:
      'JSX erwartet bei Event-Props wie `onClick` oder `onChange` eine Funktionsreferenz, keine Rückgabe eines Funktionsaufrufs. `onClick={handleClick}` registriert die Funktion für später; `onClick={handleClick()}` würde sie sofort während des Renderns ausführen. Brauchst du Parameter, schreibe `() => handleDelete(item.id)`.',
    codeExample: `export function ActionBar({ onSave, onRemove }: { onSave: () => void; onRemove: (id: string) => void }) {
  return (
    <div>
      {/* Funktionsreferenz direkt übergeben */}
      <button type="button" onClick={onSave}>Speichern</button>
      {/* Mit Argument über Arrow-Function verzögern */}
      <button type="button" onClick={() => onRemove('draft-1')}>Entfernen</button>
    </div>
  );
}`,
    pitfalls: [
      'Bei `<input onChange={(e) => setText(e.target.value)} />` ist `e` ein React-SyntheticEvent; vergiss bei `<form onSubmit={(e) => { e.preventDefault(); ... }}>` nicht `e.preventDefault()`, wenn kein Action-Prop genutzt wird.',
      'Event-Handler werden nach der Interaktion benannt (`onSelect` als Prop, `handleSelect` als Implementierung).',
    ],
    tags: ['events', 'onClick', 'onChange', 'handlers'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/responding-to-events',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-asp-09',
    language: 'react',
    level: 'aspirant',
    topic: 'State Basics',
    title: 'useState: Lokaler Komponentenzustand',
    prompt: 'Warum genügt eine normale `let`-Variable nicht für veränderliche UI-Daten und wie funktioniert `useState`?',
    readAloud:
      '„Erzeuge mit useState ein Paar aus aktuellem Zustandswert und Setter-Funktion, damit jede Änderung automatisch ein neues Rendern auslöst.“',
    whyItMatters:
      'Normale lokale Variablen werden bei jedem Funktionsaufruf neu initialisiert und lösen keinen Re-Render aus. `useState` gibt der Komponente ein Gedächtnis über Renders hinweg.',
    syntax: 'const [count, setCount] = useState(0);',
    answer:
      '`useState(initialValue)` liefert per Array-Destructuring zwei Werte: den aktuellen State für diesen Render-Schnappschuss und eine Setter-Funktion (`setCount`). Der Aufruf des Setters merkt sich den neuen Wert für den nächsten Render und plant ein Re-Render der Komponente ein.',
    codeExample: `import { useState } from 'react';

export function Counter() {
  const [count, setCount] = useState(0);

  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      Klicks: {count}
    </button>
  );
}`,
    pitfalls: [
      'Direkt nach `setCount(count + 1)` hat `count` in derselben Funktion noch den alten Wert, weil State sich innerhalb eines Renders wie ein unveränderlicher Schnappschuss verhält.',
      'Ist der neue State per `Object.is(alt, neu)` identisch mit dem alten, überspringt React den Re-Render.',
    ],
    tags: ['useState', 'hooks', 'state', 'snapshot'],
    difficulty: 1,
    docUrl: 'https://react.dev/reference/react/useState',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-asp-10',
    language: 'react',
    level: 'aspirant',
    topic: 'State Basics',
    title: 'Immutability bei Array- und Objekt-State',
    prompt: 'Warum schlägt `items.push(newItem); setItems(items)` fehl und wie aktualisierst du Arrays/Objekte korrekt?',
    readAloud:
      '„Mutier niemals das bestehende Objekt oder Array direkt, sondern erzeuge mit Spread, map oder filter immer eine frische Kopie für den Setter.“',
    whyItMatters:
      'React vergleicht State-Referenzen mit `Object.is`. Wenn du dasselbe Array mutierst, bleibt die Referenz identisch – React bemerkt die Änderung gar nicht und rendert nicht neu.',
    syntax: 'setUser({ ...user, name: "Lea" });  |  setItems([...items, next]);',
    answer:
      'State-Objekte und -Arrays müssen als unveränderlich (immutable) behandelt werden. Statt `.push()`, `.splice()` oder direkter Eigenschaftszuweisung übergibst du dem Setter eine neue Kopie: `{ ...obj, feld: wert }` für Objekte sowie `[...arr, neu]`, `.filter()` (Löschen) und `.map()` (Ersetzen) für Arrays.',
    codeExample: `import { useState } from 'react';

export function TodoToggle() {
  const [todos, setTodos] = useState([
    { id: 1, title: 'Doku lesen', done: false },
  ]);

  function toggleTodo(id: number) {
    // Neues Array via .map() + neues Objekt via Spread erzeugen
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    );
  }

  return (
    <button type="button" onClick={() => toggleTodo(1)}>
      {todos[0]?.done ? 'Erledigt' : 'Offen'}
    </button>
  );
}`,
    pitfalls: [
      'Auch `.sort()` und `.reverse()` mutieren das Original-Array! Nutze stattdessen `[...arr].sort(...)` oder `arr.toSorted(...)`.',
      'Spread `{ ...user }` kopiert nur flach (shallow copy) – bei verschachtelten Objekten muss jede geänderte Ebene kopiert werden.',
    ],
    tags: ['immutability', 'useState', 'arrays', 'objects', 'spread'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/updating-arrays-in-state',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },

  // =========================================================================
  // APPRENTICE (10 Karten, difficulty: 1)
  // =========================================================================
  {
    id: 'react-app-01',
    language: 'react',
    level: 'apprentice',
    topic: 'State-Muster',
    title: 'Funktionale State-Updates (prev => prev + 1)',
    prompt: 'Warum erhöht dreimaliges `setCount(count + 1)` den Zähler nur um 1 statt um 3, und wie löst du das?',
    readAloud:
      '„Übergib dem Setter eine Updater-Funktion, die den jeweils aktuellsten Vorwert aus der Warteschlange entgegennimmt und den Folgewert berechnet.“',
    whyItMatters:
      'React bündelt (batched) mehrere State-Updates eines Events und verarbeitet sie in einer Queue. Wer vom Vorgänger-State abhängt, verhindert mit der Updater-Funktion veraltete Werte (Stale State).',
    syntax: 'setCount((prev) => prev + 1);',
    answer:
      'Innerhalb eines Renders hat `count` einen festen Wert. Dreimal `setCount(count + 1)` plant dreimal denselben Zielwert ein. Übergibst du stattdessen eine reine Updater-Funktion `prev => prev + 1`, reiht React sie in eine Warteschlange ein und übergibt jeder Funktion das Ergebnis der vorherigen.',
    codeExample: `import { useState } from 'react';

export function TripleCounter() {
  const [count, setCount] = useState(0);

  function addThree() {
    // Jede Updater-Funktion erhält den jeweils aktualisierten Wert
    setCount((prev) => prev + 1);
    setCount((prev) => prev + 1);
    setCount((prev) => prev + 1);
  }

  return (
    <button type="button" onClick={addThree}>
      Stand: {count}
    </button>
  );
}`,
    pitfalls: [
      'Updater-Funktionen müssen rein (pure) sein – im StrictMode ruft React sie in der Entwicklung zweimal auf, um Seiteneffekte aufzudecken.',
      'Auch in asynchronen Callbacks (`setTimeout`, `useEffect`) schützt `prev => ...` vor veralteten Closure-Werten.',
    ],
    tags: ['useState', 'updater', 'batching', 'queue'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/queueing-a-series-of-state-updates',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-apprentice',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-app-02',
    language: 'react',
    level: 'apprentice',
    topic: 'State-Architektur',
    title: 'Lifting State Up (Gemeinsamer State)',
    prompt: 'Wie synchronisierst du zwei Geschwisterkomponenten, die auf denselben Zustand zugreifen und ihn ändern sollen?',
    readAloud:
      '„Hebe den gemeinsamen Zustand in den nächsten gemeinsamen Vorfahren hoch und reiche Wert und Änderungs-Callback als Props nach unten.“',
    whyItMatters:
      'Single Source of Truth verhindert, dass zwei Komponenten auseinanderlaufende Kopien derselben Daten verwalten.',
    syntax: '<FilterBar query={query} onChange={setQuery} /> + <ResultList query={query} />',
    answer:
      'Wenn zwei Geschwisterkomponenten synchron bleiben müssen, entferne den lokalen State aus beiden und lege ihn in ihre nächste gemeinsame Elternkomponente („Lifting State Up“). Die Elternkomponente reicht den Zustand als Prop und die Änderungsfunktion als Callback-Prop nach unten.',
    codeExample: `import { useState } from 'react';

function AccordionItem({ title, isOpen, onToggle }: { title: string; isOpen: boolean; onToggle: () => void }) {
  return (
    <div>
      <button type="button" onClick={onToggle}>{title}</button>
      {isOpen && <p>Details zu {title}</p>}
    </div>
  );
}

export function Accordion() {
  const [activeIndex, setActiveIndex] = useState(0);
  return (
    <div>
      <AccordionItem title="Teil 1" isOpen={activeIndex === 0} onToggle={() => setActiveIndex(0)} />
      <AccordionItem title="Teil 2" isOpen={activeIndex === 1} onToggle={() => setActiveIndex(1)} />
    </div>
  );
}`,
    pitfalls: [
      'Hebe State nur so hoch wie nötig – State zu weit oben im Baum verursacht unnötige Re-Renders unbeteiligter Teilbäume.',
      'Speichere keine Werte im State, die sich direkt aus anderem State oder Props berechnen lassen (Derived State vermeiden).',
    ],
    tags: ['lifting-state-up', 'architecture', 'props', 'single-source-of-truth'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/sharing-state-between-components',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-apprentice',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-app-03',
    language: 'react',
    level: 'apprentice',
    topic: 'Formulare',
    title: 'Kontrollierte vs. unkontrollierte Inputs',
    prompt: 'Worin unterscheiden sich kontrollierte (`value` + `onChange`) und unkontrollierte (`defaultValue`) Formularfelder?',
    readAloud:
      '„Bei einem kontrollierten Input bestimmt React-State jederzeit den Wert; bei einem unkontrollierten Input verwaltet das DOM den Wert nach einem Startwert selbst.“',
    whyItMatters:
      'Kontrollierte Inputs ermöglichen Live-Validierung, Maskierung oder Deaktivieren von Buttons beim Tippen; unkontrollierte Inputs sparen Re-Renders bei simplen Submit-Formularen.',
    syntax: '<input value={name} onChange={(e) => setName(e.target.value)} />  vs.  <input defaultValue="Max" />',
    answer:
      'Ein kontrolliertes Input-Element erhält seinen aktuellen Wert über `value={state}` und meldet Änderungen über `onChange`. Ein unkontrolliertes Input nutzt `defaultValue` (oder `defaultChecked`) nur für den Startwert und hält weitere Eingaben selbst im DOM (auslesbar über `FormData` oder `ref`).',
    codeExample: `import { useState } from 'react';

export function SearchBox() {
  const [query, setQuery] = useState('');

  return (
    <div>
      {/* Kontrolliertes Feld: React ist Single Source of Truth */}
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Suche..."
      />
      <button type="button" onClick={() => setQuery('')} disabled={query.length === 0}>
        Leeren
      </button>
    </div>
  );
}`,
    pitfalls: [
      'Niemals von unkontrolliert (`value={undefined}`) auf kontrolliert (`value="abc"`) umschalten – React warnt dann vor dem Wechsel zwischen uncontrolled und controlled. Initialisiere String-State immer mit `""`.',
      'Ein kontrolliertes `<input value={val} />` ohne `onChange` (und ohne `readOnly`) wird vom Browser für Eingaben gesperrt.',
    ],
    tags: ['forms', 'controlled', 'uncontrolled', 'input'],
    difficulty: 1,
    docUrl: 'https://react.dev/reference/react-dom/components/input',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-app-04',
    language: 'react',
    level: 'apprentice',
    topic: 'Effects',
    title: 'useEffect: Dependencies & wann man keinen Effect braucht',
    prompt: 'Wofür ist `useEffect` wirklich gedacht – und wann solltest du ausdrücklich KEINEN Effect schreiben?',
    readAloud:
      '„Synchronisiere mit useEffect nur externe Systeme anhand des Dependency-Arrays – berechne abgeleitete Daten direkt im Render und reagiere auf Klicks im Event-Handler.“',
    whyItMatters:
      'Unnötige Effects verursachen doppelte Render-Durchläufe, Flackern und subtile Synchronisations-Bugs. Die React-Doku widmet dem Thema ein eigenes Kapitel („You Might Not Need an Effect“).',
    syntax: 'useEffect(() => { /* sync external system */ }, [dep1, dep2]);',
    answer:
      '`useEffect` ist eine Ausstiegsluke zur Synchronisation mit *externen* Systemen (Browser-APIs, WebSockets, Timer, Dritt-Widgets). Nach jedem Render vergleicht React das Dependency-Array per `Object.is` und führt den Effect nur bei Änderungen aus. Für abgeleitete Werte aus Props/State oder Nutzeraktionen im Event-Handler braucht man keinen Effect.',
    codeExample: `import { useEffect, useState } from 'react';

export function DocumentTitleCounter({ count }: { count: number }) {
  // KEIN Effect nötig für abgeleitete Werte:
  const doubled = count * 2;

  // Effect ist hier sinnvoll: Synchronisation mit externem Browser-API (document.title)
  useEffect(() => {
    document.title = \`Stand: \${count}\`;
  }, [count]);

  return <p>Doppelt: {doubled}</p>;
}`,
    pitfalls: [
      'Ein Effect ohne Dependency-Array `useEffect(() => ...)` läuft nach *jedem* Render; ein leeres Array `[]` nur nach dem Mount (plus StrictMode-Check im Dev).',
      'Fehlende Dependencies aus dem Array wegzulassen („Linter stumm schalten“) führt fast immer zu veralteten Werten (Stale Closures).',
    ],
    tags: ['useEffect', 'dependencies', 'synchronization', 'best-practices'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/you-might-not-need-an-effect',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-app-05',
    language: 'react',
    level: 'apprentice',
    topic: 'Effects',
    title: 'useEffect Cleanup (Timer, Listener, AbortController)',
    prompt: 'Wann läuft die Cleanup-Funktion von `useEffect` und welche drei typischen Ressourcen musst du darin aufräumen?',
    readAloud:
      '„Gib aus useEffect eine Aufräum-Funktion zurück, damit React vor jedem erneuten Effect-Lauf und beim Unmount Timer, Listener oder Fetches sauber beendet.“',
    whyItMatters:
      'Ohne Cleanup entstehen Memory Leaks, doppelte Event-Handler und Race Conditions, wenn eine ältere Netzwerkanfrage langsamer antwortet als eine neuere.',
    syntax: 'useEffect(() => { const id = ...; return () => clearInterval(id); }, []);',
    answer:
      'Die aus `useEffect` zurückgegebene Funktion läuft sowohl **vor** dem nächsten Ausführen desselben Effects (wenn sich Dependencies ändern) als auch beim **Unmount** der Komponente. Typische Aufräumarbeiten sind `clearInterval`/`clearTimeout`, `removeEventListener` und `controller.abort()` für `fetch`.',
    codeExample: `import { useEffect, useState } from 'react';

export function UserProfile({ userId }: { userId: string }) {
  const [name, setName] = useState('Lade...');

  useEffect(() => {
    const controller = new AbortController();

    fetch(\`/api/users/\${userId}\`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => setName(data.name))
      .catch((err) => {
        if (err.name !== 'AbortError') setName('Fehler');
      });

    // Bricht veraltete Requests beim Wechsel von userId oder Unmount ab
    return () => controller.abort();
  }, [userId]);

  return <p>{name}</p>;
}`,
    pitfalls: [
      'Bei `fetch` ohne `AbortController` oder `ignore`-Flag überschreibt eine langsame alte Antwort den Zustand für die neue `userId` (Race Condition).',
      '`useEffect` darf niemals direkt `async () => {}` als Callback bekommen, da eine `async`-Funktion ein Promise statt der Cleanup-Funktion zurückgibt.',
    ],
    tags: ['useEffect', 'cleanup', 'abortcontroller', 'memory-leak'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/synchronizing-with-effects#how-to-handle-the-effect-firing-twice-in-development',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-app-06',
    language: 'react',
    level: 'apprentice',
    topic: 'Refs',
    title: 'useRef: DOM-Zugriff vs. mutabler Wert ohne Re-Render',
    prompt: 'Wann verwendest du `useRef` statt `useState` und wofür dient das `.current`-Feld?',
    readAloud:
      '„Lege mit useRef eine über Renders hinweg beständige Schachtel an, deren .current-Wert du lesen und ändern kannst, ohne ein neues Rendern auszulösen.“',
    whyItMatters:
      'Für Fokus-Steuerung (`inputRef.current?.focus()`), Scroll-Positionen oder Timer-IDs muss ein Wert gemerkt werden, ohne die UI neu zu zeichnen.',
    syntax: 'const inputRef = useRef<HTMLInputElement>(null);  |  const timerRef = useRef<number | null>(null);',
    answer:
      '`useRef(initialValue)` liefert ein Objekt `{ current: initialValue }`, das über alle Renders derselben Komponente erhalten bleibt. Anders als `useState` löst das Ändern von `ref.current` **keinen** Re-Render aus. Es wird für imperative DOM-Zugriffe (`ref={inputRef}`) oder interne Werte wie Timer-IDs genutzt.',
    codeExample: `import { useRef } from 'react';

export function FocusInput() {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFocus() {
    // Direkter DOM-Zugriff nach dem Commit
    inputRef.current?.focus();
  }

  return (
    <div>
      <input ref={inputRef} type="text" placeholder="Hier tippen" />
      <button type="button" onClick={handleFocus}>Fokussieren</button>
    </div>
  );
}`,
    pitfalls: [
      'Lies und schreibe `ref.current` nicht während des Renderns (außer zur einmaligen Lazy-Initialisierung), sondern nur in Event-Handlern oder Effects.',
      'Zeige niemals Daten, die sich über `ref.current` ändern, direkt im JSX an – das UI aktualisiert sich dabei nicht.',
    ],
    tags: ['useRef', 'dom', 'focus', 'mutable'],
    difficulty: 1,
    docUrl: 'https://react.dev/reference/react/useRef',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-app-07',
    language: 'react',
    level: 'apprentice',
    topic: 'State-Muster',
    title: 'Lazy State Initializer (useState(() => ...))',
    prompt: 'Warum sollte `useState(JSON.parse(localStorage.getItem(...)))` als Pfeilfunktion übergeben werden?',
    readAloud:
      '„Übergib useState eine Initialisierungsfunktion ohne sie sofort aufzurufen, damit teure Startberechnungen nur beim allerersten Render laufen.“',
    whyItMatters:
      'Jeder Funktionsaufruf im Render-Body läuft bei *jedem* Re-Render erneut – selbst wenn React den Startwert nach dem ersten Render ignoriert.',
    syntax: 'const [data, setData] = useState(() => loadInitialData());',
    answer:
      'Übergibst du `useState(createTodos())` mit runden Klammern, ruft JavaScript `createTodos()` bei jedem einzelnen Re-Render auf und wirft das Ergebnis danach weg. Übergibst du die Funktion `useState(() => createTodos())` (oder `useState(createTodos)`), ruft React sie genau einmal bei der Initialisierung auf.',
    codeExample: `import { useState } from 'react';

export function SavedNote() {
  // Läuft nur beim ersten Render, nicht bei jedem Tippen
  const [note, setNote] = useState(() => {
    return localStorage.getItem('draft-note') ?? '';
  });

  return <textarea value={note} onChange={(e) => setNote(e.target.value)} />;
}`,
    pitfalls: [
      'Schreibe niemals `useState(initFn())` mit Klammern – das ruft die Funktion doch wieder bei jedem Render auf!',
      'Die Initializer-Funktion erhält keine Argumente und muss rein (pure) sein.',
    ],
    tags: ['useState', 'lazy-init', 'performance', 'localstorage'],
    difficulty: 1,
    docUrl: 'https://react.dev/reference/react/useState#avoiding-recreating-the-initial-state',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-app-08',
    language: 'react',
    level: 'apprentice',
    topic: 'State-Muster',
    title: 'Das key-Reset-Pattern für Komponenten',
    prompt: 'Wie setzt du den kompletten inneren Zustand einer Kindkomponente sauber zurück, ohne `useEffect` zu missbrauchen?',
    readAloud:
      '„Gib der Kindkomponente eine veränderliche key-Prop – ändert sich der key, wirft React die alte Instanz weg und mountet eine frische mit sauberem Startzustand.“',
    whyItMatters:
      'Beim Wechsel zwischen verschiedenen Profilen oder Quiz-Runden bleiben sonst alte Eingaben oder Zähler im Kind-State hängen – ein Reset per `key` ist deklarativ und bugfrei.',
    syntax: '<ProfileEditor key={selectedUserId} user={selectedUser} />',
    answer:
      'React verknüpft den Zustand einer Komponente mit ihrer Position im Baum **und** ihrem `key`. Ändert sich `key` (z. B. von `userId="1"` auf `"2"` oder `round` von `1` auf `2`), zerstört React den alten Teilbaum samt seinem gesamten lokalen `useState` und erzeugt eine komplett neue Instanz.',
    codeExample: `import { useState } from 'react';

function CommentDraft({ postId }: { postId: string }) {
  const [text, setText] = useState('');
  return <input value={text} onChange={(e) => setText(e.target.value)} placeholder={\`Kommentar zu \${postId}\`} />;
}

export function PostViewer({ postId }: { postId: string }) {
  // Wechsel der postId setzt CommentDraft automatisch auf '' zurück
  return <CommentDraft key={postId} postId={postId} />;
}`,
    pitfalls: [
      'Nicht unnötig auf große Teilbäume anwenden, wenn nur ein einzelnes Feld zurückgesetzt werden soll – das erneute Mounten kostet DOM-Erstellung und löst Effects neu aus.',
      'Umgekehrt gilt: bleibt der `key` gleich und die Komponente an derselben Stelle, bleibt auch ihr State erhalten.',
    ],
    tags: ['key', 'reset', 'state', 'reconciliation'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/preserving-and-resetting-state#resetting-state-with-a-key',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-apprentice',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-app-09',
    language: 'react',
    level: 'apprentice',
    topic: 'Formulare',
    title: 'FormData in onSubmit & Form-Actions',
    prompt: 'Wie liest du mehrere Eingabefelder beim Absenden eines Formulars elegant aus, ohne für jedes Feld einen eigenen `useState` anzulegen?',
    readAloud:
      '„Gib jedem Input ein name-Attribut und lies alle Werte beim Absenden gebündelt über ein FormData-Objekt mit formData.get aus.“',
    whyItMatters:
      'Bei großen Formularen spart `FormData` dutzende State-Variablen, unnötige Re-Renders pro Tastenanschlag und passt nahtlos zu React-19-`<form action>`-Funktionen.',
    syntax: 'const data = new FormData(e.currentTarget); const email = data.get("email");',
    answer:
      'Wenn jedes Formularfeld ein eindeutiges `name`-Attribut trägt, liefert `new FormData(e.currentTarget)` im `onSubmit`-Handler (oder direkt als Parameter in einer React-19-`action={handleAction}`) alle Feldwerte über `.get("feldname")` oder `Object.fromEntries(formData)`.',
    codeExample: `export function ContactForm({ onSend }: { onSend: (payload: { name: string; email: string }) => void }) {
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    onSend({
      name: String(formData.get('name') ?? ''),
      email: String(formData.get('email') ?? ''),
    });
    form.reset();
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="name" required />
      <input name="email" type="email" required />
      <button type="submit">Absenden</button>
    </form>
  );
}`,
    pitfalls: [
      'Ohne `name`-Attribut taucht ein Eingabefeld gar nicht im `FormData`-Objekt auf!',
      'Bei `<input type="checkbox">` liefert `formData.get()` `"on"` (oder `value`) wenn angehakt, und `null` wenn nicht angehakt.',
    ],
    tags: ['forms', 'FormData', 'onSubmit', 'uncontrolled'],
    difficulty: 1,
    docUrl: 'https://react.dev/reference/react-dom/components/form',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-app-10',
    language: 'react',
    level: 'apprentice',
    topic: 'Architektur',
    title: 'Komponenten-Komposition statt Prop Drilling',
    prompt: 'Wie vermeidest du es, Props durch vier Zwischenebenen zu schleusen, noch bevor du zu Context greifst?',
    readAloud:
      '„Reiche fertige Kindkomponenten über children oder benannte JSX-Props direkt von oben in das Layout, statt Rohdaten durch Mittelkomponenten durchzureichen.“',
    whyItMatters:
      'Komposition entkoppelt Layout-Komponenten von Geschäftsdaten, vermeidet aufgeblähte Prop-Listen und verhindert oft Re-Renders der Zwischenebenen.',
    syntax: '<PageLayout sidebar={<UserMenu user={user} />}><Dashboard /></PageLayout>',
    answer:
      'Statt Daten (`user`, `theme`) durch mehrere Zwischenkomponenten durchzureichen (Prop Drilling), rendert die übergeordnete Komponente das Zielkind direkt und übergibt es als `children` oder Slot-Prop (z. B. `sidebar={...}`). Die Layout-Komponente muss nicht wissen, welche Props innen benötigt werden.',
    codeExample: `import type { ReactNode } from 'react';

function SplitLayout({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
  return (
    <div className="split">
      <aside>{sidebar}</aside>
      <main>{children}</main>
    </div>
  );
}

export function AppShell({ userName }: { userName: string }) {
  // SplitLayout kennt userName gar nicht
  return (
    <SplitLayout sidebar={<p>Angemeldet: {userName}</p>}>
      <h1>Übersicht</h1>
    </SplitLayout>
  );
}`,
    pitfalls: [
      'Viele Entwickler greifen reflexartig zu Context, obwohl zwei Zeilen JSX-Komposition einfacher und typsicherer wären.',
      'Zu viele benannte Slot-Props auf einer Komponente sind ein Zeichen dafür, stattdessen Compound Components zu nutzen.',
    ],
    tags: ['composition', 'prop-drilling', 'slots', 'architecture'],
    difficulty: 1,
    docUrl: 'https://react.dev/learn/passing-data-deeply-with-context#before-you-use-context',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-apprentice',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },

  // =========================================================================
  // ADEPT (10 Karten, difficulty: 2)
  // =========================================================================
  {
    id: 'react-adp-01',
    language: 'react',
    level: 'adept',
    topic: 'State-Management',
    title: 'useReducer für strukturierte State-Übergänge',
    prompt: 'Wann ersetzt `useReducer` mehrere `useState`-Aufrufe und wie sind Reducer und `dispatch` aufgebaut?',
    readAloud:
      '„Lagere alle Zustandsübergänge in eine reine Reducer-Funktion (state, action) => nextState aus und sende im UI nur noch sprechende Aktionen per dispatch.“',
    whyItMatters:
      'Wenn mehrere Felder zusammenhängen oder komplexe Regeln für den nächsten Zustand gelten, verhindert ein Reducer widersprüchliche Zwischenzustände und macht Logik unabhängig von React testbar.',
    syntax: 'const [state, dispatch] = useReducer(reducer, initialState);',
    answer:
      '`useReducer(reducer, initialArg, init?)` verwaltet komplexen Zustand über eine reine Funktion `(state, action) => newState`. Komponenten beschreiben mit `dispatch({ type: "ADD", payload })` *was* passiert ist, statt den Zustand verstreut in vielen Event-Handlern direkt umzubauen.',
    codeExample: `import { useReducer } from 'react';

type Action = { type: 'inc' } | { type: 'dec' } | { type: 'reset'; value: number };

function counterReducer(state: number, action: Action): number {
  switch (action.type) {
    case 'inc': return state + 1;
    case 'dec': return state - 1;
    case 'reset': return action.value;
  }
}

export function StepCounter() {
  const [count, dispatch] = useReducer(counterReducer, 0);
  return <button onClick={() => dispatch({ type: 'inc' })}>Wert: {count}</button>;
}`,
    pitfalls: [
      'Auch im Reducer gilt strikte Immutability: niemals `state.items.push(...)` und dann `return state` – immer eine neue Kopie zurückgeben.',
      'Im Reducer dürfen keine Seiteneffekte (kein `fetch`, keine Timer) stattfinden, da React ihn im StrictMode doppelt aufruft.',
    ],
    tags: ['useReducer', 'dispatch', 'state-machine', 'hooks'],
    difficulty: 2,
    docUrl: 'https://react.dev/reference/react/useReducer',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-adept',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-adp-02',
    language: 'react',
    level: 'adept',
    topic: 'Datenfluss',
    title: 'createContext & useContext (React 19 <Context value>)',
    prompt: 'Wie teilst du globale oder bereichsweite Daten tief im Komponentenbaum und was hat sich in React 19 an `<Context>` vereinfacht?',
    readAloud:
      '„Erzeuge mit createContext einen Datenkanal, stelle den Wert weiter oben über den Context-Provider bereit und lies ihn beliebig tief mit useContext wieder aus.“',
    whyItMatters:
      'Theme, aktueller Nutzer, Sprache oder ein Warenkorb werden an vielen Stellen gebraucht – Context vermeidet endloses Weiterreichen durch unbeteiligte Komponenten.',
    syntax: 'const ThemeCtx = createContext("light");  |  <ThemeCtx value="dark">...</ThemeCtx>',
    answer:
      '`createContext(defaultValue)` erzeugt ein Context-Objekt. Eine Elternkomponente umschließt ihren Teilbaum (in React 19 direkt mit `<MyContext value={val}>`, vorher `<MyContext.Provider value={val}>`), und jede beliebig tiefe Kindkomponente liest den nächstgelegenen Wert über `useContext(MyContext)` (oder `use(MyContext)`).',
    codeExample: `import { createContext, useContext } from 'react';

const ThemeContext = createContext<'light' | 'dark'>('light');

function StatusLabel() {
  const theme = useContext(ThemeContext);
  return <span>Aktives Theme: {theme}</span>;
}

export function App() {
  return (
    // React 19 erlaubt <ThemeContext value="..."> direkt ohne .Provider
    <ThemeContext value="dark">
      <StatusLabel />
    </ThemeContext>
  );
}`,
    pitfalls: [
      'Jeder Consumer rendert neu, sobald sich `value` per `Object.is` ändert – ein inline erzeugtes Objekt `value={{ user, setUser }}` erzeugt bei jedem Eltern-Render eine neue Referenz (mit `useMemo` stabilisieren oder State/Dispatch trennen).',
      'Der Default-Wert von `createContext` greift nur, wenn **kein** Provider darüber existiert – nicht bei `value={undefined}`.',
    ],
    tags: ['context', 'createContext', 'useContext', 'react-19'],
    difficulty: 2,
    docUrl: 'https://react.dev/reference/react/useContext',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-adept',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-adp-03',
    language: 'react',
    level: 'adept',
    topic: 'Hooks',
    title: 'Custom Hooks (use*-Regeln & Logik-Teilung)',
    prompt: 'Was macht eine Funktion zu einem Custom Hook und teilt er State oder nur zustandsbehaftete Logik?',
    readAloud:
      '„Extrahiere wiederkehrende Hook-Logik in eine Funktion mit Präfix use, damit jede aufrufende Komponente ihren eigenen isolierten Zustand nach demselben Muster erhält.“',
    whyItMatters:
      'Custom Hooks bündeln `useState`, `useEffect` oder Subscriptions sauber hinter einer fachlichen API (z. B. `useOnlineStatus()`, `useDebounce()`) und halten UI-Komponenten schlank.',
    syntax: 'function useToggle(initial = false) { const [on, setOn] = useState(initial); ... }',
    answer:
      'Ein Custom Hook ist eine normale JS-Funktion, deren Name mit `use` beginnt (gefolgt von einem Großbuchstaben) und die andere Hooks aufruft. Wichtig: Custom Hooks teilen **zustandsbehaftete Logik**, nicht denselben State – jeder Aufruf in zwei Komponenten bekommt seinen eigenen unabhängigen Zustand.',
    codeExample: `import { useEffect, useState } from 'react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  return isOnline;
}`,
    pitfalls: [
      'Ohne `use`-Präfix erkennen weder React-Linter noch der React Compiler die Hook-Regeln.',
      'Schreibe keine generischen Lebenszyklus-Wrapper wie `useMount(fn)` – benenne Hooks nach ihrem fachlichen Zweck (`useChatRoom`), damit Dependencies sauber bleiben.',
    ],
    tags: ['custom-hooks', 'hooks', 'reusability', 'architecture'],
    difficulty: 2,
    docUrl: 'https://react.dev/learn/reusing-logic-with-custom-hooks',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-adp-04',
    language: 'react',
    level: 'adept',
    topic: 'Performance',
    title: 'useMemo: Wann Memoisierung wirklich sinnvoll ist',
    prompt: 'Was speichert `useMemo` zwischen und in welchen zwei Fällen lohnt sich der Einsatz tatsächlich?',
    readAloud:
      '„Merke dir das Ergebnis einer reinen Berechnung zwischen Renders und berechne es nur neu, wenn sich ein Wert in der Abhängigkeitsliste ändert.“',
    whyItMatters:
      'Unreflektiertes `useMemo` überall verschlechtert Lesbarkeit und kostet Speicher; gezielt eingesetzt schützt es vor spürbar langsamen Berechnungen und instabilen Objekt-Referenzen.',
    syntax: 'const visibleItems = useMemo(() => filterAndSort(items, query), [items, query]);',
    answer:
      '`useMemo(calculateValue, dependencies)` cacht den *Rückgabewert* einer Berechnung über Re-Renders hinweg, solange sich keine Dependency per `Object.is` ändert. Sinnvoll ist es nur 1) bei nachweislich teuren Berechnungen (z. B. tausende Einträge filtern/sortieren) oder 2) um eine Referenz für `React.memo`-Kinder oder `useEffect`-Dependencies stabil zu halten.',
    codeExample: `import { useMemo } from 'react';

export function FilteredStats({ items, query }: { items: { name: string; price: number }[]; query: string }) {
  const total = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((item) => item.name.toLowerCase().includes(q))
      .reduce((sum, item) => sum + item.price, 0);
  }, [items, query]);

  return <p>Summe: {total} €</p>;
}`,
    pitfalls: [
      'Beim allerersten Render wird `calculateValue` immer ausgeführt; danach nutzt React bei unveränderten Dependencies den Cache.',
      'Der React Compiler automatisiert viele `useMemo`-Fälle – manuelles `useMemo` bleibt dort hilfreich, wo man präzise Kontrolle (z. B. als Dependency) braucht.',
    ],
    tags: ['useMemo', 'performance', 'memoization', 'hooks'],
    difficulty: 2,
    docUrl: 'https://react.dev/reference/react/useMemo',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-adept',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-adp-05',
    language: 'react',
    level: 'adept',
    topic: 'Performance',
    title: 'useCallback & React.memo im Zusammenspiel',
    prompt: 'Warum bringt `useCallback` allein fast nie Geschwindigkeit, solange die Kindkomponente nicht mit `memo` umwickelt ist?',
    readAloud:
      '„Halte eine Funktionsreferenz mit useCallback stabil und umschließe die empfangende Kindkomponente mit memo, damit sie bei unveränderten Props nicht neu rendert.“',
    whyItMatters:
      'Standardmäßig rendert React alle Kindkomponenten mit, sobald der Parent rendert – unabhängig davon, ob ihre Props gleich geblieben sind.',
    syntax: 'const onSelect = useCallback((id) => ..., []);  +  const Row = memo(function Row(...) {});',
    answer:
      '`useCallback(fn, deps)` gibt zwischen Renders dieselbe Funktionsinstanz zurück (äquivalent zu `useMemo(() => fn, deps)`). Da eine Elternkomponente ohne `memo` ihre Kinder ohnehin neu rendert, spart `useCallback` erst dann Renders, wenn das Kind mit `React.memo(...)` geschützt ist oder die Funktion in einer `useEffect`-Dependency-Liste steht.',
    codeExample: `import { memo, useCallback, useState } from 'react';

const ExpensiveButton = memo(function ExpensiveButton({ onSave }: { onSave: () => void }) {
  return <button type="button" onClick={onSave}>Speichern</button>;
});

export function Editor() {
  const [text, setText] = useState('');
  // Referenz bleibt beim Tippen identisch -> ExpensiveButton überspringt Re-Renders
  const handleSave = useCallback(() => {
    console.log('Gespeichert');
  }, []);

  return (
    <div>
      <input value={text} onChange={(e) => setText(e.target.value)} />
      <ExpensiveButton onSave={handleSave} />
    </div>
  );
}`,
    pitfalls: [
      'Reicht ein inline erzeugtes Objekt/Array an derselben `memo`-Komponente vorbei (`style={{ color: "red" }}`), ist der `memo`-Effekt sofort zunichte.',
      'Vergiss keine verwendeten reaktiven Werte in `deps`, sonst liest der Callback veralteten State.',
    ],
    tags: ['useCallback', 'memo', 'performance', 'referential-equality'],
    difficulty: 2,
    docUrl: 'https://react.dev/reference/react/useCallback',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-adp-06',
    language: 'react',
    level: 'adept',
    topic: 'Accessibility',
    title: 'useId() für barrierefreie & SSR-sichere IDs',
    prompt: 'Warum sollst du für `htmlFor` und `aria-describedby` `useId()` statt eines Zählers oder `Math.random()` nutzen?',
    readAloud:
      '„Erzeuge mit useId eine pro Komponente eindeutige, zwischen Server und Browser identische Basis-ID für Label- und ARIA-Verknüpfungen.“',
    whyItMatters:
      'Hardcodierte IDs kollidieren, sobald eine Komponente zweimal auf derselben Seite erscheint; Zufalls-IDs verursachen beim SSR sofort Hydration-Fehler.',
    syntax: 'const id = useId();  ->  <label htmlFor={`${id}-email`}>  <input id={`${id}-email`} />',
    answer:
      '`useId()` generiert eine eindeutige ID-Zeichenkette, die zwischen Server-Rendering (SSR) und Client-Hydration stabil bleibt. Eine einzige `useId()`-Basis-ID lässt sich mit Suffixen (`${id}-name`, `${id}-hint`) für mehrere zusammengehörige Elemente einer Komponente kombinieren.',
    codeExample: `import { useId } from 'react';

export function PasswordField() {
  const id = useId();
  const hintId = \`\${id}-hint\`;

  return (
    <div>
      <label htmlFor={id}>Passwort</label>
      <input id={id} type="password" aria-describedby={hintId} />
      <p id={hintId}>Mindestens 12 Zeichen verwenden.</p>
    </div>
  );
}`,
    pitfalls: [
      'Niemals `useId()` als `key` in Listen verwenden – Listen-Keys müssen aus den stabilen Daten stammen.',
      'In CSS-Selektoren wie `document.querySelector("#" + id)` Vorsicht: die ID enthält Doppelpunkte (`:r1:`), die in CSS ohne `CSS.escape()` ungültig sind.',
    ],
    tags: ['useId', 'accessibility', 'a11y', 'hydration'],
    difficulty: 2,
    docUrl: 'https://react.dev/reference/react/useId',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-specialist',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-adp-07',
    language: 'react',
    level: 'adept',
    topic: 'Effects',
    title: 'useLayoutEffect vs. useEffect',
    prompt: 'Wann musst du zu `useLayoutEffect` greifen und warum blockiert er das Zeichnen durch den Browser?',
    readAloud:
      '„Miss und korrigiere DOM-Geometrie in useLayoutEffect synchron direkt nach dem DOM-Update, noch bevor der Browser das Bild auf den Bildschirm zeichnet.“',
    whyItMatters:
      'Wenn ein Tooltip erst sichtbar falsch positioniert aufblitzt und einen Frame später springt, verhindert `useLayoutEffect` dieses visuelle Flackern.',
    syntax: 'useLayoutEffect(() => { const rect = el.getBoundingClientRect(); ... }, []);',
    answer:
      '`useEffect` läuft asynchron *nachdem* der Browser den Bildschirm gezeichnet (gepaintet) hat. `useLayoutEffect` läuft **synchron** unmittelbar nach den DOM-Mutationen und **vor** dem Browser-Paint. So lassen sich Positionen oder Höhen messen und anpassen, ohne dass der Nutzer ein Flackern sieht.',
    codeExample: `import { useLayoutEffect, useRef, useState } from 'react';

export function MeasuredBox({ text }: { text: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useLayoutEffect(() => {
    if (boxRef.current) {
      setHeight(boxRef.current.getBoundingClientRect().height);
    }
  }, [text]);

  return <div ref={boxRef}>{text} (Höhe: {Math.round(height)}px)</div>;
}`,
    pitfalls: [
      'Teure Logik in `useLayoutEffect` verzögert den gesamten Browser-Paint und macht die UI träge – im Zweifel immer `useEffect` vorziehen.',
      'Beim Server-Side Rendering (SSR) läuft `useLayoutEffect` nicht und gibt eine Entwickler-Warnung aus.',
    ],
    tags: ['useLayoutEffect', 'useEffect', 'dom-measurement', 'paint'],
    difficulty: 2,
    docUrl: 'https://react.dev/reference/react/useLayoutEffect',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-adp-08',
    language: 'react',
    level: 'adept',
    topic: 'Code-Splitting',
    title: 'React.lazy() & <Suspense> für verzögertes Laden',
    prompt: 'Wie lädst du schwere Komponenten erst bei Bedarf nach und zeigst währenddessen ein deklaratives Lade-Fallback?',
    readAloud:
      '„Lade ein Modul mit lazy erst beim ersten Rendern nach und fange die Wartezeit mit einer umgebenden Suspense-Grenze samt Fallback-UI auf.“',
    whyItMatters:
      'Große Editoren, Diagramme oder Admin-Ansichten vergrößern sonst das Start-Bundle unnötig und verlangsamen den ersten Seitenaufruf.',
    syntax: 'const Chart = lazy(() => import("./Chart"));  <Suspense fallback={<Spinner />}><Chart /></Suspense>',
    answer:
      '`lazy(load)` nimmt eine Funktion entgegen, die einen dynamischen `import()` liefert (Standard-Export erforderlich), und lädt den Code erst beim ersten Render-Versuch. Während das Chunk-Bundle lädt, pausiert (suspendiert) die Komponente, und das nächste umgebende `<Suspense fallback={...}>` zeigt das Lade-UI an.',
    codeExample: `import { lazy, Suspense } from 'react';

const MarkdownPreview = lazy(() => import('./MarkdownPreview'));

export function PreviewPane({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <Suspense fallback={<p role="status">Vorschau wird geladen…</p>}>
      <MarkdownPreview />
    </Suspense>
  );
}`,
    pitfalls: [
      '`lazy()` immer auf Modul-Ebene außerhalb von Komponenten deklarieren – niemals innerhalb einer Komponente, sonst wird der State bei jedem Render zurückgesetzt.',
      'Die geladene Datei muss einen `default` Export besitzen (oder per `.then(m => ({ default: m.Named }))` umgewandelt werden).',
    ],
    tags: ['lazy', 'suspense', 'code-splitting', 'performance'],
    difficulty: 2,
    docUrl: 'https://react.dev/reference/react/lazy',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-adp-09',
    language: 'react',
    level: 'adept',
    topic: 'DOM-Portale',
    title: 'createPortal() für Modals & Overlays',
    prompt: 'Wie renderst du ein Modal physisch in `document.body`, obwohl es logisch Teil einer tief verschachtelten React-Komponente bleibt?',
    readAloud:
      '„Leite die gerenderten Kindelemente mit createPortal in einen anderen DOM-Container um, während Context und React-Events weiter durch den React-Baum wandern.“',
    whyItMatters:
      'Parent-Container mit `overflow: hidden` oder eigenem `z-index`-Stacking-Context würden Modals und Tooltips sonst abschneiden oder verdecken.',
    syntax: 'createPortal(<ModalContent />, document.body)',
    answer:
      '`createPortal(children, domNode)` (aus `react-dom`) rendert die JSX-Kinder in einen beliebigen anderen DOM-Knoten statt in den DOM-Elternknoten. Entscheidend: Für React bleibt das Portal ein ganz normales Kind – Context-Werte und synthetische Events bubbeln weiter entlang des **React-Komponentenbaums**, nicht des DOM-Baums.',
    codeExample: `import { createPortal } from 'react-dom';

export function ToastBanner({ message }: { message: string }) {
  return createPortal(
    <div role="status" className="toast">
      {message}
    </div>,
    document.body,
  );
}`,
    pitfalls: [
      'Weil Events auch über das Portal hinweg im React-Baum nach oben bubbeln, kann ein Klick im Modal versehentlich einen `onClick`-Handler auf der Eltern-Card auslösen.',
      'Auf dem Server (SSR) existiert `document.body` nicht – Portale erst nach dem Mount oder sicher auf dem Client rendern.',
    ],
    tags: ['createPortal', 'react-dom', 'modal', 'events'],
    difficulty: 2,
    docUrl: 'https://react.dev/reference/react-dom/createPortal',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-adp-10',
    language: 'react',
    level: 'adept',
    topic: 'Regeln',
    title: 'Rules of Hooks (Top-Level & React-Funktionen)',
    prompt: 'Welche zwei unumstößlichen Regeln gelten für jeden React-Hook-Aufruf – und warum technisch?',
    readAloud:
      '„Rufe Hooks immer ganz oben in der Komponente oder einem Custom Hook auf – niemals nach einem vorzeitigen Return, in Bedingungen oder in Schleifen.“',
    whyItMatters:
      'React ordnet State-Zellen intern anhand der exakten **Aufrufreihenfolge** beim Rendern zu. Verschiebt sich diese Reihenfolge, bekommt `useState` die Daten eines anderen Hooks.',
    syntax: 'Top-Level vor jedem early return  +  nur in React-Komponenten oder use*-Hooks',
    answer:
      '1) **Nur auf oberster Ebene (Top-Level) aufrufen:** Keine Hooks in `if`-Bedingungen, Schleifen, `try/catch` oder verschachtelten Funktionen, und immer **vor** jedem frühen `return`. 2) **Nur aus React-Funktionen aufrufen:** Entweder aus einer Funktionskomponente oder aus einem Custom Hook (`use*`), nie aus normalen Hilfsfunktionen oder Event-Handlern.',
    codeExample: `import { useState } from 'react';

export function ProfileGate({ isLoggedIn }: { isLoggedIn: boolean }) {
  // RICHTIG: Hook steht immer vor dem bedingten return
  const [expanded, setExpanded] = useState(false);

  if (!isLoggedIn) {
    return <p>Bitte anmelden.</p>;
  }

  return (
    <button type="button" onClick={() => setExpanded((e) => !e)}>
      {expanded ? 'Weniger' : 'Mehr'}
    </button>
  );
}`,
    pitfalls: [
      'Ein frühes `if (!item) return null;` *vor* einem `useState` oder `useEffect` bricht die Hooks-Reihenfolge, sobald `item` eintrifft.',
      'Hinweis: Das neue React-19-API `use()` ist kein Hook und darf als Ausnahme auch in `if`-Zweigen aufgerufen werden.',
    ],
    tags: ['rules-of-hooks', 'hooks', 'architecture', 'eslint'],
    difficulty: 2,
    docUrl: 'https://react.dev/reference/rules/rules-of-hooks',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },

  // =========================================================================
  // SPECIALIST (8 Karten, difficulty: 2)
  // =========================================================================
  {
    id: 'react-spc-01',
    language: 'react',
    level: 'specialist',
    topic: 'Fehlertoleranz',
    title: 'Error Boundaries (getDerivedStateFromError & componentDidCatch)',
    prompt: 'Wie fängst du Render-Fehler in einem Teilbaum ab und welche Fehler fängt eine Error Boundary NICHT?',
    readAloud:
      '„Definiere eine Klassenkomponente mit getDerivedStateFromError zum Umschalten auf ein Fallback-UI und componentDidCatch zum Protokollieren des Fehlers.“',
    whyItMatters:
      'Ohne Error Boundary reißt ein einziger JavaScript-Fehler in einem Widget die gesamte React-Anwendung mit in einen weißen Bildschirm.',
    syntax: 'static getDerivedStateFromError(error) { return { hasError: true }; }',
    answer:
      'Eine Error Boundary ist eine Klassenkomponente mit `static getDerivedStateFromError(error)` (setzt den Fehler-State für den Fallback-Render) und optional `componentDidCatch(error, info)` (z. B. für Fehler-Logging). Es gibt bisher keinen eingebauten Hook-Ersatz dafür. Nicht gefangen werden Fehler in Event-Handlern, asynchronem Code (`setTimeout`) und während SSR.',
    codeExample: `import { Component, type ReactNode } from 'react';

interface State { hasError: boolean }

export class WidgetBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error('Render-Fehler:', error, info.componentStack);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}`,
    pitfalls: [
      'Fehler innerhalb der Error Boundary selbst (also in ihrer eigenen `render()`-Methode) werden nicht von ihr gefangen, sondern nur von einer darüberliegenden Boundary.',
      'Fehler in `onClick`-Handlern müssen weiterhin mit normalem `try/catch` behandelt werden.',
    ],
    tags: ['error-boundary', 'class-component', 'resilience', 'fallback'],
    difficulty: 2,
    docUrl: 'https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-spc-02',
    language: 'react',
    level: 'specialist',
    topic: 'React 19 Refs',
    title: 'React 19: ref als normale Prop & Ref-Cleanup',
    prompt: 'Was ändert sich in React 19 beim Weiterreichen von `ref` an Funktionskomponenten und was kann ein Ref-Callback zusätzlich zurückgeben?',
    readAloud:
      '„Nimm ref in React 19 einfach wie jede andere Prop in den Parametern entgegen und gib aus Callback-Refs optional eine Cleanup-Funktion zurück.“',
    whyItMatters:
      'Der jahrelange `forwardRef`-Boilerplate entfällt komplett, und Callback-Refs können Observer oder Listener sauber beim Unmount abbauen.',
    syntax: 'function MyInput({ placeholder, ref }: Props) { return <input ref={ref} placeholder={placeholder} />; }',
    answer:
      'Ab React 19 akzeptieren Funktionskomponenten `ref` direkt als reguläre Prop – `forwardRef` wird nicht mehr benötigt und gilt als veraltet (deprecated). Zusätzlich dürfen Callback-Refs `ref={(el) => { ... return () => cleanup(); }}` eine Cleanup-Funktion zurückgeben, die beim Entfernen des Elements läuft.',
    codeExample: `import type { Ref } from 'react';

export function TextField({ label, ref }: { label: string; ref?: Ref<HTMLInputElement> }) {
  return (
    <label>
      {label}
      <input ref={ref} />
    </label>
  );
}

// Callback-Ref mit React-19-Cleanup:
// <div ref={(node) => { const obs = new ResizeObserver(...); obs.observe(node); return () => obs.disconnect(); }} />`,
    pitfalls: [
      'Wenn du eine Cleanup-Funktion aus einem Callback-Ref zurückgibst, ruft React beim Entfernen nicht mehr `ref(null)` auf, sondern die Cleanup-Funktion.',
      'Achte bei implizitem Arrow-Return (`ref={(el) => el?.focus()}`) in TypeScript darauf, geschweifte Klammern zu nutzen, da ein zurückgegebener Nicht-Funktionswert einen Fehler auslöst.',
    ],
    tags: ['ref', 'forwardRef', 'react-19', 'cleanup'],
    difficulty: 2,
    docUrl: 'https://react.dev/blog/2024/12/05/react-19#ref-as-a-prop',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-spc-03',
    language: 'react',
    level: 'specialist',
    topic: 'Concurrent UI',
    title: 'useTransition: Nicht-blockierende UI-Updates',
    prompt: 'Wie hältst du Eingabefelder oder Tabs butterweich reaktionsfähig, während ein State-Update einen langsamen Teilbaum neu rendert?',
    readAloud:
      '„Markiere ein nicht-dringliches State-Update mit startTransition als unterbrechbar und zeige mit isPending dezent an, dass die Hintergrundaktualisierung läuft.“',
    whyItMatters:
      'Dringende Eingaben (Tippen, Klicken) werden nicht mehr von langsamen Filter- oder Tab-Renders blockiert – und veraltete Transitions werden bei neuen Klicks automatisch abgebrochen.',
    syntax: 'const [isPending, startTransition] = useTransition();',
    answer:
      '`useTransition()` liefert `[isPending, startTransition]`. State-Updates innerhalb von `startTransition(() => { ... })` (in React 19 auch `async` Funktionen!) werden als niedrigpriorisierte Transition ausgeführt: React kann sie im Hintergrund unterbrechen, sobald der Nutzer weiter tippt oder klickt. `isPending` zeigt an, ob eine Transition noch läuft.',
    codeExample: `import { useState, useTransition } from 'react';

export function TabSwitcher() {
  const [tab, setTab] = useState('overview');
  const [isPending, startTransition] = useTransition();

  function selectTab(nextTab: string) {
    startTransition(() => {
      setTab(nextTab);
    });
  }

  return (
    <div>
      <button onClick={() => selectTab('details')}>
        Details {isPending ? '…' : ''}
      </button>
      <p>Aktiver Tab: {tab}</p>
    </div>
  );
}`,
    pitfalls: [
      'Den kontrollierten `value`-State eines `<input>` **nicht** in `startTransition` setzen – das Tippen selbst ist dringend und muss synchron aktualisiert werden!',
      'In React 19 werden State-Updates *nach* einem `await` in einer async Transition aktuell nicht automatisch weiter als Transition markiert – dort ggf. erneut in `startTransition` kapseln.',
    ],
    tags: ['useTransition', 'concurrent', 'isPending', 'responsiveness'],
    difficulty: 2,
    docUrl: 'https://react.dev/reference/react/useTransition',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-specialist',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-spc-04',
    language: 'react',
    level: 'specialist',
    topic: 'Concurrent UI',
    title: 'useDeferredValue für verzögertes Rendern von Props',
    prompt: 'Wann nutzt du `useDeferredValue(value)` statt `useTransition` – und wie harmoniert es mit `memo` und `<Suspense>`?',
    readAloud:
      '„Erzeuge mit useDeferredValue eine leicht verzögerte Kopie eines Wertes, damit React zuerst dringende Updates zeichnet und die teure Liste unterbrechbar nachzieht.“',
    whyItMatters:
      'Wenn du einen Wert nur als Prop empfängst und den State-Setter gar nicht kontrollierst, kannst du kein `startTransition` herumwickeln – genau dafür gibt es `useDeferredValue`.',
    syntax: 'const deferredQuery = useDeferredValue(query, initialValue?);',
    answer:
      '`useDeferredValue(value)` liefert beim Update zunächst noch den *alten* Wert zurück und plant im Hintergrund einen unterbrechbaren Re-Render mit dem neuen Wert ein. Damit das teure Kind nicht trotzdem sofort doppelt rendert, sollte es mit `React.memo` geschützt sein und `deferredQuery` als Prop erhalten. Wenn die verzögerte Ansicht suspendiert, bleibt der alte Wert sichtbar statt eines `<Suspense>`-Fallbacks.',
    codeExample: `import { memo, useDeferredValue, useState } from 'react';

const SlowList = memo(function SlowList({ query }: { query: string }) {
  return <p>Ergebnisse für: {query}</p>;
});

export function SearchPage() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const isStale = query !== deferredQuery;

  return (
    <div>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <div style={{ opacity: isStale ? 0.6 : 1 }}>
        <SlowList query={deferredQuery} />
      </div>
    </div>
  );
}`,
    pitfalls: [
      'Ohne `memo` auf der teuren Kindkomponente bringt `useDeferredValue` kaum etwas, weil das Kind bereits beim dringenden Render mitläuft.',
      'Anders als festes Debouncing von z. B. 300ms passt sich `useDeferredValue` dynamisch an die CPU-Geschwindigkeit des Geräts an.',
    ],
    tags: ['useDeferredValue', 'concurrent', 'performance', 'memo'],
    difficulty: 2,
    docUrl: 'https://react.dev/reference/react/useDeferredValue',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-spc-05',
    language: 'react',
    level: 'specialist',
    topic: 'Komponenten-Patterns',
    title: 'Compound Components Pattern',
    prompt: 'Wie baust du Komponenten-Familien wie `<Tabs><Tabs.List><Tabs.Tab /></Tabs.List></Tabs>`, die ihren Zustand unsichtbar teilen?',
    readAloud:
      '„Verbinde zusammengehörige Unterkomponenten über einen gemeinsamen internen Context, sodass der Aufrufer den Aufbau flexibel anordnen kann ohne Zustand durchzureichen.“',
    whyItMatters:
      'Statt einer monolithischen Komponente mit 20 Konfigurations-Props erhalten Aufrufer volle Kontrolle über Markup, Reihenfolge und Styling – wie bei `<select>` und `<option>`.',
    syntax: '<Tabs defaultTab="a"><Tabs.Tab id="a">A</Tabs.Tab><Tabs.Panel id="a">...</Tabs.Panel></Tabs>',
    answer:
      'Beim Compound-Components-Pattern hält die Hauptkomponente (`Tabs`) den Zustand und stellt ihn über einen privaten Context bereit. Unterkomponenten (`Tabs.Tab`, `Tabs.Panel`) greifen über einen Custom Hook auf diesen Context zu und werfen eine klare Fehlermeldung, falls sie außerhalb von `<Tabs>` verwendet werden.',
    codeExample: `import { createContext, useContext, useState, type ReactNode } from 'react';

const TabsCtx = createContext<{ active: string; setActive: (id: string) => void } | null>(null);

function Tabs({ initial, children }: { initial: string; children: ReactNode }) {
  const [active, setActive] = useState(initial);
  return <TabsCtx value={{ active, setActive }}>{children}</TabsCtx>;
}

Tabs.Tab = function Tab({ id, children }: { id: string; children: ReactNode }) {
  const ctx = useContext(TabsCtx);
  if (!ctx) throw new Error('Tabs.Tab muss innerhalb von <Tabs> liegen');
  return <button aria-selected={ctx.active === id} onClick={() => ctx.setActive(id)}>{children}</button>;
};`,
    pitfalls: [
      'Ohne Prüfung auf `null` im Context-Hook liefert ein fehlplatzierter Einsatz schwer verständliche `Cannot read properties of null`-Fehler.',
      'Wenn sich viele Daten im Context oft ändern, sollten häufig wechselnde Werte und stabile Setter-Callbacks getrennt werden.',
    ],
    tags: ['compound-components', 'patterns', 'context', 'api-design'],
    difficulty: 2,
    docUrl: 'https://react.dev/learn/scaling-up-with-reducer-and-context',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-specialist',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-spc-06',
    language: 'react',
    level: 'specialist',
    topic: 'Komponenten-Patterns',
    title: 'Render Props & Headless-Komponenten',
    prompt: 'Wann nutzt man heute noch Render-Prop-Funktionen oder Headless-Patterns statt Custom Hooks?',
    readAloud:
      '„Übergib eine Funktion als Prop oder children, die den verwalteten Zustand und Event-Props entgegennimmt und das konkrete Aussehen selbst rendert.“',
    whyItMatters:
      'Headless-UI-Bibliotheken trennen Barrierefreiheit, Tastaturnavigation und Zustand vollständig vom CSS – besonders dort, wo Listen-Items oder Scopes eigene Render-Kontexte brauchen.',
    syntax: '<DataFilter items={list}>{(filtered) => <CustomTable rows={filtered} />}</DataFilter>',
    answer:
      'Eine Render Prop ist eine Prop (oft `render` oder `children` als Funktion), die eine Komponente aufruft, um UI anhand interner Daten/Zustände zu erzeugen. Während einfache Logik heute meist als Custom Hook endet, bleiben Render Props / Headless Patterns stark bei virtuellen Listen, Drag-&-Drop-Zonen oder UI-Primitives, bei denen JSX-Kontext gekapselt wird.',
    codeExample: `import { useState, type ReactNode } from 'react';

export function Disclosure({
  children,
}: {
  children: (api: { isOpen: boolean; toggle: () => void }) => ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return <>{children({ isOpen, toggle: () => setIsOpen((o) => !o) })}</>;
}

// Nutzung: <Disclosure>{({ isOpen, toggle }) => <button onClick={toggle}>{isOpen ? 'Zu' : 'Auf'}</button>}</Disclosure>`,
    pitfalls: [
      'Wenn die Render-Funktion bei jedem Render neu als anonyme Funktion entsteht, kann eine reine `memo`-Kindkomponente im Inneren nicht mehr einfach über Props-Vergleich optimiert werden.',
      'Prüfe bei reiner Zustandslogik ohne eigene DOM-Grenze immer zuerst, ob ein Custom Hook schlichter ist.',
    ],
    tags: ['render-props', 'headless', 'patterns', 'composition'],
    difficulty: 2,
    docUrl: 'https://react.dev/learn/reusing-logic-with-custom-hooks',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-spc-07',
    language: 'react',
    level: 'specialist',
    topic: 'Entwicklung & Debugging',
    title: '<StrictMode> Double-Invocation verstehen',
    prompt: 'Warum ruft `<StrictMode>` Komponenten, Reducer und Effects im Entwicklungsmodus zweimal auf?',
    readAloud:
      '„StrictMode führt reine Funktionen und Effect-Mount-Zyklen in der Entwicklung absichtlich doppelt aus, um versteckte Seiteneffekte und fehlende Cleanups sofort aufzudecken.“',
    whyItMatters:
      'Viele Entwickler schalten `<StrictMode>` frustriert ab statt den Bug zu beheben – dabei schützt er genau vor Bugs, die im Concurrent Rendering oder beim schnellen Hin-und-Her-Navigieren in Produktion knallen.',
    syntax: '<StrictMode><App /></StrictMode>',
    answer:
      '`<StrictMode>` ist ein reines Entwickler-Werkzeug (in Production-Builds komplett inaktiv). Es ruft 1) Komponenten-Bodies, State-Initializer/Updater und `useMemo` zweimal auf, um fehlende Reinheit (z. B. Push auf ein Prop-Array) aufzudecken, und 2) führt `setup -> cleanup -> setup` bei `useEffect` aus, um fehlende Cleanup-Logik sichtbar zu machen.',
    codeExample: `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// In dev laufen Render & Effect-Mount-Cleanup-Remount doppelt,
// im Production-Build entsteht keinerlei Zusatzaufwand.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);`,
    pitfalls: [
      'Wenn eine Liste im Dev doppelte Einträge zeigt, wurde fast immer im Render oder Reducer direkt ein Array/Objekt mutiert oder ein Effect ohne Cleanup geschrieben.',
      'Ein Effect, der einen API-POST zum Kaufen auslöst, gehört nicht in `useEffect`, sondern in den `onClick`-Handler – genau das deckt `StrictMode` auf.',
    ],
    tags: ['StrictMode', 'purity', 'cleanup', 'debugging'],
    difficulty: 2,
    docUrl: 'https://react.dev/reference/react/StrictMode',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-spc-08',
    language: 'react',
    level: 'specialist',
    topic: 'Performance',
    title: 'Avoid Re-Renders: State Colocation & Children-Trick',
    prompt: 'Welche zwei strukturellen Muster vermeiden teure Re-Renders oft ganz ohne `memo` oder `useMemo`?',
    readAloud:
      '„Schiebe schnellen Zustand möglichst tief in eigene Teilkomponenten (State Colocation) oder hebe teure Kinder über children nach oben heraus.“',
    whyItMatters:
      'Saubere Komponentenstruktur beseitigt unnötige Re-Renders dauerhaft an der Wurzel statt Symptome nachträglich mit Memo-Hooks zuzukleben.',
    syntax: '<MouseTracker><ExpensiveTree /></MouseTracker>',
    answer:
      '1) **State Colocation (Move State Down):** Wenn nur ein kleiner Teil (z. B. ein Suchfeld oder Tooltip) State braucht, lagere ihn in eine eigene Kindkomponente aus, damit die große Elternseite gar nicht erst neu rendert. 2) **Lift Content Up (`children`):** Hält eine Wrapper-Komponente häufig ändernden State (z. B. Scroll-Position), übergebe den teuren Inhalt als `children` von außen – da `children` vom Parent unverändert bleibt, überspringt React dessen Re-Render.',
    codeExample: `import { useState, type ReactNode } from 'react';

function ScrollWrapper({ children }: { children: ReactNode }) {
  const [y, setY] = useState(0);
  // Ändert sich y, rendert ScrollWrapper neu – aber children behält dieselbe Referenz!
  return (
    <div onScroll={(e) => setY(e.currentTarget.scrollTop)} data-scroll={y}>
      {children}
    </div>
  );
}

export function Page({ heavyChart }: { heavyChart: ReactNode }) {
  return <ScrollWrapper>{heavyChart}</ScrollWrapper>;
}`,
    pitfalls: [
      'Schreibt man `<HeavyChart />` *direkt* innerhalb von `ScrollWrapper` statt als `children`, wird es bei jedem `setY` wieder neu erzeugt und mitgerendert.',
      'Erst messen (React DevTools Profiler), dann optimieren – nicht blind jede Komponente in `memo` einpacken.',
    ],
    tags: ['performance', 'state-colocation', 'children', 're-renders'],
    difficulty: 2,
    docUrl: 'https://react.dev/learn/render-and-commit',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-specialist',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },

  // =========================================================================
  // MASTER (7 Karten, difficulty: 3)
  // =========================================================================
  {
    id: 'react-mst-01',
    language: 'react',
    level: 'master',
    topic: 'React 19 Actions',
    title: 'useActionState: Form-State & Pending aus einer Hand',
    prompt: 'Wie ersetzt `useActionState` manuelle `isLoading`-/Error-States bei asynchronen Formular-Aktionen in React 19?',
    readAloud:
      '„Verbinde mit useActionState eine asynchrone Action-Funktion mit einem Startzustand und erhalte aktuellen Rückgabewert, gebundene formAction und isPending zurück.“',
    whyItMatters:
      'Kein manuelles `try/catch/finally` mit drei getrennten `useState`-Aufrufen mehr – Fehler, Erfolg und Ladezustand bleiben exakt synchronisiert.',
    syntax: 'const [state, formAction, isPending] = useActionState(fn, initialState, permalink?);',
    answer:
      '`useActionState(actionFn, initialState, permalink?)` (früher canary `useFormState`) liefert `[state, dispatchAction, isPending]`. Beim Absenden von `<form action={formAction}>` ruft React `actionFn(previousState, formData)` auf. Während die asynchrone Funktion läuft, ist `isPending === true`; ihr Rückgabewert wird zum neuen `state`.',
    codeExample: `import { useActionState } from 'react';

async function saveName(_prev: { error: string | null }, formData: FormData) {
  const name = String(formData.get('name') ?? '').trim();
  if (!name) return { error: 'Name darf nicht leer sein.' };
  await new Promise((r) => setTimeout(r, 300));
  return { error: null };
}

export function ProfileForm() {
  const [state, formAction, isPending] = useActionState(saveName, { error: null });
  return (
    <form action={formAction}>
      <input name="name" />
      <button type="submit" disabled={isPending}>{isPending ? 'Speichere…' : 'Speichern'}</button>
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}`,
    pitfalls: [
      'Achtung bei der Signatur: Die Action erhält als **erstes** Argument `previousState` und erst als **zweites** Argument `formData` (anders als eine einfache `<form action={fn}>`, die direkt `formData` bekommt).',
      'Beim Wechsel auf `useActionState` immer das alte `react-dom`-`useFormState` entfernen.',
    ],
    tags: ['useActionState', 'react-19', 'forms', 'actions', 'isPending'],
    difficulty: 3,
    docUrl: 'https://react.dev/reference/react/useActionState',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-master',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-mst-02',
    language: 'react',
    level: 'master',
    topic: 'React 19 Actions',
    title: 'useOptimistic: Sofortiges UI-Feedback mit Rollback',
    prompt: 'Wie zeigst du eine Änderung sofort während eines laufenden Requests an und lässt sie bei Fehlern automatisch zurückrollen?',
    readAloud:
      '„Leite aus dem echten Zustand über useOptimistic eine optimistische Vorschau ab, die während einer laufenden Transition sofort greift und danach automatisch mit der Wahrheit verschmilzt.“',
    whyItMatters:
      'Likes, Chat-Nachrichten oder Checkboxen fühlen sich ohne Wartezeit verzögerungsfrei an, ohne dass du fehleranfällige Rollback-Logik von Hand schreiben musst.',
    syntax: 'const [optimisticState, addOptimistic] = useOptimistic(state, updateFn);',
    answer:
      '`useOptimistic(passthrough, (currentState, optimisticValue) => ...)` spiegelt normalerweise `passthrough` wider. Sobald innerhalb einer laufenden Action/Transition `addOptimistic(val)` aufgerufen wird, berechnet `updateFn` sofort die Vorschau-Ansicht. Sobald die Action abgeschlossen ist (Erfolg oder Fehler), verwirft React die Vorschau und zeigt automatisch wieder den echten `state`.',
    codeExample: `import { useOptimistic, useState, startTransition } from 'react';

export function LikeCounter() {
  const [likes, setLikes] = useState(10);
  const [optimisticLikes, addOptimisticLike] = useOptimistic(
    likes,
    (current, delta: number) => current + delta,
  );

  function handleLike() {
    startTransition(async () => {
      addOptimisticLike(1);
      await new Promise((r) => setTimeout(r, 400));
      setLikes((n) => n + 1);
    });
  }

  return <button type="button" onClick={handleLike}>Likes: {optimisticLikes}</button>;
}`,
    pitfalls: [
      '`addOptimistic` wirkt nur während einer laufenden Transition / Form-Action – ein Aufruf außerhalb ohne Transition führt zu einer Warnung und sofortigem Rücksprung.',
      'Schlägt der Request fehl, sollte man zusätzlich eine Fehlermeldung setzen, da der stille Rollback allein dem Nutzer den Grund nicht erklärt.',
    ],
    tags: ['useOptimistic', 'react-19', 'optimistic-ui', 'transitions'],
    difficulty: 3,
    docUrl: 'https://react.dev/reference/react/useOptimistic',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-master',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-mst-03',
    language: 'react',
    level: 'master',
    topic: 'React 19 Actions',
    title: 'useFormStatus (react-dom) im Formular-Kind',
    prompt: 'Warum liefert `useFormStatus()` in derselben Komponente wie `<form>` immer `pending: false`?',
    readAloud:
      '„Lies mit useFormStatus aus react-dom den Sende-Status des nächsthöheren Eltern-Formulars aus – immer aus einer eigenen Kindkomponente heraus.“',
    whyItMatters:
      'Design-System-Buttons (`<SubmitButton />`) können automatisch deaktiviert werden und Spinner anzeigen, ohne dass jedes Formular `isPending` per Prop durchreichen muss.',
    syntax: 'import { useFormStatus } from "react-dom";  const { pending, data, method, action } = useFormStatus();',
    answer:
      '`useFormStatus()` (Import aus `react-dom`, nicht `react`) liefert `{ pending, data, method, action }` über die aktuell laufende Submission des **übergeordneten** `<form>`. Es verfolgt bewusst nur Eltern-`<form>`-Elemente – niemals ein `<form>`, das in derselben Komponente gerendert wird.',
    codeExample: `import { useFormStatus } from 'react-dom';

function SubmitButton() {
  // Funktioniert nur, weil SubmitButton als Kind IN <form> gerendert wird!
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? 'Wird gesendet…' : 'Absenden'}
    </button>
  );
}

export function NewsletterForm({ action }: { action: (fd: FormData) => Promise<void> }) {
  return (
    <form action={action}>
      <input name="email" type="email" required />
      <SubmitButton />
    </form>
  );
}`,
    pitfalls: [
      'Der häufigste Fehler: `useFormStatus()` in derselben Komponente aufrufen, die `<form>` rendert – dann bleibt `pending` stets `false`.',
      'Funktioniert nur mit `<form action={fn}>` (Transitions), nicht bei klassischem `<form onSubmit={...}>` ohne Transition.',
    ],
    tags: ['useFormStatus', 'react-dom', 'react-19', 'forms'],
    difficulty: 3,
    docUrl: 'https://react.dev/reference/react-dom/hooks/useFormStatus',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-mst-04',
    language: 'react',
    level: 'master',
    topic: 'React 19 APIs',
    title: 'Die use()-API für Promises & bedingten Context',
    prompt: 'Was unterscheidet `use(resource)` in React 19 fundamental von allen klassischen Hooks wie `useContext`?',
    readAloud:
      '„Lies ein Promise oder einen Context mit use() direkt im Render – und im Gegensatz zu Hooks darf use() auch innerhalb von if-Bedingungen und Schleifen stehen.“',
    whyItMatters:
      'Mit `use(promise)` lassen sich gestreamte Server-Promises direkt im Client unter `<Suspense>` auflösen, und Context kann bedingt nach einem Early-Return gelesen werden.',
    syntax: 'const value = use(promiseOrContext);',
    answer:
      '`use` ist eine React-API (kein Hook) zum Auslesen von **Promises** oder **Context**. Anders als Hooks darf `use()` innerhalb von `if`-Zweigen und `for`-Schleifen aufgerufen werden (weiterhin aber nur innerhalb von Komponenten oder Hooks). Übergibt man ein Promise, suspendiert die Komponente bis zum Auflösen und arbeitet nahtlos mit `<Suspense>` und Error Boundaries zusammen.',
    codeExample: `import { Suspense, use, createContext } from 'react';

const ThemeCtx = createContext('light');

function MessageView({ messagePromise, showTheme }: { messagePromise: Promise<string>; showTheme: boolean }) {
  const message = use(messagePromise);
  // Bedingtes Lesen eines Contexts – mit useContext wäre das verboten!
  const theme = showTheme ? use(ThemeCtx) : 'none';
  return <p data-theme={theme}>{message}</p>;
}

export function Wrapper({ p }: { p: Promise<string> }) {
  return (
    <Suspense fallback={<p>Lade Nachricht…</p>}>
      <MessageView messagePromise={p} showTheme />
    </Suspense>
  );
}`,
    pitfalls: [
      'Erzeuge das Promise **nicht** direkt in derselben Client-Komponente beim Rendern – sonst entsteht bei jedem Render ein neues Promise und eine Suspense-Endlosschleife. Übergebe ein gecachtes Promise oder eines aus einer Server Component.',
      '`use()` darf nicht innerhalb eines `try/catch`-Blocks aufgerufen werden – für Fehler nutzt man stattdessen eine Error Boundary oder `promise.catch()`.',
    ],
    tags: ['use', 'react-19', 'suspense', 'promises', 'context'],
    difficulty: 3,
    docUrl: 'https://react.dev/reference/react/use',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-mst-05',
    language: 'react',
    level: 'master',
    topic: 'Externe Stores',
    title: 'useSyncExternalStore gegen Tearing',
    prompt: 'Warum reicht ein `useEffect`-Abo für externe globale Stores im Concurrent Rendering nicht mehr aus und wie löst `useSyncExternalStore` das?',
    readAloud:
      '„Abonniere einen externen Zustand über subscribe und getSnapshot mit useSyncExternalStore, damit alle Komponenten im selben Render-Durchlauf garantiert dieselbe Momentaufnahme sehen.“',
    whyItMatters:
      'Ohne `useSyncExternalStore` kann eine mutierte externe Quelle während eines unterbrochenen Renders zu „Tearing“ führen: Zwei Komponenten zeigen im selben Frame unterschiedliche Werte.',
    syntax: 'const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?);',
    answer:
      '`useSyncExternalStore` bindet externe Datenquellen (State-Libraries, `navigator.onLine`, `matchMedia`) sicher an Concurrent React an. Es erwartet `subscribe(callback)` (gibt Unsubscribe zurück), `getSnapshot()` (liefert den aktuellen unveränderlichen Wert) und optional `getServerSnapshot()` für SSR/Hydration.',
    codeExample: `import { useSyncExternalStore } from 'react';

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

export function NetworkBadge() {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true, // Server-Snapshot
  );
  return <span>{isOnline ? 'Online' : 'Offline'}</span>;
}`,
    pitfalls: [
      '`getSnapshot()` muss bei unverändertem Store zwingend denselben gecachten Wert (`Object.is`) zurückgeben – wer jedes Mal ein neues `{ ... }` baut, verursacht eine Endlosschleife!',
      'Wenn ein Store per `useSyncExternalStore` während einer Transition mutiert, fällt React für Konsistenz auf synchrones Rendern zurück.',
    ],
    tags: ['useSyncExternalStore', 'tearing', 'concurrent', 'external-store'],
    difficulty: 3,
    docUrl: 'https://react.dev/reference/react/useSyncExternalStore',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-grandmaster',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-mst-06',
    language: 'react',
    level: 'master',
    topic: 'DOM-Synchronisation',
    title: 'flushSync() als Notbremse (react-dom)',
    prompt: 'Wann zwingst du React mit `flushSync` zu einem sofortigen DOM-Update und welche Nachteile hat das?',
    readAloud:
      '„Umwickle ein State-Update mit flushSync, wenn direkt in der nächsten Codezeile das aktualisierte DOM etwa zum Scrollen oder Drucken bereitstehen muss.“',
    whyItMatters:
      'Da React State-Updates bündelt und asynchron committet, sieht ein direkter DOM-Zugriff unmittelbar nach `setState` noch den alten DOM.',
    syntax: 'import { flushSync } from "react-dom";  flushSync(() => setItems(...));',
    answer:
      '`flushSync(callback)` aus `react-dom` zwingt React dazu, alle State-Updates innerhalb des Callbacks sofort synchron zu rendern und in den DOM zu schreiben, sobald `flushSync` zurückkehrt. Es ist eine seltene Notlösung für imperative Browser-APIs (z. B. `window.print()`, sofortiges Scrollen ans Ende einer neu gerenderten Chat-Liste).',
    codeExample: `import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

export function ChatFeed() {
  const [messages, setMessages] = useState<string[]>(['Hallo']);
  const listRef = useRef<HTMLUListElement>(null);

  function addMessage(text: string) {
    flushSync(() => {
      setMessages((prev) => [...prev, text]);
    });
    // DOM enthält die neue Nachricht bereits garantiert
    listRef.current?.lastElementChild?.scrollIntoView({ behavior: 'smooth' });
  }

  return <button onClick={() => addMessage('Neu')}>Senden</button>;
}`,
    pitfalls: [
      '`flushSync` hebelt Batching und Concurrent-Priorisierung aus und kann die Performance massiv verschlechtern.',
      'Niemals innerhalb von Lifecycle-Methoden, während des Renderns oder aus einem `useEffect` heraus aufrufen.',
    ],
    tags: ['flushSync', 'react-dom', 'batching', 'dom'],
    difficulty: 3,
    docUrl: 'https://react.dev/reference/react-dom/flushSync',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-mst-07',
    language: 'react',
    level: 'master',
    topic: 'React 19 Actions',
    title: '<form action={fn}> Transitions & Auto-Reset',
    prompt: 'Was passiert in React 19 automatisch, wenn du eine Funktion direkt an `<form action={fn}>` übergibst statt `onSubmit` zu nutzen?',
    readAloud:
      '„Übergib eine Funktion an form action, sodass React die Übermittlung automatisch als Transition startet, FormData liefert und unkontrollierte Felder nach Erfolg zurücksetzt.“',
    whyItMatters:
      'Formulare werden deklarativer, verhindern doppelte Logik für `e.preventDefault()` und `form.reset()`, und arbeiten direkt mit `useFormStatus` und Server Functions zusammen.',
    syntax: '<form action={async (formData) => { ... }}><button formAction={draftAction}>...</button></form>',
    answer:
      'Übergibst du in React 19 eine Funktion an `<form action={fn}>` (oder an `formAction` eines Buttons), unterdrückt React den nativen Browser-Seitenreload, übergibt der Funktion direkt das `FormData`-Objekt, führt sie automatisch innerhalb einer **Transition** aus (`useFormStatus` wird `pending`) und setzt **unkontrollierte** Formularfelder nach erfolgreichem Abschluss automatisch zurück.',
    codeExample: `export function QuickSearch({ onSearch }: { onSearch: (q: string) => Promise<void> }) {
  async function searchAction(formData: FormData) {
    const query = String(formData.get('query') ?? '');
    await onSearch(query);
  }

  return (
    <form action={searchAction}>
      <input name="query" placeholder="Begriff suchen" />
      <button type="submit">Suchen</button>
    </form>
  );
}`,
    pitfalls: [
      'Der automatische Reset nach Abschluss betrifft unkontrollierte Felder – kontrollierte Felder (`value={state}`) bleiben bei ihrem React-State.',
      'Tritt innerhalb der Action ein Fehler auf, wird der nächste umschließende Error-Boundary-Fallback ausgelöst; für erwartete Validierungsfehler lieber `useActionState` nutzen.',
    ],
    tags: ['form', 'action', 'react-19', 'transition', 'FormData'],
    difficulty: 3,
    docUrl: 'https://react.dev/reference/react-dom/components/form',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-master',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },

  // =========================================================================
  // GRANDMASTER (5 Karten, difficulty: 3)
  // =========================================================================
  {
    id: 'react-gm-01',
    language: 'react',
    level: 'grandmaster',
    topic: 'Interna',
    title: 'Fiber-Architektur: Render- vs. Commit-Phase & Lanes',
    prompt: 'Wie trennt Reacts Fiber-Engine das Berechnen von Änderungen von den echten DOM-Mutationen, und wozu dienen Lanes?',
    readAloud:
      '„Fiber zerlegt Arbeit in eine unterbrechbare Render-Phase am Schattenbaum und eine atomare Commit-Phase für den echten DOM – gesteuert über Prioritäts-Lanes.“',
    whyItMatters:
      'Dieses Zwei-Phasen-Modell erklärt, warum Render-Funktionen rein sein müssen (sie können verworfen werden) und warum `useEffect` erst nach dem Commit läuft.',
    syntax: 'Trigger -> Render Phase (Fiber Work-in-Progress, interruptible) -> Commit Phase (DOM + LayoutEffects)',
    answer:
      'Jede React-Komponente besitzt im Speicher einen **Fiber-Knoten** (eine verkettete Datenstruktur mit `child`, `sibling`, `return`). In der **Render-Phase** baut React am Work-in-Progress-Baum die Änderungen zusammen – diese Phase ist asynchron und unterbrechbar. In der **Commit-Phase** tauscht React die Bäume atomar aus, schreibt DOM-Updates und führt `useLayoutEffect` synchron aus. **Lanes** (Bitmasken) priorisieren dabei z. B. Nutzereingaben (Sync/Input-Lane) vor Hintergrund-Transitions.',
    codeExample: `// Gedankliches Modell eines Fiber-Durchlaufs:
// 1. Update-Lane zuweisen (z.B. SyncLane für Click vs. TransitionLane)
// 2. Render-Phase (unterbrechbar): Komponentenfunktionen aufrufen & diffen
//    -> kann bei höherer Priorität abgebrochen & neu gestartet werden!
// 3. Commit-Phase (nicht unterbrechbar):
//    - Mutation (DOM-Updates)
//    - Layout (useLayoutEffect)
//    - Nach Browser-Paint: Passive Effects (useEffect)`,
    pitfalls: [
      'Seiteneffekte im Render-Body (z. B. `analytics.track()` oder globale Mutation) laufen mehrfach oder umsonst, wenn eine niedrig priorisierte Fiber-Arbeit verworfen wird.',
      'Reconciliation prüft zuerst `type` und `key` des Fiber-Knotens: ändert sich der Typ (z. B. `<div>` zu `<section>`), verwirft React den gesamten Teilbaum darunter.',
    ],
    tags: ['fiber', 'reconciliation', 'lanes', 'internals'],
    difficulty: 3,
    docUrl: 'https://react.dev/learn/render-and-commit',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-grandmaster',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-gm-02',
    language: 'react',
    level: 'grandmaster',
    topic: 'Interna',
    title: 'Concurrent Rendering & Time Slicing / Interruptibility',
    prompt: 'Was bedeutet „Interruptibility“ im Concurrent Rendering konkret und warum braucht man dafür zwei Fiber-Bäume (Current & Work-in-Progress)?',
    readAloud:
      '„Beim Concurrent Rendering arbeitet React in kleinen Zeitscheiben am Entwurfsbaum und gibt den Hauptthread sofort frei, sobald eine dringendere Eingabe eintrifft.“',
    whyItMatters:
      'Das gleichzeitige Vorhalten von sichtbarem Current-Baum und pausierbarem Work-in-Progress-Baum ist das Fundament für Transitions, Suspense-Pre-Rendering und reaktionsschnelle UIs.',
    syntax: 'Current Tree (sichtbar) <-> WorkInProgress Tree (pausierbar / verwerfbar)',
    answer:
      'Vor React 18 blockierte ein begonnener Render den Browser-Thread bis zum Schluss. Concurrent React arbeitet stattdessen an einem separaten **Work-in-Progress-Fiber-Baum**, während der aktuelle Baum auf dem Bildschirm intakt bleibt. Nach einzelnen Fiber-Einheiten prüft der Scheduler (`shouldYield`), ob Eingaben anstehen oder das Zeitbudget (~5ms) erschöpft ist, pausiert die Transition und lässt den Browser zeichnen oder dringende Updates vorziehen.',
    codeExample: `// Concurrent-Garantie in React 18/19:
// - Dringende Updates (Input, Click) verdrängen laufende Transitions
// - Verworfener Work-in-Progress hinterlässt keinen kaputten DOM-Zustand
// - Externe Stores müssen deshalb via useSyncExternalStore angebunden werden,
//   damit während der Pause kein "Tearing" zwischen zwei Fibers entsteht.`,
    pitfalls: [
      'Concurrent Features greifen erst bei Transitions (`useTransition`, `useDeferredValue`, `<Suspense>`), normale `setState`-Updates bleiben weiterhin synchron gebatcht.',
      'Veränderliche globale Variablen, die während eines unterbrochenen Renders geändert werden, erzeugen Inkonsistenzen (Tearing).',
    ],
    tags: ['concurrent-rendering', 'scheduler', 'fiber', 'interruptibility'],
    difficulty: 3,
    docUrl: 'https://react.dev/reference/react/useTransition',
    specVersion: 'React 19',
    verified: true,
    relatedChallengeId: 'react-ch-grandmaster',
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-gm-03',
    language: 'react',
    level: 'grandmaster',
    topic: 'Compiler & Optimierung',
    title: 'React Compiler: Automatische Memoisierung & Reinheitsregeln',
    prompt: 'Wie optimiert der React Compiler Komponenten zur Build-Zeit und wie reagiert er auf Verstöße gegen die Rules of React?',
    readAloud:
      '„Der React Compiler analysiert zur Build-Zeit den Datenfluss deiner Komponente, cacht feingranular Werte sowie JSX-Blöcke und überspringt unsichere Komponenten automatisch.“',
    whyItMatters:
      'Manuelles `useMemo`, `useCallback` und `React.memo` wird für Standardcode weitgehend überflüssig – vorausgesetzt, Komponenten und Hooks bleiben rein und idempotent.',
    syntax: 'Build-Time Babel/Compiler-Transform -> feingranularer Memo-Cache (useMemoCache)',
    answer:
      'Der React Compiler ist ein Build-Time-Optimierer, der Komponenten und Hooks in einen Kontrollfluss- und Datenfluss-Graphen übersetzt und automatisch feingranulare Memoisierung einfügt (feiner als manuelles `React.memo`, sogar für einzelne JSX-Teilausdrücke). Dafür setzt er voraus, dass Komponenten **rein und idempotent** sind (keine Prop-/State-Mutationen, keine Render-Seiteneffekte). Erkennt er einen Regelverstoß, **überspringt** er diese Komponente sicher ohne das Laufzeitverhalten zu brechen.',
    codeExample: `// Du schreibst sauberen Standard-Code ohne manuelles memo/useCallback:
export function ProductRow({ product, onSelect }: { product: { id: string; name: string }; onSelect: (id: string) => void }) {
  const handleClick = () => onSelect(product.id);
  // Der Compiler memoisiert sowohl handleClick als auch das <li>-JSX automatisch
  // anhand der Abhängigkeiten (product.id, product.name, onSelect).
  return <li onClick={handleClick}>{product.name}</li>;
}`,
    pitfalls: [
      'Mutierst du Props, Argumente von Hooks oder bereits in JSX übergebene Werte (`arr.push(...)` im Render), werden Compiler-Caches ungültig.',
      'Aktiviere die Compiler-ESLint-Regeln in `eslint-plugin-react-hooks`, um übersprungene Komponenten sofort im Editor zu sehen.',
    ],
    tags: ['react-compiler', 'memoization', 'purity', 'rules-of-react'],
    difficulty: 3,
    docUrl: 'https://react.dev/learn/react-compiler',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-gm-04',
    language: 'react',
    level: 'grandmaster',
    topic: 'Server Architecture',
    title: "React Server Components (RSC) vs. 'use client' & Serialisierbarkeit",
    prompt: "Was legt `'use client'` an der Dateispitze genau fest und welche Props dürfen Server Components an Client Components übergeben?",
    readAloud:
      '„Server Components laufen ausschließlich auf dem Server ohne Client-JS; die Direktive use client zieht eine Modul-Grenze, über die nur serialisierbare Props fließen dürfen.“',
    whyItMatters:
      'RSC reduziert Client-JavaScript dramatisch und erlaubt direkten DB-Zugriff in Komponenten – ein falscher Import oder nicht serialisierbare Props brechen jedoch den Build.',
    syntax: "'use client';  // am absoluten Dateianfang vor allen Imports",
    answer:
      'In einer RSC-Architektur laufen Server Components nur auf dem Server (können `async` sein, DB/Dateisystem lesen und landen **nicht** im Browser-Bundle). `' +
      "`'use client'`" +
      ' markiert eine **Netzwerk-/Bundle-Grenze**: diese Datei und alle von ihr importierten Module gehören zum Client-Bundle. Props von einer Server- an eine Client-Component müssen **serialisierbar** sein (Primitives, Plain Objects/Arrays, Promises, JSX-Elemente als `children`, Server Functions) – keine Klasseninstanzen oder normalen Event-Funktionen.',
    codeExample: `// ClientTabs.tsx
'use client';
import { useState, type ReactNode } from 'react';

// Server Component kann gerendertes Server-JSX als children übergeben!
export function ClientTabs({ serverContent }: { serverContent: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div>
      <button onClick={() => setOpen((o) => !o)}>Umschalten</button>
      {open && serverContent}
    </div>
  );
}`,
    pitfalls: [
      'Client Components werden beim ersten Seitenaufruf trotzdem für SSR auf dem Server vorgerendert – Browser-Objekte wie `window` gehören dort weiterhin in `useEffect`.',
      'Eine Server Component kann nicht direkt in eine `' + "'use client'" + '`-Datei importiert werden, aber sie kann ihr als `children` oder JSX-Prop übergeben werden.',
    ],
    tags: ['rsc', 'server-components', 'use-client', 'serialization'],
    difficulty: 3,
    docUrl: 'https://react.dev/reference/rsc/use-client',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
  {
    id: 'react-gm-05',
    language: 'react',
    level: 'grandmaster',
    topic: 'SSR & Hydration',
    title: 'Hydration (hydrateRoot) & SSR-Mismatch-Vermeidung',
    prompt: 'Was geschieht bei `hydrateRoot` im Browser und wodurch entstehen Hydration-Mismatches?',
    readAloud:
      '„Bei der Hydration verknüpft React vorhandenes Server-HTML mit Event-Handlern und State – deshalb muss der allererste Client-Render exakt mit dem Server-HTML übereinstimmen.“',
    whyItMatters:
      'Hydration-Fehler zwingen React dazu, Teile des DOM wegzuwerfen und clientseitig neu aufzubauen – das kostet Performance, zerstört Formular-Eingaben vor Hydration und flackert.',
    syntax: 'hydrateRoot(domNode, <App />);',
    answer:
      'Beim Server-Side Rendering (SSR) liefert der Server fertiges HTML, damit der Nutzer sofort Inhalte sieht. Im Browser ruft React `hydrateRoot(container, <App />)` auf, gleicht die Server-HTML-Knoten mit dem ersten Client-Render ab und hängt Event-Listener sowie Zustand an. Weicht der erste Client-Render vom Server-HTML ab (z. B. durch `Date.now()`, `Math.random()`, `typeof window !== "undefined"` oder Browser-Extensions), meldet React einen Hydration Mismatch.',
    codeExample: `import { useEffect, useState } from 'react';

export function ClientClock() {
  // Server und allererster Client-Render liefern beide null -> kein Mismatch!
  const [timeText, setTimeText] = useState<string | null>(null);

  useEffect(() => {
    // Browser-spezifische Zeit erst nach der Hydration setzen
    setTimeText(new Date().toLocaleTimeString('de-DE'));
  }, []);

  return <time>{timeText ?? '—'}</time>;
}`,
    pitfalls: [
      'Niemals `typeof window !== "undefined"` nutzen, um beim allerersten Render anderen Text als auf dem Server zu erzeugen – genau das garantiert einen Hydration-Fehler.',
      'Ungültiges HTML-Nesting wie `<p><div>...</div></p>` wird vom Browser-HTML-Parser beim Einlesen automatisch repariert und unterscheidet sich dann vom React-Virtual-DOM -> Mismatch!',
    ],
    tags: ['hydration', 'hydrateRoot', 'ssr', 'mismatch'],
    difficulty: 3,
    docUrl: 'https://react.dev/reference/react-dom/client/hydrateRoot',
    specVersion: 'React 19',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: '2026-12-09T12:00:00.000Z',
    updated_at: '2026-12-09T12:00:00.000Z',
    is_deleted: false,
  },
] as const;
