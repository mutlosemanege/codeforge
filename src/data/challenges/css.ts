import type { CodeChallenge } from '../../types/domain';

export const CSS_CHALLENGES: readonly CodeChallenge[] = [
  {
    id: 'css-ch-aspirant',
    language: 'css',
    level: 'aspirant',
    topic: 'Box-Modell & Pseudo-Elemente',
    title: 'Profilkarte mit border-box & ::before-Badge',
    description:
      'Formatiere eine Profilkarte so, dass sie trotz Innenabstand und Rahmen exakt 280px breit bleibt, runde Ecken besitzt und ein dekoratives Pseudo-Element vor dem Titel anzeigt.',
    instructions: [
      'Gib `.profile-card` `box-sizing: border-box`, `width: 280px`, `padding: 20px`, `border: 4px solid #3b82f6` und `border-radius: 12px`.',
      'Setze `.badge` auf `display: inline-block` mit `padding: 4px 10px`.',
      'Erzeuge über `.card-title::before` ein Pseudo-Element mit nicht-leerem `content` (z. B. `"★ "`).',
    ],
    starterCode: `.profile-card {
  /* TODO: box-sizing, width, padding, border, border-radius */
}

.badge {
  /* TODO: display: inline-block */
}

/* TODO: .card-title::before mit content */
`,
    solutionCode: `.profile-card {
  box-sizing: border-box;
  width: 280px;
  padding: 20px;
  border: 4px solid #3b82f6;
  border-radius: 12px;
}

.badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 9999px;
}

.card-title::before {
  content: "★ ";
}`,
    hints: [
      'Ohne `box-sizing: border-box` addiert der Browser 40px Padding + 8px Border auf 280px auf (= 328px).',
      'Ein `::before`-Pseudo-Element erscheint erst im DOM, wenn `content` gesetzt ist.',
    ],
    difficulty: 1,
    htmlFixture: `<article class="profile-card">
  <span class="badge">Neu</span>
  <h2 class="card-title">Box-Modell</h2>
  <p class="card-text">Saubere Breite trotz Innenabstand.</p>
</article>`,
    testScript: `
test('card-box-sizing', '.profile-card bleibt dank border-box exakt 280px breit', () => {
  const card = root.querySelector('.profile-card');
  assertTrue(Boolean(card), '.profile-card fehlt im Fixture');
  const cs = getComputedStyle(card);
  assertEqual(cs.boxSizing, 'border-box', 'box-sizing muss border-box sein');
  assertEqual(Math.round(getBoundingClientRect(card).width), 280, 'Gesamtbreite muss exakt 280px sein');
});

test('card-spacing-radius', '.profile-card hat 20px Padding, 4px Border und 12px Radius', () => {
  const card = root.querySelector('.profile-card');
  const cs = getComputedStyle(card);
  assertEqual(cs.paddingTop, '20px', 'padding-top muss 20px sein');
  assertEqual(cs.borderTopWidth, '4px', 'border-width muss 4px sein');
  assertEqual(cs.borderTopLeftRadius, '12px', 'border-radius muss 12px sein');
});

test('badge-inline-block', '.badge nutzt display: inline-block', () => {
  const badge = root.querySelector('.badge');
  assertTrue(Boolean(badge), '.badge fehlt im Fixture');
  assertEqual(getComputedStyle(badge).display, 'inline-block', 'display muss inline-block sein');
});

test('title-before-content', '.card-title::before rendert sichtbaren content', () => {
  const title = root.querySelector('.card-title');
  assertTrue(Boolean(title), '.card-title fehlt im Fixture');
  const before = window.getComputedStyle(title, '::before');
  assertTrue(
    before.content !== 'none' && before.content !== 'normal' && before.content !== '""' && before.content.length > 2,
    'content auf .card-title::before fehlt oder ist leer'
  );
});
`,
    relatedCardIds: ['css-asp-01', 'css-asp-02', 'css-asp-03', 'css-asp-04', 'css-asp-07', 'css-asp-09'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/box-sizing',
    specVersion: 'CSS Box Sizing Level 3',
    verified: true,
  },
  {
    id: 'css-ch-apprentice',
    language: 'css',
    level: 'apprentice',
    topic: 'Flexbox, Grid & Custom Properties',
    title: 'Flex-Toolbar & 3-spaltiges Grid-Raster',
    description:
      'Baue ein Layout mit zentral definierter `--gap-md`-Variable, einer zentrierten Flexbox-Toolbar und einem dreispaltigen CSS-Grid.',
    instructions: [
      'Definiere auf `.layout` die Custom Property `--gap-md: 16px;`.',
      'Mache `.toolbar` zum Flex-Container (`display: flex`) mit `justify-content: space-between`, `align-items: center` und `gap: var(--gap-md)`.',
      'Mache `.card-grid` zum Grid-Container (`display: grid`) mit 3 gleich breiten Spalten (`repeat(3, minmax(0, 1fr))`) und `gap: var(--gap-md)`.',
    ],
    starterCode: `.layout {
  /* TODO: --gap-md: 16px; */
}

.toolbar {
  /* TODO: Flexbox-Ausrichtung mit var(--gap-md) */
}

.card-grid {
  /* TODO: 3 gleich breite Grid-Spalten mit var(--gap-md) */
}
`,
    solutionCode: `.layout {
  --gap-md: 16px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--gap-md);
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--gap-md);
}`,
    hints: [
      'Custom Properties werden mit zwei Bindestrichen definiert (`--gap-md: 16px;`) und mit `var(--gap-md)` ausgelesen.',
      'Im Grid erzeugt `repeat(3, minmax(0, 1fr))` drei exakt gleich breite Spalten.',
    ],
    difficulty: 1,
    htmlFixture: `<div class="layout" style="width: 640px;">
  <header class="toolbar">
    <span class="brand">CodeForge</span>
    <nav class="nav"><a href="#a">Start</a><a href="#b">Tests</a></nav>
  </header>
  <section class="card-grid">
    <div class="tile">1</div>
    <div class="tile">2</div>
    <div class="tile">3</div>
  </section>
</div>`,
    testScript: `
test('custom-prop-gap', '.layout definiert --gap-md als 16px', () => {
  const layout = root.querySelector('.layout');
  assertEqual(getComputedStyle(layout).getPropertyValue('--gap-md').trim(), '16px', '--gap-md muss 16px sein');
});

test('toolbar-flex', '.toolbar richtet Marke und Navigation per Flexbox aus', () => {
  const toolbar = root.querySelector('.toolbar');
  const cs = getComputedStyle(toolbar);
  assertEqual(cs.display, 'flex', 'display muss flex sein');
  assertEqual(cs.justifyContent, 'space-between', 'justify-content muss space-between sein');
  assertEqual(cs.alignItems, 'center', 'align-items muss center sein');
  assertEqual(cs.columnGap, '16px', 'gap muss 16px (var(--gap-md)) sein');
});

test('grid-three-columns', '.card-grid ordnet 3 Tiles gleich breit nebeneinander an', () => {
  const grid = root.querySelector('.card-grid');
  const cs = getComputedStyle(grid);
  assertEqual(cs.display, 'grid', 'display muss grid sein');
  assertEqual(cs.columnGap, '16px', 'Grid-Gap muss 16px sein');
  const tiles = root.querySelectorAll('.tile');
  assertEqual(tiles.length, 3, 'Erwarte 3 .tile-Elemente');
  const r0 = getBoundingClientRect(tiles[0]);
  const r1 = getBoundingClientRect(tiles[1]);
  const r2 = getBoundingClientRect(tiles[2]);
  assertTrue(Math.abs(r0.top - r1.top) < 1 && Math.abs(r1.top - r2.top) < 1, 'Alle 3 Tiles müssen in derselben Zeile stehen');
  assertTrue(r1.left > r0.right && r2.left > r1.right, 'Tiles müssen von links nach rechts nebeneinander liegen');
  assertTrue(Math.abs(r0.width - r1.width) < 2 && Math.abs(r1.width - r2.width) < 2, 'Alle 3 Spalten müssen gleich breit sein');
});
`,
    relatedCardIds: ['css-app-01', 'css-app-03', 'css-app-07'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout/Basic_concepts_of_grid_layout',
    specVersion: 'CSS Grid Level 1 / Flexbox Level 1',
    verified: true,
  },
  {
    id: 'css-ch-adept',
    language: 'css',
    level: 'adept',
    topic: ':where(), :has(), Logische Properties & aspect-ratio',
    title: 'Interaktive Karte mit :has(), :where() & aspect-ratio',
    description:
      'Style Statuskarten mit 0-Spezifität per `:where()`, logischen Padding-Eigenschaften, einem 16:9-Thumbnail und automatischer Hervorhebung per `:has()`.',
    instructions: [
      'Setze auf `:where(.panel)` `padding-inline: 24px`, `padding-block: 16px` und `border: 2px solid #cbd5e1`.',
      'Gib `.thumb` `width: 160px` und `aspect-ratio: 16 / 9`.',
      'Hebe jedes `.panel`, das eine abgehakte Checkbox (`.panel-check:checked`) enthält, mit `:has()` per `border-color: #2563eb` hervor.',
    ],
    starterCode: `:where(.panel) {
  /* TODO: padding-inline, padding-block, border */
}

.thumb {
  /* TODO: width: 160px und aspect-ratio: 16 / 9 */
}

/* TODO: .panel:has(.panel-check:checked) -> border-color: #2563eb */
`,
    solutionCode: `:where(.panel) {
  padding-inline: 24px;
  padding-block: 16px;
  border: 2px solid #cbd5e1;
}

.thumb {
  width: 160px;
  aspect-ratio: 16 / 9;
}

.panel:has(.panel-check:checked) {
  border-color: #2563eb;
}`,
    hints: [
      '`:where(.panel)` hat Spezifität 0, sodass `.panel:has(...)` garantiert ohne Konflikte überschreibt.',
      'Bei `width: 160px` und `aspect-ratio: 16 / 9` berechnet der Browser automatisch `90px` Höhe.',
    ],
    difficulty: 2,
    htmlFixture: `<div class="panel-list" style="width: 480px;">
  <article class="panel panel-active">
    <input class="panel-check" type="checkbox" checked />
    <h3>Aktivierte Karte</h3>
    <div class="thumb">16:9</div>
  </article>
  <article class="panel panel-idle">
    <h3>Normale Karte</h3>
    <div class="thumb">16:9</div>
  </article>
</div>`,
    testScript: `
test('logical-padding', 'Logische Padding-Eigenschaften wirken auf .panel', () => {
  const panel = root.querySelector('.panel-idle');
  const cs = getComputedStyle(panel);
  assertEqual(cs.paddingLeft, '24px', 'padding-inline: 24px muss 24px links ergeben');
  assertEqual(cs.paddingTop, '16px', 'padding-block: 16px muss 16px oben ergeben');
});

test('aspect-ratio-16-9', '.thumb behält 16:9 (160x90)', () => {
  const thumb = root.querySelector('.thumb');
  const rect = getBoundingClientRect(thumb);
  assertEqual(Math.round(rect.width), 160, 'Breite muss 160px sein');
  assertEqual(Math.round(rect.height), 90, 'Höhe muss bei 16/9 exakt 90px sein');
});

test('has-checked-highlight', '.panel:has(.panel-check:checked) färbt nur das aktive Panel blau', () => {
  const activePanel = root.querySelector('.panel-active');
  const idlePanel = root.querySelector('.panel-idle');
  assertEqual(getComputedStyle(activePanel).borderTopColor, 'rgb(37, 99, 235)', 'Aktives Panel muss border-color #2563eb erhalten');
  assertEqual(getComputedStyle(idlePanel).borderTopColor, 'rgb(203, 213, 225)', 'Normales Panel muss Standardfarbe #cbd5e1 behalten');
});
`,
    relatedCardIds: ['css-ade-03', 'css-ade-04', 'css-ade-05', 'css-ade-06'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/:has',
    specVersion: 'Selectors Level 4 / CSS Logical Properties',
    verified: true,
  },
  {
    id: 'css-ch-specialist',
    language: 'css',
    level: 'specialist',
    topic: 'Cascade Layers & Container Queries',
    title: '@layer-Priorität & @container-Widget',
    description:
      'Nutze Cascade Layers, um einen hochspezifischen Basis-Selektor gezielt zu überstimmen, und schalte ein Widget per Container Size Query um.',
    instructions: [
      'Deklariere oben die Layer-Reihenfolge `@layer base, overrides;`.',
      'Setze in `@layer base` auf `div.widget-shell article.widget` `border-style: solid; border-width: 1px; border-color: #3b82f6;` und in `@layer overrides` auf `.widget` `border-width: 4px;` (auch wenn `@layer overrides` vor `@layer base` steht!).',
      'Aktiviere auf `.widget-shell` `container-type: inline-size;`.',
      'Formatiere `.widget-body` standardmäßig als `display: flex; flex-direction: column;` und schalte ab `@container (min-width: 360px)` auf `flex-direction: row;` um.',
    ],
    starterCode: `/* TODO: @layer base, overrides; */

@layer overrides {
  /* TODO: .widget mit border-width: 4px */
}

@layer base {
  div.widget-shell article.widget {
    border-style: solid;
    border-width: 1px;
    border-color: #3b82f6;
  }
}

.widget-shell {
  /* TODO: container-type: inline-size; */
}

.widget-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* TODO: @container (min-width: 360px) -> .widget-body { flex-direction: row; } */
`,
    solutionCode: `@layer base, overrides;

@layer overrides {
  .widget {
    border-width: 4px;
  }
}

@layer base {
  div.widget-shell article.widget {
    border-style: solid;
    border-width: 1px;
    border-color: #3b82f6;
  }
}

.widget-shell {
  container-type: inline-size;
}

.widget-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

@container (min-width: 360px) {
  .widget-body {
    flex-direction: row;
  }
}`,
    hints: [
      'Mit `@layer base, overrides;` am Dateianfang gewinnt `overrides` selbst dann, wenn der Block vorher notiert ist.',
      'Container Queries benötigen `container-type: inline-size;` auf dem Vorfahren `.widget-shell`.',
    ],
    difficulty: 2,
    htmlFixture: `<div class="widget-shell wide" style="width: 480px;">
  <article class="widget">
    <div class="widget-body"><span class="badge">A</span><div class="meta">Breiter Container</div></div>
  </article>
</div>
<div class="widget-shell narrow" style="width: 240px;">
  <article class="widget">
    <div class="widget-body"><span class="badge">B</span><div class="meta">Schmaler Container</div></div>
  </article>
</div>`,
    testScript: `
test('layer-order-wins', '@layer overrides schlägt hohe Spezifität aus @layer base', () => {
  const widget = root.querySelector('.wide .widget');
  const cs = getComputedStyle(widget);
  assertEqual(cs.borderTopStyle, 'solid', 'border-style aus @layer base muss greifen');
  assertEqual(cs.borderTopWidth, '4px', '@layer overrides muss 4px gegen 1px durchsetzen');
});

test('container-type-inline-size', '.widget-shell aktiviert container-type: inline-size', () => {
  const shell = root.querySelector('.wide');
  assertEqual(getComputedStyle(shell).containerType, 'inline-size', 'container-type muss inline-size sein');
});

test('container-query-responsive', '.widget-body wechselt ab 360px Container-Breite auf row', () => {
  const wideBody = root.querySelector('.wide .widget-body');
  const narrowBody = root.querySelector('.narrow .widget-body');
  assertEqual(getComputedStyle(wideBody).flexDirection, 'row', 'Breites Widget (480px) muss row sein');
  assertEqual(getComputedStyle(narrowBody).flexDirection, 'column', 'Schmales Widget (240px) muss column bleiben');
});
`,
    relatedCardIds: ['css-spe-01', 'css-spe-02'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/@layer',
    specVersion: 'CSS Cascade Level 5 / Containment Level 3',
    verified: true,
  },
  {
    id: 'css-ch-master',
    language: 'css',
    level: 'master',
    topic: '@property, @scope & Style Queries',
    title: 'Typisierte Variablen, Style Queries & Scoping Proximity',
    description:
      'Kombiniere `@property` (ohne Vererbung), `@container style(...)` und `@scope`-Proximity in einer modernen Komponenten-Architektur.',
    instructions: [
      'Registriere `--progress` über `@property` mit `syntax: "<number>"`, `inherits: false` und `initial-value: 0`.',
      'Setze `--progress: 0.75;` auf `.card` (`.copy` darf den Wert wegen `inherits: false` nicht erben, sondern behält `0`).',
      'Nutze `@container style(--tone: highlight)`, um `.card` einen linken Rahmen `border-left: 6px solid #3b82f6;` zu geben.',
      'Definiere zwei `@scope`-Blöcke für `.inner-scope` (`padding-left: 32px`) und danach `.outer-scope` (`padding-left: 8px`) für `.scoped-label`, sodass Scoping Proximity gewinnt.',
    ],
    starterCode: `/* TODO: @property --progress */

.card {
  /* TODO: --progress: 0.75; */
}

/* TODO: @container style(--tone: highlight) für .card */

@scope (.inner-scope) {
  .scoped-label {
    padding-left: 32px;
  }
}

/* TODO: @scope (.outer-scope) mit padding-left: 8px */
`,
    solutionCode: `@property --progress {
  syntax: "<number>";
  inherits: false;
  initial-value: 0;
}

.card {
  --progress: 0.75;
}

@container style(--tone: highlight) {
  .card {
    border-left: 6px solid #3b82f6;
  }
}

@scope (.inner-scope) {
  .scoped-label {
    padding-left: 32px;
  }
}

@scope (.outer-scope) {
  .scoped-label {
    padding-left: 8px;
  }
}`,
    hints: [
      'Bei `@property` müssen `syntax`, `inherits` und `initial-value` korrekt gesetzt sein, damit der Browser die Variable registriert.',
      'Bei `@container style(--tone: highlight)` ist kein `container-type` auf `.theme-box` nötig.',
    ],
    difficulty: 3,
    htmlFixture: `<section class="theme-box" style="--tone: highlight;">
  <div class="card">
    <p class="copy">Kind erbt --progress nicht.</p>
  </div>
</section>
<section class="outer-scope">
  <div class="inner-scope">
    <p class="scoped-label">Scoping Proximity</p>
  </div>
</section>`,
    testScript: `
test('at-property-no-inherit', '@property --progress setzt 0.75 auf .card und vererbt 0 an .copy', () => {
  const card = root.querySelector('.card');
  const copy = root.querySelector('.copy');
  assertEqual(getComputedStyle(card).getPropertyValue('--progress').trim(), '0.75', '.card muss --progress: 0.75 haben');
  assertEqual(getComputedStyle(copy).getPropertyValue('--progress').trim(), '0', 'Kind .copy muss dank inherits: false auf initial-value 0 fallen');
});

test('style-query-highlight', '@container style(--tone: highlight) setzt linken Rahmen auf .card', () => {
  const card = root.querySelector('.card');
  const cs = getComputedStyle(card);
  assertEqual(cs.borderLeftStyle, 'solid', 'border-left-style muss solid sein');
  assertEqual(cs.borderLeftWidth, '6px', 'border-left-width muss 6px sein');
});

test('scope-proximity', '@scope (.inner-scope) schlägt das später notierte @scope (.outer-scope)', () => {
  const label = root.querySelector('.scoped-label');
  assertEqual(getComputedStyle(label).paddingLeft, '32px', 'Scoping Proximity muss .inner-scope (32px) bevorzugen');
});
`,
    relatedCardIds: ['css-mas-01', 'css-mas-05', 'css-mas-07'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/@property',
    specVersion: 'CSS Properties & Values / Cascade Level 6',
    verified: true,
  },
  {
    id: 'css-ch-grandmaster',
    language: 'css',
    level: 'grandmaster',
    topic: 'Stacking Contexts, Containment & Intrinsic Sizing',
    title: 'Architektur-Check: Isolation, Containment & Intrinsic Sizing',
    description:
      'Kapsele ein `z-index: 9999`-Kind sauber per `isolation: isolate`, isoliere ein Widget per `contain: layout style paint` und vergleiche `min-content` mit `fit-content`.',
    instructions: [
      'Gib `.layer-a` `isolation: isolate; position: relative; z-index: 1;`, `.badge-high` `position: relative; z-index: 9999;` und `.layer-b` `position: relative; z-index: 2;`.',
      'Setze auf `.perf-widget` `contain: layout style paint;` (oder `content`).',
      'Setze `.min-box` auf `width: min-content;` und `.fit-box` auf `width: fit-content;`.',
    ],
    starterCode: `.layer-a {
  /* TODO: isolation: isolate, position: relative, z-index: 1 */
}

.badge-high {
  /* TODO: position: relative, z-index: 9999 */
}

.layer-b {
  /* TODO: position: relative, z-index: 2 */
}

.perf-widget {
  /* TODO: contain: layout style paint; */
}

.min-box {
  /* TODO: width: min-content; */
}

.fit-box {
  /* TODO: width: fit-content; */
}
`,
    solutionCode: `.layer-a {
  isolation: isolate;
  position: relative;
  z-index: 1;
}

.badge-high {
  position: relative;
  z-index: 9999;
}

.layer-b {
  position: relative;
  z-index: 2;
}

.perf-widget {
  contain: layout style paint;
}

.min-box {
  width: min-content;
}

.fit-box {
  width: fit-content;
}`,
    hints: [
      '`isolation: isolate` erzeugt einen neuen Stacking Context ohne visuelle Nebeneffekte wie `opacity` oder `transform`.',
      'Browser normalisieren `contain: layout style paint` in `getComputedStyle` teils zu `"content"` – beides ist semantisch identisch.',
    ],
    difficulty: 3,
    htmlFixture: `<div class="scene">
  <div class="layer-a"><span class="badge-high">A-Kind</span></div>
  <div class="layer-b">B-Ebene</div>
</div>
<div class="perf-widget" style="width: 320px;">
  <p class="perf-text">Containment-Bereich</p>
</div>
<div class="sizing-stage" style="width: 400px;">
  <div class="min-box">SuperlangesWort und mehr Text</div>
  <div class="fit-box">SuperlangesWort und mehr Text</div>
</div>`,
    testScript: `
test('stacking-context-isolation', '.layer-a kapselt .badge-high über isolation: isolate', () => {
  const layerA = root.querySelector('.layer-a');
  const layerB = root.querySelector('.layer-b');
  const badgeHigh = root.querySelector('.badge-high');
  assertEqual(getComputedStyle(layerA).isolation, 'isolate', 'isolation muss isolate sein');
  assertEqual(getComputedStyle(layerA).zIndex, '1', '.layer-a z-index muss 1 sein');
  assertEqual(getComputedStyle(layerB).zIndex, '2', '.layer-b z-index muss 2 sein');
  assertEqual(getComputedStyle(badgeHigh).zIndex, '9999', '.badge-high z-index muss 9999 sein');
});

test('css-containment', '.perf-widget nutzt layout-, style- und paint-Containment', () => {
  const widget = root.querySelector('.perf-widget');
  const contain = getComputedStyle(widget).contain;
  assertTrue(
    contain === 'content' ||
      (contain.includes('layout') && contain.includes('style') && contain.includes('paint')),
    'contain muss layout style paint (oder content) umfassen'
  );
});

test('intrinsic-sizing', 'min-content bricht enger um als fit-content', () => {
  const minBox = root.querySelector('.min-box');
  const fitBox = root.querySelector('.fit-box');
  const minW = getBoundingClientRect(minBox).width;
  const fitW = getBoundingClientRect(fitBox).width;
  assertTrue(minW > 0 && minW < fitW, 'min-content-Box muss schmaler sein als fit-content-Box');
  assertTrue(fitW < 400, 'fit-content-Box darf nicht die vollen 400px des Wrappers einnehmen');
});
`,
    relatedCardIds: ['css-gm-01', 'css-gm-02', 'css-gm-03'],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/contain',
    specVersion: 'CSS Containment Level 2 / Sizing Level 3',
    verified: true,
  },
];
