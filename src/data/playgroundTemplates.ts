/**
 * Starter-Vorlagen für den 5-Sprachen-Playground von CodePfad:
 * - HTML & CSS (`'web'`)
 * - TypeScript (`'typescript'`: Web + Konsole)
 * - Python (`'python'`: lokal via Pyodide mit echtem `input()`)
 * - SQL (`'sql'`: lokal via SQLite/`sql.js` auf `bibliothek.sql` & `shop.sql`)
 *
 * Alle Vorlagen sind zu 100 % lokal (keine externen Bilder, Fonts oder CDNs),
 * klar kommentiert und laden Einsteigerinnen und Einsteiger zum Ausprobieren ein.
 */

export type PlaygroundMode = 'web' | 'typescript' | 'python' | 'sql';

export type SqlDatabaseId = 'bibliothek' | 'shop';

export interface PlaygroundTemplate {
  id: string;
  mode: PlaygroundMode;
  label: string;
  description: string;
  html: string;
  css: string;
  /** Optionaler TypeScript-Startcode (`main.ts`). */
  ts?: string;
  /** Bei TypeScript-Vorlagen: `'web'` für Live-Vorschau oder `'console'` für Konsole. */
  tsRuntime?: 'web' | 'console';
  /** Optionaler Python-Startcode (`main.py`). */
  py?: string;
  /** Optionale SQL-Startabfrage (`query.sql`). */
  sql?: string;
  /** Zugehörige SQLite-Beispieldatenbank unter `public/content/databases/`. */
  databaseId?: SqlDatabaseId;
}

