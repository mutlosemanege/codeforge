<div align="center">
  <img src="public/favicon.svg" width="56" height="56" alt="CodeForge Icon" />
  <h1>CodeForge</h1>
  <p><strong>Lokale, offline-fähige Code-Lernplattform mit geführtem Lernpfad, 250 Spaced-Repetition-Karteikarten, Live-Sandbox-Tests und 5-Sprachen-Playground.</strong></p>
</div>

---

## Überblick

**CodeForge** kombiniert aktives Auswendiglernen von Syntax und Konzepten (Spaced Repetition nach **SM-2**) mit echtem Code-Schreiben direkt im Browser – komplett lokal, ohne Cloud-Zwang, ohne externe CDNs und mit voller Kontrolle über die eigenen Lerndaten.

### Kernfunktionen

- **Geführter Lernpfad (56 Lektionen & 3 Praxis-Projekte)**
  - Strukturierte Kurse für **HTML5** (18 Lektionen + Profilseiten-Projekt), **CSS3** (18 Lektionen + Komponenten-Projekt) und **TypeScript** (20 Lektionen + Todo-App-Projekt).
  - **7 interaktive Aufgabentypen:** Multiple Choice, Lückentext (*Fill in the Blank*), Parsons-Code-Puzzles (inkl. Einrückungsprüfung), Output-Vorhersage (*Predict Output*), Live-Code-Aufgaben und mehrstufige Mini-Projekte.
- **250 verifizierte Karteikarten & 6 Meisterschafts-Ränge**
  - Je **50 Karten** für **JavaScript**, **HTML5**, **CSS3**, **React 19** und **TypeScript**.
  - Aufstieg über 6 Ränge je Disziplin: `Aspirant → Apprentice → Adept → Specialist → Master → Grandmaster`.
  - Jede Karte enthält exakte Syntax, ein **IDE-Codebeispiel** mit Syntax-Highlighting und Kopier-Button, typische Stolperfallen, offizielle Dokumentations-Links, *„Warum brauchst du das?“* sowie *„So liest du es auf Deutsch“* zum flüssigen Lesen von Code.
- **30 Live-Code-Challenges in isolierter Sandbox**
  - Je 6 Challenges pro Sprache (1 je Meisterschafts-Rang) mit echten automatisierten Prüffällen.
  - Abgeschottete Ausführung im `<iframe sandbox="allow-scripts">` (ohne `allow-same-origin`, strikte Content-Security-Policy, 3000-ms-Watchdog gegen Endlosschleifen).
  - Enthält ein lokal gebündeltes **React-19-Runtime-Paket** sowie einen echten **TypeScript-Compiler-Typcheck** (`tsTypeChecker`) mit verständlicher deutscher Fehlerübersetzung.
- **Lokaler 5-Sprachen-Playground (Monaco, Pyodide & SQLite-WASM)**
  - Vollwertiger **Monaco-Editor** mit lokal gebündelten Web-Workern.
  - **HTML & CSS** (Live-Vorschau), **TypeScript** (ES-Transpilierung & Worker-Runner), **Python** (lokale WebAssembly-Laufzeit über **Pyodide** inkl. `SharedArrayBuffer`-Support für `input()`) und **SQL** (lokales **SQLite** via `sql.js` mit mitgelieferten Übungsdatenbanken `shop.sql` und `bibliothek.sql`).
- **Tages-Streak, 12-Wochen-Heatmap & digitaler Begleiter Koda**
  - Zeitzonensichere Serienberechnung (`YYYY-MM-DD` in lokaler Ortszeit) mit anpassbarem Tagesziel.
  - Klickbare Status-Anzeigen im Header (**Streak** & **Heute: X/Y**), die als native Top-Layer-`<dialog>`-Fenster den interaktiven 84-Tage-Kalender, Meilensteine und fällige Einheiten je Sprache öffnen.
  - Reaktiver Keycap-Lernbegleiter **Koda** mit 5 Stimmungen (`idle`, `thinking`, `celebrating`, `encouraging`, `sleepy`), Hell-/Dunkel-/System-Modus (`light-dark()` + `oklch()`) und voller Unterstützung für `prefers-reduced-motion`.
- **100 % Local-First & Backup-fähig**
  - Sofort nutzbar über `localStorage` und `IndexedDB` – inklusive JSON-Export und -Import für eigene Karten und vollständige Lernstands-Backups.
  - Vorbereitetes PostgreSQL-/Supabase-Schema mit Row-Level-Security-Policies unter [`supabase/schema.sql`](supabase/schema.sql).

---

## Schnellstart

### Voraussetzungen

- **Node.js** `>= 20` und **npm** `>= 10`

### 1. Klonen & Abhängigkeiten installieren

```bash
git clone https://github.com/mutlosemanege/codeforge.git
cd codeforge
npm install
```

### 2. Im Entwicklungsmodus starten

```bash
npm run dev
```

Öffne anschließend `http://localhost:5173` im Browser.

### 3. Als lokale Production-App / PWA bereitstellen

Für den täglichen Einsatz kompiliert CodeForge ein schnelles Production-Bundle (`dist/`) inklusive Web-App-Manifest, generierten App-Icons und einem Zero-Dependency-Loopback-Server (`127.0.0.1:4173`), der automatisch die für Pyodide und SQLite-WASM erforderlichen `COOP`/`COEP`-Header setzt:

```bash
npm run build
npm start
```

