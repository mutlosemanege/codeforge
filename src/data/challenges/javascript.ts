import type { CodeChallenge } from '../../types/domain';

export const JAVASCRIPT_CHALLENGES: readonly CodeChallenge[] = [
  {
    id: 'js-ch-aspirant',
    language: 'javascript',
    level: 'aspirant',
    difficulty: 1,
    topic: 'Grundlagen & Kontrollfluss',
    title: 'Bestellsumme & Rabattrechner',
    description:
      'Berechne aus einer Artikelliste Gesamtstückzahl und Endpreis inklusive Rabattcode und gib eine formatierte Zusammenfassung per Template Literal zurück.',
    instructions: [
      'Implementiere die Funktion `formatOrderSummary(items, discountCode = "")`.',
      'Jeder Eintrag in `items` hat die Form `{ name, price, qty }`. Summiere mit `for...of` die Gesamtstückzahl (`count`) und den Rohpreis (`price * qty`).',
      'Wende strikte Vergleiche (`===`) an: `"VIP10"` gewährt 10 % Rabatt (`* 0.9`), `"VIP20"` gewährt 20 % Rabatt (`* 0.8`), jeder andere Code 0 %.',
      'Gib exakt den String `${count} Artikel: ${finalPrice.toFixed(2)} EUR` als Template Literal zurück.',
    ],
    starterCode: `export function formatOrderSummary(items, discountCode = '') {
  // TODO: Gesamtstückzahl & Rohsumme mit let/const und for...of berechnen
  // TODO: Rabatt über === und switch/ternary anwenden
  // TODO: "\${count} Artikel: \${finalPrice.toFixed(2)} EUR" zurückgeben
}
`,
    solutionCode: `export function formatOrderSummary(items, discountCode = '') {
  let count = 0;
  let total = 0;

  for (const item of items) {
    count += item.qty;
    total += item.price * item.qty;
  }

  const discountRate =
    discountCode === 'VIP20' ? 0.2 : discountCode === 'VIP10' ? 0.1 : 0;

  const finalPrice = total * (1 - discountRate);
  return \`\${count} Artikel: \${finalPrice.toFixed(2)} EUR\`;
}
`,
    hints: [
      'Nutze `let count = 0` und `let total = 0` und durchlaufe `items` mit `for (const item of items)`.',
      'Mit `(total * (1 - discountRate)).toFixed(2)` erhältst du immer genau zwei Nachkommastellen.',
    ],
    testScript: `
test('asp-1', 'Berechnet reguläre Bestellung ohne Rabatt', async () => {
  const res = formatOrderSummary([
    { name: 'Tastatur', price: 49.5, qty: 2 },
    { name: 'Maus', price: 20, qty: 1 },
  ]);
  assertEqual(res, '3 Artikel: 119.00 EUR');
});

test('asp-2', 'Wendet VIP10 und VIP20 strikt korrekt an', async () => {
  const items = [{ name: 'Monitor', price: 100, qty: 2 }];
  assertEqual(formatOrderSummary(items, 'VIP10'), '2 Artikel: 180.00 EUR');
  assertEqual(formatOrderSummary(items, 'VIP20'), '2 Artikel: 160.00 EUR');
});

test('asp-3', 'Ignoriert unbekannte Rabattcodes und leere Warenkörbe', async () => {
  assertEqual(formatOrderSummary([], 'VIP20'), '0 Artikel: 0.00 EUR');
  assertEqual(
    formatOrderSummary([{ name: 'Kabel', price: 10, qty: 1 }], 'UNKNOWN'),
    '1 Artikel: 10.00 EUR'
  );
});
`,
    relatedCardIds: [
      'js-asp-01',
      'js-asp-03',
      'js-asp-04',
      'js-asp-05',
      'js-asp-06',
      'js-asp-09',
    ],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for...of',
    specVersion: 'ES2015 (ES6)',
    verified: true,
  },
  {
    id: 'js-ch-apprentice',
    language: 'javascript',
    level: 'apprentice',
    difficulty: 1,
    topic: 'Datenstrukturen & Transformation',
    title: 'Aktive E-Mails aus JSON-Payload extrahieren',
    description:
      'Parse einen JSON-String fehlertolerant, filtere aktive Nutzer und erzeuge normalisierte E-Mail-Adressen mithilfe von Destructuring, Optional Chaining (`?.`) und Nullish Coalescing (`??`).',
    instructions: [
      'Implementiere `extractActiveUserEmails(jsonPayload, fallbackDomain = "example.de")`.',
      'Parse `jsonPayload` in einem `try/catch`-Block; bei ungültigem JSON oder falls das Ergebnis kein Array ist, gib `[]` zurück.',
      'Filtere nur Einträge heraus, bei denen `user?.active === true`.',
      'Lies per Destructuring `{ name, contact }` aus. Nutze `contact?.email ?? `${slug}@${fallbackDomain}``, wobei `slug` aus `(name ?? "unbekannt").trim().toLowerCase().replaceAll(" ", ".")` entsteht.',
      'Gib alle E-Mails getrimmt und in Kleinbuchstaben zurück.',
    ],
    starterCode: `export function extractActiveUserEmails(jsonPayload, fallbackDomain = 'example.de') {
  // TODO: JSON.parse im try/catch absichern
  // TODO: Mit filter, map, Destructuring, ?. und ?? E-Mails ableiten
}
`,
    solutionCode: `export function extractActiveUserEmails(jsonPayload, fallbackDomain = 'example.de') {
  let parsed;
  try {
    parsed = JSON.parse(jsonPayload);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed
    .filter((user) => user?.active === true)
    .map(({ name, contact }) => {
      const cleanName = (name ?? '').trim();
      const slug = (cleanName || 'unbekannt').toLowerCase().replaceAll(' ', '.');
      const rawEmail = contact?.email ?? \`\${slug}@\${fallbackDomain}\`;
      return rawEmail.trim().toLowerCase();
    });
}
`,
    hints: [
      'Prüfe nach `JSON.parse` unbedingt `if (!Array.isArray(parsed)) return [];`.',
      'Für den Fallback-Namen gilt: `const slug = ((name ?? "").trim() || "unbekannt").toLowerCase().replaceAll(" ", ".")`.',
    ],
    testScript: `
test('app-1', 'Extrahiert aktive Nutzer und generiert Fallback-E-Mails', async () => {
  const payload = JSON.stringify([
    { name: ' Ada Lovelace ', active: true, contact: { email: ' ADA@Tech.DE ' } },
    { name: 'Max Mustermann', active: false, contact: { email: 'max@nope.de' } },
    { name: 'Grace Hopper', active: true, contact: null },
  ]);
  assertDeepEqual(extractActiveUserEmails(payload, 'codeforge.de'), [
    'ada@tech.de',
    'grace.hopper@codeforge.de',
  ]);
});

test('app-2', 'Behandelt ungültiges JSON und Nicht-Arrays ohne Absturz', async () => {
  assertDeepEqual(extractActiveUserEmails('{ungueltig'), []);
  assertDeepEqual(extractActiveUserEmails('{"active": true}'), []);
});

test('app-3', 'Nutzt Default-Domain und fehlenden Namen sauber als Fallback', async () => {
  const payload = JSON.stringify([{ active: true }]);
  assertDeepEqual(extractActiveUserEmails(payload), ['unbekannt@example.de']);
});
`,
    relatedCardIds: [
      'js-app-01',
      'js-app-03',
      'js-app-05',
      'js-app-06',
      'js-app-08',
      'js-app-09',
      'js-app-10',
    ],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing',
    specVersion: 'ES2021',
    verified: true,
  },
  {
    id: 'js-ch-adept',
    language: 'javascript',
    level: 'adept',
    difficulty: 2,
    topic: 'Asynchronität & Immutability',
    title: 'Parallele Task-Auswertung mit Promise.allSettled & toSorted',
    description:
      'Führe mehrere asynchrone Aufgaben parallel aus, fange Teilfehler mit Promise.allSettled ab, dedupliziere per Map nach dem höchsten Score und sortiere unveränderlich mit toSorted().',
    instructions: [
      'Implementiere `async function collectSuccessfulResults(tasks)`.',
      '`tasks` ist ein Array von Funktionen `() => Promise<{ id: string, score: number }>`. Starte alle parallel mit `Promise.allSettled`.',
      'Zähle fehlgeschlagene Promises als `failedCount`.',
      'Speichere erfolgreiche Einträge in einer `Map` nach `id` und behalte pro `id` jeweils den höheren `score`.',
      'Gib `{ items, failedCount }` zurück, wobei `items` mit `.toSorted(...)` absteigend nach `score` (bei Gleichstand aufsteigend nach `id`) sortiert ist.',
    ],
    starterCode: `export async function collectSuccessfulResults(tasks) {
  // TODO: Alle tasks parallel starten und mit Promise.allSettled einsammeln
  // TODO: Beste Scores pro id in einer Map sammeln und per toSorted sortieren
  // TODO: { items, failedCount } zurückgeben
}
`,
    solutionCode: `export async function collectSuccessfulResults(tasks) {
  const settled = await Promise.allSettled(tasks.map((task) => task()));
  const bestById = new Map();
  let failedCount = 0;

  for (const outcome of settled) {
    if (outcome.status === 'rejected') {
      failedCount += 1;
      continue;
    }
    const entry = outcome.value;
    const prev = bestById.get(entry.id);
    if (!prev || entry.score > prev.score) {
      bestById.set(entry.id, { id: entry.id, score: entry.score });
    }
  }

  const items = [...bestById.values()].toSorted(
    (a, b) => b.score - a.score || a.id.localeCompare(b.id)
  );

  return { items, failedCount };
}
`,
    hints: [
      'Rufe jede Funktion in `tasks` innerhalb von `tasks.map((fn) => fn())` auf und übergib das Array an `Promise.allSettled(...)`.',
      'Für Tie-Breaking beim Sortieren: `(a, b) => b.score - a.score || a.id.localeCompare(b.id)`.',
    ],
    testScript: `
test('adp-1', 'Sammelt Erfolge, dedupliziert höchsten Score und zählt Fehler', async () => {
  const tasks = [
    async () => ({ id: 'beta', score: 40 }),
    async () => { throw new Error('Netzwerk'); },
    async () => ({ id: 'alpha', score: 90 }),
    async () => ({ id: 'beta', score: 90 }),
    async () => ({ id: 'gamma', score: 55 }),
  ];

  const result = await collectSuccessfulResults(tasks);
  assertEqual(result.failedCount, 1);
  assertDeepEqual(result.items, [
    { id: 'alpha', score: 90 },
    { id: 'beta', score: 90 },
    { id: 'gamma', score: 55 },
  ]);
});

test('adp-2', 'Funktioniert auch bei leerer Liste oder nur Fehlschlägen', async () => {
  const empty = await collectSuccessfulResults([]);
  assertDeepEqual(empty, { items: [], failedCount: 0 });

  const allFail = await collectSuccessfulResults([
    () => Promise.reject(new Error('A')),
    () => Promise.reject(new Error('B')),
  ]);
  assertDeepEqual(allFail, { items: [], failedCount: 2 });
});
`,
    relatedCardIds: [
      'js-adp-01',
      'js-adp-02',
      'js-adp-03',
      'js-adp-07',
      'js-adp-09',
    ],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled',
    specVersion: 'ES2023',
    verified: true,
  },
  {
    id: 'js-ch-specialist',
    language: 'javascript',
    level: 'specialist',
    difficulty: 2,
    topic: 'Klassen, #private Fields & ES2024 Sets/groupBy',
    title: 'TagRegistry mit #private Fields, Set-Operationen & groupBy',
    description:
      'Kapsle Benutzer-Tags in einer Klasse mit echtem `#private`-Feld, berechne Schnitt- und Differenzmengen per ES2024-Set-Methoden und gruppiere Ereignisse mit `Object.groupBy`.',
    instructions: [
      'Implementiere `class TagRegistry` mit einem privaten Feld `#tagsByUser = new Map()`.',
      '`assign(userId, tags)` speichert für `userId` alle getrimmten, kleingeschriebenen, nicht-leeren Tags als `Set`.',
      '`commonTags(userA, userB)` gibt ein alphabetisch sortiertes Array der gemeinsamen Tags zurück (nutze `Set.prototype.intersection`).',
      '`uniqueToFirst(userA, userB)` gibt ein alphabetisch sortiertes Array der Tags zurück, die nur `userA` hat (nutze `Set.prototype.difference`).',
      '`static groupEventsByType(events)` nutzt `Object.groupBy(events, (e) => e.type)` und gibt ein gewöhnliches Objekt (`{ ... }`) zurück.',
    ],
    starterCode: `export class TagRegistry {
  #tagsByUser = new Map();

  assign(userId, tags) {
    // TODO: Normalisierte, nicht-leere Tags als Set speichern
  }

  commonTags(userA, userB) {
    // TODO: Set.prototype.intersection + sortiertes Array
  }

  uniqueToFirst(userA, userB) {
    // TODO: Set.prototype.difference + sortiertes Array
  }

  static groupEventsByType(events) {
    // TODO: Object.groupBy nutzen und in Plain Object wandeln
  }
}
`,
    solutionCode: `export class TagRegistry {
  #tagsByUser = new Map();

  assign(userId, tags) {
    const normalized = new Set(
      tags
        .map((tag) => tag.trim().toLowerCase())
        .filter((tag) => tag.length > 0)
    );
    this.#tagsByUser.set(userId, normalized);
  }

  commonTags(userA, userB) {
    const setA = this.#tagsByUser.get(userA) ?? new Set();
    const setB = this.#tagsByUser.get(userB) ?? new Set();
    return [...setA.intersection(setB)].toSorted();
  }

  uniqueToFirst(userA, userB) {
    const setA = this.#tagsByUser.get(userA) ?? new Set();
    const setB = this.#tagsByUser.get(userB) ?? new Set();
    return [...setA.difference(setB)].toSorted();
  }

  static groupEventsByType(events) {
    return { ...Object.groupBy(events, (event) => event.type) };
  }
}
`,
    hints: [
      'Falls ein Nutzer noch keine Tags zugewiesen bekommen hat, nutze `?? new Set()` als sicheren Fallback.',
      '`{ ...Object.groupBy(...) }` wandelt das null-Prototyp-Objekt in ein normales Plain Object um.',
    ],
    testScript: `
test('spc-1', 'Kapselt Tags privat und berechnet Schnitt- und Differenzmenge', async () => {
  const reg = new TagRegistry();
  reg.assign('ada', [' JS ', 'TypeScript', 'React', '']);
  reg.assign('linus', ['js', 'Rust', 'typescript']);

  assertDeepEqual(reg.commonTags('ada', 'linus'), ['js', 'typescript']);
  assertDeepEqual(reg.uniqueToFirst('ada', 'linus'), ['react']);
  assertDeepEqual(reg.commonTags('ada', 'unbekannt'), []);
  assertEqual(Object.keys(reg).length, 0);
});

test('spc-2', 'Gruppiert Events korrekt mit Object.groupBy', async () => {
  const grouped = TagRegistry.groupEventsByType([
    { type: 'login', user: 'ada' },
    { type: 'save', user: 'ada' },
    { type: 'login', user: 'linus' },
  ]);

  assertEqual(grouped.login.length, 2);
  assertEqual(grouped.save.length, 1);
  assertEqual(grouped.save[0].user, 'ada');
});
`,
    relatedCardIds: ['js-spc-01', 'js-spc-03', 'js-spc-05', 'js-spc-06'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set/intersection',
    specVersion: 'ES2024',
    verified: true,
  },
  {
    id: 'js-ch-master',
    language: 'javascript',
    level: 'master',
    difficulty: 3,
    topic: 'Generatoren, Iterator Helpers & Proxy',
    title: 'Lazy Fibonacci-Pipeline & Read-Only Config-Proxy',
    description:
      'Kombiniere einen unendlichen Generator mit ES2025 Iterator Helpers zur bedarfsgesteuerten Auswertung und schütze ein Konfigurationsobjekt mittels Proxy + Reflect.',
    instructions: [
      'Implementiere `function* fibonacciStream()`, das unendlich `0, 1, 1, 2, 3, 5, 8, ...` liefert.',
      'Implementiere `takeEvenFibonacci(limit)`, das mit Iterator Helpers direkt auf `fibonacciStream()` (`.filter(...)`, `.take(limit)`, `.toArray()`) die ersten `limit` geraden Fibonacci-Zahlen erzeugt.',
      'Implementiere `createReadOnlyConfig(target)` mit `Proxy` und `Reflect`: Lesezugriffe auf nicht existierende Keys (`!Reflect.has(obj, prop)`) werfen `ReferenceError`; Schreib- (`set`) und Löschversuche (`deleteProperty`) werfen `TypeError`.',
    ],
    starterCode: `export function* fibonacciStream() {
  // TODO: Unendlicher Fibonacci-Generator ab 0, 1
}

export function takeEvenFibonacci(limit) {
  // TODO: Lazy mit .filter(...).take(limit).toArray() arbeiten
}

export function createReadOnlyConfig(target) {
  // TODO: Proxy mit get-, set- und deleteProperty-Traps unter Nutzung von Reflect
}
`,
    solutionCode: `export function* fibonacciStream() {
  let a = 0;
  let b = 1;
  while (true) {
    yield a;
    [a, b] = [b, a + b];
  }
}

export function takeEvenFibonacci(limit) {
  if (limit <= 0) return [];
  return fibonacciStream()
    .filter((n) => n % 2 === 0)
    .take(limit)
    .toArray();
}

export function createReadOnlyConfig(target) {
  return new Proxy(target, {
    get(obj, prop, receiver) {
      if (!Reflect.has(obj, prop)) {
        throw new ReferenceError(\`Unbekannte Konfigurations-Property: \${String(prop)}\`);
      }
      return Reflect.get(obj, prop, receiver);
    },
    set() {
      throw new TypeError('Konfiguration ist schreibgeschützt.');
    },
    deleteProperty() {
      throw new TypeError('Konfigurationseinträge dürfen nicht gelöscht werden.');
    },
  });
}
`,
    hints: [
      'Ein Generator-Objekt erbt direkt von `Iterator.prototype`, sodass `.filter()`, `.take()` und `.toArray()` ohne Zwischenarray funktionieren.',
      'Prüfe im `get`-Trap mit `Reflect.has(obj, prop)`, bevor du `Reflect.get(obj, prop, receiver)` aufrufst.',
    ],
    testScript: `
test('mst-1', 'Generator + Iterator Helpers liefern erste gerade Fibonacci-Zahlen lazy', async () => {
  const gen = fibonacciStream();
  assertEqual(gen.next().value, 0);
  assertEqual(gen.next().value, 1);
  assertEqual(gen.next().value, 1);
  assertEqual(gen.next().value, 2);

  assertDeepEqual(takeEvenFibonacci(5), [0, 2, 8, 34, 144]);
  assertDeepEqual(takeEvenFibonacci(0), []);
});

test('mst-2', 'Proxy erlaubt gültige Lesezugriffe, verbietet aber Mutationen und unbekannte Keys', async () => {
  const cfg = createReadOnlyConfig({ apiBase: 'https://api.test', retries: 3 });
  assertEqual(cfg.apiBase, 'https://api.test');
  assertEqual(cfg.retries, 3);

  assertThrows(() => cfg.nichtVorhanden, 'Unbekannter Key muss ReferenceError werfen');
  assertThrows(() => { cfg.retries = 5; }, 'Schreibzugriff muss TypeError werfen');
  assertThrows(() => { delete cfg.apiBase; }, 'Löschen muss TypeError werfen');
});
`,
    relatedCardIds: ['js-mst-02', 'js-mst-03', 'js-mst-04'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator',
    specVersion: 'ES2025',
    verified: true,
  },
  {
    id: 'js-ch-grandmaster',
    language: 'javascript',
    level: 'grandmaster',
    difficulty: 3,
    topic: 'Memory & WeakRef / FinalizationRegistry',
    title: 'Speicherschonender WeakObjectCache',
    description:
      'Implementiere einen GC-freundlichen Objekt-Cache auf Basis von `WeakRef` und `FinalizationRegistry`, der primitive Werte ablehnt, lebende Objekte dereferenziert und verwaiste Einträge bereinigt.',
    instructions: [
      'Implementiere `class WeakObjectCache` mit `#entries = new Map()` und einer `#registry = new FinalizationRegistry(...)`.',
      '`set(key, value)` speichert `new WeakRef(value)` unter `key` (primitive Werte werfen durch `new WeakRef` bzw. explizite Prüfung automatisch `TypeError`) und registriert `value` in `#registry`.',
      '`get(key)` ruft `ref.deref()` auf: Existiert das Zielobjekt noch, gib es zurück; ist `deref()` `undefined`, lösche `key` aus `#entries` und gib `undefined` zurück.',
      '`prune()` entfernt alle Einträge, deren `ref.deref() === undefined`, und gibt die Anzahl entfernter Einträge zurück. `size` liefert die aktuell im Cache vermerkten Keys (nach `prune()`).',
    ],
    starterCode: `export class WeakObjectCache {
  #entries = new Map();
  #registry = new FinalizationRegistry((key) => {
    // TODO: Verwaisten Key nur löschen, falls deref() wirklich undefined liefert
  });

  set(key, value) {
    // TODO: WeakRef anlegen und im Registry registrieren
  }

  get(key) {
    // TODO: deref() prüfen und bei undefined aufräumen
  }

  has(key) {
    return this.get(key) !== undefined;
  }

  prune() {
    // TODO: Alle bereits abgeräumten WeakRefs entfernen und Anzahl zurückgeben
  }

  get size() {
    this.prune();
    return this.#entries.size;
  }
}
`,
    solutionCode: `export class WeakObjectCache {
  #entries = new Map();
  #registry = new FinalizationRegistry((key) => {
    const ref = this.#entries.get(key);
    if (ref && ref.deref() === undefined) {
      this.#entries.delete(key);
    }
  });

  set(key, value) {
    if (value === null || (typeof value !== 'object' && typeof value !== 'function')) {
      throw new TypeError('WeakObjectCache akzeptiert nur Objekte oder Funktionen.');
    }
    const existing = this.#entries.get(key);
    if (existing) {
      this.#registry.unregister(existing);
    }
    const ref = new WeakRef(value);
    this.#entries.set(key, ref);
    this.#registry.register(value, key, ref);
    return this;
  }

  get(key) {
    const ref = this.#entries.get(key);
    if (!ref) return undefined;
    const target = ref.deref();
    if (target === undefined) {
      this.#entries.delete(key);
      return undefined;
    }
    return target;
  }

  has(key) {
    return this.get(key) !== undefined;
  }

  prune() {
    let removed = 0;
    for (const [key, ref] of this.#entries.entries()) {
      if (ref.deref() === undefined) {
        this.#entries.delete(key);
        removed += 1;
      }
    }
    return removed;
  }

  get size() {
    this.prune();
    return this.#entries.size;
  }
}
`,
    hints: [
      'Wenn derselbe `key` mit einem neuen Objekt überschrieben wird, deregistriere die alte Referenz per `#registry.unregister(existing)`, damit der alte Finalizer keinen neueren Eintrag löscht.',
      'Prüfe beim Finalizer zusätzlich `ref.deref() === undefined`, bevor du den Eintrag löschst.',
    ],
    testScript: `
test('gm-1', 'Speichert Objekte schwach und liefert exakt dieselbe Referenz zurück', async () => {
  const cache = new WeakObjectCache();
  const payloadA = { ast: [1, 2, 3] };
  const payloadB = { ast: [4, 5, 6] };

  cache.set('doc-a', payloadA).set('doc-b', payloadB);
  assertEqual(cache.size, 2);
  assertTrue(cache.has('doc-a'));
  assertEqual(cache.get('doc-a'), payloadA);
  assertEqual(cache.get('missing'), undefined);
});

test('gm-2', 'Überschreibt Keys sauber und lehnt primitive Werte mit TypeError ab', async () => {
  const cache = new WeakObjectCache();
  const first = { v: 1 };
  const second = { v: 2 };

  cache.set('k', first);
  cache.set('k', second);
  assertEqual(cache.get('k'), second);
  assertEqual(cache.size, 1);
  assertEqual(cache.prune(), 0);

  assertThrows(() => cache.set('bad', 'string-wert'), 'Primitive müssen TypeError werfen');
  assertThrows(() => cache.set('bad2', null), 'null muss TypeError werfen');
});
`,
    relatedCardIds: ['js-gm-01'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/WeakRef',
    specVersion: 'ES2021',
    verified: true,
  },
];