export const PLAYGROUND_TEMPLATES: readonly PlaygroundTemplate[] = [
  /* ------------------------------------------------------------------------ */
  /* HTML & CSS ('web')                                                       */
  /* ------------------------------------------------------------------------ */
  {
    id: 'erste-webseite',
    mode: 'web',
    label: 'Erste Webseite',
    description: 'Ein freundliches Grundgerüst mit Überschrift, Liste und Button.',
    html: `<!-- Ändere einfach einen Text oder füge ein neues Element hinzu! -->
<main class="seite">
  <span class="badge">HTML &amp; CSS</span>
  <h1>Willkommen auf meiner ersten Webseite</h1>
  <p class="einleitung">
    Jede Änderung im Editor erscheint sofort rechts in der Live-Vorschau.
    Probiere zum Beispiel eine andere Farbe in <code>styles.css</code> aus!
  </p>

  <section class="karte">
    <h2>Meine ersten Lernziele</h2>
    <ul>
      <li>Überschriften und Absätze mit HTML strukturieren</li>
      <li>Farben, Abstände und Schriftarten mit CSS gestalten</li>
      <li>Layouts sauber mit Flexbox anordnen</li>
    </ul>
    <button class="knopf" type="button">Los geht’s!</button>
  </section>
</main>`,
    css: `/* Tipp: Ändere die Hauptfarbe #2563eb z. B. in #0d9488 oder #7c3aed */
.seite {
  max-width: 600px;
  margin: 0 auto;
  padding: 24px 16px;
}

.badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background-color: #dbeafe;
  color: #1d4ed8;
  font-size: 0.8rem;
  font-weight: 600;
}

h1 {
  margin: 12px 0 8px;
  font-size: 1.9rem;
  line-height: 1.2;
  color: #0f172a;
}

.einleitung {
  margin: 0 0 24px;
  color: #475569;
}

.karte {
  padding: 20px;
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  background-color: #f8fafc;
}

.karte h2 {
  margin-top: 0;
  font-size: 1.15rem;
  color: #1e293b;
}

.karte ul {
  padding-left: 20px;
  color: #334155;
}

.karte li {
  margin-bottom: 6px;
}

.knopf {
  margin-top: 12px;
  padding: 10px 18px;
  border: none;
  border-radius: 10px;
  background-color: #2563eb;
  color: #ffffff;
  font-weight: 600;
  cursor: pointer;
}

.knopf:hover {
  background-color: #1d4ed8;
}`,
  },
  {
    id: 'visitenkarte',
    mode: 'web',
    label: 'Visitenkarte',
    description: 'Eine moderne Profilkarte mit Avatar, Kurzbeschreibung und Skill-Tags.',
    html: `<!-- Personalisiere Name, Initialen und Fähigkeiten! -->
<div class="buehne">
  <article class="visitenkarte">
    <div class="kopf">
      <div class="avatar" aria-hidden="true">AM</div>
      <div>
        <h1>Alex Muster</h1>
        <p class="rolle">Angehende Webentwicklerin</p>
      </div>
    </div>

    <p class="bio">
      Ich lerne gerade HTML, CSS und TypeScript mit CodePfad und baue Schritt
      für Schritt eigene kleine Webprojekte.
    </p>

    <div class="tags">
      <span>HTML5</span>
      <span>CSS3</span>
      <span>Flexbox</span>
      <span>Barrierefreiheit</span>
    </div>
  </article>
</div>`,
    css: `.buehne {
  min-height: calc(100vh - 32px);
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%);
  border-radius: 16px;
  padding: 24px;
}

.visitenkarte {
  width: 100%;
  max-width: 400px;
  padding: 24px;
  border-radius: 20px;
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
}

.kopf {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.avatar {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #2563eb, #3b82f6);
  color: #ffffff;
  font-weight: 700;
  font-size: 1.2rem;
}

h1 {
  margin: 0;
  font-size: 1.3rem;
  color: #0f172a;
}

.rolle {
  margin: 2px 0 0;
  font-size: 0.9rem;
  color: #64748b;
}

.bio {
  margin: 0 0 18px;
  color: #334155;
  line-height: 1.6;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tags span {
  padding: 4px 10px;
  border-radius: 999px;
  background-color: #eff6ff;
  color: #1d4ed8;
  font-size: 0.8rem;
  font-weight: 600;
}`,
  },
  {
    id: 'flexbox-boxen',
    mode: 'web',
    label: 'Flexbox-Boxen',
    description: 'Experimentiere mit display: flex, gap und Ausrichtung.',
    html: `<!-- Probiere in styles.css verschiedene Werte für justify-content aus! -->
<section class="wrapper">
  <h1>Flexbox-Spielplatz</h1>
  <p class="hinweis">
    Tipp: Teste oben in der Vorschau-Leiste auch <strong>Tablet</strong> und
    <strong>Mobil</strong>, um das Umbruchverhalten zu beobachten.
  </p>

  <div class="reihe">
    <div class="box box-1">
      <strong>Box 1</strong>
      <span>flex: 1</span>
    </div>
    <div class="box box-2">
      <strong>Box 2</strong>
      <span>flex: 1</span>
    </div>
    <div class="box box-3">
      <strong>Box 3</strong>
      <span>flex: 1</span>
    </div>
  </div>
</section>`,
    css: `.wrapper {
  max-width: 720px;
  margin: 0 auto;
}

h1 {
  margin: 0 0 6px;
  color: #0f172a;
}

.hinweis {
  margin: 0 0 20px;
  color: #475569;
  font-size: 0.95rem;
}

/* Experimentiere mit: flex-direction: column; oder justify-content: space-between; */
.reihe {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  padding: 16px;
  border-radius: 16px;
  background-color: #f1f5f9;
  border: 2px dashed #cbd5e1;
}

.box {
  flex: 1 1 150px;
  min-height: 110px;
  padding: 16px;
  border-radius: 12px;
  color: #ffffff;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  font-weight: 600;
}

.box span {
  font-size: 0.85rem;
  opacity: 0.9;
}

.box-1 {
  background-color: #2563eb;
}

.box-2 {
  background-color: #0d9488;
}

.box-3 {
  background-color: #d97706;
}`,
  },

  /* ------------------------------------------------------------------------ */
  /* TypeScript ('typescript': Web + Konsole)                                 */
  /* ------------------------------------------------------------------------ */
  {
    id: 'klick-zaehler-ts',
    mode: 'typescript',
    tsRuntime: 'web',
    label: 'Klick-Zähler (Web + TS)',
    description: 'Interaktiver Klick-Zähler mit HTML, CSS und typsicherem TypeScript.',
    html: `<!-- Klicke auf die Buttons – die Logik kommt live aus main.ts -->
<main class="zaehler-karte">
  <span class="badge">HTML · CSS · TypeScript</span>
  <h1>Klick-Zähler</h1>
  <p class="hinweis">
    Probiere die Buttons aus und ändere dann die Schrittweite in <code>main.ts</code>.
  </p>

  <div class="anzeige">
    <span id="counter-value" class="zahl">0</span>
    <span id="counter-status" class="status">Startwert</span>
  </div>

  <div class="aktionen">
    <button id="btn-minus" type="button" class="btn btn-neutral">− 1</button>
    <button id="btn-reset" type="button" class="btn btn-neutral">Reset</button>
    <button id="btn-plus" type="button" class="btn btn-primary">+ 1</button>
  </div>
</main>`,
    css: `.zaehler-karte {
  max-width: 420px;
  margin: 24px auto;
  padding: 24px;
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  background-color: #ffffff;
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.08);
  text-align: center;
}

.badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background-color: #dbeafe;
  color: #1d4ed8;
  font-size: 0.75rem;
  font-weight: 600;
}

h1 {
  margin: 12px 0 6px;
  font-size: 1.5rem;
  color: #0f172a;
}

.hinweis {
  margin: 0 0 20px;
  font-size: 0.9rem;
  color: #475569;
}

.anzeige {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  margin-bottom: 20px;
  padding: 20px;
  border-radius: 12px;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
}

.zahl {
  font-size: 3rem;
  font-weight: 700;
  line-height: 1;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
}

.status {
  font-size: 0.85rem;
  color: #64748b;
}

.aktionen {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.btn {
  min-width: 84px;
  padding: 10px 16px;
  border-radius: 10px;
  border: 1px solid #cbd5e1;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-neutral {
  background-color: #f1f5f9;
  color: #1e293b;
}

.btn-primary {
  background-color: #0071e3;
  border-color: #0071e3;
  color: #ffffff;
}`,
    ts: `// Typisierter Zustand für unseren Klick-Zähler
let count: number = 0;
const step: number = 1;

const valueEl = document.querySelector("#counter-value");
const statusEl = document.querySelector("#counter-status");
const plusBtn = document.querySelector("#btn-plus");
const minusBtn = document.querySelector("#btn-minus");
const resetBtn = document.querySelector("#btn-reset");

function render(): void {
  if (valueEl === null || statusEl === null) return;

  valueEl.textContent = String(count);

  if (count === 0) {
    statusEl.textContent = "Startwert";
  } else if (count > 0) {
    statusEl.textContent = \`Positiv (+\${count})\`;
  } else {
    statusEl.textContent = \`Negativ (\${count})\`;
  }
}

plusBtn?.addEventListener("click", () => {
  count += step;
  console.log("Erhöht auf:", count);
  render();
});

minusBtn?.addEventListener("click", () => {
  count -= step;
  console.log("Verringert auf:", count);
  render();
});

resetBtn?.addEventListener("click", () => {
  count = 0;
  console.log("Zähler zurückgesetzt");
  render();
});

render();`,
  },
  {
    id: 'konsolen-rechner-ts',
    mode: 'typescript',
    tsRuntime: 'console',
    label: 'Konsolen-Rechner (TS Konsole)',
    description: 'Reines TypeScript mit Interfaces, Funktionen und Konsolenausgabe im Web Worker.',
    html: '',
    css: '',
    ts: `// Drücke Ausführen (⌘↩), um den TypeScript-Code im lokalen Web Worker zu starten.
interface Posten {
  name: string;
  preis: number;
  menge: number;
}

const warenkorb: Posten[] = [
  { name: "Notizbuch", preis: 6.5, menge: 2 },
  { name: "Füller", preis: 14.9, menge: 1 },
  { name: "Textmarker", preis: 2.2, menge: 3 },
];

function berechneSumme(postenListe: Posten[]): number {
  let summe = 0;
  for (const eintrag of postenListe) {
    summe += eintrag.preis * eintrag.menge;
  }
  return summe;
}

for (const eintrag of warenkorb) {
  const zeilenPreis = (eintrag.preis * eintrag.menge).toFixed(2);
  console.log(\`\${eintrag.menge}× \${eintrag.name}: \${zeilenPreis} €\`);
}

const gesamt = berechneSumme(warenkorb);
console.log("-----------------------");
console.log(\`Gesamtbetrag: \${gesamt.toFixed(2)} €\`);`,
  },

  /* ------------------------------------------------------------------------ */
  /* Python ('python': Pyodide lokal im Web Worker)                           */
  /* ------------------------------------------------------------------------ */
  {
    id: 'py-begruessung',
    mode: 'python',
    label: 'Begrüßung mit input()',
    description: 'Interaktives Python-Programm mit echtem input() direkt im Browser.',
    html: '',
    css: '',
    py: `# Klicke auf Ausführen (⌘↩) – Python läuft zu 100 % lokal über Pyodide.
name = input("Wie heißt du? ")
sprache = input("Welche Sprache lernst du gerade? ")

sauberer_name = name.strip() or "Lernende Person"
saubere_sprache = sprache.strip() or "Python"

print(f"Hallo {sauberer_name}, willkommen im lokalen Python-Playground.")
print(f"Viel Erfolg beim Ausprobieren von {saubere_sprache}.")`,
  },
  {
    id: 'py-ausgaben',
    mode: 'python',
    label: 'Ausgaben-Übersicht',
    description: 'Listen, Schleifen und eigene Funktionen für eine kleine Wochenbilanz.',
    html: '',
    css: '',
    py: `# Kleine Wochenübersicht mit Listen, Schleifen und einer eigenen Funktion
ausgaben = [
    ("Kaffee", 3.80),
    ("Bahnticket", 9.50),
    ("Mittagessen", 11.40),
    ("Buch", 18.00),
]

def gesamtbetrag(eintraege):
    summe = 0.0
    for _titel, betrag in eintraege:
        summe += betrag
    return summe

print("Ausgaben dieser Woche:")
for titel, betrag in ausgaben:
    print(f"- {titel}: {betrag:.2f} €")

summe = gesamtbetrag(ausgaben)
durchschnitt = summe / len(ausgaben)
print(f"Summe: {summe:.2f} € (Durchschnitt: {durchschnitt:.2f} €)")`,
  },

  /* ------------------------------------------------------------------------ */
  /* SQL ('sql': SQLite via sql.js auf lokalen Beispieldatenbanken)           */
  /* ------------------------------------------------------------------------ */
  {
    id: 'sql-bibliothek',
    mode: 'sql',
    databaseId: 'bibliothek',
    label: 'Bibliothek abfragen',
    description: 'Bücher und Autorinnen mit JOIN und ORDER BY auf bibliothek.sql auswerten.',
    html: '',
    css: '',
    sql: `-- Alle verfügbaren Bücher mit Autorin/Autor, sortiert nach Erscheinungsjahr
SELECT
  b.titel,
  a.name AS autor,
  b.genre,
  b.erscheinungsjahr,
  b.seiten
FROM buecher AS b
JOIN autoren AS a ON a.id = b.autor_id
WHERE b.verfuegbar = 1
ORDER BY b.erscheinungsjahr DESC;`,
  },
  {
    id: 'sql-shop',
    mode: 'sql',
    databaseId: 'shop',
    label: 'Online-Shop Umsatz',
    description: 'Umsatz pro Kategorie mit JOIN, GROUP BY und SUM auf shop.sql berechnen.',
    html: '',
    css: '',
    sql: `-- Umsatz und verkaufte Stückzahl pro Produktkategorie im Online-Shop
SELECT
  k.name AS kategorie,
  SUM(bp.menge) AS stueckzahl,
  ROUND(SUM(bp.menge * bp.einzelpreis_euro), 2) AS umsatz_euro
FROM kategorien AS k
JOIN produkte AS p ON p.kategorie_id = k.id
JOIN bestellpositionen AS bp ON bp.produkt_id = p.id
GROUP BY k.id, k.name
ORDER BY umsatz_euro DESC;`,
  },
] as const;

export const DEFAULT_PLAYGROUND_TEMPLATE: PlaygroundTemplate = PLAYGROUND_TEMPLATES[0];

/** Liefert alle Starter-Vorlagen für einen gewählten Sprachmodus. */
export function getTemplatesByMode(mode: PlaygroundMode): PlaygroundTemplate[] {
  return PLAYGROUND_TEMPLATES.filter((template) => template.mode === mode);
}
