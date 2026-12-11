import type { Flashcard } from '../../types/domain';

const SEED_META = {
  language: 'javascript',
  verified: true,
  isCustom: false,
  user_id: 'system',
  created_at: '2026-12-09T12:00:00.000Z',
  updated_at: '2026-12-09T12:00:00.000Z',
  is_deleted: false,
} as const;

export const JAVASCRIPT_CARDS: readonly Flashcard[] = [
  // =========================================================================
  // ASPIRANT (10 Karten, difficulty: 1)
  // =========================================================================
  {
    ...SEED_META,
    id: 'js-asp-01',
    level: 'aspirant',
    difficulty: 1,
    topic: 'Variablen & Scope',
    title: 'let & const vs. var',
    prompt: 'Worin unterscheiden sich let, const und var bei Gültigkeitsbereich (Scope), Neuzuweisung und Hoisting?',
    readAloud:
      '„const maxRetries = 3;“ liest du als: „Lege die unveränderliche Bindung maxRetries fest und weise ihr den Wert 3 zu.“ „let count = 0;“ liest du als: „Lege die veränderbare Block-Variable count mit Startwert 0 an.“',
    whyItMatters:
      'Block-Scope mit const als Standard verhindert versehentliche Überschreibungen und schwer auffindbare Scope-Bugs durch var-Hoisting.',
    syntax: 'const name = wert;\nlet zaehler = 0;\nvar veraltet = true; // vermeiden',
    answer:
      'const und let sind block-scoped (gelten nur innerhalb von { ... }) und liegen vor ihrer Deklaration in der Temporal Dead Zone (ReferenceError statt undefined). const verbietet Neuzuweisung der Bindung, erlaubt aber Mutationen an Eigenschaften eines Objekts oder Arrays. var ist function-scoped, wird mit undefined gehoistet und erzeugt in Schleifen oft geteilte Bindungen.',
    codeExample: `const config = { retries: 3 };
config.retries = 5; // Erlaubt: Objektinhalt ändert sich, Bindung nicht

let attempts = 0;
if (attempts === 0) {
  let localOnly = 'nur im Block';
  var leaked = 'auch außerhalb der if-Klammer sichtbar';
}
// console.log(localOnly); // ReferenceError
console.log(leaked); // "auch außerhalb der if-Klammer sichtbar"`,
    pitfalls: [
      'const macht Objekte und Arrays nicht unveränderlich – nur die Variable selbst darf nicht neu zugewiesen werden.',
      'Zugriff auf let oder const vor der Deklarationszeile wirft in der Temporal Dead Zone einen ReferenceError, während var still undefined liefert.',
    ],
    tags: ['variablen', 'const', 'let', 'var', 'scope', 'hoisting'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const',
    specVersion: 'ES2015 (ES6)',
    relatedChallengeId: 'js-ch-aspirant',
  },
  {
    ...SEED_META,
    id: 'js-asp-02',
    level: 'aspirant',
    difficulty: 1,
    topic: 'Datentypen',
    title: 'Primitive Typen & typeof',
    prompt: 'Welche primitiven Datentypen kennt JavaScript und welche Eigenheiten hat der Operator typeof?',
    readAloud:
      '„typeof value === "string"“ liest du als: „Prüfe, ob der Typname von value exakt gleich der Zeichenkette string ist.“',
    whyItMatters:
      'Wer die 7 Primitiven und die historischen Sonderfälle von typeof kennt, vermeidet Typfehler bei Eingabeprüfungen und API-Daten.',
    syntax: 'typeof wert\n// "undefined" | "boolean" | "number" | "bigint" | "string" | "symbol" | "object" | "function"',
    answer:
      'JavaScript besitzt 7 primitive (unveränderliche) Typen: string, number, bigint, boolean, undefined, symbol und null. Der Operator typeof gibt immer einen String zurück. Historische Besonderheit: typeof null liefert "object" (Altlast seit JS 1.0) und typeof (() => {}) liefert "function", obwohl Funktionen technisch callable Objekte sind.',
    codeExample: `// Alle 7 Primitiven prüfen
console.log(typeof 'Hallo');     // "string"
console.log(typeof 42);          // "number"
console.log(typeof 9007199254740993n); // "bigint"
console.log(typeof true);        // "boolean"
console.log(typeof undefined);   // "undefined"
console.log(typeof Symbol('id')); // "symbol"
console.log(typeof null);        // "object" (Achtung: historischer Bug!)

// Null sicher prüfen:
const input = null;
const isNull = input === null; // true`,
    pitfalls: [
      'typeof null ergibt "object" – prüfe auf null immer direkt mit wert === null.',
      'typeof [] ergibt ebenfalls "object"; Arrays prüfst du zuverlässig mit Array.isArray(wert), und NaN erkennst du mit Number.isNaN(wert).',
    ],
    tags: ['primitive', 'typeof', 'null', 'undefined', 'bigint', 'datentypen'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof',
    specVersion: 'ES2020 (inkl. BigInt)',
  },
  {
    ...SEED_META,
    id: 'js-asp-03',
    level: 'aspirant',
    difficulty: 1,
    topic: 'Strings',
    title: 'Template Literals',
    prompt: 'Wie funktionieren Template Literals mit Backticks (`) für Interpolation und mehrzeilige Strings?',
    readAloud:
      '„`Hallo ${user}, Summe: ${price.toFixed(2)} €`“ liest du als: „Baue eine Zeichenkette mit Hallo, füge den Wert von user ein, dann Komma Summe Doppelpunkt, füge price mit zwei Nachkommastellen ein und hänge Euro an.“',
    whyItMatters:
      'Template Literals ersetzen unleserliche +-Verkettungen und machen dynamische Ausgaben, SQL/HTML-Fragmente und Formatierungen deutlich sicherer.',
    syntax: '`Text ${ausdruck} mehr Text`',
    answer:
      'Template Literals werden von Backticks (`) umschlossen. Innerhalb von ${...} kann jeder gültige JavaScript-Ausdruck (Variablen, Rechnungen, Funktionsaufrufe, Ternary) stehen, dessen Ergebnis automatisch in einen String umgewandelt wird. Zeilenumbrüche innerhalb der Backticks bleiben direkt im String erhalten.',
    codeExample: `const kunde = 'Mira';
const anzahl = 3;
const einzelpreis = 14.5;

const nachricht = \`Hallo \${kunde},
deine \${anzahl} Artikel kosten zusammen \${(anzahl * einzelpreis).toFixed(2)} EUR.\`;

console.log(nachricht);`,
    pitfalls: [
      'Normale Anführungszeichen ("..." oder \'...\') werten ${...} nicht aus, sondern geben den Text wörtlich aus.',
      'Mehrzeilige Template Literals übernehmen auch führende Einrückung (Leerzeichen) aus dem Quellcode in den String.',
    ],
    tags: ['template-literals', 'strings', 'interpolation', 'backticks'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals',
    specVersion: 'ES2015 (ES6)',
    relatedChallengeId: 'js-ch-aspirant',
  },
  {
    ...SEED_META,
    id: 'js-asp-04',
    level: 'aspirant',
    difficulty: 1,
    topic: 'Funktionen',
    title: 'Arrow Functions',
    prompt: 'Wie schreibt man Arrow Functions (Pfeilfunktionen), wann gilt implizites Return und was muss man bei Objekt-Literalen beachten?',
    readAloud:
      '„const double = (n) => n * 2;“ liest du als: „Definiere die Funktion double, die einen Parameter n entgegennimmt und direkt n mal 2 zurückgibt.“',
    whyItMatters:
      'Arrow Functions sind der Standard für Callbacks (map, filter, Event-Handler) und vermeiden unerwartete this-Bindungen.',
    syntax: 'const fn = (a, b) => a + b;\nconst makeObj = (id) => ({ id, active: true });',
    answer:
      'Arrow Functions sind kompakte Funktionsausdrücke mit =>. Besteht der Rumpf aus einem einzigen Ausdruck ohne geschweifte Klammern, wird dessen Wert implizit zurückgegeben. Sobald { ... } genutzt wird, ist ein explizites return nötig. Soll ein Objekt-Literal implizit zurückgegeben werden, muss es in runde Klammern ({ ... }) stehen.',
    codeExample: `// Implizites Return
const square = (n) => n * n;

// Block mit explizitem Return
const greet = (name) => {
  const clean = name.trim();
  return \`Hallo \${clean}!\`;
};

// Objekt-Literal im impliziten Return braucht runde Klammern!
const createUser = (name) => ({ name, role: 'member' });

console.log(square(4), greet(' Lena '), createUser('Tom'));`,
    pitfalls: [
      'Ohne runde Klammern deutet JS (x) => { id: x } als Funktionsblock mit Label "id" statt als Objekt und gibt undefined zurück.',
      'Arrow Functions besitzen kein eigenes this, kein arguments-Objekt und können nicht mit new als Konstruktor aufgerufen werden.',
    ],
    tags: ['arrow-function', 'funktionen', 'implicit-return'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Arrow_functions',
    specVersion: 'ES2015 (ES6)',
    relatedChallengeId: 'js-ch-aspirant',
  },
  {
    ...SEED_META,
    id: 'js-asp-05',
    level: 'aspirant',
    difficulty: 1,
    topic: 'Operatoren',
    title: 'Strikte Gleichheit === vs. ==',
    prompt: 'Warum solltest du fast immer === statt == verwenden und wie unterscheidet sich Object.is()?',
    readAloud:
      '„a === b“ liest du als: „Prüfe strikt, ob a sowohl denselben Typ als auch denselben Wert hat wie b.“',
    whyItMatters:
      'Implizite Typumwandlung (Type Coercion) bei == führt zu überraschenden Vergleichen wie "" == 0 (true) oder "0" == false (true).',
    syntax: 'wertA === wertB\nwertA !== wertB\nObject.is(wertA, wertB)',
    answer:
      '=== (Strict Equality) vergleicht Wert und Datentyp ohne automatische Typumwandlung. == (Loose Equality) wandelt ungleiche Typen nach komplexen Regeln um. Object.is() verhält sich wie ===, behandelt aber zwei Spezialfälle exakt: Object.is(NaN, NaN) ist true (bei === false) und Object.is(+0, -0) ist false (bei === true).',
    codeExample: `console.log(5 === '5');   // false (unterschiedliche Typen)
console.log(5 == '5');    // true (String wird zu Number gewandelt)
console.log('' == 0);     // true (häufige Fehlerquelle!)
console.log(null == undefined); // true (einzige sinnvolle Ausnahme)

console.log(NaN === NaN);        // false
console.log(Object.is(NaN, NaN)); // true`,
    pitfalls: [
      'Bei Objekten und Arrays vergleicht auch === nur die Speicher-Referenz, nicht den Inhalt ({} === {} ist false).',
      'Prüfe auf NaN niemals mit x === NaN (immer false), sondern mit Number.isNaN(x).',
    ],
    tags: ['operatoren', 'gleichheit', 'coercion', 'object-is'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Equality_comparisons_and_sameness',
    specVersion: 'ES5 / ES2015 (Object.is)',
    relatedChallengeId: 'js-ch-aspirant',
  },
  {
    ...SEED_META,
    id: 'js-asp-06',
    level: 'aspirant',
    difficulty: 1,
    topic: 'Kontrollfluss',
    title: 'Schleifen: for vs. for...of',
    prompt: 'Wann nutzt du eine klassische for-Schleife und wann for...of (vs. for...in)?',
    readAloud:
      '„for (const item of items)“ liest du als: „Durchlaufe nacheinander jedes Element item aus der Sammlung items.“',
    whyItMatters:
      'for...of macht Iterationen über Arrays, Strings, Maps und Sets lesbar und unterstützt break sowie continue – im Gegensatz zu forEach.',
    syntax: 'for (let i = 0; i < arr.length; i++) { ... }\nfor (const element of iterable) { ... }',
    answer:
      'Eine klassische for-Schleife eignet sich für Zähl-Logik oder gezielte Index-Sprünge. for...of iteriert direkt über die Werte jedes Iterables (Array, String, Set, Map) und erlaubt break, continue und await. for...in hingegen iteriert über aufzählbare String-Schlüssel eines Objekts (inklusive Prototyp-Kette) und ist für Arrays ungeeignet.',
    codeExample: `const preise = [12, 25, 8, 40];
let summe = 0;

for (const preis of preise) {
  if (preis < 10) continue; // Werte unter 10 überspringen
  summe += preis;
}

// Mit Index und Wert per .entries():
for (const [index, preis] of preise.entries()) {
  console.log(\`Position \${index}: \${preis} EUR\`);
}`,
    pitfalls: [
      'Verwechsle for...of (Werte eines Iterables) nicht mit for...in (Eigenschaftsnamen/Keys als Strings, auch geerbte).',
      'Array.prototype.forEach() lässt sich weder mit break vorzeitig abbrechen noch pausiert es bei await.',
    ],
    tags: ['schleifen', 'for', 'for-of', 'iteration', 'kontrollfluss'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for...of',
    specVersion: 'ES2015 (ES6)',
    relatedChallengeId: 'js-ch-aspirant',
  },
  {
    ...SEED_META,
    id: 'js-asp-07',
    level: 'aspirant',
    difficulty: 1,
    topic: 'Arrays',
    title: 'Array-Basics: push, pop & at',
    prompt: 'Wie fügst du Elemente am Array-Ende an, entfernst sie und liest mit .at() elegant vom Ende?',
    readAloud:
      '„items.at(-1)“ liest du als: „Gib mir das Element von items an Position minus eins, also das letzte Element.“',
    whyItMatters:
      'arr.at(-1) ersetzt fehleranfällige Index-Rechnungen wie arr[arr.length - 1] und funktioniert auch auf Strings und TypedArrays.',
    syntax: 'arr.push(wert)\narr.pop()\narr.at(index) // negative Indizes zählen rückwärts',
    answer:
      'push() hängt ein oder mehrere Elemente ans Ende des Arrays an und gibt die neue Länge zurück (mutiert das Array). pop() entfernt das letzte Element und gibt es zurück (oder undefined bei leerem Array). at(index) liest ein Element aus, ohne das Array zu verändern, und unterstützt negative Indizes wie -1 für das letzte Element.',
    codeExample: `const stack = ['Start', 'Mitte'];
stack.push('Ende');        // ['Start', 'Mitte', 'Ende']

console.log(stack.at(-1)); // 'Ende' (letztes Element)
console.log(stack.at(-2)); // 'Mitte' (vorletztes Element)

const entfernt = stack.pop(); // entfernt und liefert 'Ende'
console.log(entfernt, stack); // 'Ende', ['Start', 'Mitte']`,
    pitfalls: [
      'arr[-1] in eckigen Klammern sucht nach der Objekt-Eigenschaft "-1" und liefert undefined – für negative Indizes braucht es .at(-1).',
      'push() gibt die neue Array-Länge als Zahl zurück, nicht das Array selbst (nicht direkt verkettbar).',
    ],
    tags: ['arrays', 'push', 'pop', 'at', 'es2022'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/at',
    specVersion: 'ES2022',
  },
  {
    ...SEED_META,
    id: 'js-asp-08',
    level: 'aspirant',
    difficulty: 1,
    topic: 'Objekte',
    title: 'Objekt-Literale, Shorthand & Methoden',
    prompt: 'Wie definierst du Objekt-Literale mit Property Shorthand, berechneten Schlüsseln und Methoden-Kurzschreibweise?',
    readAloud:
      '„const user = { name, [key]: value };“ liest du als: „Erzeuge ein Objekt user mit der Eigenschaft name aus der gleichnamigen Variable und einer dynamischen Eigenschaft, deren Name in key steht.“',
    whyItMatters:
      'Moderne Objekt-Literale machen Konfigurationen, API-Payloads und Zustandsobjekte kurz und ausdrucksstark.',
    syntax: 'const obj = { prop, [dynamischerKey]: wert, methode() { ... } };',
    answer:
      'Heißen Variable und Eigenschaftsname gleich, genügt { name } statt { name: name } (Property Shorthand). Mit eckigen Klammern [expr]: wert werden Schlüsselnamen dynamisch zur Laufzeit berechnet (Computed Property Names). Methoden lassen sich direkt als methode() { ... } ohne das Schlüsselwort function notieren.',
    codeExample: `const rolle = 'editor';
const feldName = 'lastLogin';

const profil = {
  rolle, // Shorthand für rolle: rolle
  [feldName]: '2026-12-09', // berechneter Schlüssel
  describe() {
    return \`Rolle: \${this.rolle}\`;
  },
};

console.log(profil.lastLogin, profil.describe());`,
    pitfalls: [
      'Ohne eckige Klammern { feldName: 123 } heißt der Schlüssel wörtlich "feldName", nicht der Inhalt der Variable feldName.',
      'Der Zugriff auf Eigenschaften mit Bindestrich oder Leerzeichen erfordert Bracket-Notation: obj["mein-key"] statt Punkt-Notation.',
    ],
    tags: ['objekte', 'shorthand', 'computed-properties', 'methoden'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Object_initializer',
    specVersion: 'ES2015 (ES6)',
  },
  {
    ...SEED_META,
    id: 'js-asp-09',
    level: 'aspirant',
    difficulty: 1,
    topic: 'Kontrollfluss',
    title: 'Ternary-Operator & switch',
    prompt: 'Wann nutzt du den Bedingungsoperator (? :) und welche Regel gilt bei switch für break?',
    readAloud:
      '„const label = isOnline ? "Aktiv" : "Offline";“ liest du als: „Setze label auf: falls isOnline wahr ist, dann Aktiv, sonst Offline.“',
    whyItMatters:
      'Ternary-Ausdrücke liefern direkt einen Wert (ideal in Template Literals oder JSX), während switch mehrstufige Fallunterscheidungen strukturiert.',
    syntax: 'bedingung ? wennWahr : wennFalsch\n\nswitch (wert) {\n  case "A": return 1;\n  default: return 0;\n}',
    answer:
      'Der ternäre Operator (bedingung ? a : b) ist ein Ausdruck, der genau einen von zwei Werten zurückgibt und direkt in Zuweisungen oder const genutzt werden kann. switch vergleicht mit strikter Gleichheit (===). Ohne break oder return am Ende eines case läuft die Ausführung in den nächsten case weiter (Fallthrough).',
    codeExample: `function getDiscountRate(tier) {
  switch (tier) {
    case 'VIP20':
      return 0.2;
    case 'VIP10':
      return 0.1;
    default:
      return 0;
  }
}

const score = 82;
const status = score >= 50 ? 'Bestanden' : 'Wiederholen';
console.log(status, getDiscountRate('VIP10'));`,
    pitfalls: [
      'Ein vergessenes break im switch-Block führt zu unbeabsichtigtem Fallthrough in nachfolgende case-Zweige.',
      'Verschachtelte Ternary-Operatoren (a ? b : c ? d : e) sind schwer lesbar – nutze dafür lieber if/else oder eine Lookup-Map.',
    ],
    tags: ['ternary', 'switch', 'kontrollfluss', 'fallthrough'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Conditional_operator',
    specVersion: 'ES1 / ES5',
    relatedChallengeId: 'js-ch-aspirant',
  },
  {
    ...SEED_META,
    id: 'js-asp-10',
    level: 'aspirant',
    difficulty: 1,
    topic: 'Debugging',
    title: 'console-Debugging effektiv nutzen',
    prompt: 'Welche console-Methoden helfen über console.log hinaus bei strukturierter Fehlersuche?',
    readAloud:
      '„console.table(users);“ liest du als: „Gib das Array oder Objekt users übersichtlich formatiert als Tabelle in der Entwicklerkonsole aus.“',
    whyItMatters:
      'Gezielte Konsolen-Helfer sparen Minuten beim Sichten großer Datenstrukturen, Zeitmessungen und Warnungen.',
    syntax: 'console.log({ wert });\nconsole.table(liste);\nconsole.warn(msg);\nconsole.error(err);',
    answer:
      'Neben console.log() bieten console.warn() und console.error() sichtbare Hervorhebungen samt Stacktrace in den DevTools. console.table() stellt Arrays von Objekten als sortierbare Tabelle dar. Ein Trick beim Loggen: console.log({ count, user }) nutzt Object Shorthand, sodass Name und Wert gemeinsam sichtbar sind.',
    codeExample: `const bestellungen = [
  { id: 1, kunde: 'Ada', summe: 49.9 },
  { id: 2, kunde: 'Linus', summe: 19.0 },
];

console.table(bestellungen);
console.warn('Lagerbestand niedrig für Artikel #42');
console.time('berechnung');
const gesamt = bestellungen.reduce((acc, b) => acc + b.summe, 0);
console.timeEnd('berechnung');
console.log({ gesamt });`,
    pitfalls: [
      'console.log(obj) zeigt in Browser-DevTools oft eine Live-Referenz: Klappt man das Objekt später auf, sieht man eventuell schon mutierte Werte.',
      'Vergessene console.log-Aufrufe in engen Schleifen oder im Produktionscode können Performance und Log-Übersicht verschlechtern.',
    ],
    tags: ['debugging', 'console', 'devtools', 'table'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/console',
    specVersion: 'WHATWG Console Standard',
  },

  // =========================================================================
  // APPRENTICE (10 Karten, difficulty: 1)
  // =========================================================================
  {
    ...SEED_META,
    id: 'js-app-01',
    level: 'apprentice',
    difficulty: 1,
    topic: 'Array-Transformation',
    title: 'map, filter & reduce',
    prompt: 'Wofür stehen map(), filter() und reduce() bei Arrays und warum sind sie meist deklarativer als Schleifen?',
    readAloud:
      '„items.filter((x) => x.active).map((x) => x.name)“ liest du als: „Nimm items, filtere nur die Elemente x heraus, bei denen x.active wahr ist, und bilde jedes verbleibende Element x auf seinen Namen ab.“',
    whyItMatters:
      'Daten-Pipelines mit map, filter und reduce verändern das Ursprungsarray nicht und bilden das Rückgrat moderner Frontend- und State-Logik.',
    syntax: 'arr.filter(fn).map(fn)\narr.reduce((akk, item) => neuerAkk, startwert)',
    answer:
      'filter(fn) erzeugt ein neues Array mit allen Elementen, für die der Callback truthy zurückgibt. map(fn) transformiert jedes Element 1:1 in ein neues Array gleicher Länge. reduce(fn, initialValue) verdichtet alle Elemente Schritt für Schritt zu einem einzigen Wert (Zahl, Objekt, Map etc.).',
    codeExample: `const warenkorb = [
  { titel: 'Buch', preis: 20, anzahl: 2, aufLager: true },
  { titel: 'Stift', preis: 3, anzahl: 5, aufLager: false },
  { titel: 'Lampe', preis: 35, anzahl: 1, aufLager: true },
];

const gesamtVerfuegbar = warenkorb
  .filter((item) => item.aufLager)
  .map((item) => item.preis * item.anzahl)
  .reduce((summe, teilpreis) => summe + teilpreis, 0);

console.log(gesamtVerfuegbar); // 75`,
    pitfalls: [
      'Bei reduce() ohne Startwert wird das erste Element als Startwert genutzt – auf einem leeren Array wirft das einen TypeError!',
      'In map() führt ein fehlendes return (bei geschweiften Klammern) zu einem Array voller undefined.',
    ],
    tags: ['arrays', 'map', 'filter', 'reduce', 'functional'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce',
    specVersion: 'ES5',
    relatedChallengeId: 'js-ch-apprentice',
  },
  {
    ...SEED_META,
    id: 'js-app-02',
    level: 'apprentice',
    difficulty: 1,
    topic: 'Array-Suche & -Prüfung',
    title: 'find, some & every',
    prompt: 'Wie unterscheiden sich find(), some() und every() beim Suchen und Validieren in Arrays?',
    readAloud:
      '„users.some((u) => u.role === "admin")“ liest du als: „Prüfe, ob es in users mindestens ein Element u gibt, dessen Rolle gleich admin ist.“',
    whyItMatters:
      'Alle drei Methoden brechen sofort ab (Short-Circuiting), sobald das Ergebnis feststeht – das spart Rechenzeit gegenüber filter().',
    syntax: 'arr.find(fn)  // erstes passendes Element oder undefined\narr.some(fn)  // boolean: mindestens eins?\narr.every(fn) // boolean: alle?',
    answer:
      'find() gibt das erste Element zurück, für das das Prädikat truthy liefert (sonst undefined). some() prüft, ob mindestens ein Element die Bedingung erfüllt (boolean). every() prüft, ob alle Elemente die Bedingung erfüllen (boolean). Alle drei stoppen die Iteration sofort beim ersten entscheidenden Element.',
    codeExample: `const aufgaben = [
  { id: 1, erledigt: true },
  { id: 2, erledigt: false },
];

const offeneAufgabe = aufgaben.find((a) => !a.erledigt);
const gibtEsOffene = aufgaben.some((a) => !a.erledigt);
const allesFertig = aufgaben.every((a) => a.erledigt);

console.log(offeneAufgabe, gibtEsOffene, allesFertig);
// { id: 2, erledigt: false }, true, false`,
    pitfalls: [
      '[].every(() => false) ergibt true (leere Allquantifizierung / vacuous truth) – prüfe bei Bedarf zusätzlich arr.length > 0.',
      'find() liefert undefined zurück, wenn nichts gefunden wird; prüfe das Ergebnis vor dem Zugriff auf Eigenschaften.',
    ],
    tags: ['arrays', 'find', 'some', 'every', 'short-circuit'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/find',
    specVersion: 'ES5 / ES2015',
  },
  {
    ...SEED_META,
    id: 'js-app-03',
    level: 'apprentice',
    difficulty: 1,
    topic: 'Syntax & Zuweisung',
    title: 'Destructuring (Objekt & Array)',
    prompt: 'Wie entpackst du Werte aus Objekten und Arrays inkl. Umbenennung und Standardwerten?',
    readAloud:
      '„const { name: userName, role = "guest" } = user;“ liest du als: „Entpacke aus user die Eigenschaft name unter dem neuen Namen userName sowie role mit Standardwert guest.“',
    whyItMatters:
      'Destructuring macht Funktionssignaturen, API-Antworten und React-Props deutlich knapper und klarer.',
    syntax: 'const { prop: alias = fallback } = obj;\nconst [erstes, zweites = 0] = arr;',
    answer:
      'Beim Objekt-Destructuring werden Eigenschaften über ihren Schlüsselnamen extrahiert und können per doppeltem Punkt umbenannt sowie mit = mit einem Standardwert (nur bei undefined!) versehen werden. Beim Array-Destructuring zählt die Position (Index). Beide Varianten lassen sich auch direkt in Funktionsparametern nutzen.',
    codeExample: `const apiUser = { id: 7, name: 'Nora', address: { city: 'Berlin' } };
const { name: anzeigeName, role = 'user', address: { city } } = apiUser;

const koordinaten = [52.52, 13.405];
const [lat, lng, hoehe = 34] = koordinaten;

console.log(anzeigeName, role, city, lat, lng, hoehe);`,
    pitfalls: [
      'Destructuring auf null oder undefined (z. B. const { a } = null) wirft sofort einen TypeError.',
      'Standardwerte beim Destructuring greifen nur bei === undefined, nicht bei null (const { x = 5 } = { x: null } ergibt null).',
    ],
    tags: ['destructuring', 'objekte', 'arrays', 'syntax'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Destructuring',
    specVersion: 'ES2015 (ES6)',
    relatedChallengeId: 'js-ch-apprentice',
  },
  {
    ...SEED_META,
    id: 'js-app-04',
    level: 'apprentice',
    difficulty: 1,
    topic: 'Operatoren',
    title: 'Spread & Rest (...)',
    prompt: 'Was ist der Unterschied zwischen Spread-Syntax (...) und Rest-Parametern (...)?',
    readAloud:
      '„const merged = { ...defaults, ...overrides };“ liest du als: „Erstelle ein neues Objekt, breite zuerst alle Eigenschaften von defaults aus und überschreibe sie mit allen Eigenschaften von overrides.“',
    whyItMatters:
      'Spread ermöglicht unveränderliche Updates an Arrays und Objekten; Rest sammelt beliebig viele Funktionsargumente oder übrige Eigenschaften ein.',
    syntax: 'const kopie = [...arr, neu];\nconst { id, ...restProps } = obj;\nfunction sum(...nums) { ... }',
    answer:
      'Beide nutzen ..., wirken aber entgegengesetzt: Spread packt ein Iterable oder Objekt-Eigenschaften in einzelne Elemente/Einträge aus (z. B. beim Kopieren oder Kombinieren). Rest packt übrige Argumente oder Destructuring-Reste in ein neues Array bzw. Objekt zusammen. Rest muss immer am Ende stehen.',
    codeExample: `// Spread: flache Kopie & Zusammenführen
const basis = [1, 2];
const erweitert = [...basis, 3, 4];

const defaults = { theme: 'dark', lang: 'de' };
const settings = { ...defaults, lang: 'en' }; // lang überschrieben

// Rest: beliebige Argumente einsammeln
const summe = (...werte) => werte.reduce((a, b) => a + b, 0);
console.log(erweitert, settings, summe(10, 20, 30));`,
    pitfalls: [
      'Spread erstellt nur eine flache Kopie (Shallow Copy): Verschachtelte Objekte teilen sich weiterhin dieselbe Referenz.',
      'Ein Rest-Parameter oder Rest-Element im Destructuring darf nicht an erster Position stehen (SyntaxError).',
    ],
    tags: ['spread', 'rest', 'shallow-copy', 'operatoren'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax',
    specVersion: 'ES2015 / ES2018 (Object Spread)',
  },
  {
    ...SEED_META,
    id: 'js-app-05',
    level: 'apprentice',
    difficulty: 1,
    topic: 'Funktionen',
    title: 'Default-Parameter',
    prompt: 'Wann greifen Default-Parameter in Funktionen und in welcher Reihenfolge werden sie ausgewertet?',
    readAloud:
      '„function formatUrl(path, base = "https://api.example.de")“ liest du als: „Definiere formatUrl mit path und optionalem base, das bei fehlendem Argument oder undefined den Standardwert bekommt.“',
    whyItMatters:
      'Default-Parameter ersetzen fehleranfällige param = param || default-Hacks, die bei 0, "" oder false schiefgingen.',
    syntax: 'function greet(name = "Gast", prefix = "Hallo") { ... }',
    answer:
      'Ein Default-Parameter greift genau dann, wenn kein Argument übergeben wird oder das übergebene Argument === undefined ist (nicht bei null, 0, "" oder false!). Default-Ausdrücke werden erst beim jeweiligen Funktionsaufruf ausgewertet und dürfen auf weiter links stehende Parameter zugreifen.',
    codeExample: `function createBanner(text, domain = 'example.de', url = \`https://\${domain}\`) {
  return \`\${text} (\${url})\`;
}

console.log(createBanner('Start'));            // nutzt Defaults
console.log(createBanner('Start', undefined)); // greift ebenfalls auf Default
console.log(createBanner('Start', null));      // domain bleibt null!`,
    pitfalls: [
      'Übergibst du null, greift der Default-Parameter nicht – null wird als bewusster Wert übernommen.',
      'Verwende als Default-Wert einen frischen Ausdruck (z. B. items = []): Er wird bei jedem Aufruf neu erzeugt, kann aber bei Unachtsamkeit mit destructured Parametern verwirren, wenn kein = {} am Gesamtobjekt steht.',
    ],
    tags: ['funktionen', 'default-parameter', 'undefined'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Default_parameters',
    specVersion: 'ES2015 (ES6)',
    relatedChallengeId: 'js-ch-apprentice',
  },
  {
    ...SEED_META,
    id: 'js-app-06',
    level: 'apprentice',
    difficulty: 1,
    topic: 'Operatoren',
    title: 'Optional Chaining ?. & Nullish Coalescing ??',
    prompt: 'Wie arbeiten ?. und ?? zusammen, und warum ist ?? präziser als ||?',
    readAloud:
      '„const city = user?.address?.city ?? "Unbekannt";“ liest du als: „Lies sicher user, falls vorhanden address, falls vorhanden city; ist das Ergebnis null oder undefined, nimm stattdessen Unbekannt.“',
    whyItMatters:
      'Die Kombination ?. und ?? schützt vor TypeErrors bei optionalen API-Feldern, ohne gültige Werte wie 0 oder "" zu überschreiben.',
    syntax: 'obj?.prop\nobj?.[key]\nfn?.()\nwert ?? fallback',
    answer:
      'Optional Chaining (?.) bricht die Auswertung sofort mit undefined ab, wenn der Teil davor null oder undefined ist, statt einen TypeError zu werfen. Nullish Coalescing (??) gibt die rechte Seite nur dann zurück, wenn die linke Seite null oder undefined (nullish) ist – im Gegensatz zu ||, das bei allen falsy-Werten (0, "", false, NaN) greift.',
    codeExample: `const settings = { retries: 0, title: '' };

// || verschluckt 0 und ''!
console.log(settings.retries || 3); // 3 (Falsch, wenn 0 erlaubt ist!)
console.log(settings.retries ?? 3); // 0 (Korrekt!)

const profile = { name: 'Kai' };
const zip = profile.address?.zip ?? 'Keine PLZ';
console.log(zip); // "Keine PLZ"`,
    pitfalls: [
      '?? darf nicht ohne Klammern direkt mit && oder || kombiniert werden (SyntaxError).',
      '?. fängt nur null und undefined ab – auf einer Zahl oder einem Boolean ohne Methode wirft obj.fn?.() weiterhin TypeError, wenn fn kein nullish und keine Funktion ist.',
    ],
    tags: ['optional-chaining', 'nullish-coalescing', 'es2020', 'operatoren'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing',
    specVersion: 'ES2020',
    relatedChallengeId: 'js-ch-apprentice',
  },
  {
    ...SEED_META,
    id: 'js-app-07',
    level: 'apprentice',
    difficulty: 1,
    topic: 'Objekte',
    title: 'Object.keys, values & entries',
    prompt: 'Wie wandelst du ein Objekt mit Object.keys(), Object.values() und Object.entries() in iterierbare Arrays um?',
    readAloud:
      '„Object.entries(scores).map(([name, score]) => ...)“ liest du als: „Hole alle Schlüssel-Wert-Paare von scores als Array und transformiere jedes Paar aus name und score.“',
    whyItMatters:
      'Objekte besitzen kein .map() oder .filter() – über Object.entries() und Object.fromEntries() stehen alle Array-Methoden offen.',
    syntax: 'Object.keys(obj)\nObject.values(obj)\nObject.entries(obj)\nObject.fromEntries(entries)',
    answer:
      'Object.keys() liefert ein Array aller eigenen, aufzählbaren String-Schlüssel. Object.values() liefert die zugehörigen Werte. Object.entries() gibt ein Array aus [key, value]-Tupeln zurück, das sich ideal mit Destructuring durchlaufen und mit Object.fromEntries() wieder zurück in ein Objekt verwandeln lässt.',
    codeExample: `const preise = { apfel: 1.2, birne: 1.5, mango: 2.8 };

const teuer = Object.fromEntries(
  Object.entries(preise)
    .filter(([, preis]) => preis >= 1.5)
    .map(([obst, preis]) => [obst.toUpperCase(), preis * 1.1])
);

console.log(teuer); // { BIRNE: 1.65, MANGO: 3.08 }`,
    pitfalls: [
      'Nicht aufzählbare Eigenschaften (enumerable: false) sowie Symbol-Schlüssel werden von keys/values/entries ignoriert.',
      'Reine Integer-Schlüssel ("2", "1") werden laut JS-Spezifikation immer aufsteigend vor String-Schlüsseln sortiert ausgegeben.',
    ],
    tags: ['objekte', 'object-entries', 'object-fromEntries', 'iteration'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/entries',
    specVersion: 'ES2017 / ES2019 (fromEntries)',
  },
  {
    ...SEED_META,
    id: 'js-app-08',
    level: 'apprentice',
    difficulty: 1,
    topic: 'Datenformat',
    title: 'JSON.parse & JSON.stringify',
    prompt: 'Wie serialisierst und parst du JSON sicher, und welche JS-Typen gehen bei JSON verloren?',
    readAloud:
      '„const data = JSON.parse(rawText);“ liest du als: „Wandle den JSON-Text rawText in echte JavaScript-Werte um.“',
    whyItMatters:
      'Fast jede HTTP-API und localStorage-Persistenz nutzt JSON – fehlerhaftes JSON ohne try/catch bringt ganze Apps zum Absturz.',
    syntax: 'JSON.stringify(wert, replacer?, space?)\nJSON.parse(jsonText, reviver?)',
    answer:
      'JSON.stringify() wandelt JS-Daten in einen JSON-String um (mit space=2 hübsch eingerückt). JSON.parse() erzeugt aus einem gültigen JSON-String wieder JS-Werte und wirft bei ungültiger Syntax einen SyntaxError. JSON kennt nur Strings, Zahlen, Booleans, null, Arrays und Plain Objects – Funktionen, undefined, Symbol, Map, Set und Date-Instanzen gehen verloren bzw. werden zu Strings.',
    codeExample: `function safeParse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const payload = { user: 'Lea', created: new Date('2026-12-09T10:00:00Z'), skip: undefined };
const json = JSON.stringify(payload, null, 2);
console.log(json); // "skip" fehlt, "created" ist ein ISO-String
console.log(safeParse('kaputt')); // null`,
    pitfalls: [
      'JSON.parse() ohne try/catch wirft bei korrupten Eingaben einen ungefangenen SyntaxError.',
      'Zirkuläre Objekt-Referenzen oder BigInt-Werte lassen JSON.stringify() mit einem TypeError scheitern.',
    ],
    tags: ['json', 'serialisierung', 'parse', 'stringify'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse',
    specVersion: 'ES5',
    relatedChallengeId: 'js-ch-apprentice',
  },
  {
    ...SEED_META,
    id: 'js-app-09',
    level: 'apprentice',
    difficulty: 1,
    topic: 'Strings',
    title: 'String-Methoden: slice, split, trim & replaceAll',
    prompt: 'Wie bereinigst, zerlegst und ersetzt du Text mit trim(), split(), slice() und replaceAll()?',
    readAloud:
      '„input.trim().toLowerCase().replaceAll(" ", "-")“ liest du als: „Entferne Rand-Leerzeichen von input, wandle alles in Kleinbuchstaben um und ersetze alle Leerzeichen durch Bindestriche.“',
    whyItMatters:
      'Strings sind in JS unveränderlich; sichere Normalisierung von Benutzereingaben, CSV-Daten und Slugs gehört zum Alltag.',
    syntax: 'str.trim()\nstr.split(trenner)\nstr.slice(start, ende?)\nstr.replaceAll(such, ersatz)',
    answer:
      'Alle String-Methoden liefern einen neuen String (oder ein Array bei split). trim() entfernt Leerzeichen und Zeilenumbrüche am Anfang und Ende. split(trenner) teilt einen String in ein Array von Teilstrings. slice(start, ende) schneidet einen Bereich aus (auch mit negativen Indizes). replaceAll() ersetzt sämtliche Vorkommen eines Teilstrings – anders als replace(), das bei einem String nur den ersten Treffer ersetzt.',
    codeExample: `const eingabe = '  Hallo Welt Hallo  ';
const bereinigt = eingabe.trim();               // "Hallo Welt Hallo"
const woerter = bereinigt.split(' ');           // ["Hallo", "Welt", "Hallo"]
const slug = bereinigt.toLowerCase().replaceAll(' ', '-'); // "hallo-welt-hallo"
const ende = bereinigt.slice(-5);               // "Hallo"

console.log(woerter, slug, ende);`,
    pitfalls: [
      'str.replace(" ", "-") ersetzt bei String-Argument nur das allererste Leerzeichen – nutze replaceAll() für alle Treffer.',
      'replaceAll() mit einem RegExp verlangt zwingend das g-Flag (/.../g), sonst wirft es einen TypeError.',
    ],
    tags: ['strings', 'trim', 'split', 'slice', 'replaceAll'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replaceAll',
    specVersion: 'ES5 / ES2021 (replaceAll)',
    relatedChallengeId: 'js-ch-apprentice',
  },
  {
    ...SEED_META,
    id: 'js-app-10',
    level: 'apprentice',
    difficulty: 1,
    topic: 'Fehlerbehandlung',
    title: 'try / catch / finally & Error',
    prompt: 'Wie fängst du Laufzeitfehler mit try/catch/finally sauber ab und gibst mit new Error() aussagekräftigen Kontext mit?',
    readAloud:
      '„try { ... } catch (err) { ... } finally { ... }“ liest du als: „Versuche den ersten Block auszuführen; falls ein Fehler geworfen wird, fange ihn in err auf; führe finally anschließend in jedem Fall aus.“',
    whyItMatters:
      'Strukturierte Fehlerbehandlung trennt erwartbare Störungen (ungültige Eingabe, Netzwerkfehler) von echten Programmierfehlern.',
    syntax: 'try {\n  if (!ok) throw new Error("Grund", { cause: origErr });\n} catch (err) {\n  // Fehler behandeln\n} finally {\n  // Aufräumen\n}',
    answer:
      'Code im try-Block wird überwacht; ein dort geworfener Fehler springt sofort in den catch-Block. Der finally-Block läuft immer danach – egal ob try erfolgreich war, catch lief oder sogar ein return ausgeführt wurde. Wirf immer echte Error-Instanzen (oder Subklassen wie TypeError), idealerweise ab ES2022 mit { cause } zur Fehlerverkettung.',
    codeExample: `function parsePositiveInt(raw) {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new RangeError(\`Ungültige positive Ganzzahl: "\${raw}"\`);
  }
  return num;
}

try {
  parsePositiveInt('-3');
} catch (error) {
  console.error(error.name, error.message);
} finally {
  console.log('Validierung abgeschlossen.');
}`,
    pitfalls: [
      'try/catch fängt keine Fehler in asynchronen Callbacks wie setTimeout(() => { throw ... }) – dort braucht es await oder .catch().',
      'Wirf keine rohen Strings (throw "Fehler"), da dabei Stacktrace und error.message fehlen.',
    ],
    tags: ['error', 'try-catch', 'finally', 'fehlerbehandlung', 'cause'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/try...catch',
    specVersion: 'ES3 / ES2022 (Error.cause)',
    relatedChallengeId: 'js-ch-apprentice',
  },

  // =========================================================================
  // ADEPT (10 Karten, difficulty: 2)
  // =========================================================================
  {
    ...SEED_META,
    id: 'js-adp-01',
    level: 'adept',
    difficulty: 2,
    topic: 'Asynchronität',
    title: 'Promises (then, catch, finally)',
    prompt: 'Welche drei Zustände hat ein Promise und wie funktioniert die Verkettung mit then, catch und finally?',
    readAloud:
      '„loadData().then((data) => render(data)).catch((err) => showError(err))“ liest du als: „Starte loadData; sobald das Promise erfüllt ist, reiche data an render weiter; falls es fehlschlägt, fange err mit showError auf.“',
    whyItMatters:
      'Promises sind das Fundament jeder modernen Asynchronität in JS – auch async/await baut direkt auf ihnen auf.',
    syntax: 'new Promise((resolve, reject) => { ... })\n  .then(onFulfilled)\n  .catch(onRejected)\n  .finally(onSettled)',
    answer:
      'Ein Promise befindet sich in genau einem von drei Zuständen: pending (wartend), fulfilled (erfüllt mit Wert) oder rejected (abgelehnt mit Grund). Ein einmal entschiedenes (settled) Promise ändert seinen Zustand nie wieder. Jeder Aufruf von .then(), .catch() oder .finally() liefert selbst wieder ein neues Promise zurück, wodurch flache Ketten entstehen.',
    codeExample: `function delay(ms) {
  return new Promise((resolve) => setTimeout(() => resolve(\`\${ms}ms um\`), ms));
}

delay(100)
  .then((msg) => {
    console.log(msg);
    return 42;
  })
  .then((zahl) => console.log('Ergebnis:', zahl))
  .catch((err) => console.error('Fehler:', err))
  .finally(() => console.log('Fertig'));`,
    pitfalls: [
      'Ein vergessenes return innerhalb von .then() führt dazu, dass der nächste .then()-Schritt undefined erhält statt auf das innere Promise zu warten.',
      'Ein Promise ohne .catch() oder try/catch bei await löst eine unhandledrejection aus.',
    ],
    tags: ['promises', 'asynchronitaet', 'then', 'catch'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise',
    specVersion: 'ES2015 (ES6) / ES2018 (finally)',
    relatedChallengeId: 'js-ch-adept',
  },
  {
    ...SEED_META,
    id: 'js-adp-02',
    level: 'adept',
    difficulty: 2,
    topic: 'Asynchronität',
    title: 'async & await',
    prompt: 'Wie verändert async/await den Kontrollfluss und wie vermeidest du unnötiges serielles Warten?',
    readAloud:
      '„const user = await fetchUser(id);“ liest du als: „Pausiere diese async-Funktion lokal, bis das Promise von fetchUser(id) erfüllt ist, und speichere den Wert in user.“',
    whyItMatters:
      'async/await macht asynchronen Code lesbar wie synchronen Code, verführt aber leicht zu sequenziellem „Wasserfall“-Warten.',
    syntax: 'async function load() {\n  try {\n    const data = await promise;\n    return data;\n  } catch (err) {\n    // Fehlerbehandlung\n  }\n}',
    answer:
      'Eine async-Funktion gibt immer automatisch ein Promise zurück (auch wenn sie einen synchronen Wert zurückgibt). await pausiert ausschließlich die aktuelle async-Funktion, während der Hauptthread weiterläuft. Unabhängige Promises sollten erst gemeinsam gestartet (oder mit Promise.all kombiniert) werden, statt sie einzeln hintereinander zu awaiten.',
    codeExample: `async function loadDashboard(fetchUser, fetchStats) {
  // Parallel starten statt nacheinander warten:
  const userPromise = fetchUser();
  const statsPromise = fetchStats();

  const user = await userPromise;
  const stats = await statsPromise;
  return { user, stats };
}`,
    pitfalls: [
      'Zwei unabhängige await-Zeilen hintereinander verdoppeln oft die Wartezeit ohne Grund.',
      'return await x unterscheidet sich von return x innerhalb von try/catch: Nur mit return await wird eine Rejection im selben try/catch abgefangen.',
    ],
    tags: ['async', 'await', 'promises', 'asynchronitaet'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function',
    specVersion: 'ES2017',
    relatedChallengeId: 'js-ch-adept',
  },
  {
    ...SEED_META,
    id: 'js-adp-03',
    level: 'adept',
    difficulty: 2,
    topic: 'Asynchronität',
    title: 'Promise.all, allSettled, race & any',
    prompt: 'Wann wählst du Promise.all, Promise.allSettled, Promise.race oder Promise.any?',
    readAloud:
      '„await Promise.allSettled(tasks)“ liest du als: „Warte, bis alle Promises in tasks abgeschlossen sind – egal ob erfolgreich oder fehlgeschlagen – und gib jeden Status einzeln zurück.“',
    whyItMatters:
      'Die richtige Kombinator-Methode entscheidet darüber, ob ein einzelner Fehler eine gesamte Batch-Operation abbricht oder sauber isoliert wird.',
    syntax: 'Promise.all(iter)\nPromise.allSettled(iter)\nPromise.race(iter)\nPromise.any(iter)',
    answer:
      'Promise.all() erfüllt mit allen Werten, bricht aber sofort ab (fail-fast), sobald ein Promise scheitert. Promise.allSettled() wartet immer auf alle und liefert Objekte mit { status: "fulfilled", value } oder { status: "rejected", reason }. Promise.race() übernimmt das allererste abgeschlossene Ergebnis (auch Fehler). Promise.any() wartet auf die erste Erfüllung und lehnt erst mit AggregateError ab, wenn alle scheitern.',
    codeExample: `const ergebnisse = await Promise.allSettled([
  Promise.resolve('OK-1'),
  Promise.reject(new Error('Timeout')),
  Promise.resolve('OK-2'),
]);

const erfolge = ergebnisse
  .filter((r) => r.status === 'fulfilled')
  .map((r) => r.value);

console.log(erfolge); // ['OK-1', 'OK-2']`,
    pitfalls: [
      'Promise.all([]) löst sofort mit [] auf, Promise.any([]) lehnt sofort mit AggregateError ab, und Promise.race([]) bleibt für immer pending.',
      'Bei fail-fast in Promise.all laufen bereits gestartete fetch-Requests im Hintergrund weiter, sofern kein AbortSignal übergeben wurde.',
    ],
    tags: ['promises', 'promise-all', 'promise-allSettled', 'promise-any', 'promise-race'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled',
    specVersion: 'ES2015 / ES2020 / ES2021',
    relatedChallengeId: 'js-ch-adept',
  },
  {
    ...SEED_META,
    id: 'js-adp-04',
    level: 'adept',
    difficulty: 2,
    topic: 'Web-APIs & Netzwerk',
    title: 'fetch() & die response.ok-Falle',
    prompt: 'Warum lehnt fetch() bei HTTP 404 oder 500 nicht automatisch ab und wie prüfst du Antworten korrekt?',
    readAloud:
      '„if (!res.ok) throw new Error(`HTTP ${res.status}`);“ liest du als: „Falls die Antwort nicht im OK-Statusbereich 200 bis 299 liegt, wirf einen Fehler mit dem HTTP-Statuscode.“',
    whyItMatters:
      'Eine nicht geprüfte 404- oder 500-Antwort führt sonst zu HTML-Fehlerseiten, die bei res.json() mit kryptischen JSON-SyntaxErrors abstürzen.',
    syntax: 'const res = await fetch(url, options);\nif (!res.ok) throw new Error(`HTTP ${res.status}`);\nconst data = await res.json();',
    answer:
      'fetch() lehnt sein Promise nur bei echten Netzwerkfehlern (z. B. offline, DNS-Fehler, CORS-Blockade oder AbortError) ab. HTTP-Fehlerstatus wie 404 oder 500 gelten für fetch als erfolgreiche Server-Antwort! Deshalb muss vor dem Parsen des Body immer response.ok (Status 200–299) geprüft werden.',
    codeExample: `async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(\`Anfrage fehlgeschlagen: HTTP \${response.status}\`);
  }
  return response.json();
}`,
    pitfalls: [
      'Der Body eines Response-Streams darf nur einmal gelesen werden (nicht erst response.text() und danach noch response.json() aufrufen).',
      'Ohne Timeout oder AbortSignal kann ein hängender Server-Request sehr lange offen bleiben.',
    ],
    tags: ['fetch', 'http', 'web-api', 'response-ok'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch',
    specVersion: 'WHATWG Fetch Standard',
  },
  {
    ...SEED_META,
    id: 'js-adp-05',
    level: 'adept',
    difficulty: 2,
    topic: 'DOM-Selektion',
    title: 'querySelector & querySelectorAll',
    prompt: 'Wie wählst du DOM-Elemente mit CSS-Selektoren aus und worin unterscheiden sich NodeList und Array?',
    readAloud:
      '„const buttons = [...document.querySelectorAll(".card button")];“ liest du als: „Finde alle button-Elemente innerhalb von .card im Dokument und wandle die NodeList per Spread in ein echtes Array um.“',
    whyItMatters:
      'querySelector und querySelectorAll vereinheitlichen die DOM-Suche mit beliebigen CSS-Selektoren statt vieler Einzelmethoden.',
    syntax: 'const el = container.querySelector(selektor); // Element | null\nconst list = container.querySelectorAll(selektor); // statische NodeList',
    answer:
      'querySelector() liefert das erste passende Element (oder null). querySelectorAll() gibt eine statische NodeList aller Treffer zurück, die sich bei späteren DOM-Änderungen nicht selbst aktualisiert. NodeList hat zwar .forEach(), aber keine Array-Methoden wie .map() oder .filter() – dafür wandelt man sie mit [...nodeList] oder Array.from() um.',
    codeExample: `const form = document.querySelector('#signup-form');
const inputs = form ? [...form.querySelectorAll('input[required]')] : [];

const fehlende = inputs
  .filter((input) => input.value.trim() === '')
  .map((input) => input.name);`,
    pitfalls: [
      'querySelector() gibt null zurück, wenn kein Element passt – direkter Property-Zugriff ohne Prüfung wirft TypeError.',
      'Benutzer-Eingaben in dynamischen Selektoren ohne CSS.escape(id) können zu SyntaxError bei ungültigen IDs führen.',
    ],
    tags: ['dom', 'querySelector', 'querySelectorAll', 'nodelist'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelectorAll',
    specVersion: 'WHATWG DOM Standard',
  },
  {
    ...SEED_META,
    id: 'js-adp-06',
    level: 'adept',
    difficulty: 2,
    topic: 'DOM-Events',
    title: 'addEventListener & Event Delegation',
    prompt: 'Wie funktioniert Event Delegation über Event Bubbling und warum nutzt man event.target.closest()?',
    readAloud:
      '„list.addEventListener("click", (e) => { const btn = e.target.closest("button[data-id]"); });“ liest du als: „Hänge genau einen Klick-Listener an list; prüfe bei jedem Klick, ob das geklickte Ziel oder ein Vorfahre ein Button mit data-id ist.“',
    whyItMatters:
      'Ein einzelner Listener am Container spart Speicher, vermeidet Listener-Leaks und funktioniert automatisch für nachträglich eingefügte Elemente.',
    syntax: 'parent.addEventListener("click", (event) => {\n  const match = event.target.closest(selektor);\n  if (!match || !parent.contains(match)) return;\n});',
    answer:
      'Events wie click steigen im DOM von innen nach außen auf (Bubbling). Bei Event Delegation registriert man einen einzigen Listener auf einem gemeinsamen Eltern-Element statt auf hunderten Kindern. Mit event.target.closest(selektor) findet man zuverlässig das gewünschte Zielelement, auch wenn der Klick auf ein inneres Icon oder <span> traf.',
    codeExample: `document.querySelector('#todo-list')?.addEventListener('click', (event) => {
  const deleteBtn = event.target.closest('button[data-action="delete"]');
  if (!deleteBtn) return;

  const itemId = deleteBtn.dataset.id;
  console.log('Lösche Eintrag:', itemId);
});`,
    pitfalls: [
      'event.target kann ein inneres Kind-Element (z. B. SVG-Pfad im Button) sein – ohne .closest() schlägt ein direkter Tag-Vergleich fehl.',
      'Events wie focus, blur oder mouseenter bubbeln nicht (dafür gibt es focusin/focusout oder Capture-Phase { capture: true }).',
    ],
    tags: ['dom', 'events', 'event-delegation', 'bubbling', 'closest'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling',
    specVersion: 'WHATWG DOM Standard',
  },
  {
    ...SEED_META,
    id: 'js-adp-07',
    level: 'adept',
    difficulty: 2,
    topic: 'Collections',
    title: 'Map & Set',
    prompt: 'Welche Vorteile haben Map und Set gegenüber normalen Objekten und Arrays?',
    readAloud:
      '„const unique = new Set(items);“ liest du als: „Erzeuge eine Menge unique aus items, die jeden Wert genau einmal enthält.“',
    whyItMatters:
      'Map vermeidet Schlüssel-Kollisionen mit Object.prototype (wie "toString") und erlaubt beliebige Keys; Set prüft Mitgliedschaft in O(1) statt O(n).',
    syntax: 'const map = new Map([[key, val]]);\nmap.get(key); map.set(key, val); map.has(key);\nconst set = new Set(iterable); set.has(val);',
    answer:
      'Map speichert Schlüssel-Wert-Paare in Einfügereihenfolge, akzeptiert beliebige Datentypen als Schlüssel (Objekte, Zahlen, Funktionen) und bietet direkt .size. Set speichert jeden Wert höchstens einmal (nach SameValueZero, ähnlich ===, aber NaN === NaN) und prüft .has(wert) im Durchschnitt in konstanter Zeit O(1).',
    codeExample: `// Duplikate aus Array entfernen
const tags = ['js', 'web', 'js', 'es2024'];
const eindeutig = [...new Set(tags)]; // ['js', 'web', 'es2024']

// Map mit Zahlen- oder Objekt-Schlüsseln
const scoreById = new Map();
scoreById.set(101, 95);
scoreById.set(102, 88);
console.log(scoreById.size, scoreById.get(101)); // 2, 95`,
    pitfalls: [
      'map[key] = val schreibt eine gewöhnliche Objekt-Property auf die Map-Instanz, nicht in die Map-Einträge! Immer .set() und .get() nutzen.',
      'JSON.stringify(new Map(...)) ergibt "{}" – vor Serialisierung erst in [...map.entries()] oder Object.fromEntries(map) umwandeln.',
    ],
    tags: ['map', 'set', 'collections', 'deduplizierung'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map',
    specVersion: 'ES2015 (ES6)',
    relatedChallengeId: 'js-ch-adept',
  },
  {
    ...SEED_META,
    id: 'js-adp-08',
    level: 'adept',
    difficulty: 2,
    topic: 'Modularität',
    title: 'ES-Module: import / export & dynamic import()',
    prompt: 'Wie unterscheiden sich Named Exports, Default Exports und dynamisches import()?',
    readAloud:
      '„const { formatPrice } = await import("./pricing.js");“ liest du als: „Lade das Modul pricing.js erst jetzt bei Bedarf asynchron nach und entpacke den benannten Export formatPrice.“',
    whyItMatters:
      'Statische ES-Module ermöglichen Tree-Shaking durch Bundler, während dynamic import() Code-Splitting für selten genutzte Features erlaubt.',
    syntax: 'export const x = 1;\nexport default function main() {}\nimport main, { x } from "./mod.js";\nconst mod = await import("./lazy.js");',
    answer:
      'Ein Modul kann beliebig viele Named Exports (export const/function) haben, die exakt unter ihrem Namen importiert werden ({ x }), sowie höchstens einen Default Export (export default), der beim Import frei benannt wird. Statische imports stehen oben im Modul; import(pfad) lädt ein Modul dagegen on-demand als Promise.',
    codeExample: `// math.js
export const PI = 3.14159;
export function add(a, b) {
  return a + b;
}

// app.js (dynamisches Laden bei Bedarf)
async function runHeavyFeature() {
  const { add } = await import('./math.js');
  return add(2, 3);
}`,
    pitfalls: [
      'ES-Module laufen automatisch im Strict Mode ("use strict") und haben einen eigenen Modul-Scope (kein globales Verschmutzen).',
      'Bei ESM in Node.js oder Browsern ohne Bundler müssen relative Pfade meist die vollständige Dateiendung (.js) enthalten.',
    ],
    tags: ['esm', 'modules', 'import', 'export', 'code-splitting'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules',
    specVersion: 'ES2015 / ES2020 (dynamic import)',
  },
  {
    ...SEED_META,
    id: 'js-adp-09',
    level: 'adept',
    difficulty: 2,
    topic: 'Arrays',
    title: 'ES2023 Immutable Array Methods',
    prompt: 'Wie ersetzen toSorted(), toReversed(), toSpliced() und with() mutierende Array-Operationen?',
    readAloud:
      '„const sorted = scores.toSorted((a, b) => b - a);“ liest du als: „Erzeuge eine absteigend sortierte Kopie von scores, ohne scores selbst zu verändern.“',
    whyItMatters:
      'sort(), reverse() und splice() verändern das Ursprungsarray in-place und verursachen oft subtile State-Bugs in React/Redux.',
    syntax: 'arr.toSorted(compareFn?)\narr.toReversed()\narr.toSpliced(start, deleteCount, ...items)\narr.with(index, value)',
    answer:
      'Seit ES2023 bieten toSorted(), toReversed(), toSpliced() und with(index, value) nicht-mutierende Gegenstücke zu sort(), reverse(), splice() und arr[index] = value. Jede dieser Methoden lässt das Original-Array unverändert und gibt ein brandneues Array zurück. with() unterstützt zudem negative Indizes.',
    codeExample: `const zahlen = [30, 10, 20];
const sortiert = zahlen.toSorted((a, b) => a - b); // [10, 20, 30]
const umgekehrt = zahlen.toReversed();             // [20, 10, 30]
const ersetzt = zahlen.with(-1, 99);               // [30, 10, 99]
const eingefuegt = zahlen.toSpliced(1, 0, 15);     // [30, 15, 10, 20]

console.log(zahlen); // weiterhin [30, 10, 20]`,
    pitfalls: [
      'toSorted() ohne Vergleichsfunktion sortiert genau wie sort() lexikografisch als Strings ([10, 2].toSorted() ergibt [10, 2], nicht [2, 10]).',
      'Alle vier Methoden erzeugen wie Spread nur eine flache Kopie – enthaltene Objekte bleiben referenziert.',
    ],
    tags: ['arrays', 'immutability', 'es2023', 'toSorted', 'toReversed', 'with'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted',
    specVersion: 'ES2023',
    relatedChallengeId: 'js-ch-adept',
  },
  {
    ...SEED_META,
    id: 'js-adp-10',
    level: 'adept',
    difficulty: 2,
    topic: 'Internationalisierung',
    title: 'Intl.DateTimeFormat',
    prompt: 'Wie formatierst du Datums- und Zeitangaben sprach- und zeitzonengerecht mit Intl.DateTimeFormat?',
    readAloud:
      '„new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" }).format(date)“ liest du als: „Erzeuge einen deutschen Datumsformatierer im mittleren Stil und formatiere damit das Datum.“',
    whyItMatters:
      'Handgebaute Datumsstrings scheitern an Lokalformaten, Sommerzeit und Monatsnamen – die eingebaute Intl-API löst dies ohne externe Pakete.',
    syntax: 'const fmt = new Intl.DateTimeFormat(locale, options);\nfmt.format(date);',
    answer:
      'Intl.DateTimeFormat formatiert Date-Objekte (oder Zeitstempel) gemäß BCP-47-Sprachtags wie "de-DE" oder "en-US". Mit dateStyle/timeStyle ("short", "medium", "long", "full") oder Einzelfeldern (year, month, day) sowie timeZone steuerst du die Ausgabe präzise. Eine wiederverwendete Formatter-Instanz ist deutlich schneller als wiederholte toLocaleDateString()-Aufrufe.',
    codeExample: `const termin = new Date('2026-12-09T14:30:00Z');

const deFormatter = new Intl.DateTimeFormat('de-DE', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Berlin',
});

console.log(deFormatter.format(termin)); // z. B. "9. Dezember 2026 um 15:30"`,
    pitfalls: [
      'dateStyle/timeStyle dürfen in denselben Options nicht mit Einzelfeldern wie year oder month gemischt werden (RangeError).',
      'Immer wieder neu new Intl.DateTimeFormat(...) in einer großen Schleife anzulegen ist langsam – einmal anlegen und .format() wiederverwenden.',
    ],
    tags: ['intl', 'datum', 'i18n', 'formatierung'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat',
    specVersion: 'ECMA-402',
  },

  // =========================================================================
  // SPECIALIST (8 Karten, difficulty: 2)
  // =========================================================================
  {
    ...SEED_META,
    id: 'js-spc-01',
    level: 'specialist',
    difficulty: 2,
    topic: 'Scope & Funktionen',
    title: 'Closures & Lexical Scope',
    prompt: 'Was ist eine Closure, wie entsteht sie durch Lexical Scope und wofür setzt man sie gezielt ein?',
    readAloud:
      '„function makeCounter(start = 0) { return () => ++start; }“ liest du als: „Erzeuge eine Fabrikfunktion makeCounter, deren innere Pfeilfunktion sich die Variable start aus dem umgebenden Scope merkt und bei jedem Aufruf erhöht.“',
    whyItMatters:
      'Closures ermöglichen gekapselte Zustände, Funktionsfabriken (Currying), Debounce/Throttle und React-Hooks.',
    syntax: 'function outer(state) {\n  return function inner() { return state; };\n}',
    answer:
      'Eine Closure ist die Kombination aus einer Funktion und ihrer lexikalischen Umgebung (Lexical Environment), in der sie definiert wurde. Auch nachdem die äußere Funktion beendet ist, behält die innere Funktion Zugriff auf die Variablen des äußeren Scopes. So entstehen private Zustände ohne globale Variablen.',
    codeExample: `function createRateLimiter(maxCalls) {
  let count = 0; // privat durch Closure geschützt
  return () => {
    if (count >= maxCalls) return false;
    count += 1;
    return true;
  };
}

const allowRequest = createRateLimiter(2);
console.log(allowRequest(), allowRequest(), allowRequest()); // true, true, false`,
    pitfalls: [
      'Closures halten referenzierte Variablen im Speicher – große Objekte im äußeren Scope, die nicht mehr gebraucht werden, können Speicherlecks verursachen.',
      'In alten for (var i = 0; ...)-Schleifen teilen sich alle Callbacks dasselbe i; mit let entsteht pro Iteration eine frische Bindung.',
    ],
    tags: ['closures', 'lexical-scope', 'funktionen', 'kapselung'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures',
    specVersion: 'ES3 / ES2015',
    relatedChallengeId: 'js-ch-specialist',
  },
  {
    ...SEED_META,
    id: 'js-spc-02',
    level: 'specialist',
    difficulty: 2,
    topic: 'Kontext & Funktionen',
    title: 'this-Bindung: call, apply & bind',
    prompt: 'Wie wird der Wert von this bestimmt und wie steuerst du ihn explizit mit call(), apply() und bind()?',
    readAloud:
      '„const boundSave = service.save.bind(service);“ liest du als: „Erzeuge eine neue Funktion boundSave, bei der this dauerhaft an service gebunden ist.“',
    whyItMatters:
      'Verliert eine Methode durch Übergabe als Callback (z. B. setTimeout(obj.method, 100)) ihr Objekt vor dem Punkt, wird this zu undefined.',
    syntax: 'fn.call(thisArg, arg1, arg2)\nfn.apply(thisArg, [arg1, arg2])\nconst boundFn = fn.bind(thisArg, presetArg1)',
    answer:
      'Bei normalen Funktionen hängt this vom Aufrufort (Call-Site) ab: Vor dem Punkt steht der Empfänger (obj.fn()), frei aufgerufen ist this im Strict Mode undefined. Arrow Functions übernehmen this lexikalisch aus dem umgebenden Scope. call() und apply() rufen sofort mit explizitem this auf (Argumente einzeln vs. als Array); bind() gibt eine neue Funktion mit dauerhaft fixiertem this zurück.',
    codeExample: `const user = {
  name: 'Elena',
  greet(prefix, suffix) {
    return \`\${prefix} \${this.name}\${suffix}\`;
  },
};

console.log(user.greet.call({ name: 'Max' }, 'Hi', '!'));     // "Hi Max!"
console.log(user.greet.apply({ name: 'Max' }, ['Hallo', '.'])); // "Hallo Max."
const sayHiToUser = user.greet.bind(user, 'Servus');
console.log(sayHiToUser('!')); // "Servus Elena!"`,
    pitfalls: [
      'Bei Arrow Functions haben call(), apply() und bind() keinerlei Wirkung auf this – ihr lexikalisches this ist unveränderlich.',
      'Eine mit bind() gebundene Funktion lässt sich durch ein zweites .bind() nicht noch einmal umbinden.',
    ],
    tags: ['this', 'call', 'apply', 'bind', 'kontext'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/bind',
    specVersion: 'ES5',
  },
  {
    ...SEED_META,
    id: 'js-spc-03',
    level: 'specialist',
    difficulty: 2,
    topic: 'OOP & Klassen',
    title: 'Prototypen, class & #private Fields',
    prompt: 'Wie nutzt JavaScript unter class Prototypen und wie kapseln echte #private Fields den Zustand?',
    readAloud:
      '„class Vault { #secret = ""; getSecret() { return this.#secret; } }“ liest du als: „Definiere die Klasse Vault mit einem hart privaten Feld #secret, das nur innerhalb von Vault über getSecret lesbar ist.“',
    whyItMatters:
      'Unterclassing mit class und echte #private-Felder verhindern ungewollte Zugriffe von außen, anders als bloße _konvention-Properties.',
    syntax: 'class Konto {\n  #saldo = 0;\n  einzahlen(betrag) { this.#saldo += betrag; }\n  get saldo() { return this.#saldo; }\n}',
    answer:
      'Jede JS-Klasse ist syntaktischer Zucker über der Prototyp-Vererbung: Methoden liegen auf Konto.prototype und werden von Instanzen geerbt. Private Klassenfelder (#feld) und private Methoden (#helper()) sind seit ES2022 sprachlich erzwungen: Jeder Zugriff außerhalb des Klassenkörpers führt sofort zu einem SyntaxError und ist auch per Reflect oder Object.keys unsichtbar.',
    codeExample: `class TagCounter {
  #counts = new Map();

  add(tag) {
    const clean = tag.trim().toLowerCase();
    this.#counts.set(clean, (this.#counts.get(clean) ?? 0) + 1);
  }

  get(tag) {
    return this.#counts.get(tag.toLowerCase()) ?? 0;
  }
}

const counter = new TagCounter();
counter.add('JS');
console.log(counter.get('js')); // 1`,
    pitfalls: [
      'In einer Subklasse (extends) muss super() zwingend aufgerufen werden, bevor this verwendet werden darf.',
      'Der Zugriff auf ein nicht in der Klasse deklariertes #private-Feld oder per obj["#feld"] funktioniert nicht (SyntaxError bzw. undefined).',
    ],
    tags: ['class', 'prototypen', 'private-fields', 'es2022', 'oop'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Private_properties',
    specVersion: 'ES2015 / ES2022 (#private)',
    relatedChallengeId: 'js-ch-specialist',
  },
  {
    ...SEED_META,
    id: 'js-spc-04',
    level: 'specialist',
    difficulty: 2,
    topic: 'Asynchronität & Abbruch',
    title: 'AbortController, AbortSignal.timeout & any',
    prompt: 'Wie brichst du fetch-Anfragen, Event-Listener und Timings sauber mit AbortController, AbortSignal.timeout() und AbortSignal.any() ab?',
    readAloud:
      '„const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(3000)]);“ liest du als: „Erstelle ein kombiniertes Abbruchsignal, das auslöst, sobald entweder der manuelle controller abbricht oder 3000 Millisekunden vergangen sind.“',
    whyItMatters:
      'Ohne sauberen Abbruch überschreiben veraltete Suchanfragen (Race Conditions) neuere UI-Ergebnisse oder fressen Bandbreite.',
    syntax: 'const ctrl = new AbortController();\nfetch(url, { signal: AbortSignal.any([ctrl.signal, AbortSignal.timeout(5000)]) });\nctrl.abort(new Error("Abgebrochen"));',
    answer:
      'Ein AbortController erzeugt ein AbortSignal (.signal), das an fetch(), addEventListener() oder Streams übergeben wird. ctrl.abort(reason) setzt signal.aborted auf true und feuert das abort-Event. AbortSignal.timeout(ms) bricht automatisch nach Ablauf der Zeit mit einem TimeoutError ab; AbortSignal.any([...]) kombiniert mehrere Signale.',
    codeExample: `const userCancel = new AbortController();
const combined = AbortSignal.any([
  userCancel.signal,
  AbortSignal.timeout(2500),
]);

// Auch bei addEventListener praktisch zum Entfernen vieler Listener auf einmal:
window.addEventListener('resize', () => console.log('resize'), {
  signal: userCancel.signal,
});`,
    pitfalls: [
      'Ein einmal ausgelöster AbortController lässt sich nicht zurücksetzen – für den nächsten Request brauchst du eine neue Instanz.',
      'Wenn du controller.abort() mit einem eigenen Grund aufrufst, wirft fetch() genau diesen Grund; ohne Argument wird ein DOMException ("AbortError") geworfen.',
    ],
    tags: ['abortcontroller', 'abortsignal', 'timeout', 'fetch', 'race-condition'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal',
    specVersion: 'WHATWG DOM Living Standard',
  },
  {
    ...SEED_META,
    id: 'js-spc-05',
    level: 'specialist',
    difficulty: 2,
    topic: 'Daten-Gruppierung',
    title: 'Object.groupBy & Map.groupBy (ES2024)',
    prompt: 'Wie gruppierst du Iterables mit Object.groupBy() und Map.groupBy() nativ ohne Reduce-Boilerplate?',
    readAloud:
      '„Object.groupBy(events, (e) => e.type)“ liest du als: „Gruppiere alle Einträge aus events in ein Objekt, indem jedes Element über seinen Typ e.type einem Array zugeordnet wird.“',
    whyItMatters:
      'Die nativen ES2024-Methoden ersetzen fehleranfällige reduce-Gruppierungen und machen Daten-Aggregationen mit einem einzigen Aufruf lesbar.',
    syntax: 'Object.groupBy(iterable, (item, index) => stringKey)\nMap.groupBy(iterable, (item, index) => anyKey)',
    answer:
      'Object.groupBy(items, callback) gruppiert beliebige Iterables anhand des vom Callback zurückgegebenen String- oder Symbol-Schlüssels in ein Objekt mit null-Prototyp. Map.groupBy(items, callback) gibt eine Map zurück und erlaubt daher beliebige Datentypen (z. B. Objekte oder Booleans) als Gruppenschlüssel.',
    codeExample: `const logs = [
  { level: 'info', msg: 'Start' },
  { level: 'error', msg: 'Timeout' },
  { level: 'info', msg: 'Bereit' },
];

const byLevel = Object.groupBy(logs, (entry) => entry.level);
console.log(byLevel.info?.length); // 2

const urgentFlag = Map.groupBy(logs, (e) => e.level === 'error');
console.log(urgentFlag.get(true)); // [{ level: 'error', msg: 'Timeout' }]`,
    pitfalls: [
      'Object.groupBy liefert ein Objekt mit null-Prototyp (Object.create(null)): Methoden wie .hasOwnProperty() existieren darauf nicht direkt (nutze Object.hasOwn()).',
      'Callback-Rückgabewerte bei Object.groupBy werden per ToPropertyKey in Strings umgewandelt – für Objekt-Keys zwingend Map.groupBy verwenden.',
    ],
    tags: ['es2024', 'groupBy', 'object-groupBy', 'map-groupBy', 'aggregation'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/groupBy',
    specVersion: 'ES2024',
    relatedChallengeId: 'js-ch-specialist',
  },
  {
    ...SEED_META,
    id: 'js-spc-06',
    level: 'specialist',
    difficulty: 2,
    topic: 'Collections (ES2024)',
    title: 'Neue Set-Methoden: union, intersection, difference & symmetricDifference',
    prompt: 'Welche mathematischen Mengenoperationen bietet Set seit ES2024 nativ?',
    readAloud:
      '„a.intersection(b)“ liest du als: „Gib ein neues Set zurück, das nur die Elemente enthält, die sowohl in a als auch in b vorkommen.“',
    whyItMatters:
      'Berechtigungen, Tag-Vergleiche und Diffs zwischen Zuständen lassen sich deklarativ und ohne manuelle Schleifen berechnen.',
    syntax: 'setA.union(setB)\nsetA.intersection(setB)\nsetA.difference(setB)\nsetA.symmetricDifference(setB)',
    answer:
      'Seit ES2024 besitzt Set.prototype sieben Mengenmethoden, die alle ein neues Set zurückgeben (ohne setA oder setB zu verändern): union() (Vereinigung), intersection() (Schnittmenge), difference() (in A, nicht in B), symmetricDifference() (entweder in A oder B, aber nicht in beiden) sowie isSubsetOf(), isSupersetOf() und isDisjointFrom().',
    codeExample: `const userRoles = new Set(['read', 'write', 'comment']);
const required = new Set(['write', 'admin']);

console.log([...userRoles.intersection(required)]);        // ['write']
console.log([...required.difference(userRoles)]);          // ['admin'] (fehlend!)
console.log([...userRoles.union(required)]);               // ['read', 'write', 'comment', 'admin']
console.log([...userRoles.symmetricDifference(required)]); // ['read', 'comment', 'admin']`,
    pitfalls: [
      'A.difference(B) ist nicht kommutativ: Es liefert Elemente aus A, die in B fehlen (nicht umgekehrt).',
      'Alle diese Methoden erwarten ein Set oder ein „Set-like“-Objekt (mit size, has(), keys()), kein einfaches Array.',
    ],
    tags: ['es2024', 'set', 'union', 'intersection', 'difference'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set/intersection',
    specVersion: 'ES2024',
    relatedChallengeId: 'js-ch-specialist',
  },
  {
    ...SEED_META,
    id: 'js-spc-07',
    level: 'specialist',
    difficulty: 2,
    topic: 'Deep Cloning',
    title: 'structuredClone()',
    prompt: 'Wie klonst du komplexe, verschachtelte Datenstrukturen tief mit structuredClone() und wo liegen seine Grenzen?',
    readAloud:
      '„const copy = structuredClone(state);“ liest du als: „Erstelle eine vollständige, unabhängige Tiefenkopie von state inklusive zyklischer Referenzen und eingebauter Typen wie Map, Set und Date.“',
    whyItMatters:
      'Der alte Trick JSON.parse(JSON.stringify(x)) zerstört Date, Map, Set, RegExp und scheitert an Zyklen – structuredClone() löst dies nativ.',
    syntax: 'const clone = structuredClone(value);\nconst cloneWithTransfer = structuredClone(value, { transfer: [arrayBuffer] });',
    answer:
      'structuredClone() nutzt den Structured-Clone-Algorithmus des Browsers/Node-Runtimes. Es kopiert verschachtelte Objekte, Arrays, Date, RegExp, Map, Set, TypedArrays und sogar zirkuläre Referenzen tief. Optional lassen sich über { transfer: [...] } ArrayBuffer ohne Kopierkosten verschieben (Zero-Copy).',
    codeExample: `const original = {
  datum: new Date('2026-12-09'),
  tags: new Set(['a', 'b']),
};
original.self = original; // Zirkuläre Referenz!

const kopie = structuredClone(original);
kopie.tags.add('c');

console.log(original.tags.has('c')); // false (echte Tiefenkopie)
console.log(kopie.self === kopie);   // true`,
    pitfalls: [
      'Funktionen, DOM-Elemente, Symbole als Werte und Klassen-Methoden (Prototyp-Kette!) können nicht geklont werden -> DataCloneError.',
      'Geklonte Klasseninstanzen verlieren ihren Prototyp und werden zu Plain Objects.',
    ],
    tags: ['structuredClone', 'deep-clone', 'immutability', 'web-api'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone',
    specVersion: 'HTML Living Standard',
  },
  {
    ...SEED_META,
    id: 'js-spc-08',
    level: 'specialist',
    difficulty: 2,
    topic: 'Web-APIs & Routing',
    title: 'URL & URLSearchParams',
    prompt: 'Wie zerlegst, prüfst und baust du URLs und Query-Parameter sicher mit URL und URLSearchParams?',
    readAloud:
      '„url.searchParams.set("page", "2");“ liest du als: „Setze den Query-Parameter page der URL auf 2 und kümmere dich automatisch um korrektes URL-Encoding.“',
    whyItMatters:
      'Manuelles String-Basteln von Query-Strings führt zu fehlendem ? / & oder kaputtem Encoding bei Leerzeichen und Umlauten.',
    syntax: 'const url = new URL("/search?q=js", "https://example.de");\nurl.searchParams.set("sort", "asc");\nurl.toString();',
    answer:
      'Das URL-Objekt parst Protokoll, Host, Pfad, Query und Hash zuverlässig und wirft bei ungültigen URLs einen TypeError. Über url.searchParams (eine URLSearchParams-Instanz) lassen sich Query-Parameter lesen (.get, .getAll, .has), setzen (.set, .append) und löschen (.delete) – inkl. automatischem Percent-Encoding.',
    codeExample: `const url = new URL('https://api.example.de/cards');
url.searchParams.set('lang', 'javascript');
url.searchParams.set('q', 'async & await');

console.log(url.toString());
// "https://api.example.de/cards?lang=javascript&q=async+%26+await"
console.log(url.searchParams.get('q')); // "async & await"`,
    pitfalls: [
      'new URL("/relativer-pfad") ohne zweiten Basis-Parameter wirft TypeError.',
      'searchParams.set() überschreibt bestehende Mehrfachwerte desselben Keys, während .append() einen weiteren Wert hinzufügt.',
    ],
    tags: ['url', 'urlsearchparams', 'web-api', 'query-string'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams',
    specVersion: 'WHATWG URL Standard',
  },

  // =========================================================================
  // MASTER (7 Karten, difficulty: 3)
  // =========================================================================
  {
    ...SEED_META,
    id: 'js-mst-01',
    level: 'master',
    difficulty: 3,
    topic: 'Laufzeitmodell',
    title: 'Event Loop: Tasks vs. Microtask Queue & queueMicrotask',
    prompt: 'In welcher Reihenfolge arbeitet der Event Loop Call Stack, Microtask Queue und Task (Macrotask) Queue ab?',
    readAloud:
      '„queueMicrotask(() => flushUpdates());“ liest du als: „Reihe flushUpdates in die Microtask-Warteschlange ein, sodass es direkt nach dem aktuellen Call Stack – noch vor dem nächsten Render oder Timer – läuft.“',
    whyItMatters:
      'Wer die Ausführungsreihenfolge von Promises, setTimeout und DOM-Rendering versteht, durchschaut komplexe Timing-Bugs sofort.',
    syntax: 'queueMicrotask(() => { ... });',
    answer:
      'Nach dem Abarbeiten des aktuellen synchronen Call Stacks leert der Event Loop die gesamte Microtask Queue vollständig (inkl. neu eingereihter Microtasks durch Promise.then/await/queueMicrotask), bevor genau ein Task aus der Task Queue (z. B. setTimeout, UI-Event) oder ein Render-Frame ausgeführt wird.',
    codeExample: `console.log('1: sync start');

setTimeout(() => console.log('4: macrotask (setTimeout)'), 0);

Promise.resolve().then(() => console.log('3a: microtask (Promise)'));
queueMicrotask(() => console.log('3b: microtask (queueMicrotask)'));

console.log('2: sync end');
// Ausgabe: 1 -> 2 -> 3a -> 3b -> 4`,
    pitfalls: [
      'Eine rekursive Endlosschleife aus queueMicrotask() oder Promise.then() blockiert den Browser komplett, weil nie der nächste Task oder das UI-Rendering drankommt.',
      'Der Code im Promise-Executor new Promise((resolve) => { ... }) läuft synchron sofort, erst die .then()-Callbacks landen in der Microtask Queue.',
    ],
    tags: ['event-loop', 'microtasks', 'queueMicrotask', 'promises', 'runtime'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide',
    specVersion: 'HTML Living Standard',
  },
  {
    ...SEED_META,
    id: 'js-mst-02',
    level: 'master',
    difficulty: 3,
    topic: 'Metaprogrammierung',
    title: 'Proxy & Reflect',
    prompt: 'Wie fängst du Objektzugriffe mit Proxy-Traps ab und warum solltest du darin Reflect verwenden?',
    readAloud:
      '„new Proxy(target, { get(t, prop, receiver) { return Reflect.get(t, prop, receiver); } })“ liest du als: „Umschließe target mit einem Proxy, der Lesezugriffe abfängt und über Reflect.get mit korrektem receiver an das Zielobjekt weiterleitet.“',
    whyItMatters:
      'Vue 3 Reaktivität, Validierungs-Wrapper, Mock-Bibliotheken und Read-Only-Konfigurationen basieren auf Proxy und Reflect.',
    syntax: 'const proxy = new Proxy(target, {\n  get(target, prop, receiver) { return Reflect.get(target, prop, receiver); },\n  set(target, prop, value, receiver) { return Reflect.set(target, prop, value, receiver); }\n});',
    answer:
      'Ein Proxy legt einen Abfang-Handler mit Traps (get, set, has, deleteProperty, apply) vor ein Zielobjekt. Reflect stellt zu jeder Trap die passende Standardoperation als Funktion bereit und leitet insbesondere receiver weiter, damit Getter auf target mit dem richtigen this arbeiten. Außerdem gibt Reflect.set() sauber einen Boolean zurück.',
    codeExample: `function createReadOnly(target) {
  return new Proxy(target, {
    get(obj, prop, receiver) {
      if (!Reflect.has(obj, prop)) {
        throw new ReferenceError(\`Unbekannte Property: \${String(prop)}\`);
      }
      return Reflect.get(obj, prop, receiver);
    },
    set() {
      throw new TypeError('Konfiguration ist schreibgeschützt.');
    },
  });
}`,
    pitfalls: [
      'Ohne Weiterleitung von receiver bei Reflect.get(target, prop, receiver) erhalten Getter auf target nicht den Proxy als this.',
      'Ein Proxy auf ein Objekt mit #private-Feldern scheitert bei Methodenaufrufen, wenn this der Proxy statt des Originals ist (Receiver-Mismatch).',
    ],
    tags: ['proxy', 'reflect', 'metaprogrammierung', 'traps'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy',
    specVersion: 'ES2015 (ES6)',
    relatedChallengeId: 'js-ch-master',
  },
  {
    ...SEED_META,
    id: 'js-mst-03',
    level: 'master',
    difficulty: 3,
    topic: 'Iteration',
    title: 'Generators (function*, yield) & Symbol.iterator',
    prompt: 'Wie erzeugen Generator-Funktionen (function*) Lazy Sequences und wie implementierst du das Iterable-Protokoll über [Symbol.iterator]?',
    readAloud:
      '„function* range(start, end) { while (start <= end) yield start++; }“ liest du als: „Definiere einen Generator range, der bei jedem next()-Aufruf pausiert und den nächsten Wert per yield herausgibt.“',
    whyItMatters:
      'Generatoren berechnen selbst unendliche Datenströme (IDs, Fibonacci, Pagination) bedarfsgesteuert (lazy), ohne riesige Arrays im RAM anzulegen.',
    syntax: 'function* gen() { yield 1; yield* subGen(); }\nconst obj = { *[Symbol.iterator]() { yield "a"; } };',
    answer:
      'Eine Generator-Funktion (function*) gibt beim Aufruf ein Generator-Objekt zurück, das sowohl Iterator (hat .next()) als auch Iterable (hat [Symbol.iterator]()) ist. Bei jedem yield pausiert die Ausführung und liefert { value, done: false }. Mit yield* delegiert man an ein anderes Iterable. Eigene Klassen macht man über *[Symbol.iterator]() für for...of und Spread nutzbar.',
    codeExample: `function* fibonacci() {
  let a = 0;
  let b = 1;
  while (true) {
    yield a;
    [a, b] = [b, a + b];
  }
}

const gen = fibonacci();
console.log(gen.next().value, gen.next().value, gen.next().value); // 0, 1, 1`,
    pitfalls: [
      'Ein Generator ist nach einmaligem Durchlauf erschöpft (done: true) – ein zweites for...of auf demselben Generator-Objekt bleibt leer.',
      'yield kann nicht direkt aus einem inneren normalen Callback (z. B. arr.forEach(() => yield x)) aufgerufen werden.',
    ],
    tags: ['generator', 'yield', 'symbol-iterator', 'iterable', 'lazy'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/function*',
    specVersion: 'ES2015 (ES6)',
    relatedChallengeId: 'js-ch-master',
  },
  {
    ...SEED_META,
    id: 'js-mst-04',
    level: 'master',
    difficulty: 3,
    topic: 'ES2025 Iteration',
    title: 'Iterator Helpers (.map, .filter, .take, .toArray)',
    prompt: 'Wie verarbeitest du Iteratoren seit ES2025 direkt lazy mit .map(), .filter(), .take() und .toArray()?',
    readAloud:
      '„stream.filter((x) => x % 2 === 0).take(5).toArray()“ liest du als: „Filtere den Datenstrom lazy auf gerade Zahlen, nimm genau die ersten 5 Treffer und materialisiere erst diese 5 in ein Array.“',
    whyItMatters:
      'Bisher musste man Iteratoren (z. B. Map.values(), Set, Generatoren) erst mit [...iter] komplett in Arrays kopieren; Iterator Helpers vermeiden Zwischenarrays und funktionieren auch auf unendlichen Streams.',
    syntax: 'Iterator.from(iterable)\n  .filter(fn)\n  .map(fn)\n  .take(n)\n  .toArray()',
    answer:
      'ES2025 führt Methoden direkt auf Iterator.prototype ein: map(), filter(), take(n), drop(n), flatMap(), reduce(), toArray(), forEach(), some(), every(), find() sowie Iterator.from(). Alle Zwischenschritte (filter, map, take) arbeiten streng lazy – Elemente werden erst bei Bedarf durch einen Consumer wie .toArray() oder for...of gezogen.',
    codeExample: `function* naturals() {
  let n = 1;
  while (true) yield n++;
}

// Endlos-Generator ohne Endlosschleife verarbeiten:
const ersteDreiQuadrate = naturals()
  .filter((n) => n % 2 === 0)
  .map((n) => n * n)
  .take(3)
  .toArray();

console.log(ersteDreiQuadrate); // [4, 16, 36]`,
    pitfalls: [
      'Ohne .take(n) oder ein vorzeitiges .find()/.some() läuft .toArray() auf einem unendlichen Generator in eine Endlosschleife.',
      'Ein verbrauchter Iterator ist danach leer – führe für mehrfache Auswertung zuerst .toArray() aus oder erstelle einen frischen Iterator.',
    ],
    tags: ['es2025', 'iterator-helpers', 'lazy', 'take', 'toArray'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator',
    specVersion: 'ES2025',
    relatedChallengeId: 'js-ch-master',
  },
  {
    ...SEED_META,
    id: 'js-mst-05',
    level: 'master',
    difficulty: 3,
    topic: 'Asynchronität (ES2025)',
    title: 'Promise.try()',
    prompt: 'Welches Problem löst Promise.try(fn) gegenüber Promise.resolve().then(fn) bei Funktionen, die synchron werfen können?',
    readAloud:
      '„Promise.try(() => parseAndFetch(input)).catch(handleError)“ liest du als: „Führe parseAndFetch sofort aus und verpacke sowohl synchrone Rückgaben/Exceptions als auch ein zurückgegebenes Promise einheitlich in eine Promise-Kette.“',
    whyItMatters:
      'Callbacks, die manchmal synchron werfen und manchmal ein Promise liefern, verursachen sonst gemischte try/catch- und .catch()-Pfade.',
    syntax: 'Promise.try(func, ...args)',
    answer:
      'Promise.try(fn, ...args) ruft fn sofort synchron auf (anders als .then(fn), das bis zum nächsten Microtask wartet!). Wirft fn synchron einen Fehler, wird dieser sauber in ein rejected Promise umgewandelt; gibt fn einen Wert oder ein Promise zurück, wird dieser aufgelöst bzw. übernommen.',
    codeExample: `function processInput(raw, fetcher) {
  return Promise.try(() => {
    const parsed = JSON.parse(raw); // kann synchron SyntaxError werfen!
    return fetcher(parsed.id);      // gibt asynchron ein Promise zurück
  }).catch((err) => ({ ok: false, reason: err.message }));
}

processInput('{kaputt', () => Promise.resolve()).then(console.log);`,
    pitfalls: [
      'Promise.resolve().then(fn) führt fn erst asynchron im nächsten Microtask aus; Promise.try(fn) startet fn sofort im aktuellen Tick.',
      'Promise.try() ist ab ES2025 Standard – für sehr alte Laufzeiten ohne Polyfill braucht es try { return Promise.resolve(fn()); } catch (e) { return Promise.reject(e); }.',
    ],
    tags: ['es2025', 'promise-try', 'promises', 'fehlerbehandlung'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/try',
    specVersion: 'ES2025',
  },
  {
    ...SEED_META,
    id: 'js-mst-06',
    level: 'master',
    difficulty: 3,
    topic: 'Speicherschonende Collections',
    title: 'WeakMap & WeakSet',
    prompt: 'Warum verhindern WeakMap und WeakSet Speicherlecks bei Metadaten zu Objekten oder DOM-Knoten?',
    readAloud:
      '„const meta = new WeakMap(); meta.set(node, { clicks: 0 });“ liest du als: „Verknüpfe Metadaten schwach mit node, sodass der Garbage Collector node samt Metadaten freigeben darf, sobald node nirgends sonst mehr referenziert wird.“',
    whyItMatters:
      'Normale Maps halten Objekt-Keys für immer im Speicher fest – WeakMap erlaubt automatische Speicherbereinigung für Caches und private Zusatzdaten.',
    syntax: 'const wm = new WeakMap();\nwm.set(objKey, value);\nconst ws = new WeakSet();\nws.add(objValue);',
    answer:
      'In WeakMap müssen Schlüssel (und in WeakSet Werte) Objekte oder nicht-registrierte Symbole sein. Die Referenz darauf ist „schwach“ (weak): Existiert im Programm keine andere starke Referenz mehr auf das Objekt, darf der Garbage Collector das Objekt samt zugehörigem WeakMap-Eintrag entfernen. Deshalb sind WeakMap/WeakSet bewusst nicht iterierbar und besitzen kein .size.',
    codeExample: `const processedNodes = new WeakSet();
const renderCount = new WeakMap();

function trackElement(el) {
  if (!processedNodes.has(el)) {
    processedNodes.add(el);
  }
  renderCount.set(el, (renderCount.get(el) ?? 0) + 1);
  return renderCount.get(el);
}`,
    pitfalls: [
      'Primitive Werte wie Strings oder Zahlen (z. B. wm.set("id", 1)) werfen sofort TypeError.',
      'Es gibt weder .keys(), .clear() noch .size, da der Inhalt sonst vom nicht-deterministischen Garbage Collector abhinge.',
    ],
    tags: ['weakmap', 'weakset', 'memory', 'garbage-collection'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/WeakMap',
    specVersion: 'ES2015 / ES2023 (Symbol Keys)',
  },
  {
    ...SEED_META,
    id: 'js-mst-07',
    level: 'master',
    difficulty: 3,
    topic: 'Objekt-Interna',
    title: 'Property Descriptors: Object.defineProperty & Object.freeze',
    prompt: 'Welche Attribute steuert Object.defineProperty() und warum friert Object.freeze() nur flach ein?',
    readAloud:
      '„Object.freeze(config)“ liest du als: „Versiegle alle direkten Eigenschaften von config, sodass nichts hinzugefügt, gelöscht oder verändert werden kann.“',
    whyItMatters:
      'Property Descriptors erklären, warum length auf Arrays nicht in Object.keys auftaucht und wie Konstanten-Objekte abgesichert werden.',
    syntax: 'Object.defineProperty(obj, "id", { value: 1, writable: false, enumerable: true, configurable: false });\nObject.freeze(obj);',
    answer:
      'Jede Objekt-Eigenschaft besitzt einen Descriptor mit writable (Wert änderbar?), enumerable (sichtbar in Object.keys / for...in?) und configurable (löschbar / Descriptor änderbar?) – bzw. get/set bei Accessor-Properties. Object.freeze(obj) setzt alle eigenen Properties auf writable: false und configurable: false und verhindert neue Eigenschaften (shallow!).',
    codeExample: `const user = {};
Object.defineProperty(user, 'id', {
  value: 42,
  writable: false,
  enumerable: false, // taucht nicht in Object.keys(user) auf!
  configurable: false,
});

const frozen = Object.freeze({ nested: { count: 1 } });
frozen.nested.count = 2; // Achtung: funktioniert, da freeze nur flach wirkt!`,
    pitfalls: [
      'Im Sloppy Mode scheitern Schreibversuche auf writable: false oder frozen-Objekte still ohne Fehler; im Strict Mode werfen sie TypeError.',
      'Object.defineProperty() setzt für neu angelegte Properties writable, enumerable und configurable standardmäßig auf false (anders als obj.x = 1).',
    ],
    tags: ['property-descriptors', 'defineProperty', 'freeze', 'objekte'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/defineProperty',
    specVersion: 'ES5',
  },

  // =========================================================================
  // GRANDMASTER (5 Karten, difficulty: 3)
  // =========================================================================
  {
    ...SEED_META,
    id: 'js-gm-01',
    level: 'grandmaster',
    difficulty: 3,
    topic: 'Garbage Collection Hooks',
    title: 'WeakRef & FinalizationRegistry',
    prompt: 'Wann setzt man WeakRef und FinalizationRegistry ein und warum sollte man nie auf exakt getimtes Aufräumen bauen?',
    readAloud:
      '„const target = ref.deref();“ liest du als: „Versuche, das schwach referenzierte Objekt aus ref zu holen – falls der Garbage Collector es bereits abgeräumt hat, erhältst du undefined.“',
    whyItMatters:
      'In-Memory-Caches für große Ressourcen (z. B. Canvas-Bitmaps oder Parser-ASTs) können per WeakRef Objekte cachen, ohne OOM-Abstürze zu riskieren.',
    syntax: 'const ref = new WeakRef(obj);\nconst registry = new FinalizationRegistry((heldValue) => { ... });\nregistry.register(obj, "cache-key", unregisterToken);',
    answer:
      'new WeakRef(obj) hält eine schwache Referenz, ohne die Garbage Collection zu blockieren; ref.deref() liefert das Objekt oder undefined nach der GC. FinalizationRegistry registriert einen Cleanup-Callback, der nach der GC eines Objekts mit dem heldValue aufgerufen wird – ideal, um verwaiste Cache-Keys aus einer Map zu löschen.',
    codeExample: `class WeakObjectCache {
  #refs = new Map();
  #registry = new FinalizationRegistry((key) => {
    const current = this.#refs.get(key);
    if (current && current.deref() === undefined) {
      this.#refs.delete(key);
    }
  });

  set(key, value) {
    const ref = new WeakRef(value);
    this.#refs.set(key, ref);
    this.#registry.register(value, key, ref);
  }

  get(key) {
    return this.#refs.get(key)?.deref();
  }
}`,
    pitfalls: [
      'Der Zeitpunkt der Garbage Collection ist komplett nicht-deterministisch: Programmlogik darf sich niemals darauf verlassen, dass FinalizationRegistry sofort oder überhaupt vor Prozessende läuft.',
      'Innerhalb eines synchronen Turn-Durchlaufs bleibt ein per .deref() erhaltenes Objekt mindestens bis zum Ende dieses Turns vor GC geschützt.',
    ],
    tags: ['weakref', 'finalizationregistry', 'es2021', 'caching', 'gc'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/WeakRef',
    specVersion: 'ES2021',
    relatedChallengeId: 'js-ch-grandmaster',
  },
  {
    ...SEED_META,
    id: 'js-gm-02',
    level: 'grandmaster',
    difficulty: 3,
    topic: 'Parallelität',
    title: 'Web Workers & Transferable Objects',
    prompt: 'Wie lagerst du CPU-lastige Arbeit in Web Workers aus und vermeidest Kopierkosten durch Transferable Objects?',
    readAloud:
      '„worker.postMessage({ buffer }, [buffer]);“ liest du als: „Sende die Nachricht mit buffer an den Worker und übertrage den Besitz von buffer direkt ohne Kopie.“',
    whyItMatters:
      'Lange Berechnungen auf dem Main Thread blockieren Animationen und Eingaben (INP/Jank); Transferables verschieben Megabyte-Puffer in Mikrosekunden.',
    syntax: 'const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });\nworker.postMessage(payload, [transferableBuffer]);',
    answer:
      'Web Workers laufen in einem echten OS-Thread ohne Zugriff auf DOM oder window und kommunizieren über postMessage() (Structured Clone). Übergibt man ArrayBuffer, MessagePort oder ImageBitmap zusätzlich im zweiten Argument (Transfer-Liste), wird der Besitz per Zero-Copy in den Zielthread verschoben: Im Sender-Thread ist der Buffer danach „detached“ (byteLength === 0).',
    codeExample: `// Main Thread:
const worker = new Worker('/image-worker.js', { type: 'module' });
const bytes = new Uint8Array(1024 * 1024); // 1 MB

// Zero-Copy-Transfer des zugrunde liegenden ArrayBuffer:
worker.postMessage({ bytes }, [bytes.buffer]);
console.log(bytes.byteLength); // 0 (Besitz übertragen!)`,
    pitfalls: [
      'Jeder Zugriff auf einen bereits transferierten („detached“) ArrayBuffer oder dessen TypedArray-View liefert 0 Bytes bzw. wirft bei Größenoperationen.',
      'Für viele winzige Nachrichten überwiegt der postMessage-Overhead – bündele Arbeit in sinnvolle Batches.',
    ],
    tags: ['web-workers', 'transferable', 'zero-copy', 'arraybuffer', 'performance'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects',
    specVersion: 'HTML Living Standard',
  },
  {
    ...SEED_META,
    id: 'js-gm-03',
    level: 'grandmaster',
    difficulty: 3,
    topic: 'Shared-Memory-Concurrency',
    title: 'SharedArrayBuffer & Atomics',
    prompt: 'Wie ermöglicht SharedArrayBuffer geteilten Speicher zwischen Threads, welche Rolle spielt Atomics und welche Sicherheitsheader sind im Browser nötig?',
    readAloud:
      '„Atomics.add(sharedView, 0, 1);“ liest du als: „Erhöhe den 32-Bit-Wert an Index 0 im geteilten Speicher atomar um 1, sodass kein anderer Thread dazwischenfunken kann.“',
    whyItMatters:
      'Für Echtzeit-Audio (AudioWorklet), WASM-Threads (ffmpeg.wasm) und Lock-Free-Queues ist echter Shared Memory unverzichtbar.',
    syntax: 'const sab = new SharedArrayBuffer(16);\nconst view = new Int32Array(sab);\nAtomics.add(view, 0, 1);\nAtomics.wait(view, 0, 0); // nur im Worker!',
    answer:
      'SharedArrayBuffer teilt denselben Speicherbereich zwischen Main Thread und Workern, statt ihn zu kopieren oder zu übertragen. Um Data Races durch gleichzeitige Schreibzugriffe zu verhindern, stellt Atomics unteilbare Lese-, Schreib-, Compare-Exchange- und Synchronisationsoperationen (wait/notify) bereit. Im Browser erfordert SharedArrayBuffer Cross-Origin Isolation (COOP + COEP Header).',
    codeExample: `const sab = new SharedArrayBuffer(4 * Int32Array.BYTES_PER_ELEMENT);
const counter = new Int32Array(sab);

Atomics.store(counter, 0, 10);
const alterWert = Atomics.add(counter, 0, 5); // atomar: gibt 10 zurück
console.log(alterWert, Atomics.load(counter, 0)); // 10, 15`,
    pitfalls: [
      'Atomics.wait() darf niemals auf dem Browser-Main-Thread aufgerufen werden (TypeError) – dafür existiert im Browser Atomics.waitAsync().',
      'Ohne die HTTP-Header Cross-Origin-Opener-Policy: same-origin und Cross-Origin-Embedder-Policy: require-corp ist SharedArrayBuffer im Browser gesperrt.',
    ],
    tags: ['sharedarraybuffer', 'atomics', 'concurrency', 'multithreading', 'coop-coep'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer',
    specVersion: 'ES2017 / ES2024 (waitAsync)',
  },
  {
    ...SEED_META,
    id: 'js-gm-04',
    level: 'grandmaster',
    difficulty: 3,
    topic: 'Moderne Zeit-API',
    title: 'Temporal API: PlainDate, ZonedDateTime & Duration',
    prompt: 'Welche Designfehler des alten Date-Objekts löst die Temporal-API mit PlainDate, ZonedDateTime und Duration?',
    readAloud:
      '„Temporal.PlainDate.from("2026-12-09").add({ days: 7 })“ liest du als: „Erzeuge ein unveränderliches reines Kalenderdatum vom 9. Dezember 2026 und berechne ein neues Datum 7 Tage später.“',
    whyItMatters:
      'Legacy-Date ist mutierbar, zählt Monate ab 0 und vermischt Zeitzonen – Temporal macht Kalender- und Zeitzonenarithmetik exakt und unveränderlich.',
    syntax: 'Temporal.PlainDate.from("2026-12-09")\nTemporal.Now.zonedDateTimeISO("Europe/Berlin")\nTemporal.Duration.from({ hours: 2, minutes: 30 })',
    answer:
      'Temporal trennt strikt zwischen reinen Kalender-/Uhrzeitwerten ohne Zeitzone (PlainDate, PlainTime, PlainDateTime), exakten Zeitpunkten (Instant) und zeitzonenbewussten Terminen inkl. Sommerzeit-Regeln (ZonedDateTime). Alle Temporal-Objekte sind unveränderlich (immutable), Monate sind 1-basiert (1 = Januar) und Zeitspannen werden über Temporal.Duration abgebildet.',
    codeExample: `const start = Temporal.PlainDate.from({ year: 2026, month: 12, day: 9 });
const frist = start.add(Temporal.Duration.from({ days: 14 }));

const berlinTermin = Temporal.ZonedDateTime.from('2026-12-09T15:00:00[Europe/Berlin]');
console.log(frist.toString(), berlinTermin.offset); // "2026-12-23", "+01:00"`,
    pitfalls: [
      'Date.getMonth() war 0-basiert (0 = Januar), Temporal-Monate sind 1-basiert (1 = Januar) – beim Migrieren von Altcode achten.',
      'Rechnen über eine Sommerzeitumstellung verhält sich bei Instant (exakt 24h) anders als bei ZonedDateTime.add({ days: 1 }) (gleiche Ortszeit am Folgetag).',
    ],
    tags: ['temporal', 'datum', 'zeitzonen', 'immutability'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal',
    specVersion: 'TC39 Temporal (Stage 3 / ES2025+)',
  },
  {
    ...SEED_META,
    id: 'js-gm-05',
    level: 'grandmaster',
    difficulty: 3,
    topic: 'Engine-Interna & Speicher',
    title: 'Memory Management, V8 Hidden Classes & Inline Caches',
    prompt: 'Wie optimiert V8 Objektzugriffe über Hidden Classes (Shapes) und Inline Caches (ICs), und welche Codemuster zerstören diese Optimierung?',
    readAloud:
      '„Initialisiere alle Objektfelder im Konstruktor stets in derselben Reihenfolge“ liest du als Leitregel: „Halte die interne Objektform (Shape) stabil, damit die JS-Engine Eigenschaften per festem Speicher-Offset liest.“',
    whyItMatters:
      'In heißen Schleifen und Daten-Pipelines können polymorphe/megamorphe Zugriffe und gelöschte Properties Faktor-10-Verlangsamungen verursachen.',
    syntax: '// Monomorph (schnell): gleiche Property-Reihenfolge\nclass Point { constructor(x, y) { this.x = x; this.y = y; } }',
    answer:
      'Moderne JS-Engines (V8, SpiderMonkey, JavaScriptCore) weisen Objekten zur Laufzeit Hidden Classes (auch Shapes/Maps) zu, die exakte Speicher-Offsets für Eigenschaften beschreiben. Inline Caches (ICs) merken sich diesen Offset pro Aufrufstelle (monomorph = 1 Shape = Maschinencode-Geschwindigkeit). Nachträgliches Hinzufügen von Properties in wechselnder Reihenfolge oder delete obj.prop erzeugt abweichende Shapes bzw. langsame Dictionary-Objekte.',
    codeExample: `// GUT: gleiche Shape (monomorph für Inline Cache)
function createPoint(x, y) {
  return { x, y, label: null }; // optionales Feld vorab mit null anlegen
}

// SCHLECHT: unterschiedliche Property-Reihenfolge & delete
const p1 = { x: 1, y: 2 };
const p2 = { y: 2, x: 1 }; // andere Shape!
delete p1.y;               // kann Objekt in Slow-Dictionary-Modus kippen`,
    pitfalls: [
      'delete obj.key zerstört häufig die Hidden Class und wandelt das Objekt in ein langsames Hash-Dictionary um – für dynamische Dictionaries besser new Map() nutzen.',
      'Vergessene Timer (setInterval), nicht deregistrierte Event-Listener oder wachsende globale Maps bleiben über Reachability im Mark-and-Sweep-GC als Memory Leak erhalten.',
    ],
    tags: ['v8', 'hidden-classes', 'inline-cache', 'memory-management', 'performance'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Memory_management',
    specVersion: 'ECMAScript / Engine Internals',
  },
];