- **Unter Windows per Doppelklick:** [`Start-CodeForge.cmd`](Start-CodeForge.cmd) startet den lokalen Hintergrundserver auf `http://localhost:4173` und öffnet CodeForge direkt als eigenständiges App-Fenster ohne Browser-Adressleiste (Edge/Chrome). Über das Browser-Menü lässt sich CodeForge außerdem als **PWA** an Taskleiste oder Dock anheften.
- **Hintergrundserver beenden:** `npm run stop` oder Doppelklick auf [`Stop-CodeForge.cmd`](Stop-CodeForge.cmd).

> **Hinweis zum Lernstand:** Da Browser `localStorage` und `IndexedDB` pro Origin (`Protokoll + Host + Port`) speichern, nutzt der Production-Starter dauerhaft denselben festen Port `4173` (`http://localhost:4173`).

---

## Verfügbare NPM-Skripte

| Befehl | Beschreibung |
| :--- | :--- |
| `npm run dev` | Erzeugt das lokale React-Sandbox-Bundle und startet den Vite-Dev-Server (`localhost:5173`) |
| `npm run build` | Baut Sandbox-Runtime + App-Icons, prüft TypeScript (`tsc --noEmit`) und erstellt `dist/` |
| `npm start` | Startet den lokalen `COOP`/`COEP`-Production-Server im Hintergrund (`127.0.0.1:4173`) und öffnet das App-Fenster |
| `npm run serve` | Startet den lokalen Production-Server im Vordergrund im aktuellen Terminal |
| `npm run stop` | Beendet den laufenden lokalen Hintergrundserver auf Port `4173` sauber |
| `npm test` | Führt alle **160 automatisierten Tests** (20 Test-Suiten via Vitest) aus – inkl. aller Kurs- und Challenge-Musterlösungen |
| `npm run typecheck` | Führt die strikte TypeScript-Typprüfung (`strict: true`, `noUncheckedIndexedAccess: true`) aus |

---

## Projektstruktur

```text
codeforge/
├── public/
│   ├── content/              # Kurse (HTML, CSS, TS), 56 Lektionen, Projekte & SQL-Übungsdatenbanken
│   ├── favicon.svg           # Vektor-Markenzeichen (Kobalt-Keycap)
│   └── manifest.webmanifest  # W3C Web-App-Manifest für Desktop-/Mobile-PWA-Installation
├── scripts/
│   ├── build-sandbox-react.mjs  # Bündelt React 19 als Offline-IIFE für das Sandbox-Iframe
│   ├── generate-app-icons.mjs   # Erzeugt kantengeglättete PNG- & ICO-Icons ohne native Zusatzpakete
│   └── serve-local.mjs          # Lokaler Loopback-Production-Server (127.0.0.1:4173) mit COOP/COEP
├── src/
│   ├── components/           # Dashboard, Koda-Companion, IDE-Codeblöcke, Dialoge, Aufgaben-Views & Monaco-Editor
│   ├── content/              # Zod-Schemas & Loader für Lernpfade, Lektionen und Projekte
│   ├── data/                 # 250 verifizierte Karteikarten, 30 Code-Challenges & Playground-Templates
│   ├── domain/               # SM-2 Spaced Repetition, Streak-Engine, 6-Ränge-Engine & deutsche Fehlerübersetzung
│   ├── engine/               # Aufgaben-Evaluator & sprachspezifische Fehlerübersetzer (HTML/CSS, TS, Python, SQL)
│   ├── pages/                # Lernpfad-, Lektions-, Projekt-, Wiederholungs- und Playground-Seiten
│   ├── repositories/         # LocalStorage-Repository + vorbereitetes Supabase-Repository-Interface
│   ├── runners/              # Isolierte Sprach-Runner & Web-Worker (HTML/CSS, TypeScript, Pyodide, SQLite)
│   ├── sandbox/              # Offline-Iframe-Sandbox & virtueller TypeScript-Compiler-Host
│   ├── storage/              # IndexedDB- & Fortschritts-Synchronisierung
│   └── styles/               # Design-Tokens (light-dark / oklch / 4px-Raster) & Komponenten-Styles
└── supabase/
    └── schema.sql            # Optionales Postgres-Schema mit Row-Level-Security (RLS)
```

---

## Sicherheits- & Datenschutz-Architektur

- **Loopback-Only im lokalen Betrieb:** [`scripts/serve-local.mjs`](scripts/serve-local.mjs) bindet ausschließlich an `127.0.0.1` – es wird kein Port ins lokale Netzwerk geöffnet.
- **Cross-Origin-Isolation (`COOP` / `COEP`):** Aktiviert `SharedArrayBuffer` kontrolliert nur für gleichursprüngliche lokale WebAssembly-Worker (`Pyodide` & `sql.js`).
- **Isolierte Code-Ausführung:** Nutzer-Code in Tests und Vorschauen läuft in Sandbox-Iframes (`sandbox="allow-scripts"` ohne Zugriff auf das Eltern-Origin) bzw. dedizierten Web-Workern mit Timeout-Überwachung.
- **Keine Telemetrie, keine Cloud-Abhängigkeit:** Alle Kurse, Schriftkaskaden, Compiler, WASM-Laufzeiten und Spielstände liegen zu 100 % lokal vor.

---

## Credits

- UI-Handwerks- und Gestaltungsprinzipien verfeinert mit [unslop](https://heydamir.design/unslop) von Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), lizenziert unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
