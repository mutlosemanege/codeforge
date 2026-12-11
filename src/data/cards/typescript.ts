import type { Flashcard } from '../../types/domain';

const TS_CREATED = '2026-12-09T12:00:00.000Z';

export const TYPESCRIPT_CARDS: readonly Flashcard[] = [
  // =========================================================================
  // ASPIRANT (10 Karten, difficulty: 1)
  // =========================================================================
  {
    id: 'ts-asp-01',
    language: 'typescript',
    topic: 'Grundlagen',
    title: 'Primitive Typen (string, number, boolean)',
    prompt: 'Welche drei wichtigsten primitiven Typannotationen kennt TypeScript im Alltag und wie werden sie geschrieben?',
    readAloud: '„let name Doppelpunkt string gleich Ada“ – lies den Doppelpunkt als „ist vom Typ“.',
    whyItMatters: 'Primitive Typen verhindern unbemerkte Typwechsel (z. B. Zahl plus Text), schon bevor der Code jemals ausgeführt wird.',
    syntax: 'let titel: string; let preis: number; let aktiv: boolean;',
    answer: 'TypeScript nutzt die kleingeschriebenen Typen `string` (Text), `number` (alle Zahlen, Ganzzahlen wie Kommazahlen) und `boolean` (wahr/falsch). Großgeschriebene Varianten (`String`, `Number`, `Boolean`) bezeichnen JS-Wrapper-Objekte und sollten nicht für normale Typen verwendet werden.',
    codeExample: `const benutzerName: string = 'Lea';
const alter: number = 28;
const istOnline: boolean = true;

// Fehler zur Compile-Zeit:
// const falsch: number = '28';`,
    pitfalls: [
      'Verwechsle `string`/`number`/`boolean` nicht mit den großgeschriebenen Wrapper-Typen `String`/`Number`/`Boolean`.',
      'In TypeScript gibt es keinen separaten `int`- oder `float`-Typ – alles läuft über `number` (sowie `bigint` für sehr große Ganzzahlen).',
    ],
    tags: ['primitives', 'string', 'number', 'boolean', 'basics'],
    difficulty: 1,
    level: 'aspirant',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#the-primitives-string-number-and-boolean',
    specVersion: 'TypeScript 5.8',
    verified: true,
    relatedChallengeId: 'ts-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-asp-02',
    language: 'typescript',
    topic: 'Grundlagen',
    title: 'Typ-Inferenz (Type Inference)',
    prompt: 'Wann leitet TypeScript einen Typ automatisch ab und wann solltest du Typen trotzdem explizit angeben?',
    readAloud: '„const punkte gleich 10“ – TypeScript erschließt automatisch: „punkte hat den Typ 10 (oder number bei let)“.',
    whyItMatters: 'Gute Typ-Inferenz hält Code lesbar ohne redundante `: number`-Annotationen, während explizite Typen an Funktionsgrenzen Verträge klar dokumentieren.',
    syntax: 'let count = 0; // inferiert als number\nconst title = "Hallo"; // inferiert als "Hallo"',
    answer: 'Initialisierst du eine Variable direkt mit einem Wert, erkennt TypeScript den Typ automatisch (Inferenz). Bei `let` wird meist zum Basistyp geweitet (`number`, `string`), bei `const` bleibt oft der exakte Literal-Typ erhalten. Explizite Typen lohnen sich bei Funktionsparametern, leeren Arrays (`[]`) und öffentlichen API-Rückgaben.',
    codeExample: `let zaehler = 42; // Typ: number
const begruessung = 'Hallo'; // Typ: "Hallo"

// Ohne Initialwert oder bei leerem Array hilft ein Typ:
const namen: string[] = [];
namen.push('Max');`,
    pitfalls: [
      'Ein leeres `const items = []` wird ohne `strict` bzw. `noImplicitAny` als `any[]` oder `never[]` behandelt – gib bei leeren Arrays den Elementtyp an.',
      'Redundante Annotationen wie `const x: number = 5` blähen Code auf, ohne mehr Sicherheit zu bieten.',
    ],
    tags: ['inference', 'let', 'const', 'basics'],
    difficulty: 1,
    level: 'aspirant',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/type-inference.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-asp-03',
    language: 'typescript',
    topic: 'Datenstrukturen',
    title: 'Arrays: T[] vs. Array<T>',
    prompt: 'Wie typisierst du Arrays in TypeScript und worin unterscheiden sich `T[]` und `Array<T>`?',
    readAloud: '„string eckige Klammern“ bzw. „Array von string“ – beides bedeutet eine Liste aus Zeichenketten.',
    whyItMatters: 'Typisierte Arrays verhindern gemischte Listen voller Überraschungen und geben Methoden wie `.map()` oder `.filter()` sofort präzise Elementtypen.',
    syntax: 'const scores: number[] = [10, 20];\nconst tags: Array<string> = ["ts", "web"];',
    answer: 'Beide Schreibweisen sind technisch identisch: `T[]` (Kurzform) und `Array<T>` (generische Form). Im Team-Alltag wird meist `T[]` für einfache Typen und `readonly T[]` oder `Array<KomplexerTyp>` für bessere Lesbarkeit gewählt.',
    codeExample: `const zahlen: number[] = [1, 2, 3];
const namen: Array<string> = ['Mia', 'Tom'];

// Gemischte Arrays mit Union Type:
const gemischt: (string | number)[] = ['ID', 101];`,
    pitfalls: [
      'Vergiss bei Union-Arrays die Klammern nicht: `string | number[]` heißt „ein String ODER ein Zahlen-Array“, nicht „Array aus Strings und Zahlen“ (`(string | number)[]`).',
      'Ein einfaches `const list = []` erlaubt ohne Typangabe eventuell keine Elemente oder wird zu `any[]`.',
    ],
    tags: ['array', 'generics', 'syntax'],
    difficulty: 1,
    level: 'aspirant',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#arrays',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-asp-04',
    language: 'typescript',
    topic: 'Datenstrukturen',
    title: 'Tupel ([string, number])',
    prompt: 'Was ist ein Tupel-Typ in TypeScript und wann nutzt man ihn statt eines normalen Arrays?',
    readAloud: '„Eckige Klammer auf string Komma number eckige Klammer zu“ – ein Array mit fester Länge und festem Typ pro Position.',
    whyItMatters: 'Tupel modellieren geordnete Paare (wie `[Wert, Setter]` bei `useState` oder `[Breite, Höhe]`) präziser als `(string | number)[]`.',
    syntax: 'type Eintrag = [string, number];\ntype Benannt = [id: string, aktiv: boolean];',
    answer: 'Ein Tupel legt sowohl die exakte Anzahl der Elemente als auch den Typ an jeder Position fest. Optional lassen sich Positionen benennen (`[name: string, alter: number]`) oder mit `readonly` vor `.push()` schützen.',
    codeExample: `type Koordinate = readonly [x: number, y: number];

const punkt: Koordinate = [12, 34];
const [x, y] = punkt; // x: number, y: number

// Fehler: zu viele Elemente oder falscher Typ an Index 1
// const kaputt: Koordinate = [12, '34'];`,
    pitfalls: [
      'Ohne `readonly` erlaubt TypeScript auf einem Tupel leider trotzdem `.push(...)`, weil Tupel zur Laufzeit JS-Arrays sind.',
      'Bei `const pair = ["a", 1]` ohne Annotation oder `as const` inferiert TypeScript `(string | number)[]` statt `[string, number]`.',
    ],
    tags: ['tuple', 'readonly', 'destructuring'],
    difficulty: 1,
    level: 'aspirant',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/objects.html#tuple-types',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-asp-05',
    language: 'typescript',
    topic: 'Funktionen',
    title: 'Funktionsparameter, Return-Typ und void',
    prompt: 'Wie typisiert man Parameter und Rückgabewert einer Funktion – und was bedeutet `void`?',
    readAloud: '„Funktion addiere nimmt a als number und b als number und gibt number zurück“ – `void` heißt „gibt keinen verwertbaren Wert zurück“.',
    whyItMatters: 'Parameter müssen in strict TypeScript typisiert werden (`noImplicitAny`), und explizite Return-Typen fangen vergessene `return`-Pfade sofort ab.',
    syntax: 'function fn(param: string): number { ... }\nconst log = (msg: string): void => { console.log(msg); };',
    answer: 'Parameter erhalten ihren Typ direkt hinter dem Namen, der Rückgabetyp steht hinter der schließenden Parameter-Klammer. `void` zeigt an, dass die Funktion keinen Wert zurückgibt (bzw. ein Callback-Rückgabewert ignoriert wird).',
    codeExample: `function multipliziere(a: number, b: number): number {
  return a * b;
}

function druckeHinweis(text: string): void {
  console.log(text);
}`,
    pitfalls: [
      'Bei Callback-Typen wie `() => void` darf der übergebene Callback trotzdem etwas zurückgeben (z. B. `arr.forEach(x => list.push(x))`), der Rückgabewert wird nur ignoriert.',
      'Eine Funktion mit Rückgabetyp `undefined` verlangt zwingend `return;` oder `return undefined;`, während `void` ohne `return` auskommt.',
    ],
    tags: ['functions', 'void', 'return-type', 'parameters'],
    difficulty: 1,
    level: 'aspirant',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#functions',
    specVersion: 'TypeScript 5.8',
    verified: true,
    relatedChallengeId: 'ts-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-asp-06',
    language: 'typescript',
    topic: 'Objekte',
    title: 'Objekt-Typen & optionale Properties (?)',
    prompt: 'Wie definierst du die Form eines Objekts und was bewirkt das `?` bei einer Property?',
    readAloud: '„rabatt Fragezeichen Doppelpunkt number“ – die Eigenschaft rabatt darf fehlen oder eine Zahl sein.',
    whyItMatters: 'Optionale Properties modellieren reale Daten mit optionalen Feldern und zwingen dich vor der Verwendung zu einer Prüfung auf `undefined`.',
    syntax: 'type Produkt = { id: string; rabatt?: number };',
    answer: 'In einem Objekt-Typ listest du Felder mit ihren Typen auf. Ein `?` hinter dem Feldnamen macht das Feld optional: Es darf weggelassen werden und hat beim Lesen automatisch den Typ `T | undefined`.',
    codeExample: `type Artikel = {
  titel: string;
  rabatt?: number;
};

function endpreis(preis: number, artikel: Artikel): number {
  return preis - (artikel.rabatt ?? 0);
}`,
    pitfalls: [
      'Ohne `??` oder `if (artikel.rabatt !== undefined)` meckert strict TypeScript bei Rechenoperationen wie `preis - artikel.rabatt`.',
      'Ein optionales Feld `rabatt?: number` ist ohne `exactOptionalPropertyTypes` gleichbedeutend mit `rabatt?: number | undefined` – mit dem Flag sind fehlende Keys und explizites `undefined` jedoch getrennt.',
    ],
    tags: ['objects', 'optional', 'undefined'],
    difficulty: 1,
    level: 'aspirant',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/objects.html#optional-properties',
    specVersion: 'TypeScript 5.8',
    verified: true,
    relatedChallengeId: 'ts-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-asp-07',
    language: 'typescript',
    topic: 'Objekte',
    title: 'readonly-Properties & ReadonlyArray',
    prompt: 'Was bewirkt `readonly` auf Objekt-Properties und Arrays in TypeScript?',
    readAloud: '„readonly id Doppelpunkt string“ – dieses Feld darf nach dem Erstellen nicht mehr überschrieben werden.',
    whyItMatters: 'Unveränderliche Datenstrukturen verhindern versehentliche Mutationen in State-Updates und Funktionsparametern.',
    syntax: 'type User = { readonly id: string; tags: readonly string[] };',
    answer: '`readonly` verhindert zur Compile-Zeit das Neuzuweisen einer Property (`user.id = ...`) bzw. mutierende Array-Methoden wie `.push()`, `.pop()` oder `.sort()`. Zur Laufzeit wird der Code komplett entfernt – für Laufzeit-Schutz bräuchtest du `Object.freeze()`.',
    codeExample: `type Konto = {
  readonly id: string;
  guthaben: number;
};

function summe(werte: readonly number[]): number {
  // werte.push(1); // Compilerfehler!
  return werte.reduce((acc, n) => acc + n, 0);
}`,
    pitfalls: [
      '`readonly` ist flach (shallow): Wenn ein `readonly`-Feld selbst ein Objekt ist, bleiben dessen innere Felder weiterhin änderbar.',
      'Ein veränderliches `string[]` darf an einen Parameter `readonly string[]` übergeben werden, aber nicht umgekehrt!',
    ],
    tags: ['readonly', 'immutability', 'arrays'],
    difficulty: 1,
    level: 'aspirant',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/objects.html#readonly-properties',
    specVersion: 'TypeScript 5.8',
    verified: true,
    relatedChallengeId: 'ts-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-asp-08',
    language: 'typescript',
    topic: 'Typ-Kombinationen',
    title: 'Union Types (A | B)',
    prompt: 'Was bedeutet ein Union Type `A | B` und was darfst du auf einem Wert dieses Typs direkt aufrufen?',
    readAloud: '„string oder number“ – der senkrechte Strich `|` wird immer als logisches „oder“ gelesen.',
    whyItMatters: 'Union Types bilden Werte ab, die mehr als eine Form annehmen können (z. B. IDs als Zahl oder Text, oder `T | null`).',
    syntax: 'type Id = string | number;',
    answer: 'Ein Union Type erlaubt jeden Wert, der zu mindestens einem der beteiligten Typen passt. Direkt aufrufen darfst du ohne vorheriges Narrowing allerdings nur Operationen, die auf *allen* Mitgliedern der Union existieren (z. B. `.toString()`, nicht aber `.toUpperCase()`).',
    codeExample: `function formatiereId(id: string | number): string {
  if (typeof id === 'string') {
    return id.toUpperCase(); // hier sicher string
  }
  return id.toFixed(0); // hier sicher number
}`,
    pitfalls: [
      'Ohne Typprüfung (`typeof`, `in`, ...) erlaubt TypeScript keine typ-spezifischen Methoden wie `.toUpperCase()` auf `string | number`.',
      'Vergiss bei Rückgabewerten wie `User | undefined` nicht, dass Aufrufer `undefined` immer zuerst abfangen müssen.',
    ],
    tags: ['union', 'narrowing', 'basics'],
    difficulty: 1,
    level: 'aspirant',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#union-types',
    specVersion: 'TypeScript 5.8',
    verified: true,
    relatedChallengeId: 'ts-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-asp-09',
    language: 'typescript',
    topic: 'Typ-Kombinationen',
    title: 'Literal Types ("left" | "right")',
    prompt: 'Was sind Literal Types und warum ersetzt eine Union aus String-Literalen oft klassische Enums?',
    readAloud: '„Ausrichtung gleich exakt left oder exakt right“ – kein beliebiger String, nur genau diese Wörter.',
    whyItMatters: 'Literal Types verhindern Tippfehler bei Statuswerten, Währungen, Richtungen oder Theme-Modi und liefern perfekte Autovervollständigung.',
    syntax: "type Richtung = 'left' | 'right' | 'center';\ntype Wuerfel = 1 | 2 | 3 | 4 | 5 | 6;",
    answer: 'Statt jedes beliebige `string` oder `number` zuzulassen, schränkt ein Literal Type den Wert auf exakt definierte Konstanten ein. In Kombination mit Union Types entsteht ein extrem leichtgewichtiger Aufzählungstyp ohne zusätzlichen JavaScript-Laufzeitcode.',
    codeExample: `type Waehrung = 'EUR' | 'USD';

function preisText(betrag: number, waehrung: Waehrung): string {
  return \`\${betrag.toFixed(2)} \${waehrung}\`;
}

preisText(19.9, 'EUR');
// preisText(19.9, 'CHF'); // Fehler!`,
    pitfalls: [
      'Bei `let w = "EUR"` wird `w` als breites `string` inferiert und passt nicht zu `Waehrung`, solange du nicht `: Waehrung` oder `as const` nutzt.',
      'Verwechsle Objekt-Literale mit Literal Types – Werte in `let obj = { mode: "dark" }` werden standardmäßig zu `string` geweitet.',
    ],
    tags: ['literal-types', 'union', 'string-literal'],
    difficulty: 1,
    level: 'aspirant',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#literal-types',
    specVersion: 'TypeScript 5.8',
    verified: true,
    relatedChallengeId: 'ts-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-asp-10',
    language: 'typescript',
    topic: 'Sicherheit',
    title: 'any vs. unknown',
    prompt: 'Worin liegt der entscheidende Unterschied zwischen `any` und `unknown`?',
    readAloud: '„`any` heißt: Prüfe nichts! `unknown` heißt: Ich weiß den Typ noch nicht – prüfe ihn vor der Nutzung!“',
    whyItMatters: '`unknown` ist der typsichere Ersatz für `any` bei externen Daten wie `JSON.parse()`, API-Antworten oder `catch (err)`.',
    syntax: 'function parseInput(raw: unknown): string { ... }',
    answer: '`any` schaltet die Typprüfung komplett aus und breitet sich wie ein Virus im Code aus. `unknown` akzeptiert zwar ebenfalls jeden Wert, verbietet aber jeden Zugriff (`.length`, Aufruf, Rechenoperation), bis du den Typ durch Narrowing (`typeof`, `instanceof`, Type Guard) bewiesen hast.',
    codeExample: `function sicherGross(wert: unknown): string {
  // wert.toUpperCase(); // Fehler: 'wert' ist 'unknown'
  if (typeof wert === 'string') {
    return wert.toUpperCase();
  }
  return '';
}`,
    pitfalls: [
      'Nutze `any` nicht als schnelle Abkürzung bei Fehlermeldungen – du verlierst genau den Schutz, für den du TypeScript nutzt.',
      'In `catch (err)` hat `err` unter `strict` (`useUnknownInCatchVariables`) automatisch den Typ `unknown`, prüfe daher mit `err instanceof Error`.',
    ],
    tags: ['unknown', 'any', 'safety', 'strict'],
    difficulty: 1,
    level: 'aspirant',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/functions.html#unknown',
    specVersion: 'TypeScript 5.8',
    verified: true,
    relatedChallengeId: 'ts-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },

  // =========================================================================
  // APPRENTICE (10 Karten, difficulty: 1)
  // =========================================================================
  {
    id: 'ts-app-01',
    language: 'typescript',
    topic: 'Typdefinitionen',
    title: 'interface vs. type Alias',
    prompt: 'Wann verwendest du `interface` und wann einen `type`-Alias?',
    readAloud: '„interface User beschreibt eine Objektform; type ID gleich string oder number vergibt einen Typ-Namen.“',
    whyItMatters: 'Beide können Objektformen beschreiben, aber nur `type` kann Unions/Tupel/Mapped Types bilden und nur `interface` beherrscht Declaration Merging.',
    syntax: 'interface Person { name: string }\ntype Status = "neu" | "fertig";',
    answer: '`interface` ist auf Objekt-/Klassenstrukturen spezialisiert, lässt sich über `extends` erweitern und später per Declaration Merging ergänzen. `type` ist allgemeiner und kann zusätzlich Primitives, Unions (`A | B`), Tupel und komplexe Utility-/Mapped Types benennen.',
    codeExample: `interface Basis {
  id: string;
}
interface Kunde extends Basis {
  name: string;
}

type Antwort = { ok: true; daten: Kunde } | { ok: false; fehler: string };`,
    pitfalls: [
      'Ein `type`-Alias kann nicht nachträglich durch eine zweite gleichnamige Deklaration erweitert werden (Duplicate identifier).',
      'Ein `interface` kann keine Union Types (`type A = B | C`) oder Tupel direkt ausdrücken.',
    ],
    tags: ['interface', 'type-alias', 'extends'],
    difficulty: 1,
    level: 'apprentice',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#differences-between-type-aliases-and-interfaces',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-app-02',
    language: 'typescript',
    topic: 'Typ-Kombinationen',
    title: 'Intersection Types (A & B)',
    prompt: 'Wie funktionieren Intersection Types (`A & B`) und was passiert bei widersprüchlichen Property-Typen?',
    readAloud: '„Typ A und Typ B“ – das Und-Zeichen `&` kombiniert alle Eigenschaften beider Typen in einem Objekt.',
    whyItMatters: 'Intersections setzen modulare Bausteine (z. B. `WithTimestamp & WithAuthor`) zusammen, ohne starre Vererbungsbäume zu bauen.',
    syntax: 'type MitZeit = { createdAt: string };\ntype Artikel = { titel: string } & MitZeit;',
    answer: 'Ein Intersection Type `A & B` verlangt, dass ein Wert *alle* Anforderungen von `A` und *alle* von `B` gleichzeitig erfüllt. Haben zwei Felder denselben Namen mit inkompatiblen Typen (z. B. `string & number`), entsteht für dieses Feld der Typ `never`.',
    codeExample: `type Identifiziert = { id: string };
type Benannt = { name: string };
type Eintrag = Identifiziert & Benannt;

const e: Eintrag = { id: '1', name: 'Notiz' };`,
    pitfalls: [
      '`string & number` ergibt `never` – ein Wert kann nie gleichzeitig String und Number sein!',
      'Bei Objekt-Intersections mit gleichem Feldnamen und unterschiedlichen Typen werden die Feldtypen geschnitten, während `interface extends` bei Konflikten sofort einen klaren Fehler meldet.',
    ],
    tags: ['intersection', 'composition', 'never'],
    difficulty: 1,
    level: 'apprentice',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/objects.html#intersection-types',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-app-03',
    language: 'typescript',
    topic: 'Typ-Narrowing',
    title: 'Type Narrowing (typeof, in, instanceof)',
    prompt: 'Welche drei eingebauten JavaScript-Checks nutzt TypeScript für Control-Flow Type Narrowing?',
    readAloud: '„Wenn `typeof x gleich "string"` oder `"key" in obj` oder `err instanceof Error`, verengt TypeScript den Typ im `if`-Block.“',
    whyItMatters: 'Narrowing verwandelt sichere Laufzeitprüfungen automatisch in präzise statische Typen ohne unsichere Type Casts (`as`).',
    syntax: "if (typeof v === 'string') ...\nif ('role' in obj) ...\nif (err instanceof Error) ...",
    answer: 'TypeScript verfolgt den Kontrollfluss: `typeof` prüft Primitive (`string`, `number`, `boolean`, `function`), der `in`-Operator prüft ob ein Property-Schlüssel existiert (ideal zur Unterscheidung von Objekt-Unions), und `instanceof` prüft Klasseninstanzen wie `Error` oder `Date`.',
    codeExample: `type Hund = { bellt: () => void };
type Katze = { miaut: () => void };

function laut(tier: Hund | Katze) {
  if ('bellt' in tier) {
    tier.bellt(); // Tier ist hier Hund
  } else {
    tier.miaut(); // Tier ist hier Katze
  }
}`,
    pitfalls: [
      'Achtung in JS/TS: `typeof null` ergibt `"object"`! Prüfe vor `"key" in obj` bei `unknown` oder `object | null` zuerst `obj !== null`.',
      '`typeof` funktioniert nicht für eigene Interfaces oder Types – zur Laufzeit existieren nur JS-Typen.',
    ],
    tags: ['narrowing', 'typeof', 'in-operator', 'instanceof'],
    difficulty: 1,
    level: 'apprentice',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-app-04',
    language: 'typescript',
    topic: 'Typ-Narrowing',
    title: 'Discriminated Unions (Tagged Unions)',
    prompt: 'Wie ist eine Discriminated Union aufgebaut und warum ist sie das beste Muster für Zustände?',
    readAloud: '„Gemeinsames Tag-Feld `status` mit Literal-Werten unterscheidet alle Varianten sauber im `switch`.“',
    whyItMatters: 'Unmögliche Zustände (wie `isLoading: true` UND `error: "Fehler"` gleichzeitig) werden strukturell unmöglich gemacht.',
    syntax: "type State = { status: 'loading' } | { status: 'ok'; data: string } | { status: 'error'; message: string };",
    answer: 'Alle Mitglieder einer Union teilen sich ein gemeinsames Diskriminator-Feld (z. B. `status` oder `kind`) mit eindeutigen Literal-Typen. Prüfst du dieses Feld per `switch` oder `if`, kennt TypeScript in jedem Zweig exakt die passenden Zusatzfelder.',
    codeExample: `type ApiResult<T> =
  | { status: 'loading' }
  | { status: 'ok'; data: T }
  | { status: 'error'; message: string };

function zeige(res: ApiResult<number>): string {
  switch (res.status) {
    case 'loading': return 'Lädt...';
    case 'ok': return \`Wert: \${res.data}\`;
    case 'error': return \`Fehler: \${res.message}\`;
  }
}`,
    pitfalls: [
      'Wenn das Diskriminator-Feld nicht bei allen Union-Varianten ein Literal-Typ ist (z. B. versehentlich `status: string`), klappt das Narrowing nicht.',
      'Destrukturiert man `const { status, data } = res` vor dem `switch`, verlieren manche ältere Muster den Zusammenhang (in TS 4.6+ funktioniert Destructuring bei const, aber direktes `res.status` bleibt am klarsten).',
    ],
    tags: ['discriminated-union', 'tagged-union', 'state-modeling'],
    difficulty: 1,
    level: 'apprentice',
    relatedChallengeId: 'ts-ch-apprentice',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-app-05',
    language: 'typescript',
    topic: 'Typ-Narrowing',
    title: 'never & Exhaustiveness Checking',
    prompt: 'Was repräsentiert der Typ `never` und wie nutzt du ihn für vollständige `switch`-Prüfungen?',
    readAloud: '„Im `default`-Zweig darf nichts mehr übrig sein – `const check: never = x` schlägt Alarm, falls ein neuer Case vergessen wurde.“',
    whyItMatters: 'Wächst eine Discriminated Union später um einen neuen Status, meldet dir der Compiler jede vergessene Stelle im Projekt.',
    syntax: 'function assertNever(x: never): never { throw new Error(`Unerwartet: ${String(x)}`); }',
    answer: '`never` steht für Werte, die niemals auftreten (leere Menge – z. B. Rückgabe einer Funktion, die immer wirft, oder der Rest nach Behandlung aller Union-Fälle). Im `default`-Zweig eines `switch` erzwingt die Zuweisung an `never`, dass kein Union-Fall vergessen wurde.',
    codeExample: `type Ampel = 'rot' | 'gelb' | 'gruen';

function assertNever(x: never): never {
  throw new Error('Unbehandelter Fall: ' + String(x));
}

function aktion(farbe: Ampel): string {
  switch (farbe) {
    case 'rot': return 'Stopp';
    case 'gelb': return 'Warten';
    case 'gruen': return 'Fahren';
    default: return assertNever(farbe);
  }
}`,
    pitfalls: [
      'Ohne `default`-Zweig (und wenn der Rückgabetyp nicht angegeben ist) übersieht TypeScript vergessene `case`-Zweige manchmal still.',
      'Verwechsle `never` (gibt gar nicht zurück / leere Menge) nicht mit `void` (kehrt ohne Wert zurück).',
    ],
    tags: ['never', 'exhaustiveness', 'switch'],
    difficulty: 1,
    level: 'apprentice',
    relatedChallengeId: 'ts-ch-apprentice',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html#exhaustiveness-checking',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-app-06',
    language: 'typescript',
    topic: 'Typ-Inferenz',
    title: 'as const Assertions',
    prompt: 'Was bewirkt `as const` hinter einem Objekt- oder Array-Literal?',
    readAloud: '„als unveränderliche Konstante mit exakten Literal-Typen einfrieren“.',
    whyItMatters: 'Aus veränderlichen Arrays und weiten `string`-Properties werden sofort exakte `readonly`-Tupel und Literal-Unions.',
    syntax: "const ROLES = ['admin', 'member'] as const;",
    answer: '`as const` ist eine Compile-Time-Assertion: Alle Objekt-Properties werden tief `readonly`, Arrays werden zu `readonly`-Tupeln, und Strings/Zahlen/Booleans behalten ihren genauen Literal-Typ statt zu `string`/`number` geweitet zu werden.',
    codeExample: `const CONFIG = {
  method: 'POST',
  retries: 3,
} as const;
// CONFIG.method hat Typ 'POST', nicht string!

const FARBEN = ['rot', 'blau'] as const;
type Farbe = (typeof FARBEN)[number]; // 'rot' | 'blau'`,
    pitfalls: [
      '`as const` friert Daten nur für TypeScript ein – zur Laufzeit ist das Objekt weiter mutierbar, solange du kein `Object.freeze()` nutzt.',
      '`as const` funktioniert nur auf Literalen (`"a"`, `[1, 2]`, `{ ... }`), nicht auf dynamischen Ausdrücken oder Funktionsaufrufen.',
    ],
    tags: ['as-const', 'literal-types', 'readonly'],
    difficulty: 1,
    level: 'apprentice',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-4.html#const-assertions',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-app-07',
    language: 'typescript',
    topic: 'Generics',
    title: 'Generics Basics (<T>)',
    prompt: 'Wofür stehen spitze Klammern `<T>` bei Funktionen und Typen?',
    readAloud: '„Funktion identitaet mit Typparameter T nimmt Wert vom Typ T und gibt Wert vom Typ T zurück“.',
    whyItMatters: 'Generics bewahren Typinformationen über Eingabe und Ausgabe hinweg, statt alles in `any` oder `unknown` zu verlieren.',
    syntax: 'function wrap<T>(value: T): { value: T } { return { value }; }',
    answer: 'Ein Typparameter wie `<T>` wirkt wie ein Platzhalter für einen Typ, der erst beim Aufruf bzw. der Verwendung konkret festgelegt (oder automatisch inferiert) wird. So bleibt die Verbindung zwischen Input- und Output-Typ exakt erhalten.',
    codeExample: `function erstesElement<T>(liste: readonly T[]): T | undefined {
  return liste[0];
}

const ersteZahl = erstesElement([10, 20]); // Typ: number | undefined
const ersterName = erstesElement(['A', 'B']); // Typ: string | undefined`,
    pitfalls: [
      'In `.tsx`-Dateien (React/JSX) wird `<T>(...) => ...` ohne Komma als JSX-Tag geparst! Schreibe `<T,>(x: T) => x` oder nutze `function`.',
      'Ein Typparameter, der nur einmal im Rückgabetyp ohne Eingabebezug vorkommt (z. B. `function parse<T>(json: string): T`), täuscht Sicherheit vor – verlasse dich nicht blind darauf.',
    ],
    tags: ['generics', 'type-parameter', 'functions'],
    difficulty: 1,
    level: 'apprentice',
    relatedChallengeId: 'ts-ch-apprentice',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/generics.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-app-08',
    language: 'typescript',
    topic: 'Generics',
    title: 'Generic Constraints (T extends ...)',
    prompt: 'Wie schränkst du einen generischen Typparameter `<T>` auf bestimmte Mindest-Eigenschaften ein?',
    readAloud: '„T erweitert mindestens ein Objekt mit id als string“ – `extends` bedeutet hier „erfüllt mindestens“.',
    whyItMatters: 'Ohne Constraint weiß TypeScript nichts über `T`. Mit `T extends ...` kannst du sicher auf `.id` oder `.length` zugreifen, ohne den konkreten Untertyp zu verlieren.',
    syntax: 'function getId<T extends { id: string }>(item: T): string { return item.id; }',
    answer: 'Mit `T extends Vorgabe` legst du fest, dass `T` zu `Vorgabe` zuweisbar sein muss. Ein besonders häufiges Muster ist `K extends keyof T`, um nur existierende Schlüssel von `T` zu erlauben.',
    codeExample: `function pickByKey<T, K extends keyof T>(items: readonly T[], key: K): Array<T[K]> {
  return items.map((item) => item[key]);
}

const namen = pickByKey([{ id: 1, name: 'Ada' }], 'name'); // string[]`,
    pitfalls: [
      '`extends` bei Generics heißt „ist zuweisbar zu / erfüllt mindestens“, nicht Vererbung im Sinne von Klassen!',
      'Innerhalb einer Funktion darfst du keinen neuen Wert dem generischen Typ `T` direkt zuweisen (z. B. `const x: T = { id: "1" }`), weil `T` noch engere Zusatzfelder haben könnte.',
    ],
    tags: ['generics', 'constraints', 'extends', 'keyof'],
    difficulty: 1,
    level: 'apprentice',
    relatedChallengeId: 'ts-ch-apprentice',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/generics.html#generic-constraints',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-app-09',
    language: 'typescript',
    topic: 'Typ-Operatoren',
    title: 'keyof & typeof auf Typ-Ebene',
    prompt: 'Was bewirken `keyof T` und `typeof wert` im TypeScript-Typsystem?',
    readAloud: '„`keyof User` sind alle Schlüsselnamen von User als Union; `typeof config` holt den Typ vom Laufzeitwert config.“',
    whyItMatters: 'Mit `keyof typeof obj` leitest du Typen direkt aus vorhandenen Konstanten ab – Single Source of Truth ohne doppelte Pflege.',
    syntax: 'type Keys = keyof User;\ntype ConfigType = typeof defaultConfig;',
    answer: '`keyof T` erzeugt eine Union aller bekannten Property-Schlüssel von `T` (z. B. `"id" | "name"`). `typeof` in einer Typposition (nicht im JS-Ausdruck!) liest den statischen Typ einer Variablen oder Funktion aus.',
    codeExample: `const STATUS_CODES = {
  OK: 200,
  NOT_FOUND: 404,
} as const;

type StatusKey = keyof typeof STATUS_CODES; // 'OK' | 'NOT_FOUND'

function getCode(key: StatusKey): number {
  return STATUS_CODES[key];
}`,
    pitfalls: [
      'Verwechsle Laufzeit-`typeof x === "string"` nicht mit Typ-Level-`type T = typeof x` – beides sind völlig getrennte Mechanismen.',
      'Bei einem Objekt mit Index-Signature `[k: string]: number` ergibt `keyof` in TS `string | number` (weil JS Zahlen-Keys in Strings umwandelt).',
    ],
    tags: ['keyof', 'typeof', 'type-operators'],
    difficulty: 1,
    level: 'apprentice',
    relatedChallengeId: 'ts-ch-apprentice',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/keyof-types.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-app-10',
    language: 'typescript',
    topic: 'Objekte',
    title: 'Index Signatures & Record<K, V>',
    prompt: 'Wie typisierst du Wörterbücher/Maps mit dynamischen Schlüsseln und wann ist `Record<K, V>` besser als `{ [key: string]: V }`?',
    readAloud: '„Record von Schlüssel-Typ K nach Wert-Typ V“ – ein Objekt, das für jeden Schlüssel in K einen Wert vom Typ V speichert.',
    whyItMatters: '`Record<K, V>` erzwingt Vollständigkeit über bekannte Union-Keys (z. B. alle Status-Labels), während offene Index-Signaturen beliebige Strings zulassen.',
    syntax: 'type Scores = { [user: string]: number };\ntype Labels = Record<"ok" | "error", string>;',
    answer: 'Eine Index Signature `{ [key: string]: T }` erlaubt beliebige String-Schlüssel mit Werten vom Typ `T`. `Record<K, V>` ist der eingebaute Utility Type dafür und erlaubt als Schlüssel `K` auch feste Unions (`"admin" | "member"`), sodass vergessene Keys sofort auffallen.',
    codeExample: `type Role = 'admin' | 'member';

const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrator',
  member: 'Mitglied',
};

const zähler: Record<string, number> = { apples: 2 };`,
    pitfalls: [
      'Ohne `noUncheckedIndexedAccess` behauptet `zähler["unbekannt"]` fälschlich den Typ `number` statt `number | undefined`!',
      'In einer Index-Signatur `{ [key: string]: number }` müssen alle übrigen expliziten Properties ebenfalls zu `number` passen.',
    ],
    tags: ['record', 'index-signature', 'dictionary'],
    difficulty: 1,
    level: 'apprentice',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/utility-types.html#recordkeys-type',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },

  // =========================================================================
  // ADEPT (10 Karten, difficulty: 2)
  // =========================================================================
  {
    id: 'ts-adp-01',
    language: 'typescript',
    topic: 'Utility Types',
    title: 'Objekt-Utility-Types: Partial, Required, Readonly, Pick, Omit',
    prompt: 'Welche fünf Kern-Utility-Types transformieren Objekt-Typen und wofür steht jeder?',
    readAloud: '„Partial macht Felder optional, Required macht sie Pflicht, Readonly schützt vor Änderung, Pick wählt aus, Omit lässt weg.“',
    whyItMatters: 'Statt DTOs, Update-Payloads und Public-Views doppelt von Hand zu pflegen, leitest du sie aus einem einzigen Quell-Typ ab.',
    syntax: 'type Patch = Partial<Pick<User, "name" | "email">>;\ntype PublicUser = Omit<User, "passwordHash">;',
    answer: '`Partial<T>` macht alle Properties optional; `Required<T>` entfernt alle `?`; `Readonly<T>` setzt `readonly` auf alle Top-Level-Felder; `Pick<T, K>` übernimmt nur die Keys `K`; `Omit<T, K>` entfernt die Keys `K` aus `T`.',
    codeExample: `interface User {
  id: string;
  name: string;
  email?: string;
}

type PublicUser = Omit<User, 'email'>;
type UserPatch = Partial<Pick<User, 'name' | 'email'>>;

const patch: UserPatch = { name: 'Lea' };`,
    pitfalls: [
      '`Omit<T, K>` prüft in TypeScript historisch nicht streng, ob `K` tatsächlich ein `keyof T` ist – ein Tippfehler in `K` fällt sonst nicht auf.',
      'Alle fünf Utility Types wirken nur eine Ebene tief (shallow); verschachtelte Objekte bleiben unverändert.',
    ],
    tags: ['utility-types', 'partial', 'pick', 'omit', 'readonly'],
    difficulty: 2,
    level: 'adept',
    relatedChallengeId: 'ts-ch-adept',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/utility-types.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-adp-02',
    language: 'typescript',
    topic: 'Utility Types',
    title: 'Union- & Funktions-Utilities: Exclude, Extract, NonNullable, ReturnType, Parameters, Awaited',
    prompt: 'Wie filterst du Unions und extrahierst Typen aus Funktionen und Promises?',
    readAloud: '„Exclude streicht aus einer Union, Extract behält Schnittmengen, NonNullable entfernt null/undefined, ReturnType und Parameters lesen Funktionssignaturen, Awaited packt Promises aus.“',
    whyItMatters: 'Du kannst Rückgabe- und Parameter-Typen fremder Funktionen direkt ableiten, auch wenn die Bibliothek keinen eigenen Typ exportiert.',
    syntax: 'type Res = Awaited<ReturnType<typeof fetchUser>>;\ntype Clean = NonNullable<string | null | undefined>;',
    answer: '`Exclude<U, E>` entfernt Mitglieder aus einer Union; `Extract<U, T>` behält passende Mitglieder; `NonNullable<T>` streicht `null` und `undefined`; `ReturnType<F>` und `Parameters<F>` liefern Rückgabe- bzw. Parameter-Tupel einer Funktion; `Awaited<T>` löst verschachtelte `Promise<...>` rekursiv auf.',
    codeExample: `async function loadUser(id: number, includeMeta: boolean) {
  return { id, name: 'Ada', includeMeta };
}

type LoadArgs = Parameters<typeof loadUser>; // [id: number, includeMeta: boolean]
type LoadedUser = Awaited<ReturnType<typeof loadUser>>; // { id: number; name: string; includeMeta: boolean }
type Active = Exclude<'idle' | 'loading' | 'error', 'idle'>; // 'loading' | 'error'`,
    pitfalls: [
      'Verwechsle nicht `Omit` (für Objekt-Keys) mit `Exclude` (für Union-Mitglieder)!',
      'Bei überladenen Funktionen liefert `ReturnType<F>` nur den Typ der *letzten* Überladung.',
    ],
    tags: ['utility-types', 'exclude', 'extract', 'returntype', 'awaited'],
    difficulty: 2,
    level: 'adept',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/utility-types.html#awaitedtype',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-adp-03',
    language: 'typescript',
    topic: 'Typ-Narrowing',
    title: 'Type Predicates (x is T) & Assertion Functions (asserts x is T)',
    prompt: 'Wie schreibst du wiederverwendbare eigene Type Guards mit `x is T` oder `asserts x is T`?',
    readAloud: '„gibt zurück, ob value ein User ist (`value is User`)“ bzw. „stellt sicher, dass value ein string ist (`asserts value is string`), sonst Fehler“.',
    whyItMatters: 'Eigene Type Guards kapseln komplexe Laufzeitprüfungen zentral und machen `.filter(isDefined)` oder API-Validierungen vollständig typsicher.',
    syntax: 'function isUser(x: unknown): x is User { ... }\nfunction assertDefined<T>(x: T | null): asserts x is T { ... }',
    answer: 'Ein Type Predicate (`param is Typ`) im Rückgabetyp teilt dem Compiler mit, dass der Parameter im `true`-Zweig diesen Typ besitzt. Eine Assertion Function (`asserts param is Typ`) wirft im Fehlerfall eine Exception und engt den Typ für alle nachfolgenden Zeilen ein.',
    codeExample: `interface User { id: string; name: string; }

function isUser(val: unknown): val is User {
  return typeof val === 'object' && val !== null && 'id' in val && 'name' in val;
}

function assertNonEmpty(val: unknown): asserts val is string {
  if (typeof val !== 'string' || val.length === 0) {
    throw new Error('Erwartet nicht-leeren String');
  }
}`,
    pitfalls: [
      'TypeScript prüft nicht, ob die Logik in einem `x is T`-Body wirklich stimmt – eine fehlerhafte Bedingung belügt das Typsystem!',
      'Assertion Functions müssen als klassische `function`-Deklaration oder mit expliziter Typannotation auf einer `const` geschrieben werden.',
    ],
    tags: ['type-predicate', 'asserts', 'type-guard', 'narrowing'],
    difficulty: 2,
    level: 'adept',
    relatedChallengeId: 'ts-ch-adept',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-adp-04',
    language: 'typescript',
    topic: 'Typ-Operatoren',
    title: "Indexed Access Types (User['address'])",
    prompt: 'Wie greifst du auf den Typ einer einzelnen Property oder der Elemente eines Arrays zu?',
    readAloud: '„Schlage in `User` den Typ unter dem Schlüssel `address` nach“ bzw. „Elementtyp von `Users[number]`“.',
    whyItMatters: 'Du kannst Teil-Typen direkt aus großen API-Modellen oder `as const`-Arrays herausziehen, ohne extra Interfaces zu exportieren.',
    syntax: "type Address = User['address'];\ntype Item = ItemsArray[number];",
    answer: 'Mit eckigen Klammern `Typ[Schlüssel]` schlägst du auf Typ-Ebene das entsprechende Feld nach. Als Index sind Literal-Unions (`User["id" | "name"]`), `keyof User` oder `number` (für Array-/Tupel-Elemente) erlaubt.',
    codeExample: `type User = {
  id: string;
  role: 'admin' | 'member';
  address: { city: string; zip: string };
};

type Role = User['role']; // 'admin' | 'member'
type City = User['address']['city']; // string

const ROLES = ['admin', 'member'] as const;
type RoleFromArray = (typeof ROLES)[number]; // 'admin' | 'member'`,
    pitfalls: [
      'Der Index innerhalb von `T[...]` muss selbst ein *Typ* sein, kein Laufzeit-String (also `User[keyof User]`, nicht `User[myVar]`).',
      'Schreibst du `User.address` mit Punkt statt `User["address"]`, entsteht ein Syntax- oder Namespace-Fehler.',
    ],
    tags: ['indexed-access', 'lookup-types', 'arrays'],
    difficulty: 2,
    level: 'adept',
    relatedChallengeId: 'ts-ch-adept',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/indexed-access-types.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-adp-05',
    language: 'typescript',
    topic: 'Funktionen',
    title: 'Function Overloads',
    prompt: 'Wie funktionieren Function Overloads in TypeScript und welche Signatur ist von außen sichtbar?',
    readAloud: '„Oben stehen die öffentlichen Aufruf-Signaturen (Overloads), darunter folgt die interne Implementierungs-Signatur.“',
    whyItMatters: 'Overloads verbinden bestimmte Eingabe-Kombinationen exakt mit bestimmten Rückgabetypen (z. B. `parse(str)` -> `Obj`, `parse(str, true)` -> `Obj[]`).',
    syntax: 'function fn(x: string): number;\nfunction fn(x: number): string;\nfunction fn(x: string | number): string | number { ... }',
    answer: 'Du schreibst eine oder mehrere Overload-Signaturen ohne Body direkt über die eigentliche Funktions-Implementierung. Von außen sind **nur** die Overload-Signaturen aufrufbar – die Implementierungs-Signatur ist privat und muss alle Overloads abdecken.',
    codeExample: `function makeDate(timestamp: number): Date;
function makeDate(y: number, m: number, d: number): Date;
function makeDate(yOrTs: number, m?: number, d?: number): Date {
  if (m !== undefined && d !== undefined) {
    return new Date(yOrTs, m, d);
  }
  return new Date(yOrTs);
}

const d1 = makeDate(1700000000000);
const d2 = makeDate(2026, 11, 9);`,
    pitfalls: [
      'Der Versuch, `makeDate(2026, 11)` mit 2 Argumenten aufzurufen, scheitert – auch wenn die Implementierung `m?: number` hat!',
      'Oft lässt sich ein Overload einfacher und sauberer mit einem Union-Parameter oder einem Conditional Return Type ersetzen.',
    ],
    tags: ['overloads', 'functions', 'signatures'],
    difficulty: 2,
    level: 'adept',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/functions.html#function-overloads',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-adp-06',
    language: 'typescript',
    topic: 'Typ-Operatoren',
    title: 'Der satisfies-Operator (TS 4.9+)',
    prompt: 'Welches Problem löst `satisfies` im Vergleich zu einer klassischen Typannotation `: Typ`?',
    readAloud: '„Prüfe, dass dieses Objekt zum Typ passt (`satisfies`), aber behalte die genauen inferierten Literal- und Property-Typen!“',
    whyItMatters: 'Mit `: Record<Color, string | number[]>` verlierst du das Wissen, welcher Key ein String und welcher ein Array ist; `satisfies` prüft den Vertrag und behält die Exaktheit.',
    syntax: 'const palette = { red: [255, 0, 0], green: "#00ff00" } satisfies Record<string, string | number[]>;',
    answer: 'Eine Annotation (`const x: T = ...`) weitet bzw. überschreibt den Typ mit `T`. `satisfies T` hingegen validiert nur, dass der Ausdruck kompatibel zu `T` ist (inklusive Excess Property Checking), bewahrt aber den engsten inferierten Typ des Literals.',
    codeExample: `type Role = 'admin' | 'member';

const ROLE_LABELS = {
  admin: 'Administrator',
  member: 'Mitglied',
} satisfies Record<Role, string>;

// Fehler: 'guest' existiert in Role nicht
// ROLE_LABELS.admin bleibt vom Typ 'Administrator' / string bekannt`,
    pitfalls: [
      'In Kombination mit `as const` musst du `as const satisfies Typ` schreiben (Reihenfolge: erst `as const`, dann `satisfies`).',
      '`satisfies` verhindert kein nachträgliches Verändern bei `let` oder veränderlichen Feldern, sofern kein `as const` oder `readonly` dabei steht.',
    ],
    tags: ['satisfies', 'ts-4.9', 'inference'],
    difficulty: 2,
    level: 'adept',
    relatedChallengeId: 'ts-ch-adept',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html#the-satisfies-operator',
    specVersion: 'TypeScript 4.9+',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-adp-07',
    language: 'typescript',
    topic: 'React & Generics',
    title: 'Generische React-Props (PropsWithChildren & generische Listen)',
    prompt: 'Wie typisierst du React-Komponenten mit `children` und wiederverwendbare generische Listenkomponenten in TypeScript?',
    readAloud: '„Komponente `List<T>` nimmt `items` als `readonly T[]` und eine Render-Funktion `(item: T) => ReactNode`.“',
    whyItMatters: 'Generische Komponenten verbinden das List-Array direkt mit dem `onSelect`-Callback und dem Renderer – jede Feldänderung bricht Fehler sofort zur Bauzeit.',
    syntax: 'type CardProps = PropsWithChildren<{ title: string }>;\nfunction List<T>({ items, renderItem }: ListProps<T>) { ... }',
    answer: 'Für Komponenten mit Kind-Elementen nutzt man `React.PropsWithChildren<OwnProps>` (oder explizit `children?: React.ReactNode`). Für generische UI-Komponenten (Tabellen, Select, Listen) verwendet man eine generische `function`-Komponente `<T,>(props: ListProps<T>)`.',
    codeExample: `import type { ReactNode } from 'react';

interface ListProps<T> {
  items: readonly T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
}

export function List<T>({ items, getKey, renderItem }: ListProps<T>) {
  return <ul>{items.map((item) => <li key={getKey(item)}>{renderItem(item)}</li>)}</ul>;
}`,
    pitfalls: [
      'Seit `@types/react` 18/19 enthält `React.FC` kein automatisches `children` mehr – gib `children?: ReactNode` oder `PropsWithChildren` explizit an.',
      'In `.tsx` braucht eine generische Arrow Function ein Komma: `const List = <T,>(props: ListProps<T>) => ...`.',
    ],
    tags: ['react', 'props', 'generics', 'PropsWithChildren'],
    difficulty: 2,
    level: 'adept',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/generics.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-adp-08',
    language: 'typescript',
    topic: 'Best Practices',
    title: 'enum vs. as const Objekte',
    prompt: 'Warum empfehlen moderne TypeScript-Teams meist `as const`-Objekte statt klassischer `enum`-Deklarationen?',
    readAloud: '„Ein `as const`-Objekt ist reines JavaScript plus Literal-Typen, während ein TS-`enum` eigenen Laufzeitcode erzeugt.“',
    whyItMatters: '`as const`-Objekte brauchen keinen eigenen Compiler-Emit, sind kompatibel mit `erasableSyntaxOnly` (Node Type-Stripping) und verhalten sich vorhersehbarer.',
    syntax: "const Status = { Open: 'OPEN', Closed: 'CLOSED' } as const;\ntype Status = (typeof Status)[keyof typeof Status];",
    answer: 'TypeScript-`enum`s sind kein Standard-ECMAScript: Numerische Enums erzeugen Reverse-Mappings und akzeptierten lange beliebige Zahlen, und `const enum` ist problematisch unter `isolatedModules`. Ein `as const`-Objekt + Union-Typ bietet dieselbe Autovervollständigung ohne Runtime-Überraschungen.',
    codeExample: `export const Theme = {
  Light: 'light',
  Dark: 'dark',
} as const;

export type Theme = (typeof Theme)[keyof typeof Theme]; // 'light' | 'dark'

function applyTheme(t: Theme) {
  return t;
}
applyTheme(Theme.Dark);
applyTheme('light');`,
    pitfalls: [
      'Bei String-Enums in TS sind Werte nominal gebunden: `apply(Status.Open)` funktioniert, aber `apply("OPEN")` scheitert – bei `as const` geht beides.',
      '`const enum` funktioniert nicht sauber mit `isolatedModules: true` oder Single-File-Transpilern wie esbuild/Sucrase.',
    ],
    tags: ['enum', 'as-const', 'best-practices'],
    difficulty: 2,
    level: 'adept',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/enums.html#objects-vs-enums',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-adp-09',
    language: 'typescript',
    topic: 'Konfiguration',
    title: 'tsconfig Strict Flags (strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes)',
    prompt: 'Welche Lücken schließen `noUncheckedIndexedAccess` und `exactOptionalPropertyTypes` zusätzlich zu `strict: true`?',
    readAloud: '„`noUncheckedIndexedAccess` ergänzt bei `arr[i]` immer `| undefined`; `exactOptionalPropertyTypes` trennt fehlende Keys von explizitem `undefined`.“',
    whyItMatters: 'Selbst mit `strict: true` crasht `const item = arr[0]; item.name` zur Laufzeit bei leeren Arrays – die beiden Zusatz-Flags machen auch das sicher.',
    syntax: '"strict": true, "noUncheckedIndexedAccess": true, "exactOptionalPropertyTypes": true',
    answer: '`strict: true` aktiviert u. a. `strictNullChecks`, `noImplicitAny` und `strictFunctionTypes`. `noUncheckedIndexedAccess` ergänzt Index-Zugriffe (`arr[0]`, `record[key]`) um `| undefined`. `exactOptionalPropertyTypes` verbietet `obj.opt = undefined`, sofern `undefined` nicht explizit als Werttyp erlaubt ist.',
    codeExample: `const scores: Record<string, number> = { ada: 10 };

// Mit noUncheckedIndexedAccess: number | undefined
const first = scores['bob'];
const safe = first ?? 0;

interface Opts { timeout?: number }
// Mit exactOptionalPropertyTypes ungültig:
// const o: Opts = { timeout: undefined };`,
    pitfalls: [
      'In `for (let i = 0; i < arr.length; i++)` liefert `arr[i]` mit `noUncheckedIndexedAccess` ebenfalls `T | undefined` – `for...of` umgeht das elegant.',
      'Manche ältere Fremdbibliotheks-Typen sind nicht auf `exactOptionalPropertyTypes` vorbereitet und können beim Aktivieren Fehler zeigen.',
    ],
    tags: ['tsconfig', 'strict', 'noUncheckedIndexedAccess', 'exactOptionalPropertyTypes'],
    difficulty: 2,
    level: 'adept',
    docUrl: 'https://www.typescriptlang.org/tsconfig/#noUncheckedIndexedAccess',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-adp-10',
    language: 'typescript',
    topic: 'Module & Deklarationen',
    title: 'Declaration Files (.d.ts & declare)',
    prompt: 'Wozu dienen `.d.ts`-Dateien und das Schlüsselwort `declare`?',
    readAloud: '„`declare` verspricht dem Compiler: Diesen Wert oder dieses Modul gibt es zur Laufzeit wirklich – erzeuge dafür keinen JS-Code!“',
    whyItMatters: '`.d.ts`-Dateien verleihen reinem JavaScript, CSS/SVG-Imports oder globalen Browser-/Build-Variablen vollständige Typisierung.',
    syntax: 'declare module "*.css" { const styles: Record<string, string>; export default styles; }\ndeclare const __APP_VERSION__: string;',
    answer: 'Eine `.d.ts`-Datei enthält ausschließlich Typbeschreibungen (Ambient Declarations) und wird beim Kompilieren komplett verworfen. Mit `declare` beschreibst du APIs, globale Variablen oder Asset-Module, deren Implementierung extern existiert.',
    codeExample: `// src/env.d.ts
declare const __BUILD_DATE__: string;

declare module '*.svg' {
  const src: string;
  export default src;
}`,
    pitfalls: [
      'In einer `.d.ts`-Datei macht ein Top-Level-`import` oder `export` die Datei zu einem Modul – für globale `declare global`-Erweiterungen ist das wichtig!',
      'Enthält eine `.d.ts`-Datei falsche Signaturen, kompiliert dein Code zwar grün, kracht aber zur Laufzeit.',
    ],
    tags: ['d.ts', 'declaration-files', 'declare', 'ambient'],
    difficulty: 2,
    level: 'adept',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/declaration-files/introduction.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },

  // =========================================================================
  // SPECIALIST (8 Karten, difficulty: 2)
  // =========================================================================
  {
    id: 'ts-spc-01',
    language: 'typescript',
    topic: 'Typ-Level-Programmierung',
    title: 'Mapped Types ([K in keyof T])',
    prompt: 'Wie funktionieren Mapped Types in TypeScript?',
    readAloud: '„Für jeden Schlüssel K in den Schlüsseln von T bilde den neuen Wert-Typ ab.“',
    whyItMatters: 'Mapped Types sind das Fundament von `Partial`, `Readonly`, Formular-Validierungs-Objekten und Feature-Flags.',
    syntax: 'type Flags<T> = { [K in keyof T]: boolean };',
    answer: 'Ein Mapped Type iteriert mit `[K in Keys]` über eine Union von Property-Keys (meist `keyof T`) und erzeugt ein neues Objekt-Interface, in dem jeder Wert abhängig von `K` oder `T[K]` transformiert werden kann.',
    codeExample: `type Nullable<T> = {
  [K in keyof T]: T[K] | null;
};

interface Config { host: string; port: number; }
type NullableConfig = Nullable<Config>;
// { host: string | null; port: number | null }`,
    pitfalls: [
      'Mapped Types funktionieren nur in `type`-Aliasen (`type X = { [K in ...]: ... }`), nicht in `interface`-Blöcken.',
      'Beachte, dass `[K in keyof T]` bestehende Modifikatoren (`readonly`, `?`) von `T` automatisch mit übernimmt!',
    ],
    tags: ['mapped-types', 'keyof', 'type-programming'],
    difficulty: 2,
    level: 'specialist',
    relatedChallengeId: 'ts-ch-specialist',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/mapped-types.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-spc-02',
    language: 'typescript',
    topic: 'Typ-Level-Programmierung',
    title: 'Mapping Modifiers (-?, -readonly, +?, +readonly)',
    prompt: 'Wie fügst du in Mapped Types `readonly` oder `?` gezielt hinzu – oder entfernst sie wieder?',
    readAloud: '„Minus-Fragezeichen entfernt optional (macht Pflicht), Minus-readonly macht wieder beschreibbar.“',
    whyItMatters: 'Damit baust du eigene Varianten von `Required<T>` oder `Mutable<T>` für Builder-Patterns oder Draft-Objekte.',
    syntax: 'type Mutable<T> = { -readonly [K in keyof T]: T[K] };\ntype Concrete<T> = { [K in keyof T]-?: T[K] };',
    answer: 'Mit `+` (Standard, oft weggelassen) und `-` vor `readonly` oder `?` steuerst du die Property-Modifikatoren im Mapped Type. `-?` entfernt das Optional-Zeichen, `-readonly` hebt Schreibschutz auf.',
    codeExample: `type MutableRequired<T> = {
  -readonly [K in keyof T]-?: T[K];
};

type FrozenOpt = { readonly id?: string; readonly count?: number };
type Editable = MutableRequired<FrozenOpt>;
// { id: string; count: number }`,
    pitfalls: [
      'Ohne `-?` bleibt ein optionales Feld aus `T` auch nach Transformation optional, selbst wenn du ein anderes Prefix nutzt.',
      '`-?` entfernt das `?`-Flag der Property, belässt aber ein explizit in einer Union stehendes `| undefined` im Werttyp!',
    ],
    tags: ['mapped-types', 'modifiers', 'readonly', 'required'],
    difficulty: 2,
    level: 'specialist',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/mapped-types.html#mapping-modifiers',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-spc-03',
    language: 'typescript',
    topic: 'Typ-Level-Programmierung',
    title: 'Key Remapping mit `as` in Mapped Types',
    prompt: 'Wie benennst du Schlüssel in einem Mapped Type um oder filterst sie komplett heraus?',
    readAloud: '„Für jedes K in keyof T – als neuer Schlüssel `on${Capitalize<K>}` (oder `never`, um den Key zu überspringen).“',
    whyItMatters: 'Ideal für Event-Handler-Maps (`click` -> `onClick`), Getter-Generatoren oder Typsichere Filter nach Werttyp.',
    syntax: 'type Getters<T> = { [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K] };',
    answer: 'Mit einer `as`-Klausel hinter `in keyof T` berechnest du den neuen Property-Namen. Ergibt der `as`-Ausdruck `never`, wird die entsprechende Property aus dem Ergebnis-Typ herausgefiltert!',
    codeExample: `type EventHandlers<E extends Record<string, unknown>> = {
  [K in keyof E & string as \`on\${Capitalize<K>}\`]?: (payload: E[K]) => void;
};

type OnlyStrings<T> = {
  [K in keyof T as T[K] extends string ? K : never]: T[K];
};`,
    pitfalls: [
      '`keyof T` enthält auch `symbol` und `number` – nutze `keyof T & string` (oder `string & K`), bevor du `K` in ein Template Literal steckst!',
      'Vergiss nicht `never` in `as ... ? K : never`, um ungewollte Keys sauber herauszufiltern.',
    ],
    tags: ['mapped-types', 'key-remapping', 'template-literals'],
    difficulty: 2,
    level: 'specialist',
    relatedChallengeId: 'ts-ch-specialist',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/mapped-types.html#key-remapping-via-as',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-spc-04',
    language: 'typescript',
    topic: 'Typ-Level-Programmierung',
    title: 'Template Literal Types (`on${Capitalize<E>}`)',
    prompt: 'Wie funktionieren Template Literal Types und welche String-Hilfstypen bringt TypeScript dafür mit?',
    readAloud: '„Backtick `on` gefolgt vom großgeschriebenen Event-Namen `Capitalize<E>`“ – String-Templates direkt auf Typ-Ebene.',
    whyItMatters: 'Bei Union-Eingaben multipliziert TypeScript alle Kombinationen automatisch aus – perfekt für CSS-Klassen, Event-Namen oder API-Routen.',
    syntax: 'type EventName<E extends string> = `on${Capitalize<E>}`;',
    answer: 'Template Literal Types nutzen Backticks wie JS-Template-Strings, aber auf Typ-Ebene. Werden Unions eingesetzt, bildet TypeScript das Kreuzprodukt. Dazu liefert TS vier intrinsische String-Typen: `Uppercase<S>`, `Lowercase<S>`, `Capitalize<S>` und `Uncapitalize<S>`.',
    codeExample: `type Achse = 'x' | 'y';
type Seite = 'start' | 'end';
type MarginProp = \`margin-\${Achse}-\${Seite}\`;
// 'margin-x-start' | 'margin-x-end' | 'margin-y-start' | 'margin-y-end'

type HandlerName = \`on\${Capitalize<'click' | 'hover'>}\`; // 'onClick' | 'onHover'`,
    pitfalls: [
      'Zu viele große Unions in einem Template Literal erzeugen explosionsartig viele Kombinationen und verlangsamen den Typechecker.',
      'Der Platzhalter in `${...}` akzeptiert nur `string | number | bigint | boolean | null | undefined`.',
    ],
    tags: ['template-literal-types', 'Capitalize', 'string-manipulation'],
    difficulty: 2,
    level: 'specialist',
    relatedChallengeId: 'ts-ch-specialist',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/template-literal-types.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-spc-05',
    language: 'typescript',
    topic: 'Typ-Level-Programmierung',
    title: 'Conditional Types (T extends U ? X : Y)',
    prompt: 'Wie funktioniert die Wenn-Dann-Logik `T extends U ? X : Y` im TypeScript-Typsystem?',
    readAloud: '„Wenn T zu U passt, dann ergibt es Typ X, sonst Typ Y.“',
    whyItMatters: 'Conditional Types erlauben dynamische Ausgabetypen abhängig vom Eingabetyp – das Rückgrat fast aller eingebauten Utility Types.',
    syntax: 'type IsArray<T> = T extends readonly unknown[] ? true : false;',
    answer: 'Ein Conditional Type prüft die Zuweisbarkeit `T extends U` (wie ein ternärer Operator auf Typ-Ebene). Ist `T` zu `U` zuweisbar, wird der erste Zweig (`X`) gewählt, sonst der zweite (`Y`).',
    codeExample: `type MessageOf<T> = T extends { message: unknown } ? T['message'] : never;

interface Email { message: string; }
interface Ping { ok: boolean; }

type EmailMsg = MessageOf<Email>; // string
type PingMsg = MessageOf<Ping>; // never`,
    pitfalls: [
      'Innerhalb einer generischen Funktion mit Conditional Return Type kann TypeScript den Return-Ausdruck oft nicht automatisch gegen die nicht aufgelösten Zweige prüfen.',
      'Auf nackten Typparametern (`T extends ...`) verteilt sich der Conditional Type automatisch über Unions (Distributivität) – das überrascht oft!',
    ],
    tags: ['conditional-types', 'extends', 'type-logic'],
    difficulty: 2,
    level: 'specialist',
    relatedChallengeId: 'ts-ch-specialist',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/conditional-types.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-spc-06',
    language: 'typescript',
    topic: 'Typ-Level-Programmierung',
    title: 'Das infer-Keyword in Conditional Types',
    prompt: 'Wofür steht `infer` innerhalb eines Conditional Types?',
    readAloud: '„Wenn T die Form eines Promise von einem unbekannten Typ U (`infer U`) hat, dann gib U heraus, sonst T.“',
    whyItMatters: 'Mit `infer` packst du innere Typen aus Promises, Arrays, Funktionen oder Strings aus, ohne sie extra als Typparameter verlangen zu müssen.',
    syntax: 'type UnwrapPromise<T> = T extends Promise<infer U> ? U : T;',
    answer: '`infer R` deklariert innerhalb der `extends`-Bedingung eines Conditional Types eine neue lokale Typvariable `R`, deren konkreten Wert TypeScript per Musterabgleich herleitet und im True-Zweig verfügbar macht.',
    codeExample: `type ElementType<T> = T extends readonly (infer Item)[] ? Item : T;
type MyReturn<F> = F extends (...args: never[]) => infer R ? R : never;

type A = ElementType<string[]>; // string
type B = MyReturn<() => boolean>; // boolean`,
    pitfalls: [
      '`infer R` darf ausschließlich in der `extends`-Klausel eines Conditional Types stehen und ist nur im True-Zweig sichtbar.',
      'Taucht `infer R` mehrfach im selben Typ auf (z. B. als Parameter und Rückgabe), bildet TS je nach Varianz eine Union oder Intersection.',
    ],
    tags: ['infer', 'conditional-types', 'pattern-matching'],
    difficulty: 2,
    level: 'specialist',
    relatedChallengeId: 'ts-ch-specialist',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/conditional-types.html#inferring-within-conditional-types',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-spc-07',
    language: 'typescript',
    topic: 'Generics',
    title: 'const Type Parameters (<const T>, TS 5.0+)',
    prompt: 'Was bewirkt `<const T>` bei der Definition einer generischen Funktion?',
    readAloud: '„Leite T so eng und unveränderlich ab, als hätte der Aufrufer selbst `as const` angehängt.“',
    whyItMatters: 'Aufrufer von Router-, Schema- oder Store-APIs müssen nicht mehr lästig `as const` an jedes Objekt-/Array-Argument anhängen.',
    syntax: 'function defineRoutes<const T extends readonly string[]>(routes: T): T { return routes; }',
    answer: 'Seit TypeScript 5.0 weist der `const`-Modifier vor einem Typparameter den Compiler an, für direkt übergebene Literale automatisch `const`-Inferenz (readonly Tupel & exakte Literal-Typen) zu verwenden.',
    codeExample: `function createConfig<const T extends readonly string[]>(steps: T) {
  return steps;
}

// Ohne as const am Aufrufort! Typ: readonly ['init', 'build', 'test']
const pipeline = createConfig(['init', 'build', 'test']);`,
    pitfalls: [
      'Übergibt der Aufrufer bereits eine vorher definierte veränderliche Variable (`const arr = ["a"]; createConfig(arr)`), greift `<const T>` nicht rückwirkend auf `arr` – `T` bleibt dann `string[]`.',
      'Kombiniere `<const T>` oft mit `readonly` im Constraint (`extends readonly string[]`), sonst wird die veränderliche Array-Übergabe abgelehnt.',
    ],
    tags: ['const-type-parameters', 'ts-5.0', 'generics', 'inference'],
    difficulty: 2,
    level: 'specialist',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-0.html#const-type-parameters',
    specVersion: 'TypeScript 5.0+',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-spc-08',
    language: 'typescript',
    topic: 'Module & Deklarationen',
    title: 'Declaration Merging & Module Augmentation',
    prompt: 'Wie erweiterst du Typen fremder Pakete oder globale Typen sauber über Module Augmentation?',
    readAloud: '„`declare module "paket"` öffnet die Definitionen eines Moduls erneut, sodass gleichnamige Interfaces zusammengeführt werden.“',
    whyItMatters: 'So fügst du etwa `req.user` in Express, eigene Theme-Tokens in MUI/Tailwind oder Custom-Felder in `Window` typsicher hinzu, ohne `any`-Casts zu nutzen.',
    syntax: 'declare module "some-lib" {\n  interface Context { userId?: string; }\n}',
    answer: 'TypeScript führt gleichnamige `interface`-Deklarationen im selben Scope automatisch zusammen (Declaration Merging). Mit `declare module "paketname"` (Module Augmentation) bzw. `declare global` (Global Augmentation) kannst du bestehende Interfaces externer Libraries um eigene Properties ergänzen.',
    codeExample: `export {}; // macht diese Datei zu einem Modul!

declare global {
  interface Window {
    __APP_ENV__?: 'dev' | 'prod';
  }
}

window.__APP_ENV__ = 'prod';`,
    pitfalls: [
      'Module Augmentation kann nur bestehende `interface`- oder `namespace`-Deklarationen erweitern – keine `type`-Aliase!',
      'Vergisst du `export {}` in einer Datei mit `declare global`, wird es ein globales Skript und löst Syntaxfehler aus.',
    ],
    tags: ['declaration-merging', 'module-augmentation', 'declare-global'],
    difficulty: 2,
    level: 'specialist',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/declaration-merging.html#module-augmentation',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },

  // =========================================================================
  // MASTER (7 Karten, difficulty: 3)
  // =========================================================================
  {
    id: 'ts-mst-01',
    language: 'typescript',
    topic: 'Typ-Level-Programmierung',
    title: 'Distributive Conditional Types & [T] extends [U]',
    prompt: 'Wann verhält sich ein Conditional Type distributiv über Unions – und wie deaktivierst du das mit `[T] extends [U]`?',
    readAloud: '„Steht T allein links von `extends`, wird jedes Union-Mitglied einzeln geprüft; mit `[T] extends [U]` prüft TS die Union als Ganzes.“',
    whyItMatters: 'Bei `IsNever<T>` oder `RouteParams<T>` führt ungewollte Distributivität auf `never` dazu, dass der gesamte Typ einfach zu `never` kollabiert!',
    syntax: 'type ToArray<T> = T extends unknown ? T[] : never; // distributiv\ntype ToArrayWhole<T> = [T] extends [unknown] ? T[] : never; // nicht distributiv',
    answer: 'Steht ein nackter generischer Typparameter `T` links von `extends`, verteilt TypeScript die Bedingung über alle Union-Mitglieder (`ToArray<string | number>` -> `string[] | number[]`). Packst du beide Seiten in Ein-Element-Tupel (`[T] extends [U]`), prüft TS `T` als ganzen Block (und `never` wird nicht stillschweigend geschluckt).',
    codeExample: `type IsNeverBroken<T> = T extends never ? true : false;
type IsNeverSafe<T> = [T] extends [never] ? true : false;

type A = IsNeverBroken<never>; // never (Überraschung!)
type B = IsNeverSafe<never>; // true!`,
    pitfalls: [
      '`never` gilt als leere Union (0 Mitglieder) – ein distributiver Conditional Type über `never` wird 0-mal ausgewertet und ergibt immer `never`!',
      'Vergiss nicht, *beide* Seiten in eckige Klammern zu setzen: `[T] extends [U]`.',
    ],
    tags: ['conditional-types', 'distributive', 'never'],
    difficulty: 3,
    level: 'master',
    relatedChallengeId: 'ts-ch-master',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/conditional-types.html#distributive-conditional-types',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-mst-02',
    language: 'typescript',
    topic: 'Typ-Level-Programmierung',
    title: 'Rekursive Typen (DeepReadonly<T>, JsonValue)',
    prompt: 'Wie modellierst du tief verschachtelte Daten wie `JsonValue` oder `DeepReadonly<T>` mit rekursiven Typen?',
    readAloud: '„Ein `JsonValue` ist ein Primitiv oder ein Array aus `JsonValue` oder ein Objekt mit `JsonValue`-Werten.“',
    whyItMatters: 'Standard-Utilities wie `Readonly<T>` wirken nur flach – rekursive Typen sichern komplette Config-Bäume oder JSON-Payloads durch.',
    syntax: 'type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };',
    answer: 'Typ-Aliase und Interfaces dürfen direkt auf sich selbst verweisen. Bei `DeepReadonly<T>` kombiniert man einen Conditional Type (Funktionen unangetastet lassen, Objekte weiter absteigen) mit einem Mapped Type.',
    codeExample: `type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

type DeepReadonly<T> = T extends (...args: never[]) => unknown
  ? T
  : { readonly [K in keyof T]: DeepReadonly<T[K]> };`,
    pitfalls: [
      'Ohne Ausnahmebehandlung für Funktionen (`T extends (...args: any[]) => any`) verwandelt ein rekursiver Mapped Type Funktionen in leere `{}`-Objekte ohne Aufrufbarkeit!',
      'TypeScript begrenzt Rekursionstiefe (Error TS2589 "Type instantiation is excessively deep") – bei DOM-Elementen oder zirkulären Klassen droht ein Limit.',
    ],
    tags: ['recursive-types', 'DeepReadonly', 'JsonValue'],
    difficulty: 3,
    level: 'master',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/conditional-types.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-mst-03',
    language: 'typescript',
    topic: 'Typ-Level-Programmierung',
    title: 'Template-Literal-Parser mit infer (/users/:id)',
    prompt: 'Wie extrahierst du Pfadparameter wie `userId` und `postId` aus einem URL-Pattern-String auf Typ-Ebene?',
    readAloud: '„Wenn der Pfad auf `:Param/Rest` passt, merke dir `Param` und parse `Rest` rekursiv weiter.“',
    whyItMatters: 'Moderne Router (Express-Typen, TanStack Router, Next-Helpers) erkennen fehlende oder falsch benannte URL-Parameter so bereits im Editor.',
    syntax: 'type ExtractParams<S extends string> = S extends `${string}:${infer P}/${infer Rest}` ? P | ExtractParams<`/${Rest}`> : ...;',
    answer: 'Durch Kombination von Template Literal Types, `infer` und Typ-Rekursion lässt sich ein String-Literal Segment für Segment zerlegen. Der erste Match vor `/` wird mit `infer Param` gefangen, der Rest rekursiv erneut geprüft.',
    codeExample: `type ExtractParamNames<T extends string> =
  T extends \`\${string}:\${infer Param}/\${infer Rest}\`
    ? Param | ExtractParamNames<\`/\${Rest}\`>
    : T extends \`\${string}:\${infer Param}\`
      ? Param
      : never;

type Params = ExtractParamNames<'/users/:userId/posts/:postId'>;
// 'userId' | 'postId'`,
    pitfalls: [
      'Achte auf die Reihenfolge der Branches: Erst das Muster mit weiterem `/` prüfen, sonst frisst `${string}:${infer Param}` bei manchen Patterns alles bis zum Ende.',
      'Wird nur ein einfacher `string` statt eines String-Literals übergeben, greift das Pattern nicht und liefert oft `never` oder `string`.',
    ],
    tags: ['template-literals', 'infer', 'parser', 'router'],
    difficulty: 3,
    level: 'master',
    relatedChallengeId: 'ts-ch-master',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/template-literal-types.html#inference-with-template-literals',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-mst-04',
    language: 'typescript',
    topic: 'Generics',
    title: 'NoInfer<T> (TS 5.4+)',
    prompt: 'Welches Inferenzproblem löst der eingebaute Utility Type `NoInfer<T>` seit TypeScript 5.4?',
    readAloud: '„Leite `C` ausschließlich aus dem ersten Argument ab – der zweite Parameter mit `NoInfer<C>` darf keinen neuen Kandidaten einbringen!“',
    whyItMatters: 'Verhindert, dass ein falsch geschriebener Default-Wert (z. B. `"blue"`) die Typ-Inferenz heimlich auf `string | "blue"` aufweitet statt einen Fehler zu melden.',
    syntax: 'function pickDefault<C extends string>(options: C[], fallback?: NoInfer<C>) { ... }',
    answer: 'Erscheint ein Typparameter `C` an zwei Parameterstellen, sammelt TS sonst aus *allen* Positionen Kandidaten ein. `NoInfer<C>` markiert eine Position als reine Prüfstelle (Consumer), nicht als Quelle für Typ-Inferenz.',
    codeExample: `function createTrafficLight<C extends string>(
  colors: readonly C[],
  initial: NoInfer<C>
) {
  return { colors, initial };
}

createTrafficLight(['red', 'yellow', 'green'], 'red'); // OK
// createTrafficLight(['red', 'yellow'], 'blue'); // TS-Fehler! 'blue' nicht in ['red', 'yellow']`,
    pitfalls: [
      'Vor TS 5.4 musste man Workarounds wie `C & {}` nutzen – `NoInfer<T>` ist intrinsisch im Compiler implementiert und arbeitet zuverlässiger.',
      'Wenn *alle* Verwendungen von `T` in `NoInfer<T>` gewickelt sind, kann TS `T` gar nicht mehr inferieren und fällt auf `unknown` bzw. das Constraint zurück.',
    ],
    tags: ['NoInfer', 'ts-5.4', 'inference', 'generics'],
    difficulty: 3,
    level: 'master',
    relatedChallengeId: 'ts-ch-master',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-4.html#the-noinfer-utility-type',
    specVersion: 'TypeScript 5.4+',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-mst-05',
    language: 'typescript',
    topic: 'Typsicherheit',
    title: 'Branded / Nominal Types (unique symbol)',
    prompt: 'Wie simulierst du in TypeScript nominale Typen (z. B. `UserId` vs. `OrderId`), obwohl TS strukturell typisiert?',
    readAloud: '„Ein `string`, verheiratet mit einem einzigartigen Compile-Time-Stempel (`unique symbol`), sodass rohe Strings nicht versehentlich passen.“',
    whyItMatters: 'Verhindert klassische Verwechslungsbugs wie `deleteOrder(userId)`, obwohl beide IDs zur Laufzeit einfache Strings sind.',
    syntax: 'declare const UserIdBrand: unique symbol;\ntype UserId = string & { readonly [UserIdBrand]: true };',
    answer: 'Da TypeScript strukturell prüft, sind zwei `type UserId = string` und `type OrderId = string` austauschbar. Durch eine Intersection mit einem nicht-existenten `unique symbol`-Property-Tag unterscheidet der Compiler beide Typen strikt ohne Laufzeit-Overhead.',
    codeExample: `declare const UserIdBrand: unique symbol;
declare const OrderIdBrand: unique symbol;

type UserId = string & { readonly [UserIdBrand]: true };
type OrderId = string & { readonly [OrderIdBrand]: true };

function toUserId(raw: string): UserId {
  return raw as UserId;
}

function loadUser(id: UserId) { return id; }
// loadUser('123' as OrderId); // TS-Fehler!`,
    pitfalls: [
      'Der Brand existiert nur auf Typ-Ebene (`declare const ...: unique symbol`) – erzeuge niemals ein echtes Laufzeit-Objekt mit dem Symbol, wenn du reinen String-Overhead vermeiden willst.',
      'Factory-Funktionen wie `toUserId(raw)` sollten Eingaben (z. B. nicht-leer / Format) zur Laufzeit validieren, bevor sie `as UserId` casten.',
    ],
    tags: ['branded-types', 'nominal-typing', 'unique-symbol'],
    difficulty: 3,
    level: 'master',
    relatedChallengeId: 'ts-ch-master',
    docUrl: 'https://www.typescriptlang.org/play/#example/nominal-typing',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-mst-06',
    language: 'typescript',
    topic: 'Ressourcenmanagement',
    title: 'using & Symbol.dispose (Explicit Resource Management, TS 5.2+)',
    prompt: 'Wie funktionieren `using` und `Symbol.dispose` für automatisches Aufräumen von Ressourcen?',
    readAloud: '„`using res = ...` heißt: Sobald dieser Block verlassen wird (auch bei `return` oder `throw`), ruft die Laufzeit automatisch `res[Symbol.dispose]()` auf.“',
    whyItMatters: 'Ersetzt fehleranfällige `try { ... } finally { handle.close(); }`-Konstrukte bei Dateien, DB-Verbindungen, Locks oder Event-Listenern.',
    syntax: 'using handle = openResource();\nawait using conn = await connectDb();',
    answer: 'Seit TS 5.2 (TC39 Explicit Resource Management) ruft `using` am Blockende automatisch `[Symbol.dispose]()` (bzw. `await using` asynchron `[Symbol.asyncDispose]()`) auf – in umgekehrter Deklarationsreihenfolge und auch bei Exceptions.',
    codeExample: `function createTempLock(name: string): Disposable {
  console.log('Lock:', name);
  return {
    [Symbol.dispose]() {
      console.log('Unlock:', name);
    },
  };
}

function work() {
  using _lock = createTempLock('db-write');
  // Arbeit... am Blockende wird automatisch 'Unlock: db-write' ausgeführt
}`,
    pitfalls: [
      'Für ältere Browser/Runtimes muss `Symbol.dispose` ggf. polyfilled sein und in `tsconfig.json` `"lib": ["ESNext.Disposable"]` (oder `ESNext`) aktiviert sein.',
      'Transpiler wie Sucrase oder ältere Babel-Versionen unterstützen `using` eventuell nicht nativ – prüfe deine Build-Pipeline.',
    ],
    tags: ['using', 'Symbol.dispose', 'ts-5.2', 'disposable'],
    difficulty: 3,
    level: 'master',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-2.html#using-declarations-and-explicit-resource-management',
    specVersion: 'TypeScript 5.2+',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-mst-07',
    language: 'typescript',
    topic: 'Konfiguration',
    title: 'isolatedModules & verbatimModuleSyntax',
    prompt: 'Warum brauchen Vite, esbuild und SWC `isolatedModules` bzw. `verbatimModuleSyntax`?',
    readAloud: '„Jede Datei muss unabhängig für sich transpiliert werden können – reine Typ-Imports müssen mit `type` markiert sein.“',
    whyItMatters: 'Moderne Bundler übersetzen TS Datei für Datei ohne globales Typwissen; fehlende `import type`-Marker führen sonst zu Laufzeitfehlern („does not provide an export named ...“).',
    syntax: 'import type { User } from "./types";\nimport { saveUser, type SaveOptions } from "./api";',
    answer: '`isolatedModules: true` warnt vor Konstrukten, die nicht pro Einzeldatei transpiliert werden können (`const enum`, Typ-Re-Exports ohne `type`). `verbatimModuleSyntax: true` (TS 5.0+) geht weiter: Alles ohne `type`-Modifizierer bleibt im JS-Output erhalten, alles mit `import type`/`export type` wird garantiert gelöscht.',
    codeExample: `// Gut unter verbatimModuleSyntax:
import type { Flashcard } from './domain';
import { createCard, type CardInput } from './factory';

export type { Flashcard, CardInput };`,
    pitfalls: [
      'Mit `verbatimModuleSyntax: true` löst `import { MyInterface } from "./x"` einen Compilerfehler aus (TS1484), weil ein Typ ohne `type`-Keyword im JS-Import stehen bleiben würde.',
      '`export { SomeType } from "./x"` ohne `export type` bricht sowohl unter `isolatedModules` als auch zur Laufzeit im Browser.',
    ],
    tags: ['isolatedModules', 'verbatimModuleSyntax', 'ts-5.0', 'bundler'],
    difficulty: 3,
    level: 'master',
    docUrl: 'https://www.typescriptlang.org/tsconfig/#verbatimModuleSyntax',
    specVersion: 'TypeScript 5.0+',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },

  // =========================================================================
  // GRANDMASTER (5 Karten, difficulty: 3)
  // =========================================================================
  {
    id: 'ts-gm-01',
    language: 'typescript',
    topic: 'Typ-Theorie',
    title: 'Variance Annotations (in, out, in out)',
    prompt: 'Was bedeuten Kovarianz (`out`), Kontravarianz (`in`) und Invarianz (`in out`) bei generischen Typparametern?',
    readAloud: '„`out T` gibt T nur heraus (kovariant); `in T` nimmt T nur entgegen (kontravariant); `in out T` macht beides (invariant).“',
    whyItMatters: 'Explizite Variance Annotations machen tief rekursive Generics schneller für den Compiler und fangen versehentliche Varianz-Brüche sofort an der Typdefinition ab.',
    syntax: 'type Producer<out T> = () => T;\ntype Consumer<in T> = (value: T) => void;\ntype Box<in out T> = { get: () => T; set: (v: T) => void };',
    answer: 'Bei `out T` (Kovarianz) gilt: `Producer<"ok">` ist zuweisbar zu `Producer<string>`. Bei `in T` (Kontravarianz) dreht sich die Richtung um: `Consumer<string | number>` ist zuweisbar zu `Consumer<string>`. Wird `T` gelesen und geschrieben, ist er invariant (`in out T`).',
    codeExample: `type Producer<out T> = () => T;
type Consumer<in T> = (val: T) => void;

const prodSub: Producer<'ok'> = () => 'ok';
const prodSup: Producer<string> = prodSub; // OK (kovariant)

const consSup: Consumer<string | number> = (v) => console.log(v);
const consSub: Consumer<string> = consSup; // OK (kontravariant)`,
    pitfalls: [
      'Variance Annotations ändern nicht magisch die Semantik unsicherer Typen – nutzt du ein `out T` doch als Parameter, meldet TS einen Fehler.',
      'Nutze `in`/`out` bei komplexen rekursiven Typen nur, wenn du sicher bist – falsche manuelle Varianz-Markierungen können Fehler werfen.',
    ],
    tags: ['variance', 'covariance', 'contravariance', 'ts-4.7'],
    difficulty: 3,
    level: 'grandmaster',
    relatedChallengeId: 'ts-ch-grandmaster',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-7.html#optional-variance-annotations-for-type-parameters',
    specVersion: 'TypeScript 4.7+',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-gm-02',
    language: 'typescript',
    topic: 'Typ-Theorie',
    title: 'Structural Typing, Excess Property Checking & Soundness-Lücken',
    prompt: 'Warum lehnt TS ein überzähliges Feld im Objekt-Literal ab, akzeptiert aber dasselbe Objekt über eine Zwischenvariable?',
    readAloud: '„TypeScript prüft Strukturen, nicht Klassennamen – außer bei frischen Objekt-Literalen, wo ein Tippfehler-Check greift.“',
    whyItMatters: 'Wer Structural Typing, Excess Property Checks und Method-Bivariance versteht, versteht genau, wo `Object.keys()` oder mutable Arrays Soundness-Lücken haben.',
    syntax: 'const tmp = { x: 1, extra: true }; const p: { x: number } = tmp; // erlaubt!\n// const p2: { x: number } = { x: 1, extra: true }; // Excess Property Error!',
    answer: 'Im strukturellen Typsystem darf ein Objekt mehr Properties als gefordert haben (Subtyping). Nur bei *direkten Objekt-Literalen* aktiviert TS das Excess Property Checking gegen Tippfehler. Weitere bekannte Soundness-Lücken: Arrays sind kovariant (`Dog[]` -> `Animal[]` erlaubt `.push(Cat)`), und Methoden-Syntax (`push(x: T)`) bleibt bivariant statt kontravariant (`strictFunctionTypes` greift nur für `fn: (x: T) => void`).',
    codeExample: `interface Animal { name: string; }
interface Dog extends Animal { bark(): void; }

// Arrow-Property = kontravariant unter strictFunctionTypes:
type Handler = { handle: (d: Dog) => void };
// Methoden-Syntax = historisch bivariant (Soundness-Lücke!):
type MethodHandler = { handle(d: Dog): void };`,
    pitfalls: [
      '`Object.keys(obj)` gibt bewusst `string[]` statt `(keyof T)[]` zurück, weil `obj` durch Structural Subtyping zur Laufzeit unbekannte Zusatz-Keys enthalten kann!',
      'Nutze `fn: (x: T) => void` in Interfaces statt `fn(x: T): void`, wenn du volle Kontravarianz via `strictFunctionTypes` erzwingen willst.',
    ],
    tags: ['structural-typing', 'soundness', 'strictFunctionTypes', 'excess-property'],
    difficulty: 3,
    level: 'grandmaster',
    relatedChallengeId: 'ts-ch-grandmaster',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/type-compatibility.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-gm-03',
    language: 'typescript',
    topic: 'Typ-Level-Programmierung',
    title: 'Variadic Tuple Types & Type-Level-Tupel-Arithmetik',
    prompt: 'Wie fügst du Tupel mit `...T` auf Typ-Ebene zusammen und zerlegst sie per `infer`?',
    readAloud: '„Spread `...A` gefolgt von Spread `...B` in eckigen Klammern baut einen exakten neuen Tupel-Typ.“',
    whyItMatters: 'Ermöglicht perfekt typisierte `concat`, `curry`, `pipe`/`compose` und Funktions-Wrapper, die beliebige Argumentlisten durchreichen.',
    syntax: 'type Concat<A extends readonly unknown[], B extends readonly unknown[]> = [...A, ...B];\ntype Tail<T extends readonly unknown[]> = T extends readonly [unknown, ...infer R] ? R : [];',
    answer: 'Mit Variadic Tuple Types (TS 4.0+) darfst du generische Tupel-Spreads (`[...A, ...B]`) direkt in Tupel-Typen schreiben – auch mitten im Tupel (`[string, ...T, number]`). Über Rekursion und Tupel-Längen (`Tuple["length"]`) lässt sich sogar Type-Level-Arithmetik bauen.',
    codeExample: `type Tail<T extends readonly unknown[]> =
  T extends readonly [unknown, ...infer Rest] ? Rest : [];

function concatTuples<
  const A extends readonly unknown[],
  const B extends readonly unknown[]
>(a: A, b: B): [...A, ...B] {
  return [...a, ...b];
}

const merged = concatTuples([1, 'a'], [true]); // Typ: [1, 'a', true]`,
    pitfalls: [
      'Die verbreitete Zähl-Technik mit Hilfs-Tupeln (`N["length"]`) stößt in TypeScript je nach Rekursionstiefe bei ~999 (mit Tail-Recursion-Elimination) an Compiler-Grenzen.',
      'Verwende `readonly unknown[]` als Constraint, damit sowohl mutierbare als auch `as const`-Tupel akzeptiert werden.',
    ],
    tags: ['variadic-tuples', 'tuple-arithmetic', 'infer', 'ts-4.0'],
    difficulty: 3,
    level: 'grandmaster',
    relatedChallengeId: 'ts-ch-grandmaster',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-0.html#variadic-tuple-types',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-gm-04',
    language: 'typescript',
    topic: 'Module & Build',
    title: 'moduleResolution: "bundler" vs. "NodeNext" & Package exports',
    prompt: 'Worin unterscheiden sich `moduleResolution: "bundler"` und `"NodeNext"` im Umgang mit Dateiendungen und `package.json` `exports`?',
    readAloud: '„Beide verstehen moderne `package.json`-`exports`, aber `NodeNext` verlangt `.js`-Endungen in relativen Imports, während `bundler` endungslose Imports erlaubt.“',
    whyItMatters: 'Die falsche `moduleResolution` führt zu mysteriösen „Cannot find module“-Fehlern bei modernen ESM-Libraries oder fehlenden Typen in Subpath-Exports.',
    syntax: '"module": "ESNext", "moduleResolution": "bundler" // Vite / Rollup / esbuild\n"module": "NodeNext", "moduleResolution": "NodeNext" // direktes Node.js ESM',
    answer: 'Beide Modi lösen moderne `package.json`-Felder wie `"exports"`, `"imports"` und `"types"`-Conditions auf. `"NodeNext"` bildet strikt die Regeln von Node.js ab (inkl. Pflicht zur `.js`-Endung bei relativen TS-Imports und Unterscheidung von ESM/CJS über `.mts`/`.cts` bzw. `"type": "module"`). `"bundler"` ist auf Vite/Webpack/esbuild zugeschnitten und erlaubt endungslose Imports.',
    codeExample: `// package.json eines modernen TS-Pakets:
// {
//   "type": "module",
//   "exports": {
//     ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" }
//   }
// }
// Unter "bundler": import { x } from './utils';
// Unter "NodeNext": import { x } from './utils.js';`,
    pitfalls: [
      'Unter `"node"` (veraltet / Node10) ignoriert TypeScript `package.json`-`"exports"` komplett!',
      'In `"exports"` muss die `"types"`-Condition **vor** `"import"`/`"default"` stehen, sonst greift Node/TS-Resolution manchmal den falschen Eintrag.',
    ],
    tags: ['moduleResolution', 'bundler', 'NodeNext', 'exports'],
    difficulty: 3,
    level: 'grandmaster',
    docUrl: 'https://www.typescriptlang.org/docs/handbook/modules/guides/choosing-compiler-options.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
  {
    id: 'ts-gm-05',
    language: 'typescript',
    topic: 'Compiler API',
    title: 'Compiler API: ts.transpileModule, AST & Diagnostics',
    prompt: 'Wie nutzt man die TypeScript Compiler API programmatisch für Transpilierung, AST-Analyse und Typprüfung?',
    readAloud: '„`ts.transpileModule` strippt Typen einer einzelnen Datei schnell heraus; für echte Typ-Diagnostics braucht man `ts.createProgram` mit `CompilerHost`.“',
    whyItMatters: 'Die Compiler API treibt Linter, Code-Generatoren, Codemods und In-Browser-Sandboxes (wie CodeForge selbst!) direkt an.',
    syntax: 'ts.transpileModule(code, { compilerOptions })\nts.getPreEmitDiagnostics(program)',
    answer: '`ts.transpileModule` übersetzt einen einzelnen TS-String blitzschnell in JS, prüft aber nur Syntax, keine Typen über Dateigrenzen hinweg. Für semantische Typfehler (`TS2322`, `TS2345`) erstellt man ein `ts.Program` samt `CompilerHost` und liest `ts.getPreEmitDiagnostics(program)` aus; den AST durchwandert man mit `ts.forEachChild`.',
    codeExample: `import * as ts from 'typescript';

// 1. Schnelles Single-File-Emit:
const out = ts.transpileModule('const x: number = 42;', {
  compilerOptions: { target: ts.ScriptTarget.ES2022 },
});

// 2. AST durchlaufen:
const sf = ts.createSourceFile('demo.ts', out.outputText, ts.ScriptTarget.ES2022, true);
ts.forEachChild(sf, (node) => {
  // ts.isVariableStatement(node) ...
});`,
    pitfalls: [
      '`ts.transpileModule` liefert keine Typfehler (z. B. falsche Zuweisung `number = "a"`) – dafür ist zwingend ein `ts.Program` + `TypeChecker` nötig.',
      'Ein In-Memory-`CompilerHost` für den Browser braucht eine eingebaute `lib.d.ts`, sonst fehlen Grundtypen wie `Array`, `Promise` oder `console` (TS2318/TS2584).',
    ],
    tags: ['compiler-api', 'ast', 'diagnostics', 'transpileModule'],
    difficulty: 3,
    level: 'grandmaster',
    docUrl: 'https://www.typescriptlang.org/docs/',
    specVersion: 'TypeScript 5.8',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: TS_CREATED,
    updated_at: TS_CREATED,
    is_deleted: false,
  },
];
