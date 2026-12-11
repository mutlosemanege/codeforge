import type { CodeChallenge } from '../../types/domain';

export const TYPESCRIPT_CHALLENGES: readonly CodeChallenge[] = [
  // =========================================================================
  // 1. ASPIRANT
  // =========================================================================
  {
    id: 'ts-ch-aspirant',
    language: 'typescript',
    title: 'Warenkorb & Währungen typsicher berechnen',
    description:
      'Typisiere einen kleinen Warenkorb-Rechner sauber mit Literal-Union, Objekt-Typ (inkl. `readonly` und optionaler Property) sowie einer typisierten Funktion.',
    instructions: [
      'Definiere `export type Currency = \'EUR\' | \'USD\';`.',
      'Definiere `export type CartItem = { readonly id: string; title: string; price: number; discount?: number };`.',
      'Implementiere `export function calcTotal(items: readonly CartItem[], currency: Currency): string`, die alle Endpreise (`Math.max(0, item.price - (item.discount ?? 0))`) summiert und als `"<Betrag mit 2 Nachkommastellen> <Currency>"` zurückgibt (z. B. `"15.00 EUR"`).',
    ],
    starterCode: `// TODO: Ersetze any durch exakte Typen!
export type Currency = any;

export type CartItem = {
  id: any;
  title: any;
  price: any;
};

export function calcTotal(items: any, currency: any): any {
  let total = 0;
  for (const item of items) {
    total += item.price;
  }
  return total.toFixed(2) + ' ' + currency;
}`,
    solutionCode: `export type Currency = 'EUR' | 'USD';

export type CartItem = {
  readonly id: string;
  title: string;
  price: number;
  discount?: number;
};

export function calcTotal(items: readonly CartItem[], currency: Currency): string {
  let total = 0;
  for (const item of items) {
    const rabatt = item.discount ?? 0;
    total += Math.max(0, item.price - rabatt);
  }
  return \`\${total.toFixed(2)} \${currency}\`;
}`,
    hints: [
      'Nutze `item.discount ?? 0`, um das optionale `discount?: number` sicher auf `number` zu bringen.',
      '`readonly id: string` und `readonly CartItem[]` verhindern versehentliche Mutationen.',
    ],
    difficulty: 1,
    level: 'aspirant',
    topic: 'Grundlagen & Union Types',
    typeCheckSnippets: {
      valid: [
        `const _aspValid1: string = calcTotal([{ id: 'p1', title: 'Buch', price: 20, discount: 5 }], 'EUR');`,
        `const _aspValid2: CartItem = { id: 'p2', title: 'Stift', price: 3.5 };`,
      ],
      invalid: [
        `const _aspBadCurr = calcTotal([], 'GBP');`,
        `const _aspRoItem: CartItem = { id: 'p3', title: 'Test', price: 10 }; _aspRoItem.id = 'neu';`,
        `const _aspMissingPrice: CartItem = { id: 'p4', title: 'Ohne Preis' };`,
      ],
    },
    testScript: `
test('ts-asp-1', 'Leerer Warenkorb ergibt 0.00 EUR', () => {
  assertEqual(calcTotal([], 'EUR'), '0.00 EUR');
});

test('ts-asp-2', 'Berechnet Summe mit optionalem Rabatt korrekt', () => {
  const items = [
    { id: '1', title: 'Tastatur', price: 89.5, discount: 10 },
    { id: '2', title: 'Maus', price: 25 },
  ];
  assertEqual(calcTotal(items, 'EUR'), '104.50 EUR');
});

test('ts-asp-3', 'Unterstützt USD und begrenzt Rabatt auf minimal 0', () => {
  const items = [{ id: '3', title: 'Sticker', price: 4, discount: 10 }];
  assertEqual(calcTotal(items, 'USD'), '0.00 USD');
});
`,
    relatedCardIds: ['ts-asp-01', 'ts-asp-05', 'ts-asp-06', 'ts-asp-07', 'ts-asp-08', 'ts-asp-09'],
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/everyday-types.html',
    specVersion: 'TypeScript 5.8',
    verified: true,
  },

  // =========================================================================
  // 2. APPRENTICE
  // =========================================================================
  {
    id: 'ts-ch-apprentice',
    language: 'typescript',
    title: 'Discriminated Union & Generisches pickByKey',
    description:
      'Kombiniere eine Discriminated Union (`ApiResult<T>`) mit Exhaustiveness Checking (`never`) und schreibe einen generischen Feld-Extraktor mit `K extends keyof T`.',
    instructions: [
      'Definiere `export type ApiResult<T> = { status: \'ok\'; data: T } | { status: \'error\'; message: string } | { status: \'loading\' };`.',
      'Implementiere `export function formatResult<T>(res: ApiResult<T>, formatData: (value: T) => string): string` mit `switch (res.status)` und `never`-Check im `default`-Zweig (`loading` -> `"Lädt..."`, `error` -> `"Fehler: <message>"`, `ok` -> `formatData(res.data)`).',
      'Implementiere `export function pickByKey<T, K extends keyof T>(items: readonly T[], key: K): Array<T[K]>`, die aus jedem Objekt den Wert `item[key]` extrahiert.',
    ],
    starterCode: `export type ApiResult<T> = {
  status: string;
  data?: T;
  message?: string;
};

export function formatResult<T>(
  res: ApiResult<T>,
  formatData: (value: T) => string
): string {
  // TODO: switch über res.status mit Exhaustiveness Check (never)
  return '';
}

export function pickByKey(items: any[], key: string): any[] {
  // TODO: Generics <T, K extends keyof T> ergänzen
  return items.map((item) => item[key]);
}`,
    solutionCode: `export type ApiResult<T> =
  | { status: 'ok'; data: T }
  | { status: 'error'; message: string }
  | { status: 'loading' };

function assertNever(value: never): never {
  throw new Error('Unbekannter Status: ' + String(value));
}

export function formatResult<T>(
  res: ApiResult<T>,
  formatData: (value: T) => string
): string {
  switch (res.status) {
    case 'loading':
      return 'Lädt...';
    case 'error':
      return \`Fehler: \${res.message}\`;
    case 'ok':
      return formatData(res.data);
    default:
      return assertNever(res);
  }
}

export function pickByKey<T, K extends keyof T>(
  items: readonly T[],
  key: K
): Array<T[K]> {
  return items.map((item) => item[key]);
}`,
    hints: [
      'Trenne die Union in drei klare Objekt-Varianten anhand von `status`.',
      'Der Rückgabetyp von `pickByKey` ist `Array<T[K]>` (oder `T[K][]`).',
    ],
    difficulty: 1,
    level: 'apprentice',
    topic: 'Discriminated Unions & Generics',
    typeCheckSnippets: {
      valid: [
        `const _appOk: ApiResult<number> = { status: 'ok', data: 42 }; const _appMsg: string = formatResult(_appOk, (n) => String(n));`,
        `const _appIds: number[] = pickByKey([{ id: 1, name: 'Ada' }], 'id');`,
      ],
      invalid: [
        `const _appBadKey = pickByKey([{ id: 1, name: 'Ada' }], 'nonExistent');`,
        `const _appBadUnion: ApiResult<number> = { status: 'ok', message: 'falsch' };`,
      ],
    },
    testScript: `
test('ts-app-1', 'formatResult verarbeitet alle 3 Discriminated-Union-Zweige', () => {
  assertEqual(formatResult({ status: 'loading' }, () => ''), 'Lädt...');
  assertEqual(formatResult({ status: 'error', message: 'Timeout' }, () => ''), 'Fehler: Timeout');
  assertEqual(formatResult({ status: 'ok', data: 7 }, (n) => \`#\${n}\`), '#7');
});

test('ts-app-2', 'pickByKey extrahiert das gewünschte Feld typsicher', () => {
  const users = [
    { id: 1, name: 'Ada' },
    { id: 2, name: 'Grace' },
  ];
  assertDeepEqual(pickByKey(users, 'name'), ['Ada', 'Grace']);
  assertDeepEqual(pickByKey(users, 'id'), [1, 2]);
});
`,
    relatedCardIds: ['ts-app-04', 'ts-app-05', 'ts-app-07', 'ts-app-08', 'ts-app-09'],
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions',
    specVersion: 'TypeScript 5.8',
    verified: true,
  },

  // =========================================================================
  // 3. ADEPT
  // =========================================================================
  {
    id: 'ts-ch-adept',
    language: 'typescript',
    title: 'Type Predicate, Utility Types & satisfies',
    description:
      'Baue einen sicheren Type Guard (`isAdmin`), leite abgeleitete DTO-Typen mit `Omit`/`Partial`/`Pick` ab und sichere eine Rollen-Map mit `satisfies`.',
    instructions: [
      'Definiere `export interface User { id: string; name: string; role: \'admin\' | \'member\'; email?: string }`.',
      'Definiere `export type PublicUser = Omit<User, \'email\'>;` und `export type UserPatch = Partial<Pick<User, \'name\' | \'email\'>>;`.',
      'Exportiere `export const ROLE_LABELS = { admin: \'Administrator\', member: \'Mitglied\' } satisfies Record<User[\'role\'], string>;`.',
      'Implementiere `export function isAdmin(value: unknown): value is User & { role: \'admin\' }`, die zur Laufzeit prüft, ob `value` ein Objekt ungleich `null` mit Strings `id` & `name` und `role === \'admin\'` ist.',
      'Implementiere `export function applyUserPatch(user: User, patch: UserPatch): User`, die ein neues User-Objekt mit übernommenen Änderungen zurückgibt.',
    ],
    starterCode: `export interface User {
  id: string;
  name: string;
  role: 'admin' | 'member';
  email?: string;
}

export type PublicUser = any;
export type UserPatch = any;

export const ROLE_LABELS = {
  admin: 'Administrator',
  member: 'Mitglied',
};

export function isAdmin(value: unknown): boolean {
  // TODO: Type Predicate ergänzen und sicher auf Objekt/Properties prüfen
  return false;
}

export function applyUserPatch(user: User, patch: UserPatch): User {
  return { ...user };
}`,
    solutionCode: `export interface User {
  id: string;
  name: string;
  role: 'admin' | 'member';
  email?: string;
}

export type PublicUser = Omit<User, 'email'>;
export type UserPatch = Partial<Pick<User, 'name' | 'email'>>;

export const ROLE_LABELS = {
  admin: 'Administrator',
  member: 'Mitglied',
} satisfies Record<User['role'], string>;

export function isAdmin(value: unknown): value is User & { role: 'admin' } {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    candidate.role === 'admin'
  );
}

export function applyUserPatch(user: User, patch: UserPatch): User {
  return {
    ...user,
    ...patch,
  };
}`,
    hints: [
      'Vergiss bei `isAdmin` nicht die Prüfung `typeof value === "object" && value !== null`.',
      'Mit `satisfies Record<User["role"], string>` wird geprüft, dass alle Rollen abgedeckt sind, ohne die genauen Literal-Typen wegzuwerfen.',
    ],
    difficulty: 2,
    level: 'adept',
    topic: 'Type Guards & Utility Types',
    typeCheckSnippets: {
      valid: [
        `const _adpUnknown: unknown = { id: '1', name: 'Ada', role: 'admin' }; if (isAdmin(_adpUnknown)) { const _r: 'admin' = _adpUnknown.role; const _n: string = _adpUnknown.name; }`,
        `const _adpLabel: string = ROLE_LABELS.admin; const _adpPatch: UserPatch = { name: 'Neu' };`,
      ],
      invalid: [
        `const _adpBadPublic: PublicUser = { id: '1', name: 'Ada', role: 'member', email: 'a@b.de' };`,
        `const _adpBadPatch: UserPatch = { id: '2' };`,
        `const _adpBadRole = ROLE_LABELS.guest;`,
      ],
    },
    testScript: `
test('ts-adp-1', 'isAdmin erkennt gültige Admins und weist Nicht-Admins/null ab', () => {
  assertTrue(isAdmin({ id: 'u1', name: 'Ada', role: 'admin' }));
  assertTrue(!isAdmin({ id: 'u2', name: 'Bob', role: 'member' }));
  assertTrue(!isAdmin(null));
  assertTrue(!isAdmin('admin'));
  assertTrue(!isAdmin({ role: 'admin' }));
});

test('ts-adp-2', 'applyUserPatch aktualisiert nur angegebene Felder immutabel', () => {
  const orig = { id: 'u1', name: 'Ada', role: 'admin' };
  const updated = applyUserPatch(orig, { name: 'Ada Lovelace', email: 'ada@example.org' });
  assertDeepEqual(updated, { id: 'u1', name: 'Ada Lovelace', role: 'admin', email: 'ada@example.org' });
  assertEqual(orig.name, 'Ada');
});

test('ts-adp-3', 'ROLE_LABELS liefert deutsche Rollenbezeichnungen', () => {
  assertEqual(ROLE_LABELS.admin, 'Administrator');
  assertEqual(ROLE_LABELS.member, 'Mitglied');
});
`,
    relatedCardIds: ['ts-adp-01', 'ts-adp-03', 'ts-adp-04', 'ts-adp-06'],
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates',
    specVersion: 'TypeScript 5.8',
    verified: true,
  },

  // =========================================================================
  // 4. SPECIALIST
  // =========================================================================
  {
    id: 'ts-ch-specialist',
    language: 'typescript',
    title: 'Mapped Type mit Key Remapping & Event-Dispatcher',
    description:
      'Erstelle einen generischen Event-Dispatcher, dessen Handler-Objekt per Key Remapping und Template Literal Type automatisch `on<CapitalizedEvent>`-Namen erzeugt.',
    instructions: [
      'Definiere `export type EventMap = Record<string, unknown>;`.',
      'Definiere den Mapped Type `export type EventHandlers<E extends EventMap> = { [K in keyof E & string as \`on\${Capitalize<K>}\`]?: (payload: E[K]) => void };`.',
      'Definiere `export type UnwrapPromise<T> = T extends Promise<infer U> ? U : T;`.',
      'Implementiere `export function createEmitter<E extends EventMap>(handlers: EventHandlers<E>): { emit: <K extends keyof E & string>(event: K, payload: E[K]) => boolean }`: `emit` baut den Schlüssel `on` + Großbuchstabe + Rest, ruft den Handler (falls vorhanden) mit `payload` auf und gibt `true` zurück, sonst `false`.',
    ],
    starterCode: `export type EventMap = Record<string, unknown>;

// TODO: Mapped Type mit \`on\${Capitalize<K>}\` Key Remapping
export type EventHandlers<E extends EventMap> = Record<string, any>;

// TODO: Conditional Type mit infer
export type UnwrapPromise<T> = T;

export function createEmitter<E extends EventMap>(handlers: EventHandlers<E>) {
  return {
    emit<K extends keyof E & string>(event: K, payload: E[K]): boolean {
      // TODO: Handler-Key berechnen und aufrufen
      return false;
    },
  };
}`,
    solutionCode: `export type EventMap = Record<string, unknown>;

export type EventHandlers<E extends EventMap> = {
  [K in keyof E & string as \`on\${Capitalize<K>}\`]?: (payload: E[K]) => void;
};

export type UnwrapPromise<T> = T extends Promise<infer U> ? U : T;

export function createEmitter<E extends EventMap>(handlers: EventHandlers<E>): {
  emit: <K extends keyof E & string>(event: K, payload: E[K]) => boolean;
} {
  return {
    emit<K extends keyof E & string>(event: K, payload: E[K]): boolean {
      const key = \`on\${event.charAt(0).toUpperCase()}\${event.slice(1)}\` as keyof EventHandlers<E>;
      const handler = handlers[key] as ((data: E[K]) => void) | undefined;
      if (!handler) {
        return false;
      }
      handler(payload);
      return true;
    },
  };
}`,
    hints: [
      'Verwende `keyof E & string`, damit `Capitalize<K>` nicht über `symbol | number` stolpert.',
      'Im Laufzeit-Code kannst du `event.charAt(0).toUpperCase() + event.slice(1)` nutzen.',
    ],
    difficulty: 2,
    level: 'specialist',
    topic: 'Mapped Types & Template Literals',
    typeCheckSnippets: {
      valid: [
        `type _SpcEvents = { login: { userId: string }; ping: number }; const _spcEm = createEmitter<_SpcEvents>({ onLogin: (p) => { const _uid: string = p.userId; } }); const _spcSent: boolean = _spcEm.emit('login', { userId: 'u1' });`,
        `const _spcUnwrapped: number = 123 as UnwrapPromise<Promise<number>>;`,
      ],
      invalid: [
        `const _spcBadPayload = createEmitter<{ click: number }>({ onClick: (p: string) => { void p; } });`,
        `createEmitter<{ click: number }>({ onClick: () => {} }).emit('click', 'kein-number');`,
        `const _spcBadKey = createEmitter<{ click: number }>({ onUnknown: () => {} });`,
      ],
    },
    testScript: `
test('ts-spc-1', 'createEmitter ruft passenden on<Event>-Handler mit Payload auf', () => {
  let received = null;
  const emitter = createEmitter({
    onLogin: (payload) => {
      received = payload;
    },
  });
  const handled = emitter.emit('login', { userId: '42' });
  assertTrue(handled);
  assertDeepEqual(received, { userId: '42' });
});

test('ts-spc-2', 'createEmitter gibt false zurück, wenn kein Handler registriert ist', () => {
  const emitter = createEmitter({});
  assertEqual(emitter.emit('logout', undefined), false);
});
`,
    relatedCardIds: ['ts-spc-01', 'ts-spc-03', 'ts-spc-04', 'ts-spc-05', 'ts-spc-06'],
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/mapped-types.html#key-remapping-via-as',
    specVersion: 'TypeScript 5.8',
    verified: true,
  },

  // =========================================================================
  // MASTER
  // =========================================================================
  {
    id: 'ts-ch-master',
    language: 'typescript',
    title: 'Template-Literal-Parser, NoInfer & Branded Types',
    description:
      'Kombiniere rekursive Template-Literal-Parser (`infer`), `NoInfer<T>` gegen Typ-Aufweitung und ein `unique symbol` für nominale `UserId`s.',
    instructions: [
      'Definiere `ExtractParamNames<T extends string>` und `export type RouteParams<T extends string>` mit `[ExtractParamNames<T>] extends [never] ? Record<string, never> : { [K in ExtractParamNames<T>]: string }`.',
      'Implementiere `export function buildRoute<const Path extends string>(pattern: Path, params: NoInfer<RouteParams<Path>>): string`, die jeden `:param`-Platzhalter durch `params[param]` ersetzt.',
      'Definiere `declare const UserIdBrand: unique symbol;` und `export type UserId = string & { readonly [UserIdBrand]: true };`.',
      'Implementiere `export function createUserId(raw: string): UserId`, die bei leerem/Whitespace-String einen `Error` wirft und sonst den getrimmten Wert als `UserId` zurückgibt.',
    ],
    starterCode: `// TODO: Rekursiven Template-Literal-Parser für :param bauen
export type RouteParams<T extends string> = Record<string, string>;

export function buildRoute<const Path extends string>(
  pattern: Path,
  params: RouteParams<Path>
): string {
  // TODO: NoInfer<RouteParams<Path>> nutzen und Platzhalter ersetzen
  return pattern;
}

// TODO: Branded Type mit unique symbol
export type UserId = string;

export function createUserId(raw: string): UserId {
  return raw;
}`,
    solutionCode: `type ExtractParamNames<T extends string> =
  T extends \`\${string}:\${infer Param}/\${infer Rest}\`
    ? Param | ExtractParamNames<\`/\${Rest}\`>
    : T extends \`\${string}:\${infer Param}\`
      ? Param
      : never;

export type RouteParams<T extends string> = [ExtractParamNames<T>] extends [never]
  ? Record<string, never>
  : { [K in ExtractParamNames<T>]: string };

export function buildRoute<const Path extends string>(
  pattern: Path,
  params: NoInfer<RouteParams<Path>>
): string {
  const paramMap = params as Record<string, string>;
  return pattern.replace(/:([A-Za-z0-9_]+)/g, (_match, key: string) => {
    const value = paramMap[key];
    return value ?? \`:\${key}\`;
  });
}

declare const UserIdBrand: unique symbol;
export type UserId = string & { readonly [UserIdBrand]: true };

export function createUserId(raw: string): UserId {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    throw new Error('UserId darf nicht leer sein');
  }
  return trimmed as UserId;
}`,
    hints: [
      'Nutze `[ExtractParamNames<T>] extends [never]` (nicht distributiv!), damit statische Routen ohne `:param` auf `Record<string, never>` abbilden.',
      'Regulärer Ausdruck `/:([A-Za-z0-9_]+)/g` ersetzt alle `:key`-Segmente zuverlässig.',
    ],
    difficulty: 3,
    level: 'master',
    topic: 'Template-Literal-Parser & Nominal Typing',
    typeCheckSnippets: {
      valid: [
        `const _mstUrl: string = buildRoute('/users/:userId/posts/:postId', { userId: '7', postId: '99' });`,
        `const _mstStatic: string = buildRoute('/health', {});`,
        `const _mstUid: UserId = createUserId('usr_42');`,
      ],
      invalid: [
        `const _mstWrongParam = buildRoute('/users/:id', { userId: '1' });`,
        `const _mstWrongValType = buildRoute('/users/:id', { id: 123 });`,
        `const _mstUnbranded: UserId = 'usr_42';`,
      ],
    },
    testScript: `
test('ts-mst-1', 'buildRoute ersetzt mehrere Pfadparameter korrekt', () => {
  const url = buildRoute('/users/:userId/posts/:postId', { userId: '7', postId: '99' });
  assertEqual(url, '/users/7/posts/99');
});

test('ts-mst-2', 'buildRoute lässt statische Pfade unverändert', () => {
  assertEqual(buildRoute('/api/health', {}), '/api/health');
});

test('ts-mst-3', 'createUserId trimmt gültige IDs und wirft bei leerem String', () => {
  assertEqual(createUserId('  usr_99 '), 'usr_99');
  assertThrows(() => createUserId('   '));
});
`,
    relatedCardIds: ['ts-mst-01', 'ts-mst-03', 'ts-mst-04', 'ts-mst-05'],
    docUrl: 'https://www.typescriptlang.org/docs/handbook/2/template-literal-types.html#inference-with-template-literals',
    specVersion: 'TypeScript 5.4+',
    verified: true,
  },

  // =========================================================================
  // GRANDMASTER
  // =========================================================================
  {
    id: 'ts-ch-grandmaster',
    language: 'typescript',
    title: 'Variadic Tuple Types & Variance Annotations',
    description:
      'Nutze explizite Variance Annotations (`in`, `out`) für funktionale Schnittstellen sowie Variadic Tuple Types (`[...A, ...B]`, `Tail<T>`) für verlustfreie Tupel-Operationen.',
    instructions: [
      'Definiere `export type Producer<out T> = () => T;`, `export type Consumer<in T> = (value: T) => void;` und `export type Mapper<in A, out B> = (input: A) => B;`.',
      'Definiere `export type Tail<T extends readonly unknown[]> = T extends readonly [unknown, ...infer Rest] ? Rest : [];`.',
      'Implementiere `export function concatTuples<const A extends readonly unknown[], const B extends readonly unknown[]>(a: A, b: B): [...A, ...B]`.',
      'Implementiere `export function mapWithConsumer<A, B>(producer: Producer<A>, mapper: Mapper<A, B>, consumer: Consumer<B>): B`, die `producer()` ausführt, das Ergebnis durch `mapper` schickt, an `consumer` übergibt und zurückgibt.',
    ],
    starterCode: `// TODO: out / in Variance Annotations ergänzen
export type Producer<T> = () => T;
export type Consumer<T> = (value: T) => void;
export type Mapper<A, B> = (input: A) => B;

// TODO: Tail mit Variadic Tuple + infer
export type Tail<T extends readonly unknown[]> = unknown[];

export function concatTuples<A extends readonly unknown[], B extends readonly unknown[]>(
  a: A,
  b: B
): unknown[] {
  return [...a, ...b];
}

export function mapWithConsumer<A, B>(
  producer: Producer<A>,
  mapper: Mapper<A, B>,
  consumer: Consumer<B>
): B {
  // TODO: Pipeline ausführen
  return mapper(producer());
}`,
    solutionCode: `export type Producer<out T> = () => T;
export type Consumer<in T> = (value: T) => void;
export type Mapper<in A, out B> = (input: A) => B;

export type Tail<T extends readonly unknown[]> =
  T extends readonly [unknown, ...infer Rest] ? Rest : [];

export function concatTuples<
  const A extends readonly unknown[],
  const B extends readonly unknown[]
>(a: A, b: B): [...A, ...B] {
  return [...a, ...b];
}

export function mapWithConsumer<A, B>(
  producer: Producer<A>,
  mapper: Mapper<A, B>,
  consumer: Consumer<B>
): B {
  const result = mapper(producer());
  consumer(result);
  return result;
}`,
    hints: [
      '`out T` erlaubt Kovarianz (Rückgabeposition), `in T` erzwingt Kontravarianz (Parameterposition).',
      'Mit `<const A extends readonly unknown[], const B extends readonly unknown[]>` bleiben Literal-Tupel wie `[1, "a"]` und `[true]` als `[1, "a", true]` erhalten.',
    ],
    difficulty: 3,
    level: 'grandmaster',
    topic: 'Variadic Tuples & Variance',
    typeCheckSnippets: {
      valid: [
        `const _gmProdSub: Producer<'ok'> = () => 'ok'; const _gmProdSup: Producer<string> = _gmProdSub;`,
        `const _gmConsSup: Consumer<string | number> = (_v) => { void _v; }; const _gmConsSub: Consumer<string> = _gmConsSup;`,
        `const _gmMerged: [1, 'a', true] = concatTuples([1, 'a'], [true]); const _gmTail: Tail<[number, string, boolean]> = ['x', false];`,
      ],
      invalid: [
        `const _gmProdWide: Producer<string> = () => 'x'; const _gmProdNarrow: Producer<'ok'> = _gmProdWide;`,
        `const _gmConsNarrow: Consumer<string> = (_s) => { void _s; }; const _gmConsWide: Consumer<string | number> = _gmConsNarrow;`,
        `const _gmBadMerged: [number, string] = concatTuples([1, 'a'], [true]);`,
      ],
    },
    testScript: `
test('ts-gm-1', 'concatTuples verbindet zwei Tupel in exakter Reihenfolge', () => {
  assertDeepEqual(concatTuples([1, 'a'], [true]), [1, 'a', true]);
  assertDeepEqual(concatTuples([], ['ende']), ['ende']);
});

test('ts-gm-2', 'mapWithConsumer ruft producer -> mapper -> consumer in Kette auf', () => {
  let consumed = null;
  const output = mapWithConsumer(
    () => 21,
    (n) => n * 2,
    (val) => {
      consumed = val;
    }
  );
  assertEqual(output, 42);
  assertEqual(consumed, 42);
});
`,
    relatedCardIds: ['ts-gm-01', 'ts-gm-02', 'ts-gm-03'],
    docUrl: 'https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-7.html#optional-variance-annotations-for-type-parameters',
    specVersion: 'TypeScript 5.8',
    verified: true,
  },
];
