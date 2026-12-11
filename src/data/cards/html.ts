import type { Flashcard } from '../../types/domain';

const SYSTEM_META = {
  isCustom: false,
  user_id: 'system',
  created_at: '2026-12-09T12:00:00.000Z',
  updated_at: '2026-12-09T12:00:00.000Z',
  is_deleted: false,
} as const;

export const HTML_CARDS: readonly Flashcard[] = [
  // =========================================================================
  // ASPIRANT (10 Karten, difficulty: 1)
  // =========================================================================
  {
    id: 'html-asp-01',
    language: 'html',
    level: 'aspirant',
    topic: 'Dokument-Grundgerüst',
    title: 'HTML5-Grundgerüst, lang, charset & viewport',
    prompt:
      'Welche vier Kernbestandteile braucht jedes moderne HTML-Dokument zwingend für Standardmodus, Umlaute, Sprache und Mobilgeräte?',
    readAloud:
      '„Dokumenttyp ist HTML5, die Hauptsprache der Seite ist Deutsch, die Zeichenkodierung ist UTF-8 und die Ansichtsbreite richtet sich 1:1 nach der Gerätebreite.“',
    whyItMatters:
      'Ohne DOCTYPE rutscht der Browser in den historischen Quirks-Modus mit kaputtem Box-Modell. Ohne UTF-8 werden Umlaute falsch dargestellt, ohne lang lesen Screenreader Wörter mit falschem Akzent und ohne viewport schrumpft das Handy die Seite winzig klein.',
    syntax:
      '<!DOCTYPE html>\n<html lang="de">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>Seitentitel</title>\n  </head>\n  <body>...</body>\n</html>',
    answer:
      '1. `<!DOCTYPE html>` aktiviert den Standard-Rendering-Modus.\n2. `<html lang="de">` legt die Dokumentensprache fest (Screenreader, Rechtschreibung, Silbentrennung).\n3. `<meta charset="UTF-8">` muss in den ersten 1024 Bytes im `<head>` stehen.\n4. `<meta name="viewport" content="width=device-width, initial-scale=1.0">` sorgt für korrektes Responsive Design.',
    codeExample: `<!DOCTYPE html>
<html lang="de">
  <head>
    <!-- Zeichenkodierung immer ganz nach oben -->
    <meta charset="UTF-8" />
    <!-- Viewport für mobile Endgeräte ohne Zoom-Sperre -->
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Meine erste Seite</title>
  </head>
  <body>
    <h1>Hallo Welt</h1>
  </body>
</html>`,
    pitfalls: [
      'Niemals `user-scalable=no` oder `maximum-scale=1.0` im viewport setzen – das blockiert Zoomen für sehbehinderte Menschen (WCAG-Verstoß).',
      'Steht `<title>` vor `<meta charset="UTF-8">` und enthält Umlaute, kann der Browser die Kodierung zunächst falsch raten.',
    ],
    tags: ['doctype', 'head', 'charset', 'viewport', 'lang', 'grundlagen'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Basic_HTML_syntax',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-asp-02',
    language: 'html',
    level: 'aspirant',
    topic: 'Überschriften & Gliederung',
    title: 'Überschriftenhierarchie (<h1> bis <h6>)',
    prompt:
      'Wie setzt du `<h1>` bis `<h6>` semantisch korrekt ein und warum darfst du Ebenen nicht wegen der Schriftgröße überspringen?',
    readAloud:
      '„Hauptüberschrift der Seite ist h1, darunter gliedert h2 die großen Abschnitte und h3 deren Unterpunkte – wie ein Inhaltsverzeichnis.“',
    whyItMatters:
      'Über 60 % der Screenreader-Nutzenden navigieren direkt per Überschriftenliste über eine Seite. Eine lückenhafte Hierarchie zerstört dieses Inhaltsverzeichnis.',
    syntax: '<h1>Haupttitel</h1>\n<h2>Abschnitt</h2>\n<h3>Unterabschnitt</h3>',
    answer:
      'Überschriften bilden eine logische Gliederung von `<h1>` (wichtigste Seitenüberschrift, idealerweise genau einmal) abwärts bis `<h6>`. Die visuelle Größe steuerst du ausschließlich per CSS – niemals, indem du z. B. von `<h1>` direkt auf `<h4>` springst.',
    codeExample: `<main>
  <h1>HTML-Lernpfad</h1>
  <section>
    <h2>Kapitel 1: Struktur</h2>
    <h3>Semantische Tags</h3>
    <p>Inhalt zum Abschnitt...</p>
  </section>
</main>`,
    pitfalls: [
      'Ebenen überspringen (z. B. `<h1>` -> `<h3>`), weil `<h2>` optisch zu groß wirkte – nutze stattdessen CSS-Klassen.',
      '`<h1>` für ein kleines Website-Logo im Header zu verwenden, obwohl die eigentliche Seitenüberschrift weiter unten steht.',
    ],
    tags: ['headings', 'h1', 'semantik', 'barrierefreiheit'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/Heading_Elements',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-aspirant',
    ...SYSTEM_META,
  },
  {
    id: 'html-asp-03',
    language: 'html',
    level: 'aspirant',
    topic: 'Listen',
    title: 'Listen mit <ul>, <ol> und <li>',
    prompt:
      'Wann wählst du `<ul>` statt `<ol>` und was darf als direktes Kindelement innerhalb einer Liste stehen?',
    readAloud:
      '„Ungeordnete Aufzählungsliste (unordered list) für beliebige Reihenfolge, geordnete Liste (ordered list) für nummerierte Schritte – beide enthalten ausschließlich list items (li).“',
    whyItMatters:
      'Screenreader kündigen Listen samt Elementanzahl an (z. B. „Liste mit 5 Einträgen“). Auch Navigationsmenüs sind semantisch meist eine `<ul>` aus Links.',
    syntax: '<ul>\n  <li>Punkt A</li>\n</ul>\n<ol start="1">\n  <li>Schritt 1</li>\n</ol>',
    answer:
      '`<ul>` nutzt du, wenn die Reihenfolge der Punkte austauschbar ist (z. B. Navigation, Zutaten). `<ol>` nutzt du bei verbindlicher Reihenfolge (Anleitung, Ranking). Direkte Kinder von `<ul>` und `<ol>` dürfen nur `<li>` (sowie `<script>`/`<template>`) sein.',
    codeExample: `<!-- Geordnete Anleitung -->
<ol>
  <li>Repository klonen</li>
  <li>Abhängigkeiten installieren</li>
  <li>Entwicklungsserver starten</li>
</ol>

<!-- Verschachtelte Liste gehört IN das übergeordnete <li> -->
<ul>
  <li>Frontend
    <ul>
      <li>HTML</li>
      <li>CSS</li>
    </ul>
  </li>
</ul>`,
    pitfalls: [
      'Eine verschachtelte `<ul>` direkt als Kind von `<ul>` statt innerhalb des `<li>` zu platzieren – das ist invalides HTML.',
      'Listen für reine Layouts missbrauchen oder `<div>`/`<p>` direkt in `<ul>` schreiben.',
    ],
    tags: ['listen', 'ul', 'ol', 'li', 'semantik'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/ul',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-aspirant',
    ...SYSTEM_META,
  },
  {
    id: 'html-asp-04',
    language: 'html',
    level: 'aspirant',
    topic: 'Hyperlinks & Sicherheit',
    title: 'Links (<a>), target="_blank" & rel="noopener noreferrer"',
    prompt:
      'Wann benötigt ein `<a>`-Tag `rel="noopener noreferrer"` und wie gestaltest du Linktexte barrierefrei?',
    readAloud:
      '„Anker-Element verweist auf diese Ziel-URL; öffnet es ein neues Tab, verhindert rel noopener den Zugriff auf das Ursprungsfenster.“',
    whyItMatters:
      'Externe Links in neuen Tabs bergen das Risiko von Reverse Tabnabbing (ältere Browser) und übergeben den `Referer`-Header. Zudem orientieren sich Screenreader-Nutzende oft allein an einer Liste aller Linktexte.',
    syntax:
      '<a href="https://example.com" target="_blank" rel="noopener noreferrer">Dokumentation (öffnet in neuem Tab)</a>',
    answer:
      'Ein `<a>`-Element mit `href` dient der Navigation zu Zielen (URLs, `#anker`, `mailto:`, `tel:`). Bei `target="_blank"` setzen moderne Browser zwar implizit `noopener`, doch `rel="noopener noreferrer"` bleibt Best Practice für Abwärtskompatibilität und Datenschutz (kein Referer-Leak). Linktexte müssen für sich selbst verständlich sein.',
    codeExample: `<!-- Guter, sprechender Linktext -->
<a href="https://developer.mozilla.org/de/" target="_blank" rel="noopener noreferrer">
  MDN Web Docs besuchen (extern)
</a>

<!-- Sprungmarke auf derselben Seite -->
<a href="#kontakt">Zum Kontaktbereich</a>`,
    pitfalls: [
      'Nichtssagende Linktexte wie „Hier klicken“ oder „Mehr lesen“ – im Kontext-Menü von Screenreadern weiß niemand, wohin sie führen.',
      'Ein `<a>` ohne `href` als Button zu missbrauchen: Ohne `href` ist das Element nicht per Tastatur (`Tab`) fokussierbar!',
    ],
    tags: ['links', 'anchor', 'sicherheit', 'noopener', 'a11y'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-aspirant',
    ...SYSTEM_META,
  },
  {
    id: 'html-asp-05',
    language: 'html',
    level: 'aspirant',
    topic: 'Bilder & Layout-Stabilität',
    title: 'Bilder (<img>), alt-Text & width/height',
    prompt:
      'Welche Aufgabe hat `alt=""` im Unterschied zu einem fehlenden `alt`-Attribut, und warum setzt man `width` und `height` direkt im HTML?',
    readAloud:
      '„Bild von dieser Quelle, falls es Information trägt mit Alternativtext – ist es rein dekorativ, bleibt alt bewusst leer; Breite und Höhe reservieren den Platz vorab.“',
    whyItMatters:
      'Fehlt `alt` komplett, liest der Screenreader oft den hässlichen Dateinamen vor. Fehlende `width`/`height`-Attribute führen dazu, dass der Text beim Laden nach unten springt (Cumulative Layout Shift, CLS).',
    syntax: '<img src="avatar.webp" alt="Porträt von Ada Lovelace" width="320" height="320" />',
    answer:
      'Jedes `<img>` benötigt das `alt`-Attribut: bei inhaltlichen Bildern eine knappe Beschreibung der Bildaussage, bei rein dekorativen Bildern ein leeres `alt=""` (damit Screenreader es überspringen). `width` und `height` teilen dem Browser sofort das Seitenverhältnis mit, sodass CSS `height: auto` keinen Layout-Sprung erzeugt.',
    codeExample: `<!-- Inhaltliches Bild mit fester Seitenverhältnis-Reservierung -->
<img
  src="/images/architektur.webp"
  alt="Diagramm der drei Web-Schichten: HTML, CSS und JavaScript"
  width="800"
  height="450"
/>

<!-- Rein dekoratives Icon -->
<img src="/icons/sparkle.svg" alt="" width="20" height="20" />`,
    pitfalls: [
      'Mit „Bild von …“ oder „Grafik zeigt …“ im `alt`-Text beginnen – Screenreader sagen bereits „Grafik“ an.',
      'Das `alt`-Attribut bei dekorativen Bildern ganz weglassen statt `alt=""` zu schreiben.',
    ],
    tags: ['img', 'alt', 'cls', 'performance', 'barrierefreiheit'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-aspirant',
    ...SYSTEM_META,
  },
  {
    id: 'html-asp-06',
    language: 'html',
    level: 'aspirant',
    topic: 'Seiten-Landmarks',
    title: 'Landmarks: <header>, <nav>, <main> & <footer>',
    prompt:
      'Wie strukturierst du ein Dokument mit den vier zentralen Landmark-Elementen und welche Besonderheit gilt für `<main>`?',
    readAloud:
      '„Kopfbereich oben, Navigationsleiste für Hauptlinks, genau ein Hauptinhalt-Container für den eigentlichen Seitenkern, und Fußbereich ganz unten.“',
    whyItMatters:
      'Landmark-Regionen erlauben Screenreader- und Tastaturnutzenden, direkt zwischen Kopfbereich, Navigation, Hauptinhalt und Fußzeile zu springen.',
    syntax:
      '<header>...</header>\n<nav aria-label="Hauptnavigation">...</nav>\n<main id="main-content">...</main>\n<footer>...</footer>',
    answer:
      '`<header>` enthält einleitende Inhalte/Branding, `<nav>` wesentliche Navigationsblöcke (bei mehreren `<nav>` jeweils mit `aria-label` unterscheiden), `<main>` den einzigartigen Hauptinhalt der Seite und `<footer>` abschließende Infos (Impressum, Copyright). Pro Seite darf es nur ein sichtbares `<main>` geben.',
    codeExample: `<body>
  <header>
    <a href="/">CodeForge</a>
    <nav aria-label="Hauptnavigation">
      <ul>
        <li><a href="/kurse">Kurse</a></li>
        <li><a href="/ueber">Über uns</a></li>
      </ul>
    </nav>
  </header>

  <main id="main-content">
    <h1>Willkommen</h1>
    <p>Der eigentliche Seiteninhalt.</p>
  </main>

  <footer>
    <p>&copy; 2026 CodeForge</p>
  </footer>
</body>`,
    pitfalls: [
      'Jede beliebige Link-Gruppe (z. B. 2 Social-Links im Footer) in `<nav>` verpacken – `<nav>` ist für wichtige Navigationsblöcke gedacht.',
      'Mehrere sichtbare `<main>`-Elemente auf einer Seite verwenden oder `<main>` innerhalb von `<article>`/`<aside>` verschachteln.',
    ],
    tags: ['landmarks', 'header', 'nav', 'main', 'footer', 'semantik'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/main',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-aspirant',
    ...SYSTEM_META,
  },
  {
    id: 'html-asp-07',
    language: 'html',
    level: 'aspirant',
    topic: 'Inhalts-Container',
    title: '<section> vs <article> vs <aside> (vs <div>)',
    prompt:
      'Woran unterscheidest du im Alltag sicher `<article>`, `<section>`, `<aside>` und `<div>`?',
    readAloud:
      '„Article steht eigenständig für sich allein (wie ein Blogpost), Section ist ein thematisches Kapitel mit Überschrift, Aside ist ergänzendes Randmaterial – und div nur für reines Styling.“',
    whyItMatters:
      'Die richtige Wahl gibt Suchmaschinen und assistiven Technologien klare Hinweise auf Eigenständigkeit, Themenwechsel und Nebeninformationen statt bedeutungsloser `<div>`-Wüsten.',
    syntax:
      '<article>\n  <h2>Titel</h2>\n  <section><h3>Unterthema</h3></section>\n</article>\n<aside>Verwandte Links</aside>',
    answer:
      '- `<article>`: In sich geschlossener, eigenständig verteilbarer Inhalt (Blogpost, Forenbeitrag, Produktkarte).\n- `<section>`: Thematische Gruppierung innerhalb eines Dokuments/Artikels, fast immer mit eigener Überschrift.\n- `<aside>`: Indirekt verwandter Zusatzinhalt (Sidebar, Infobox, Glossar).\n- `<div>`: Reiner Layout-Container ohne semantische Bedeutung.',
    codeExample: `<main>
  <article>
    <h1>Warum Semantik zählt</h1>
    <section>
      <h2>Bessere Barrierefreiheit</h2>
      <p>Screenreader erkennen Regionen automatisch.</p>
    </section>
  </article>

  <aside aria-label="Weiterführende Tipps">
    <h2>Merksatz</h2>
    <p>Erst Semantik wählen, dann CSS stylen.</p>
  </aside>
</main>`,
    pitfalls: [
      '`<section>` ohne Überschrift als reinen CSS-Wrapper verwenden – dafür ist `<div>` da.',
      '`<article>` und `<section>` für identische Dinge mischen, ohne die Eigenständigkeit des Inhalts zu prüfen.',
    ],
    tags: ['section', 'article', 'aside', 'div', 'semantik'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/article',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-aspirant',
    ...SYSTEM_META,
  },
  {
    id: 'html-asp-08',
    language: 'html',
    level: 'aspirant',
    topic: 'Interaktive Elemente',
    title: '<button> vs <a>: Aktion vs Navigation',
    prompt:
      'Nach welcher einfachen Regel entscheidest du zwischen `<button>` und `<a>`, und warum ist `type="button"` innerhalb von Formularen so wichtig?',
    readAloud:
      '„Links bringen mich woanders hin, Buttons lösen eine Aktion auf der Seite aus – und ein Button ohne Typ in einem Formular schickt dieses sofort ab!“',
    whyItMatters:
      'Ein `<div onclick>` lässt sich nicht per Tastatur bedienen. Und ein `<button>` ohne `type` innerhalb eines `<form>` hat standardmäßig `type="submit"` und lädt versehentlich das Formular ab.',
    syntax:
      '<a href="/preise">Zu den Preisen</a>\n<button type="button">Menü öffnen</button>\n<button type="submit">Absenden</button>',
    answer:
      'Nutze `<a href="...">` für Navigation zu einer URL oder einem Anker. Nutze `<button>` für Aktionen (Modal öffnen, Element löschen, Formular absenden). Innerhalb eines `<form>` ist der Standardtyp von `<button>` immer `submit` – für reine Klick-Aktionen musst du explizit `type="button"` angeben.',
    codeExample: `<form action="/suche">
  <input type="search" name="q" aria-label="Suchbegriff" />
  <!-- Explizit kein Submit-Button -->
  <button type="button" id="clear-btn">Leeren</button>
  <!-- Sendet das Formular ab -->
  <button type="submit">Suchen</button>
</form>`,
    pitfalls: [
      '`<a href="#">` für JavaScript-Aktionen verwenden: Springt zum Seitenanfang und kündigt sich im Screenreader fälschlich als Link an.',
      'Ein `<div>` oder `<span>` anklickbar machen statt ein natives `<button>` zu nutzen (verliert `Enter`/`Space`-Unterstützung und Fokus).',
    ],
    tags: ['button', 'anchor', 'interaktion', 'formular', 'a11y'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-aspirant',
    ...SYSTEM_META,
  },
  {
    id: 'html-asp-09',
    language: 'html',
    level: 'aspirant',
    topic: 'Formular-Grundlagen',
    title: '<input>-Grundtypen & das name-Attribut',
    prompt:
      'Welche Grundtypen besitzt `<input>` und warum wird ohne `name`-Attribut beim Formularversand nichts übertragen?',
    readAloud:
      '„Eingabefeld vom Typ Text oder Passwort; das name-Attribut ist der Schlüsselname, unter dem der eingegebene Wert an den Server gesendet wird.“',
    whyItMatters:
      'Ohne `name` ignoriert der Browser das Feld beim klassischen Formularversand und in `new FormData(form)` komplett – ein häufiger Bug bei Einsteigenden.',
    syntax:
      '<input type="text" name="username" />\n<input type="password" name="secret" />\n<input type="hidden" name="csrf" value="abc" />',
    answer:
      '`<input>` ist ein Void-Element (kein schließendes Tag). Wichtige Grundtypen sind `text` (Standard), `password` (maskiert Zeichen), `hidden` (unsichtbarer Mitläufer im Formular) und `submit` (bevorzugt heute `<button type="submit">`). Nur Felder mit gesetztem `name`-Attribut (und nicht `disabled`) landen in den Formulardaten.',
    codeExample: `<form action="/login" method="post">
  <label for="user">Benutzername</label>
  <input id="user" type="text" name="username" required />

  <label for="pw">Passwort</label>
  <input id="pw" type="password" name="password" required />

  <button type="submit">Anmelden</button>
</form>`,
    pitfalls: [
      '`id` mit `name` verwechseln: `id` verknüpft `<label>` und CSS/JS im DOM, `name` definiert den Feldnamen beim Absenden.',
      '`disabled`-Felder werden nicht mitgesendet; falls ein Wert sichtbar, aber unveränderlich mitgesendet werden soll, nutze `readonly`.',
    ],
    tags: ['input', 'formular', 'name', 'void-element'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-asp-10',
    language: 'html',
    level: 'aspirant',
    topic: 'Formular-Barrierefreiheit',
    title: '<label for="...">: Explizite Beschriftung',
    prompt:
      'Wie verknüpfst du `<label>` korrekt mit einem Eingabefeld und warum reicht ein `placeholder` niemals als Ersatz?',
    readAloud:
      '„Beschriftung für das Element mit genau dieser ID – ein Klick auf den Text fokussiert das Feld automatisch.“',
    whyItMatters:
      'Ein `placeholder` verschwindet beim Tippen, hat oft zu wenig Kontrast und wird nicht zuverlässig als Feldname angesagt. Ein echtes `<label>` vergrößert außerdem die Klickfläche – extrem hilfreich bei Checkboxen.',
    syntax:
      '<label for="feld-id">Beschriftung</label>\n<input id="feld-id" type="text" name="feld" />',
    answer:
      'Bei der expliziten Verknüpfung stimmt das `for`-Attribut des `<label>` exakt mit der `id` des Formular-Controls überein. Alternativ geht implizite Verschachtelung (`<label>Name <input ... /></label>`), wobei explizites `for`+`id` die robusteste Unterstützung in allen Assistive-Tech-Tools und Layout-Grids bietet.',
    codeExample: `<!-- Explizite Verknüpfung (Empfohlen) -->
<label for="newsletter-check">Newsletter abonnieren</label>
<input id="newsletter-check" type="checkbox" name="newsletter" />

<!-- Implizite Verknüpfung -->
<label>
  Stadt
  <input type="text" name="city" />
</label>`,
    pitfalls: [
      '`placeholder` als einziges Label nutzen: Sobald jemand tippt, vergisst man oft, was genau gefragt war.',
      'Im `for`-Attribut versehentlich den `name` statt der `id` eintragen – `for` referenziert immer eine `id`!',
    ],
    tags: ['label', 'for', 'a11y', 'formular', 'placeholder'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/label',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-apprentice',
    ...SYSTEM_META,
  },

  // =========================================================================
  // APPRENTICE (10 Karten, difficulty: 1)
  // =========================================================================
  {
    id: 'html-app-01',
    language: 'html',
    level: 'apprentice',
    topic: 'Formulare',
    title: '<form>: method, action & novalidate',
    prompt:
      'Wann nutzt du `method="get"` vs `method="post"` bei `<form>` und was bewirkt das Attribut `novalidate`?',
    readAloud:
      '„Formular schickt seine Daten per HTTP-POST an die Ziel-URL in action; novalidate schaltet die Browser-eigenen Fehlerblasen ab, damit eigenes JavaScript prüfen kann.“',
    whyItMatters:
      'Wer Passwörter über `GET` absendet, schreibt sie im Klartext in die Browser-URL und Server-Logs! Und wer eigene barrierefreie Fehlermeldungen baut, braucht `novalidate`, um native Popups nicht doppelt anzuzeigen.',
    syntax: '<form action="/api/kontakt" method="post" novalidate>...</form>',
    answer:
      '- `method="get"` (Standard): Hängt Daten als Query-Parameter an die URL an – ideal für Suchformulare und Filter, weil URLs teilbar bleiben.\n- `method="post"`: Sendet Daten im Request-Body – Pflicht bei Logins, Schreibvorgängen oder sensiblen Daten.\n- `novalidate`: Deaktiviert die automatische Browser-Validierung beim Submit (per `checkValidity()` bleibt sie im JS trotzdem nutzbar!).',
    codeExample: `<!-- Suchformular mit GET (URL teilbar) -->
<form action="/suche" method="get">
  <label for="q">Suche</label>
  <input id="q" type="search" name="q" />
  <button type="submit">Finden</button>
</form>

<!-- Datenänderung mit POST + eigener JS-Validierung -->
<form action="/profil" method="post" novalidate>
  <label for="mail">E-Mail</label>
  <input id="mail" type="email" name="email" required />
  <button type="submit">Speichern</button>
</form>`,
    pitfalls: [
      'Sensible Daten oder lange Texte mit `method="get"` senden (URL-Längenlimit und Klartext in der Browser-Historie).',
      'Denken, `novalidate` deaktiviere die Constraint Validation API – `element.checkValidity()` funktioniert weiterhin, nur das Submit-Blocking fällt weg.',
    ],
    tags: ['form', 'get', 'post', 'novalidate', 'http'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/form',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-apprentice',
    ...SYSTEM_META,
  },
  {
    id: 'html-app-02',
    language: 'html',
    level: 'apprentice',
    topic: 'Semantische Input-Typen',
    title: 'email, search, date, number, checkbox & radio',
    prompt:
      'Welchen konkreten Vorteil bringen spezialisierte `<input>`-Typen wie `email`, `date`, `number`, `checkbox` und `radio`?',
    readAloud:
      '„Eingabefeld vom Typ E-Mail zeigt mobil das @-Zeichen, Radio-Buttons mit identischem Namen schließen sich gegenseitig aus, Checkboxen erlauben Mehrfachauswahl.“',
    whyItMatters:
      'Spezialisierte Typen liefern auf Mobilgeräten automatisch die passende Tastatur, native Picker (Datum) und kostenlose Formatprüfung.',
    syntax:
      '<input type="email" name="mail" />\n<input type="radio" name="plan" value="pro" />\n<input type="checkbox" name="agb" value="yes" />',
    answer:
      '- `email` / `search` / `date` / `number`: angepasste virtuelle Tastatur, Datums-Picker bzw. Schritt-Validierung.\n- `checkbox`: unabhängige An/Abwahl (Mehrfachauswahl).\n- `radio`: Einzelauswahl innerhalb einer Gruppe mit **identischem `name`** und unterschiedlichem `value`.',
    codeExample: `<label for="user-email">E-Mail</label>
<input id="user-email" type="email" name="email" required />

<label for="qty">Anzahl</label>
<input id="qty" type="number" name="quantity" min="1" max="10" step="1" />

<!-- Radio-Gruppe teilt denselben name -->
<input id="tarif-free" type="radio" name="plan" value="free" checked />
<label for="tarif-free">Kostenlos</label>
<input id="tarif-pro" type="radio" name="plan" value="pro" />
<label for="tarif-pro">Pro</label>`,
    pitfalls: [
      'Bei `radio`-Buttons verschiedene `name`-Attribute vergeben – dann lassen sich alle gleichzeitig auswählen.',
      'Für Kreditkarten- oder Postleitzahlen `type="number"` nehmen: Dadurch werden führende Nullen entfernt und Scrollen verändert die Zahl! Besser `type="text" inputmode="numeric"`.',
    ],
    tags: ['input', 'email', 'radio', 'checkbox', 'number', 'date'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-apprentice',
    ...SYSTEM_META,
  },
  {
    id: 'html-app-03',
    language: 'html',
    level: 'apprentice',
    topic: 'Auswahl & Mehrzeilentext',
    title: '<select>, <optgroup> & <textarea>',
    prompt:
      'Wie gruppierst du Optionen in einem `<select>` semantisch und wie unterscheidet sich `<textarea>` bei der Wert-Angabe von `<input>`?',
    readAloud:
      '„Auswahlliste mit Optionsgruppen zur Strukturierung; Textarea nimmt seinen Startwert zwischen öffnendem und schließendem Tag entgegen.“',
    whyItMatters:
      'Lange unstrukturierte Dropdowns sind unübersichtlich. Und bei `<textarea>` führt ein `value="..."`-Attribut stillschweigend ins Leere.',
    syntax:
      '<select name="lang">\n  <optgroup label="Frontend">\n    <option value="html">HTML</option>\n  </optgroup>\n</select>\n<textarea name="bio" rows="4">Vorbelegung</textarea>',
    answer:
      '`<optgroup label="...">` gliedert `<option>`-Einträge in einem `<select>` mit nicht-auswählbaren Überschriften. `<textarea>` ist kein Void-Element: Der Initialwert steht als Textinhalt zwischen `<textarea>` und `</textarea>`, niemals im `value`-Attribut.',
    codeExample: `<label for="kurs">Thema wählen</label>
<select id="kurs" name="topic">
  <optgroup label="Basis">
    <option value="html">HTML5</option>
    <option value="css">CSS3</option>
  </optgroup>
  <optgroup label="Logik">
    <option value="js">JavaScript</option>
  </optgroup>
</select>

<label for="kommentar">Nachricht</label>
<textarea id="kommentar" name="message" rows="4" cols="40"></textarea>`,
    pitfalls: [
      '`<textarea value="Hallo" />` schreiben: `<textarea>` unterstützt kein `value`-Attribut in HTML und darf nicht selbstschließend sein.',
      'Optionen ohne `value`-Attribut versenden ihren sichtbaren Text statt eines stabilen Schlüssels.',
    ],
    tags: ['select', 'optgroup', 'option', 'textarea', 'formular'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/select',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-apprentice',
    ...SYSTEM_META,
  },
  {
    id: 'html-app-04',
    language: 'html',
    level: 'apprentice',
    topic: 'Formular-Gruppierung',
    title: '<fieldset> & <legend> für zusammengehörige Felder',
    prompt:
      'Warum gehören zusammengehörige Radio-Buttons oder Adressfelder in ein `<fieldset>` mit `<legend>` statt nur in ein `<div>` mit `<h3>`?',
    readAloud:
      '„Feldgruppe mit gemeinsamer Legende – der Screenreader liest die Gruppenfrage automatisch vor jeder einzelnen Antwortoption vor.“',
    whyItMatters:
      'Ohne `<fieldset>`/`<legend>` hört eine blinde Person bei zwei Radio-Buttons nur „Ja / Nein“, ohne zu wissen, worauf sich die Frage bezieht. Zudem kann `<fieldset disabled>` eine ganze Gruppe auf einmal sperren.',
    syntax:
      '<fieldset>\n  <legend>Lieferart</legend>\n  ...\n</fieldset>',
    answer:
      '`<fieldset>` gruppiert logisch zusammengehörige Formular-Controls; `<legend>` muss als erstes Kindelement stehen und gibt der gesamten Gruppe ihren zugänglichen Namen. `<fieldset disabled>` deaktiviert alle enthaltenen Inputs (außer denen in `<legend>` selbst).',
    codeExample: `<fieldset>
  <legend>Versandart wählen</legend>
  <input id="ship-std" type="radio" name="shipping" value="standard" checked />
  <label for="ship-std">Standard (kostenlos)</label>

  <input id="ship-exp" type="radio" name="shipping" value="express" />
  <label for="ship-exp">Express (24h)</label>
</fieldset>`,
    pitfalls: [
      '`<legend>` vergessen oder nicht als erstes Kind innerhalb von `<fieldset>` platzieren.',
      '`<fieldset>` für das komplette Formular als rein dekorativen Rahmen nutzen statt für logische Teilgruppen.',
    ],
    tags: ['fieldset', 'legend', 'radio', 'a11y', 'formular'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/fieldset',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-apprentice',
    ...SYSTEM_META,
  },
  {
    id: 'html-app-05',
    language: 'html',
    level: 'apprentice',
    topic: 'Tabellen',
    title: 'Semantische Tabellen: <caption>, <thead>, <tbody> & <th scope>',
    prompt:
      'Welche Struktur-Elemente und Attribute machen eine HTML-Datentabelle für Screenreader wirklich navigierbar?',
    readAloud:
      '„Tabelle mit Überschrift in caption, Tabellenkopf in thead, Datenkörper in tbody und Kopfzellen mit scope col für Spalten oder row für Zeilen.“',
    whyItMatters:
      'Nur wenn `<th>` mit `scope="col"` bzw. `scope="row"` gesetzt ist, kann ein Screenreader beim Springen in Zelle B4 automatisch „Spalte Preis, Zeile Pro-Tarif: 19 €“ ansagen.',
    syntax:
      '<table>\n  <caption>Titel</caption>\n  <thead><tr><th scope="col">Spalte</th></tr></thead>\n  <tbody><tr><th scope="row">Zeile</th><td>Wert</td></tr></tbody>\n</table>',
    answer:
      '- `<caption>` (erstes Kind von `<table>`): benennt die Tabelle.\n- `<thead>` / `<tbody>` / `<tfoot>`: trennen Kopf, Daten und Summenzeilen.\n- `<th scope="col">` (Spaltenkopf) und `<th scope="row">` (Zeilenkopf): verknüpfen Kopfzellen eindeutig mit Datenzellen (`<td>`).',
    codeExample: `<table>
  <caption>Monatliche Kurspreise</caption>
  <thead>
    <tr>
      <th scope="col">Paket</th>
      <th scope="col">Preis</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Basis</th>
      <td>0 €</td>
    </tr>
    <tr>
      <th scope="row">Pro</th>
      <td>19 €</td>
    </tr>
  </tbody>
</table>`,
    pitfalls: [
      '`<td>` fett stylen statt `<th>` mit `scope` zu nutzen – dann fehlt jegliche Spalten-/Zeilenzuordnung.',
      'Tabellen für Seitenlayouts verwenden statt für echte tabellarische Daten (dafür gibt es CSS Grid/Flexbox).',
    ],
    tags: ['table', 'caption', 'thead', 'tbody', 'th', 'scope'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/table',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-apprentice',
    ...SYSTEM_META,
  },
  {
    id: 'html-app-06',
    language: 'html',
    level: 'apprentice',
    topic: 'Medien & Bildunterschriften',
    title: '<figure> & <figcaption> semantisch einsetzen',
    prompt:
      'Wofür steht `<figure>` (nicht nur für Bilder!) und wie verknüpfst du es mit `<figcaption>`?',
    readAloud:
      '„Eigenständige Abbildung oder Code-Beispiel als figure, begleitet von einer beschreibenden Bildunterschrift in figcaption.“',
    whyItMatters:
      'Ohne `<figure>`/`<figcaption>` sind Bild und Unterschrift für Maschinen nur lose Nachbarn. Mit `<figure>` bilden beide eine semantische Einheit, die auch Diagramme, Zitate oder Codeblöcke umschließen darf.',
    syntax:
      '<figure>\n  <img src="chart.svg" alt="Umsatzanstieg um 25 %" />\n  <figcaption>Abb. 1: Quartalsumsatz 2026</figcaption>\n</figure>',
    answer:
      '`<figure>` kennzeichnet eigenständigen illustrierenden Inhalt (Fotos, Diagramme, Code-Listings, Zitate), auf den im Fließtext verwiesen wird. `<figcaption>` steht als erstes oder letztes Kind in `<figure>` und liefert dessen sichtbare Beschriftung.',
    codeExample: `<figure>
  <pre><code>const sum = (a, b) => a + b;</code></pre>
  <figcaption>Listing 1: Pfeilfunktion für die Addition</figcaption>
</figure>`,
    pitfalls: [
      '`<figcaption>` ersetzt NICHT das `alt`-Attribut auf `<img>`: `alt` beschreibt das Bild selbst, `figcaption` liefert den redaktionellen Kontext.',
      'Jedes beliebige Thumbnail oder Avatar-Icon unnötig in `<figure>` verpacken.',
    ],
    tags: ['figure', 'figcaption', 'semantik', 'medien'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/figure',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-app-07',
    language: 'html',
    level: 'apprentice',
    topic: 'Native Widgets',
    title: '<details> & <summary> (inkl. Akkordeon mit name)',
    prompt:
      'Wie baust du ein barrierefreies Aufklapp-Widget komplett ohne JavaScript und wie machst du mehrere `<details>` zu einem exklusiven Akkordeon?',
    readAloud:
      '„Aufklappbares Detail-Widget mit sichtbarer Zusammenfassung in summary; tragen mehrere details denselben Namen, schließt sich beim Öffnen eines das andere.“',
    whyItMatters:
      '`<details>`/`<summary>` liefert Tastaturbedienung, Fokus und Zustand (`open`-Attribut) gratis vom Browser – ohne fehleranfälliges JS-ARIA-Gefrickel.',
    syntax:
      '<details name="faq" open>\n  <summary>Frage?</summary>\n  <p>Antwort.</p>\n</details>',
    answer:
      '`<summary>` ist die immer sichtbare, klick- und tastaturbedienbare Überschrift von `<details>`. Durch das Attribut `open` ist es initial aufgeklappt. Geben sich mehrere `<details>` dasselbe `name`-Attribut, verhalten sie sich als natives exklusives Akkordeon (immer maximal eins offen).',
    codeExample: `<details name="faq" open>
  <summary>Brauche ich JavaScript für ein Akkordeon?</summary>
  <p>Nein, mit dem gemeinsamen name-Attribut steuert das der Browser nativ.</p>
</details>
<details name="faq">
  <summary>Wie erkenne ich den offenen Zustand per CSS?</summary>
  <p>Über den Selektor details[open].</p>
</details>`,
    pitfalls: [
      'Kein `<summary>` als erstes Kind setzen – dann rendert der Browser ein generisches „Details“.',
      'Eine `<h3>` direkt in `<summary>` verschachteln und erwarten, dass Screenreader sie immer sauber als Button-Überschrift kombinieren (lieber kurz halten).',
    ],
    tags: ['details', 'summary', 'akkordeon', 'native-ui'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/details',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-app-08',
    language: 'html',
    level: 'apprentice',
    topic: 'Zeit & Daten',
    title: '<time datetime="..."> für maschinenlesbare Daten',
    prompt:
      'Warum trennt `<time datetime="...">` den sichtbaren Text vom `datetime`-Attribut und welche Formate sind erlaubt?',
    readAloud:
      '„Für Menschen steht hier ‚9. Dezember‘, für Maschinen und Kalender im datetime-Attribut exakt ‚2026-12-09‘ nach ISO 8601.“',
    whyItMatters:
      'Menschen lesen „gestern“ oder „9. Dez. 2026“, doch Suchmaschinen, Kalender-Integrationen und Parser benötigen ein eindeutiges ISO-8601-Format.',
    syntax: '<time datetime="2026-12-09T14:30:00Z">9. Dez. 2026, 15:30 Uhr</time>',
    answer:
      '`<time>` zeichnet Zeitpunkte oder Zeitspannen (`datetime="PT2H30M"` für 2h 30min) aus. Das `datetime`-Attribut nutzt das standardisierte ISO-8601-Format (`YYYY-MM-DD`, `YYYY-MM-DDTHH:MM`, oder Dauer `PT...`), während der Elementtext frei lokalisiert sein darf.',
    codeExample: `<p>
  Veröffentlicht am
  <time datetime="2026-12-09">9. Dezember 2026</time>.
</p>
<p>
  Lesedauer: <time datetime="PT5M">ca. 5 Minuten</time>
</p>`,
    pitfalls: [
      'Deutsches Datumsformat wie `datetime="09.12.2026"` verwenden – das ist ungültig; immer ISO-Jahr zuerst (`YYYY-MM-DD`).',
      'Nur ein ungefähres Datum wie „im Frühling“ in `<time>` stecken, wenn kein maschinenlesbarer Wert passt.',
    ],
    tags: ['time', 'datetime', 'iso-8601', 'semantik'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/time',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-app-09',
    language: 'html',
    level: 'apprentice',
    topic: 'Code & Tastatureingaben',
    title: '<code>, <pre> & <kbd> richtig kombinieren',
    prompt:
      'Wie unterscheiden sich `<code>`, `<pre>` und `<kbd>` und wie stellst du mehrzeilige Codeblöcke korrekt dar?',
    readAloud:
      '„code für Inline-Quelltext, pre erhält Leerzeichen und Zeilenumbrüche exakt bei (preformatted), und kbd kennzeichnet echte Tastatureingaben wie Strg + Enter.“',
    whyItMatters:
      'HTML kollabiert normalerweise mehrere Leerzeichen und Umbrüche. Erst `<pre>` erhält Einrückungen, während `<kbd>` Nutzenden sofort zeigt, welche Taste sie drücken sollen.',
    syntax:
      '<p>Drücke <kbd>Strg</kbd> + <kbd>Enter</kbd> und rufe <code>run()</code> auf.</p>\n<pre><code>const x = 1;\nconsole.log(x);</code></pre>',
    answer:
      '- `<code>`: Inline-Quelltextausschnitt.\n- `<pre>`: Vorformatierter Text – erhält Whitespace und Zeilenumbrüche.\n- Mehrzeiliger Codeblock: `<pre><code>...</code></pre>` kombiniert beide.\n- `<kbd>`: Tastatur- oder Eingabeaufforderung (`<kbd>Esc</kbd>`).',
    codeExample: `<p>
  Speichere die Datei mit <kbd><kbd>Strg</kbd> + <kbd>S</kbd></kbd>
  und starte <code>npm run build</code>.
</p>

<pre><code>function hallo(name) {
  return \`Hallo, \${name}!\`;
}</code></pre>`,
    pitfalls: [
      'Spitze Klammern wie `<button>` im Codeblock nicht escapen (`&lt;button&gt;` / `&gt;`) – der Browser rendert sie sonst als echtes HTML-Element!',
      'Nur `<pre>` ohne `<code>` für Quellcode nehmen, wodurch Screenreader nicht erkennen, dass es sich um Code handelt.',
    ],
    tags: ['code', 'pre', 'kbd', 'formatierung'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/kbd',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-app-10',
    language: 'html',
    level: 'apprentice',
    topic: 'Benutzerdefinierte Datenattribute',
    title: 'data-* Attribute & element.dataset',
    prompt:
      'Wie speicherst du eigene Metadaten direkt am HTML-Element und wie wird `data-user-role` in JavaScript über `dataset` angesprochen?',
    readAloud:
      '„Eigenes Datenattribut data-user-role im HTML wird in JavaScript über element.dataset.userRole im camelCase ausgelesen.“',
    whyItMatters:
      '`data-*`-Attribute trennen Daten sauber von CSS-Klassen, bleiben HTML-valide und erlauben Event Delegation ohne globale Zustandsobjekte.',
    syntax:
      '<button data-card-id="html-asp-01" data-user-role="admin">Öffnen</button>\n// JS: btn.dataset.cardId, btn.dataset.userRole',
    answer:
      'Jedes globale Attribut, das mit `data-` beginnt (kleingeschrieben, ohne `xml` am Anfang), ist ein gültiges Custom Data Attribute. Über `element.dataset` greift JavaScript darauf zu; Bindestriche nach `data-` werden dabei automatisch in `camelCase` umgewandelt (`data-card-id` -> `dataset.cardId`).',
    codeExample: `<button type="button" data-action="delete" data-item-id="42">
  Löschen
</button>

<script>
  const btn = document.querySelector('[data-action="delete"]');
  // Bindestrich-Notation wird zu camelCase:
  console.log(btn.dataset.action); // "delete"
  console.log(btn.dataset.itemId); // "42" (immer String!)
</script>`,
    pitfalls: [
      '`dataset`-Werte sind IMMER Strings (`"42"` statt `42`, `"false"` ist truthy!) – bei Zahlen oder Booleans explizit umwandeln.',
      'Sensible Geheimnisse oder große JSON-Blobs in `data-*` packen: Alles steht offen im DOM und bremst das Rendering.',
    ],
    tags: ['data-attribute', 'dataset', 'dom', 'camelcase'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/How_to/Use_data_attributes',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },

  // =========================================================================
  // ADEPT (10 Karten, difficulty: 2)
  // =========================================================================
  {
    id: 'html-adp-01',
    language: 'html',
    level: 'adept',
    topic: 'Constraint Validation',
    title: 'Native Validierung: required, pattern, minlength & checkValidity()',
    prompt:
      'Wie kombinierst du deklarative HTML-Validierungsattribute mit der JavaScript-Methode `checkValidity()`?',
    readAloud:
      '„Pflichtfeld mit Mindestlänge 3 und regulärem Ausdruck als Muster; checkValidity prüft still auf true/false, während reportValidity Fehler anzeigt.“',
    whyItMatters:
      'Native Validierung spart hunderte Zeilen Boilerplate und liefert `ValidityState`-Flags (`valueMissing`, `tooShort`, `patternMismatch`) direkt in der Browser-Engine.',
    syntax:
      '<input type="text" required minlength="3" pattern="[a-zA-Z0-9]+" />\n// JS: form.checkValidity() / input.setCustomValidity("...")',
    answer:
      'Attribute wie `required`, `minlength`/`maxlength`, `min`/`max` und `pattern` (wird automatisch auf den gesamten Wert geankert, als stünden `^...$` drumherum) definieren Regeln im Markup. Im JS prüft `checkValidity()` still (gibt `boolean` zurück und feuert `invalid`-Event), `reportValidity()` zeigt zusätzlich die Meldung an.',
    codeExample: `<form id="signup">
  <label for="handle">Benutzerkürzel</label>
  <input
    id="handle"
    name="handle"
    type="text"
    required
    minlength="3"
    maxlength="16"
    pattern="[a-zA-Z0-9_]+"
    title="3–16 Zeichen: nur Buchstaben, Ziffern und Unterstrich"
  />
  <button type="submit">Registrieren</button>
</form>`,
    pitfalls: [
      'Vergessen, dass `setCustomValidity("Fehler")` nach Korrektur unbedingt mit `setCustomValidity("")` zurückgesetzt werden muss – sonst bleibt das Feld für immer ungültig!',
      'Clientseitige HTML-Validierung für Sicherheit halten: Sie ist reiner UX-Komfort, der Server muss immer erneut validieren.',
    ],
    tags: ['validierung', 'required', 'pattern', 'checkValidity', 'formular'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-adept',
    ...SYSTEM_META,
  },
  {
    id: 'html-adp-02',
    language: 'html',
    level: 'adept',
    topic: 'Formular-UX & Autofill',
    title: 'Das autocomplete-Attribut & standardisierte Token',
    prompt:
      'Warum erwartet `autocomplete` präzise Token wie `given-name`, `email` oder `new-password` statt nur `"on"`?',
    readAloud:
      '„Autovervollständigung für den Vornamen oder ein brandneues Passwort, damit Passwortmanager nicht versehentlich das alte Login-Passwort einfüllen.“',
    whyItMatters:
      'Korrekte `autocomplete`-Token ermöglichen Passwortmanagern, Zahlungshilfen und der WCAG-2.1-Anforderung „Identify Input Purpose“ (1.3.5) ein fehlerfreies Ausfüllen.',
    syntax:
      '<input type="text" name="fname" autocomplete="given-name" />\n<input type="password" name="pw" autocomplete="new-password" />',
    answer:
      'Während `on`/`off` nur grobe Hinweise sind, benennen semantische Autofill-Token exakt den Datentyp: `name`, `given-name`, `family-name`, `email`, `username`, `current-password`, `new-password`, `one-time-code` (für SMS-TANs), `street-address`, `postal-code`.',
    codeExample: `<form action="/register" method="post">
  <label for="reg-user">Benutzername</label>
  <input id="reg-user" type="text" name="username" autocomplete="username" />

  <label for="reg-pw">Neues Passwort</label>
  <input id="reg-pw" type="password" name="pw" autocomplete="new-password" />

  <label for="otp">Bestätigungscode</label>
  <input id="otp" type="text" inputmode="numeric" autocomplete="one-time-code" />
</form>`,
    pitfalls: [
      'Bei der Registrierung `current-password` oder gar kein `autocomplete` setzen – Passwortmanager bieten dann kein „Starkes Passwort generieren“ an.',
      'Darauf vertrauen, dass `autocomplete="off"` bei Login-Feldern Passwortmanager blockiert (Browser ignorieren das aus Sicherheitsgründen bewusst).',
    ],
    tags: ['autocomplete', 'autofill', 'passwortmanager', 'a11y'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-adept',
    ...SYSTEM_META,
  },
  {
    id: 'html-adp-03',
    language: 'html',
    level: 'adept',
    topic: 'Responsive Images',
    title: '<picture>, <source>, srcset & sizes',
    prompt:
      'Wann brauchst du `<picture>` mit `<source>` und wann reicht ein einzelnes `<img>` mit `srcset` und `sizes`?',
    readAloud:
      '„Bild-Container wählt bei breitem Bildschirm oder AVIF-Unterstützung die passende source; srcset nennt verfügbare Breiten, sizes die geplante Darstellungsbreite im Layout.“',
    whyItMatters:
      'Ein Smartphone soll kein 4K-Desktopbild herunterladen. Mit `srcset`+`sizes` spart man Megabytes; mit `<picture>` löst man Art Direction (anderer Zuschnitt) und moderne Formate (AVIF/WebP).',
    syntax:
      '<picture>\n  <source type="image/avif" srcset="hero-800.avif 800w, hero-1600.avif 1600w" sizes="100vw" />\n  <img src="hero-800.jpg" alt="Hero" width="1600" height="900" />\n</picture>',
    answer:
      '- Nur verschiedene Auflösungen desselben Motivs: `<img srcset="pic-400.jpg 400w, pic-800.jpg 800w" sizes="(min-width: 600px) 50vw, 100vw" src="pic-800.jpg" alt="...">`.\n- Art Direction (anderer Bildausschnitt via `media`) oder Formatwahl (`type="image/avif"` / `image/webp`): `<picture>` mit `<source>`-Elementen und einem zwingenden Fallback-`<img>` am Schluss.',
    codeExample: `<picture>
  <!-- Breiter Viewport: Panorama-Zuschnitt -->
  <source
    media="(min-width: 800px)"
    srcset="banner-wide-1200.webp 1200w, banner-wide-1800.webp 1800w"
    sizes="80vw"
    type="image/webp"
  />
  <!-- Fallback & Pflicht-<img> für alt/Rendering -->
  <img
    src="banner-square-600.jpg"
    alt="Entwicklerkonferenz auf der Hauptbühne"
    width="600"
    height="600"
  />
</picture>`,
    pitfalls: [
      'Das `<img>` in `<picture>` vergessen – `<picture>` rendert allein gar nichts, `<source>` speist nur das `<img>`!',
      '`sizes` weglassen, obwohl `w`-Deskriptoren in `srcset` stehen: Der Browser nimmt dann `100vw` an und lädt oft viel zu große Dateien.',
    ],
    tags: ['picture', 'source', 'srcset', 'sizes', 'responsive-images'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/picture',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-adept',
    ...SYSTEM_META,
  },
  {
    id: 'html-adp-04',
    language: 'html',
    level: 'adept',
    topic: 'Lade-Performance',
    title: 'loading="lazy" & fetchpriority ("high" / "low")',
    prompt:
      'Warum darf das Hero-Bild (LCP) niemals `loading="lazy"` erhalten und wie beschleunigst du es stattdessen mit `fetchpriority`?',
    readAloud:
      '„Für sichtbare Hero-Bilder oberhalb des Falzes gilt fetchpriority high ohne lazy-Verzögerung; Bilder weit unten laden erst spät per loading lazy.“',
    whyItMatters:
      '`loading="lazy"` auf dem wichtigsten oberen Bild verzögert den Largest Contentful Paint (LCP) unnötig, weil der Browser erst auf das Layout wartet.',
    syntax:
      '<img src="hero.webp" alt="Titelbild" fetchpriority="high" />\n<img src="footer-pic.webp" alt="Detail" loading="lazy" decoding="async" />',
    answer:
      '- `loading="lazy"`: Verzögert das Laden von Bildern/Iframes außerhalb des Viewports („below the fold“).\n- `fetchpriority="high" | "low" | "auto"`: Signalisierte Download-Priorität auf `<img>`, `<link>` und `<script>`. Das LCP-Hero-Bild erhält `fetchpriority="high"` und bleibt `loading="eager"` (Standard).',
    codeExample: `<!-- Kritisches Hero-Bild (Above the fold) -->
<img
  src="/hero.webp"
  alt="Dashboard-Übersicht"
  width="1200"
  height="675"
  fetchpriority="high"
/>

<!-- Galerie-Bild weiter unten auf der Seite -->
<img
  src="/galerie-4.webp"
  alt="Workshop-Raum"
  width="600"
  height="400"
  loading="lazy"
  fetchpriority="low"
/>`,
    pitfalls: [
      'Blind auf alle Bilder `loading="lazy"` setzen und damit das LCP-Element ausbremsen.',
      'Zu vielen Elementen `fetchpriority="high"` geben – wenn alles hohe Priorität hat, gewinnt nichts.',
    ],
    tags: ['fetchpriority', 'loading-lazy', 'lcp', 'performance'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/fetchpriority',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-adept',
    ...SYSTEM_META,
  },
  {
    id: 'html-adp-05',
    language: 'html',
    level: 'adept',
    topic: 'Audio & Video',
    title: '<audio>, <video> & <track> mit WebVTT-Untertiteln',
    prompt:
      'Wie bettest du barrierefreie Videos mit mehreren Formaten und WebVTT-Untertiteln (`<track>`) nativ ein?',
    readAloud:
      '„Video mit nativer Steuerleiste, poster-Vorschaubild, mehreren Quellen und einer Untertitel-Spur im WebVTT-Format auf Deutsch.“',
    whyItMatters:
      'Untertitel (`kind="subtitles"` oder `"captions"`) machen Videos für gehörlose Menschen sowie für alle Nutzenden ohne Ton im Zug oder Büro erst zugänglich.',
    syntax:
      '<video controls poster="thumb.jpg" width="640" height="360">\n  <source src="clip.webm" type="video/webm" />\n  <track kind="captions" src="de.vtt" srclang="de" label="Deutsch" default />\n</video>',
    answer:
      '`<video>` und `<audio>` bieten mit `controls` native Player-Steuerung. Mehrere `<source>`-Elemente liefern Fallbacks. Über `<track kind="captions" | "subtitles" src="...vtt" srclang="de" label="Deutsch">` werden zeitgesteuerte Textspuren (WebVTT) eingebunden.',
    codeExample: `<video controls preload="metadata" poster="vorschau.webp" width="800" height="450">
  <source src="lektion.webm" type="video/webm" />
  <source src="lektion.mp4" type="video/mp4" />
  <track
    kind="captions"
    src="lektion-de.vtt"
    srclang="de"
    label="Deutsch (Untertitel)"
    default
  />
  Dein Browser unterstützt kein natives HTML5-Video.
</video>`,
    pitfalls: [
      '`autoplay` ohne `muted` auf `<video>` setzen: Moderne Browser blockieren Autoplay mit Ton fast immer.',
      'Keine `captions` für gesprochene Dialoge und Geräusche anbieten (WCAG-A-Anforderung).',
    ],
    tags: ['video', 'audio', 'track', 'webvtt', 'untertitel'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/track',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-adp-06',
    language: 'html',
    level: 'adept',
    topic: 'Statusanzeigen',
    title: '<progress> vs <meter>: Fortschritt vs Messbereich',
    prompt:
      'Wann ist `<progress>` richtig und wann `<meter>` (mit `low`, `high`, `optimum`)?',
    readAloud:
      '„progress misst den Abschluss einer laufenden Aufgabe, meter zeigt einen statischen Messwert innerhalb bekannter Grenzwerte an.“',
    whyItMatters:
      'Ein Ladebalken bewegt sich auf 100 % zu (`<progress>`); ein Speicherstand, Akkustand oder Passwort-Score bewertet einen Zustand innerhalb eines Bereichs (`<meter>`).',
    syntax:
      '<progress value="70" max="100">70 %</progress>\n<meter min="0" max="100" low="30" high="80" optimum="90" value="85">85 %</meter>',
    answer:
      '- `<progress>`: Abschlussfortschritt einer Aufgabe (`value`, `max`; ohne `value` entsteht ein unbestimmter Ladebalken).\n- `<meter>`: Skalarer Messwert in einem bekannten Bereich (`min`, `max`, `value`) mit optionalen Schwellwerten (`low`, `high`, `optimum`), die der Browser farblich bewertet (grün/gelb/rot).',
    codeExample: `<label for="upload">Upload-Fortschritt:</label>
<progress id="upload" value="45" max="100">45 %</progress>

<label for="disk">Freier Speicher:</label>
<meter id="disk" min="0" max="100" low="20" high="80" optimum="90" value="75">
  75 von 100 GB frei
</meter>`,
    pitfalls: [
      '`<progress>` für Bewertungen wie „8 von 10 Sternen“ oder „Festplatte 90 % voll“ missbrauchen – dafür gibt es `<meter>`.',
      'Beim `<progress>`-Element keinen Fallback-Text oder `<label>` angeben.',
    ],
    tags: ['progress', 'meter', 'semantik', 'ui'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meter',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-adept',
    ...SYSTEM_META,
  },
  {
    id: 'html-adp-07',
    language: 'html',
    level: 'adept',
    topic: 'Vorschläge & Rechenausgabe',
    title: '<datalist> & <output> in Formularen',
    prompt:
      'Wie verbindest du `<input>` mit einer `<datalist>` für freie Vorschlagslisten und wofür dient `<output>`?',
    readAloud:
      '„Eingabefeld verweist per list-Attribut auf die ID einer datalist mit Vorschlägen; output kennzeichnet das berechnete Ergebnis von Eingaben.“',
    whyItMatters:
      '`<select>` zwingt zur Auswahl aus einer festen Liste, während `<datalist>` Freitext PLUS Autovervollständigung erlaubt. `<output>` wird von Screenreadern als Live-Region/Ergebnis erkannt.',
    syntax:
      '<input list="browsers" name="browser" />\n<datalist id="browsers"><option value="Firefox" /></datalist>\n<output name="total" for="a b">0</output>',
    answer:
      '- `<datalist id="...">` enthält `<option value="...">`-Vorschläge und wird über `list="id"` mit einem `<input>` gekoppelt.\n- `<output for="id1 id2">` stellt das Ergebnis einer Berechnung oder Benutzeraktion semantisch dar (hat implizit `role="status"`).',
    codeExample: `<form oninput="summe.value = Number(a.value) + Number(b.value)">
  <label for="a">Zahl A</label>
  <input id="a" type="number" value="2" /> +
  <label for="b">Zahl B</label>
  <input id="b" type="number" value="3" /> =
  <output name="summe" for="a b">5</output>

  <label for="stadt">Stadt</label>
  <input id="stadt" list="staedte" name="stadt" />
  <datalist id="staedte">
    <option value="Berlin"></option>
    <option value="Hamburg"></option>
  </datalist>
</form>`,
    pitfalls: [
      'Bei `<datalist>` `id` und `list` verwechseln: `list` steht am `<input>`, `id` an der `<datalist>`.',
      '`<output>` nicht mit `for` auf die Quell-Input-IDs verweisen lassen.',
    ],
    tags: ['datalist', 'output', 'formular', 'ux'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/datalist',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-adept',
    ...SYSTEM_META,
  },
  {
    id: 'html-adp-08',
    language: 'html',
    level: 'adept',
    topic: 'Iframe-Sicherheit',
    title: '<iframe sandbox> & srcdoc sicher kombinieren',
    prompt:
      'Was sperrt `<iframe sandbox>` standardmäßig und welche gefährliche Flag-Kombination musst du unbedingt vermeiden?',
    readAloud:
      '„Isolierter Iframe in der Sandbox verbietet zunächst alles – Scripts und Same-Origin dürfen niemals leichtfertig zusammen freigeschaltet werden.“',
    whyItMatters:
      'Sandbox-Iframes schützen deine App vor bösartigem Code (z. B. in Code-Sandboxes oder HTML-Vorschauen). Eine falsche Kombination hebt diese Schutzmauer komplett auf.',
    syntax:
      '<iframe sandbox="allow-scripts" srcdoc="<h1>Vorschau</h1>" title="Live-Vorschau"></iframe>',
    answer:
      'Ein leeres `sandbox` sperrt u. a. JavaScript, Formulare, Popups und ordnet dem Frame eine **eindeutige (opake) Origin** zu. Mit Token wie `allow-scripts` schaltest du gezielt Fähigkeiten frei. Wichtig: `title` für Screenreader angeben! `srcdoc` bettet Inline-HTML direkt ohne Netzwerk-Request ein.',
    codeExample: `<!-- Sichere Code-Vorschau: Scripts erlaubt, aber KEIN allow-same-origin! -->
<iframe
  title="HTML-Ergebnisvorschau"
  sandbox="allow-scripts"
  srcdoc="<p>Isolierter Inhalt</p>"
></iframe>`,
    pitfalls: [
      'NIEMALS `sandbox="allow-scripts allow-same-origin"` auf denselben Origin kombinieren! Das eingebettete Script könnte sonst das `sandbox`-Attribut vom eigenen `<iframe>` im Eltern-DOM entfernen.',
      'Das `title`-Attribut auf `<iframe>` weglassen – Screenreader können den Frame dann nicht benennen.',
    ],
    tags: ['iframe', 'sandbox', 'srcdoc', 'sicherheit', 'xss'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-adp-09',
    language: 'html',
    level: 'adept',
    topic: 'Skript-Ladeverhalten',
    title: '<script defer> vs async vs type="module"',
    prompt:
      'Wann werden `<script>`, `<script defer>`, `<script async>` und `<script type="module">` heruntergeladen und ausgeführt?',
    readAloud:
      '„Normal blockiert den HTML-Parser; async lädt parallel und unterbricht sofort nach Download; defer lädt parallel und führt geordnet erst nach fertigem HTML-Parsing aus – genau wie ES-Module.“',
    whyItMatters:
      'Klassische `<script>`-Tags im `<head>` ohne `defer` bremsen das erste Rendering massiv aus und finden DOM-Elemente aus dem `<body>` nicht.',
    syntax:
      '<script defer src="app.js"></script>\n<script async src="analytics.js"></script>\n<script type="module" src="main.js"></script>',
    answer:
      '- Klassisch (ohne Attribut): Stoppt HTML-Parsing für Download & Ausführung.\n- `async`: Lädt parallel, führt sofort nach Download aus (Reihenfolge ungarantiert!) – nur für unabhängige Skripte (Analytics).\n- `defer`: Lädt parallel, führt in Dokumentreihenfolge **vor `DOMContentLoaded`** aus, nachdem HTML geparst ist.\n- `type="module"`: Verhält sich standardmäßig wie `defer`, läuft im Strict Mode und unterstützt `import`/`export` (mit `async` auch sofort nach Download + Abhängigkeiten).',
    codeExample: `<head>
  <!-- Haupt-App als ES-Modul (automatisch deferred) -->
  <script type="module" src="/src/main.js"></script>
  <!-- Unabhängiges Tracking-Skript -->
  <script async src="/analytics.js"></script>
</head>`,
    pitfalls: [
      'Inline-Skripten (`<script defer>...</script>` ohne `src`) ein `defer` geben – bei klassischen Inline-Skripten wird `defer` ignoriert (bei `type="module"` funktioniert es!).',
      '`async` für Skripte nutzen, die auf ein vorheriges Skript (z. B. eine Bibliothek) angewiesen sind.',
    ],
    tags: ['script', 'defer', 'async', 'module', 'performance'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-adp-10',
    language: 'html',
    level: 'adept',
    topic: 'Sichtbarkeit & Assistive Tech',
    title: 'hidden (und hidden="until-found") vs aria-hidden="true"',
    prompt:
      'Was ist der entscheidende Unterschied zwischen dem HTML-Attribut `hidden` und `aria-hidden="true"`?',
    readAloud:
      '„hidden versteckt sowohl visuell als auch für Screenreader; aria-hidden blendet das Element nur für Screenreader aus, während es am Bildschirm sichtbar bleibt.“',
    whyItMatters:
      'Wer `aria-hidden="true"` auf ein Element mit fokussierbarem Button setzt, sperrt Tastaturnutzende in einem unsichtbaren Fokusloch ein!',
    syntax:
      '<div hidden>Komplett verborgen</div>\n<div hidden="until-found">Per Strg+F auffindbar</div>\n<span aria-hidden="true">★</span>',
    answer:
      '- `hidden`: Versteckt das Element visuell (`display: none`) UND entfernt es aus dem Accessibility Tree. Mit `hidden="until-found"` kann die Browser-Suche (`Strg+F`) oder ein URL-Fragment den Bereich automatisch aufklappen.\n- `aria-hidden="true"`: Lässt das Element **visuell sichtbar**, verbirgt es aber vor Screenreadern (ideal für rein dekorative Icon-Fonts oder Emojis neben Klartext).',
    codeExample: `<!-- Dekoratives Icon: sichtbar, aber Screenreader liest nur den Text -->
<button type="button">
  <span aria-hidden="true">🗑️</span>
  Eintrag löschen
</button>

<!-- Per Strg+F durchsuchbarer Abschnitt -->
<section hidden="until-found">
  <h2>Versteckte FAQ-Antwort</h2>
</section>`,
    pitfalls: [
      'CSS `display: flex` auf ein Element mit `hidden` setzen: Das überschreibt oft das Browser-Default `display: none` und macht es wieder sichtbar!',
      '`aria-hidden="true"` auf Container setzen, die noch fokussierbare `<button>` oder `<a>` enthalten.',
    ],
    tags: ['hidden', 'aria-hidden', 'until-found', 'a11y'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/hidden',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },

  // =========================================================================
  // SPECIALIST (8 Karten, difficulty: 2)
  // =========================================================================
  {
    id: 'html-spc-01',
    language: 'html',
    level: 'specialist',
    topic: 'Modale Dialoge',
    title: 'Natives <dialog>: showModal(), method="dialog" & returnValue',
    prompt:
      'Warum ist `dialog.showModal()` gegenüber `dialog.show()` oder dem `open`-Attribut so viel mächtiger und was macht `method="dialog"`?',
    readAloud:
      '„Dialog modal öffnen legt ihn in die Top-Layer-Ebene über alles andere, macht den Rest der Seite inert, fängt Esc ab und speichert den Button-Wert in returnValue.“',
    whyItMatters:
      'Ein natives `<dialog>` via `showModal()` ersetzt komplexe Focus-Trap- und Z-Index-Bibliotheken inklusive Esc-Schließen und Hintergrund-Blockade.',
    syntax:
      '<dialog id="dlg" aria-labelledby="dlg-title">\n  <h2 id="dlg-title">Löschen?</h2>\n  <form method="dialog">\n    <button value="cancel">Abbrechen</button>\n    <button value="confirm">Ja</button>\n  </form>\n</dialog>',
    answer:
      '`showModal()` platziert das `<dialog>` im Top Layer (unabhängig von `z-index`/`overflow: hidden`), blendet ein `::backdrop` ein, macht den Rest des Dokuments automatisch `inert` und aktiviert `Esc` zum Schließen. Ein `<form method="dialog">` schließt den Dialog beim Submit ohne Server-Request und setzt `dialog.returnValue` auf das `value` des geklickten Submit-Buttons.',
    codeExample: `<dialog id="confirm-dlg" aria-labelledby="dlg-h">
  <h2 id="dlg-h">Änderungen verwerfen?</h2>
  <form method="dialog">
    <button value="cancel">Weiter bearbeiten</button>
    <button value="discard">Verwerfen</button>
  </form>
</dialog>

<script>
  const dlg = document.getElementById('confirm-dlg');
  dlg.addEventListener('close', () => {
    console.log('Gewählte Aktion:', dlg.returnValue);
  });
  // dlg.showModal();
</script>`,
    pitfalls: [
      'Das `open`-Attribut direkt im HTML für ein Modal setzen: Dann fehlt der `::backdrop` und der Rest der Seite wird NICHT modal/inert!',
      'Redundant `role="dialog"` oder `aria-modal="true"` auf `<dialog>` setzen (bei `showModal()` ist beides nativ vorhanden).',
    ],
    tags: ['dialog', 'showModal', 'top-layer', 'returnValue', 'a11y'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-specialist',
    ...SYSTEM_META,
  },
  {
    id: 'html-spc-02',
    language: 'html',
    level: 'specialist',
    topic: 'Popover API',
    title: 'Popover API: popover="auto" vs "manual" & popovertarget',
    prompt:
      'Wie steuerst du Popovers deklarativ per `popovertarget` und worin unterscheiden sich `popover="auto"` und `popover="manual"`?',
    readAloud:
      '„Dieser Button zielt auf das Popover-Element; im auto-Modus schließt ein Klick außerhalb oder Esc automatisch, im manual-Modus muss explizit geschlossen werden.“',
    whyItMatters:
      'Menüs, Tooltips und Toast-Hinweise rendern im Top Layer ohne `z-index`-Schlachten und ohne eine einzige Zeile JavaScript für Klick-außerhalb-Erkennung.',
    syntax:
      '<button popovertarget="menu-pop">Menü</button>\n<div id="menu-pop" popover="auto">...</div>',
    answer:
      'Das globale Attribut `popover` macht ein Element standardmäßig unsichtbar und hebt es beim Öffnen in den Top Layer:\n- `popover="auto"` (oder nur `popover`): Light Dismiss (Klick außerhalb oder `Esc` schließt es) und schließt automatisch andere offene `auto`-Popovers.\n- `popover="manual"`: Kein Light Dismiss, schließt andere Popovers nicht (z. B. für mehrere Toasts gleichzeitig).\n`popovertarget="id"` am `<button>` (optional mit `popovertargetaction="show" | "hide" | "toggle"`) steuert es deklarativ.',
    codeExample: `<button type="button" popovertarget="info-box">
  Hinweis ein-/ausblenden
</button>

<div id="info-box" popover="auto">
  <p>Klick außerhalb oder Esc schließt dieses Popover.</p>
  <button type="button" popovertarget="info-box" popovertargetaction="hide">
    Schließen
  </button>
</div>`,
    pitfalls: [
      '`popover` mit `<dialog>` verwechseln: Ein Popover blockiert den Hintergrund **nicht** (kein `inert` auf der restlichen Seite) – für echte Modals bleibt `<dialog>.showModal()` die richtige Wahl.',
      'Vergessen, dass `popover`-Elemente initial `display: none` haben – überschreibe `display` in CSS nicht pauschal ohne `:popover-open`.',
    ],
    tags: ['popover', 'popovertarget', 'top-layer', 'light-dismiss'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Popover_API',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-specialist',
    ...SYSTEM_META,
  },
  {
    id: 'html-spc-03',
    language: 'html',
    level: 'specialist',
    topic: 'Fokus- & Interaktionssperre',
    title: 'Das globale inert-Attribut',
    prompt:
      'Was bewirkt das boolesche Attribut `inert` auf einem Bereich und wann ersetzt es mühsame Focus-Management-Skripte?',
    readAloud:
      '„Dieser gesamte Teilbaum ist starr und unempfänglich: weder anklickbar, noch per Tab erreichbar, noch für Screenreader oder Textauswahl sichtbar.“',
    whyItMatters:
      'Bei Off-Canvas-Drawern, nicht-modalen Overlays oder zugeklappten Karussell-Slides verhindert ein einziges `inert`, dass Tastaturnutzende in unsichtbare Buttons tabben.',
    syntax: '<div id="hintergrund" inert>...</div>',
    answer:
      'Setzt du `inert` auf ein Element, ignoriert der Browser für das Element und alle Nachfahren sämtliche Maus-/Touch-Events, Textauswahl, Suche (`Strg+F`), Tastaturfokus (`Tab`) und blendet es aus dem Accessibility Tree aus.',
    codeExample: `<!-- Geöffnetes Seitenmenü -->
<nav aria-label="Menü">...</nav>

<!-- Rest der App während offenem Drawer komplett deaktiviert -->
<main id="app-shell" inert>
  <button type="button">Nicht erreichbar solange inert aktiv</button>
</main>`,
    pitfalls: [
      '`inert="false"` im HTML schreiben: Als boolesches HTML-Attribut bedeutet bloßes Vorhandensein immer `true`! Zum Deaktivieren muss das Attribut entfernt werden (`el.inert = false`).',
      'Sichtbare Fehlerhinweise versehentlich in einen `inert`-Bereich stecken, sodass Screenreader sie nicht lesen können.',
    ],
    tags: ['inert', 'fokus', 'a11y', 'drawer'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inert',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-spc-04',
    language: 'html',
    level: 'specialist',
    topic: 'WAI-ARIA Grundlagen',
    title: 'First Rule of ARIA & aria-labelledby / aria-describedby / aria-expanded',
    prompt:
      'Wie lautet die „First Rule of ARIA“ und wofür setzt du `aria-labelledby`, `aria-describedby` und `aria-expanded` gezielt ein?',
    readAloud:
      '„Erste ARIA-Regel: Wenn es ein natives HTML-Element dafür gibt, nutze das statt ARIA. labelledby gibt den Namen vor, describedby die Zusatzbeschreibung, expanded meldet offen oder zu.“',
    whyItMatters:
      'ARIA ändert niemals das Tastatur- oder Klickverhalten, sondern nur die Ankündigung im Screenreader. „Kein ARIA ist besser als falsches ARIA.“',
    syntax:
      '<button type="button" aria-expanded="false" aria-controls="panel">Details</button>\n<input aria-labelledby="lbl" aria-describedby="hint" />',
    answer:
      '1. **First Rule of ARIA**: Nutze natives HTML (`<button>`, `<dialog>`, `<input>`), bevor du zu `role`/`aria-*` greifst.\n2. `aria-labelledby="id"`: Verknüpft die sichtbare Überschrift als Hauptnamen (überschreibt `aria-label` und Text!).\n3. `aria-describedby="id"`: Fügt ergänzende Hinweise (z. B. Passwortregeln, Fehlertexte) nach dem Namen hinzu.\n4. `aria-expanded="true" | "false"`: Signalisiert an einem `<button>`, ob das gesteuerte Menü/Panel offen oder geschlossen ist.',
    codeExample: `<button
  type="button"
  aria-expanded="false"
  aria-controls="filter-panel"
>
  Filter anzeigen
</button>

<label id="pw-label" for="pw">Passwort</label>
<input id="pw" type="password" aria-describedby="pw-hint" />
<p id="pw-hint">Mindestens 12 Zeichen, inkl. Ziffer.</p>`,
    pitfalls: [
      '`<div role="button">` schreiben und `tabindex="0"` + `Enter`/`Space`-Handler vergessen – `<button>` macht alles automatisch.',
      '`aria-expanded` auf das aufklappende Panel selbst setzen statt auf den auslösenden `<button>`.',
    ],
    tags: ['aria', 'a11y', 'aria-labelledby', 'aria-describedby', 'aria-expanded'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA',
    specVersion: 'WAI-ARIA 1.2',
    verified: true,
    relatedChallengeId: 'html-ch-specialist',
    ...SYSTEM_META,
  },
  {
    id: 'html-spc-05',
    language: 'html',
    level: 'specialist',
    topic: 'Dynamische Ansagen',
    title: 'aria-live: "polite" vs "assertive" & role="status"',
    prompt:
      'Wann nutzt du `aria-live="polite"` vs `aria-live="assertive"` und warum muss der Live-Container schon beim Laden im DOM existieren?',
    readAloud:
      '„Polite wartet höflich ab, bis der Screenreader fertig gesprochen hat; assertive unterbricht sofort – nur für echte Notfälle.“',
    whyItMatters:
      'Statusmeldungen wie „3 Treffer gefunden“ oder „Formular gespeichert“ würden ohne Live-Region für blinde Menschen unbemerkt bleiben.',
    syntax:
      '<div role="status" aria-live="polite"></div>\n<div role="alert" aria-live="assertive"></div>',
    answer:
      '- `aria-live="polite"` (Standard bei `role="status"`): Liest Änderungen vor, sobald der Screenreader eine Pause hat – ideal für Suchergebnisse, Speicherbestätigungen, Toast-Hinweise.\n- `aria-live="assertive"` (Standard bei `role="alert"`): Unterbricht die aktuelle Sprachausgabe sofort – nur für kritische Fehler/Warnungen.\nWichtig: Der Container selbst muss **vorab gerendert** sein; erst das Ändern seines Textinhalts löst die Ansage aus.',
    codeExample: `<!-- Leer im DOM initialisieren -->
<div id="test-status" role="status" aria-live="polite" aria-atomic="true"></div>

<script>
  // Später Text aktualisieren -> Screenreader liest es vor
  document.getElementById('test-status').textContent =
    'Alle 4 Tests erfolgreich bestanden.';
</script>`,
    pitfalls: [
      'Den `<div aria-live="polite">Text</div>`-Container erst zusammen mit dem Text neu ins DOM einfügen – viele Screenreader überhören das!',
      '`aria-live="assertive"` für normale Hinweise missbrauchen und damit Nutzende ständig unterbrechen.',
    ],
    tags: ['aria-live', 'polite', 'assertive', 'status', 'a11y'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions',
    specVersion: 'WAI-ARIA 1.2',
    verified: true,
    relatedChallengeId: 'html-ch-specialist',
    ...SYSTEM_META,
  },
  {
    id: 'html-spc-06',
    language: 'html',
    level: 'specialist',
    topic: 'Tastaturnavigation',
    title: 'Skip-Links & tabindex ("0" vs "-1" vs positiv)',
    prompt:
      'Wie baust du einen Skip-Link zum Hauptinhalt und worin unterscheiden sich `tabindex="0"`, `tabindex="-1"` und positive Werte?',
    readAloud:
      '„Sprunglink ganz oben führt direkt zu main; tabindex 0 reiht in die normale Tab-Reihenfolge ein, tabindex -1 erlaubt gezielten Skript- oder Anker-Fokus ohne Tab-Stopp.“',
    whyItMatters:
      'Ohne Skip-Link müssen Tastaturnutzende auf jeder Seite erst durch 20 Navigationslinks tabben, bevor sie den Artikel erreichen.',
    syntax:
      '<a href="#main-content" class="skip-link">Direkt zum Inhalt</a>\n...\n<main id="main-content" tabindex="-1">...</main>',
    answer:
      '- Skip-Link: Erster Link im `<body>` (visuell außerhalb des Bildschirms, sichtbar bei `:focus`), verweist auf `#main-content`.\n- `tabindex="-1"`: Nicht über `Tab` erreichbar, aber per `element.focus()` oder `#anker`-Link fokussierbar (perfekt für `<main>` oder Modal-Überschriften!).\n- `tabindex="0"`: Macht ein Element in natürlicher DOM-Reihenfolge per `Tab` fokussierbar.\n- `tabindex="1+"`: Antipattern – zerstört die erwartbare Tab-Reihenfolge.',
    codeExample: `<body>
  <a href="#main-content" class="skip-link">Direkt zum Inhalt</a>
  <header><nav aria-label="Hauptnavigation">...</nav></header>
  <main id="main-content" tabindex="-1">
    <h1>Dashboard</h1>
  </main>
</body>`,
    pitfalls: [
      '`display: none` auf dem Skip-Link verwenden – dann lässt er sich per `Tab` gar nicht erst anspringen!',
      '`tabindex="1"`, `tabindex="2"` etc. vergeben und damit ein Wartungs- und Barrierefreiheits-Chaos erzeugen.',
    ],
    tags: ['skip-link', 'tabindex', 'tastatur', 'fokus', 'a11y'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/tabindex',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-specialist',
    ...SYSTEM_META,
  },
  {
    id: 'html-spc-07',
    language: 'html',
    level: 'specialist',
    topic: 'Theme & Farbmodus',
    title: '<meta name="color-scheme"> für Hell/Dunkel-Modus',
    prompt:
      'Was bewirkt `<meta name="color-scheme" content="light dark">` schon vor dem Laden externer CSS-Dateien?',
    readAloud:
      '„Dieses Dokument unterstützt sowohl das helle als auch das dunkle Farbschema – der Browser färbt Canvas, Scrollbars und Formulare sofort passend ein.“',
    whyItMatters:
      'Ohne `<meta name="color-scheme">` blitzt im Dark Mode beim Seitenladen oft kurz ein grellweißer Hintergrund auf (FOUC), und native Scrollbars oder `<select>`-Popups bleiben hell.',
    syntax: '<meta name="color-scheme" content="light dark" />',
    answer:
      '`<meta name="color-scheme" content="light dark">` teilt dem HTML-Parser noch vor dem ersten Render mit, welche Farbschemata die Seite unterstützt (Reihenfolge = Präferenz). So wählt der Browser sofort dunkle Hintergrundfarben (`Canvas`), helle Standardtextfarben (`CanvasText`) und passende Scrollbars/Controls – perfekt kombinierbar mit CSS `light-dark()`.',
    codeExample: `<head>
  <meta charset="UTF-8" />
  <meta name="color-scheme" content="light dark" />
  <script>
    // Optional: Nutzer-Präferenz vor dem First Paint setzen
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') {
      document.querySelector('meta[name="color-scheme"]').content = saved;
    }
  </script>
</head>`,
    pitfalls: [
      'Nur `light dark` als `<meta>` setzen, aber eigene Farben fest auf Schwarz/Weiß hartkodieren – dann wird Text im Dark Mode unleserlich.',
      'Reihenfolge missverstehen: `dark light` bevorzugt Dunkel, falls das System keinen Wunsch äußert; `light dark` bevorzugt Hell.',
    ],
    tags: ['color-scheme', 'dark-mode', 'meta', 'fouc'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/color-scheme',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-spc-08',
    language: 'html',
    level: 'specialist',
    topic: 'Resource Hints',
    title: 'Resource Hints: preload, preconnect & modulepreload',
    prompt:
      'Wie unterscheiden sich `rel="preconnect"`, `rel="preload"` und `rel="modulepreload"` und wann brauchst du `crossorigin`?',
    readAloud:
      '„preconnect öffnet vorab die Verbindung zum Server; preload lädt eine kritische Datei sofort mit Typangabe as; modulepreload lädt und parst ein ES-Modul samt Abhängigkeiten.“',
    whyItMatters:
      'Richtig gesetzte Resource Hints brechen tiefe Wasserfall-Ladeketten (z. B. CSS -> Webfont oder JS -> Modul-Importe) auf und beschleunigen LCP/FCP.',
    syntax:
      '<link rel="preconnect" href="https://fonts.example" crossorigin />\n<link rel="preload" href="/font.woff2" as="font" type="font/woff2" crossorigin />\n<link rel="modulepreload" href="/src/app.js" />',
    answer:
      '- `preconnect`: Führt DNS-Lookup, TCP-Handshake und TLS vorab für eine fremde Domain aus.\n- `preload`: Lädt eine kritische Ressource für die **aktuelle** Seite sofort vor (`as="font"|"style"|"image"|"script"` Pflicht!). Fonts brauchen fast immer `crossorigin`, sonst werden sie doppelt geladen!\n- `modulepreload`: Lädt und kompiliert ein ES-Modul inklusive seiner Import-Abhängigkeiten vor.',
    codeExample: `<head>
  <!-- Frühe Verbindung zum CDN -->
  <link rel="preconnect" href="https://cdn.example.com" crossorigin />

  <!-- Kritische Schriftart vorladen (crossorigin ist Pflicht bei Fonts!) -->
  <link
    rel="preload"
    href="/fonts/inter.woff2"
    as="font"
    type="font/woff2"
    crossorigin
  />

  <!-- Kritisches ES-Modul vorladen -->
  <link rel="modulepreload" href="/src/main.js" />
</head>`,
    pitfalls: [
      'Bei `rel="preload" as="font"` das `crossorigin`-Attribut weglassen: Fonts werden immer im CORS-Modus angefordert – ohne `crossorigin` lädt der Browser die Datei zweimal!',
      'Zu viele Dateien mit `preload` vollstopfen und dadurch Bandbreite für das eigentliche LCP-Bild stehlen.',
    ],
    tags: ['preload', 'preconnect', 'modulepreload', 'performance', 'link'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/preload',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },

  // =========================================================================
  // MASTER (7 Karten, difficulty: 3)
  // =========================================================================
  {
    id: 'html-mst-01',
    language: 'html',
    level: 'master',
    topic: 'Invoker Commands API',
    title: 'command & commandfor (inkl. Custom --* Commands)',
    prompt:
      'Wie ersetzt die Invoker Commands API (`command` & `commandfor`) JavaScript-Click-Listener für Dialoge, Popovers und eigene Aktionen?',
    readAloud:
      '„Dieser Button sendet den Befehl show-modal (oder den eigenen Befehl --rotate-left) direkt an das Zielelement in commandfor.“',
    whyItMatters:
      'Die Invoker Commands API (Baseline Dezember 2025) vereinheitlicht deklarative UI-Steuerung über `popovertarget` hinaus auch für `<dialog>` und eigene Komponenten via `CommandEvent`.',
    syntax:
      '<button commandfor="my-dlg" command="show-modal">Öffnen</button>\n<button commandfor="img" command="--rotate-left">Drehen</button>',
    answer:
      '`commandfor="id"` am `<button>` verknüpft den Button mit einem Zielelement (`button.commandForElement`), `command="..."` benennt die Aktion:\n- Eingebaute Befehle: `show-modal`, `close`, `request-close` (für `<dialog>`), `toggle-popover`, `show-popover`, `hide-popover` (für Popovers).\n- Eigene Befehle beginnen verpflichtend mit `--` (z. B. `--rotate-left`) und lösen auf dem Zielelement ein `command`-Event (`e.command`, `e.source`) aus.',
    codeExample: `<!-- Deklaratives Dialog-Steuern ohne JS-Click-Handler -->
<button type="button" commandfor="hilfe-dlg" command="show-modal">
  Hilfe öffnen
</button>

<dialog id="hilfe-dlg">
  <p>Tastaturkürzel: Strg+Enter startet den Test.</p>
  <button type="button" commandfor="hilfe-dlg" command="close">
    Schließen
  </button>
</dialog>

<!-- Custom Command (Präfix -- ist Pflicht) -->
<button type="button" commandfor="preview-box" command="--refresh">
  Aktualisieren
</button>
<div id="preview-box"></div>
<script>
  document.getElementById('preview-box').addEventListener('command', (e) => {
    if (e.command === '--refresh') {
      // Eigene Logik ausführen
    }
  });
</script>`,
    pitfalls: [
      'Eigene Befehle ohne `--`-Präfix schreiben (z. B. `command="refresh"`): Unbekannte Werte ohne `--` lösen kein `CommandEvent` aus.',
      '`commandfor` auf einen `<button type="submit">` innerhalb eines Formulars setzen ohne `type="button"` – das löst sonst ungewollt den Formularversand aus.',
    ],
    tags: ['invoker-commands', 'command', 'commandfor', 'dialog', 'baseline-2025'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API',
    specVersion: 'WHATWG HTML Living Standard (Baseline Dez 2025)',
    verified: true,
    relatedChallengeId: 'html-ch-master',
    ...SYSTEM_META,
  },
  {
    id: 'html-mst-02',
    language: 'html',
    level: 'master',
    topic: 'Web Components Bausteine',
    title: '<template> & <slot> für wiederverwendbares Markup',
    prompt:
      'Warum bleibt der Inhalt eines `<template>` beim Laden inaktiv und wie verteilen benannte und Standard-`<slot>`s Inhalte im Shadow DOM?',
    readAloud:
      '„template hält eine inaktive DOM-Schablone vor; slot markiert Platzhalter im Shadow DOM, in die der Nutzer von außen eigene Elemente projiziert.“',
    whyItMatters:
      '`<template>` parst HTML vorab ohne Bilder zu laden oder Skripte auszuführen, und `<slot>` ermöglicht echte Komponenten-Komposition im Browser-Standard.',
    syntax:
      '<template id="tpl">\n  <slot name="title">Standardtitel</slot>\n  <slot></slot>\n</template>',
    answer:
      '- `<template>`: Enthält ein `DocumentFragment` (`template.content`), das geparst, aber weder gerendert noch ausgeführt wird, bis man es mit `content.cloneNode(true)` einfügt.\n- `<slot>`: Platzhalter im Shadow DOM. Elemente mit `slot="title"` landen im `<slot name="title">`; Elemente ohne `slot`-Attribut landen im unbenannten Default-`<slot>`.',
    codeExample: `<template id="card-tpl">
  <article class="card">
    <header><slot name="title">Ohne Titel</slot></header>
    <div class="body"><slot></slot></div>
  </article>
</template>

<!-- Verwendung im Light DOM eines Custom Elements -->
<info-card>
  <h2 slot="title">Web Components</h2>
  <p>Dieser Absatz landet im Default-Slot.</p>
</info-card>`,
    pitfalls: [
      'Mit `template.innerHTML` statt `template.content.cloneNode(true)` arbeiten – das klont langsamer und verliert Strukturvorteile.',
      'Erwarten, dass `<slot>` außerhalb eines Shadow DOM funktioniert: `<slot>`-Projektion greift ausschließlich innerhalb eines Shadow Roots.',
    ],
    tags: ['template', 'slot', 'web-components', 'shadow-dom'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/slot',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-master',
    ...SYSTEM_META,
  },
  {
    id: 'html-mst-03',
    language: 'html',
    level: 'master',
    topic: 'Kapselung',
    title: 'Shadow DOM mit attachShadow({ mode })',
    prompt:
      'Was kapselt `element.attachShadow({ mode: "open" | "closed" })` und welche CSS-Eigenschaften dringen trotzdem hindurch?',
    readAloud:
      '„Hängt einen gekapselten Schatten-DOM-Baum an das Host-Element an; Styles darin leaken nicht nach außen, aber vererbbare CSS-Werte und Custom Properties fließen hinein.“',
    whyItMatters:
      'Shadow DOM schützt Komponenten-Markup und CSS vor ungewollten Seiteneffekten fremder Stylesheets auf derselben Seite.',
    syntax:
      'const shadow = this.attachShadow({ mode: "open" });\n// optional: delegatesFocus: true',
    answer:
      '`attachShadow()` erzeugt einen isolierten Teilbaum (`ShadowRoot`) auf einem Host-Element. CSS-Selektoren von außen greifen nicht ins Shadow DOM und innere Styles leaken nicht nach außen. **Ausnahme**: Vererbte CSS-Properties (`color`, `font-family`) und CSS Custom Properties (`--accent`) passieren die Grenze.',
    codeExample: `class BadgeElement extends HTMLElement {
  constructor() {
    super();
    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = \`
      <style>
        /* Gilt nur innerhalb dieses Shadow Roots */
        span { color: var(--badge-color, inherit); font-weight: 700; }
      </style>
      <span><slot></slot></span>
    \`;
  }
}
customElements.define('ui-badge', BadgeElement);`,
    pitfalls: [
      'Glauben, `mode: "closed"` böte echte Sicherheit vor bösartigem Code auf derselben Seite – per Monkey-Patching von `Element.prototype.attachShadow` lässt sich auch das abfangen.',
      'Event-Targeting übersehen: Events, die aus dem Shadow DOM nach außen blubbern (sofern `composed: true`), werden auf das Host-Element umadressiert (Event Retargeting).',
    ],
    tags: ['shadow-dom', 'attachShadow', 'kapselung', 'web-components'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Element/attachShadow',
    specVersion: 'DOM Living Standard',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-mst-04',
    language: 'html',
    level: 'master',
    topic: 'SSR für Web Components',
    title: 'Declarative Shadow DOM (<template shadowrootmode="open">)',
    prompt:
      'Wie ermöglicht `<template shadowrootmode="open">` Server-Side Rendering (SSR) von Shadow DOM ohne JavaScript beim Initial-Render?',
    readAloud:
      '„Deklaratives Shadow-Template wird vom HTML-Parser sofort beim Einlesen in ein echtes Shadow Root des Elternelements umgewandelt.“',
    whyItMatters:
      'Klassisches `attachShadow()` braucht JavaScript und verursacht Layout-Flackern (FOUC). Declarative Shadow DOM rendert Komponenten sofort im ersten HTML-Stream.',
    syntax:
      '<my-card>\n  <template shadowrootmode="open">\n    <style>...</style>\n    <slot></slot>\n  </template>\n  <p>Inhalt</p>\n</my-card>',
    answer:
      'Stößt der HTML-Parser beim Laden auf `<template shadowrootmode="open">` (oder `"closed"`), hängt er dessen Inhalt **sofort** als `ShadowRoot` an das direkte Elternelement und entfernt das `<template>`-Element aus dem normalen DOM. Optionale Attribute sind `shadowrootdelegatesfocus`, `shadowrootclonable` und `shadowrootserializable`.',
    codeExample: `<user-banner>
  <!-- Wird vom HTML-Parser direkt in ein ShadowRoot verwandelt -->
  <template shadowrootmode="open" shadowrootdelegatesfocus>
    <style>
      :host { display: block; border: 1px solid currentColor; padding: 1rem; }
    </style>
    <h2><slot name="name"></slot></h2>
  </template>
  <span slot="name">Ada Lovelace</span>
</user-banner>`,
    pitfalls: [
      'Denken, `element.innerHTML = "<template shadowrootmode=open>..."` aktiviere Declarative Shadow DOM – `innerHTML` ignoriert es aus Sicherheits-/Kompatibilitätsgründen! Dafür braucht es `setHTMLUnsafe()`.',
      'Beim Client-Hydrieren eines Custom Elements erneut `this.attachShadow()` aufrufen ohne vorher `if (!this.shadowRoot)` zu prüfen (wirft `NotSupportedError`).',
    ],
    tags: ['declarative-shadow-dom', 'shadowrootmode', 'ssr', 'web-components'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/template#shadowrootmode',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-master',
    ...SYSTEM_META,
  },
  {
    id: 'html-mst-05',
    language: 'html',
    level: 'master',
    topic: 'Dialog-Steuerung',
    title: '<dialog closedby="any" | "closerequest" | "none">',
    prompt:
      'Wie steuerst du über `closedby` auf `<dialog>`, ob Klick-außerhalb (Light Dismiss) und `Esc` erlaubt sind?',
    readAloud:
      '„Dieser Dialog lässt sich durch ‚any‘ (Klick aufs Backdrop oder Esc), nur per ‚closerequest‘ (Esc) oder ‚none‘ (nur per eigenem Button) schließen.“',
    whyItMatters:
      'Früher musste man Klicks auf das `::backdrop` mühsam per Koordinaten-Vergleich in JavaScript nachbauen. `closedby="any"` erledigt echtes Light Dismiss rein deklarativ.',
    syntax:
      '<dialog id="dlg" closedby="any">...</dialog>\n// Werte: "any" | "closerequest" | "none"',
    answer:
      '- `closedby="any"`: Schließt per Light Dismiss (Klick/Tap außerhalb), Plattform-Aktion (`Esc`/Android-Zurück) und `.close()`.\n- `closedby="closerequest"` (Standard bei `showModal()`): Schließt per `Esc` und `.close()`, **nicht** per Klick außerhalb.\n- `closedby="none"` (Standard bei `show()`): Weder Light Dismiss noch `Esc` schließen ihn – nur explizite Buttons/Skripte.',
    codeExample: `<!-- Modaler Dialog mit Light Dismiss per Backdrop-Klick -->
<dialog id="quick-info" closedby="any">
  <h2>Schnellinfo</h2>
  <p>Klick außerhalb oder Esc schließt mich sofort.</p>
  <button type="button" commandfor="quick-info" command="close">OK</button>
</dialog>

<!-- Kritischer Dialog: kein versehentliches Esc-Schließen -->
<dialog id="legal-dlg" closedby="none">
  <h2>Nutzungsbedingungen bestätigen</h2>
  <form method="dialog">
    <button value="accept">Zustimmen</button>
  </form>
</dialog>`,
    pitfalls: [
      '`closedby="none"` leichtfertig einsetzen: Tastaturnutzende erwarten meist, dass `Esc` Modale schließt – nur bei zwingenden Bestätigungen deaktivieren.',
      'Vergessen, dass `closedby` nur für das Schließen durch Nutzende gilt – `dialog.close()` funktioniert immer.',
    ],
    tags: ['dialog', 'closedby', 'light-dismiss', 'modal'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog#closedby',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-master',
    ...SYSTEM_META,
  },
  {
    id: 'html-mst-06',
    language: 'html',
    level: 'master',
    topic: 'Mobile Eingabe-UX',
    title: 'inputmode & enterkeyhint für virtuelle Tastaturen',
    prompt:
      'Wie steuerst du mit `inputmode` und `enterkeyhint` Layout und Enter-Taste auf Smartphone-Tastaturen, ohne den Eingabetyp zu verfälschen?',
    readAloud:
      '„Zeige mobil die Zifferntastatur per inputmode numeric und beschrifte die Enter-Taste per enterkeyhint als ‚Absenden‘ oder ‚Weiter‘.“',
    whyItMatters:
      'PLZ, 2FA-Codes oder IBANs sind keine mathematischen Zahlen (`type="number"` würde führende Nullen fressen). `inputmode` löst das Tastatur-Problem sauber auf `type="text"`.',
    syntax:
      '<input type="text" inputmode="numeric" enterkeyhint="done" />',
    answer:
      '- `inputmode`: Steuert das Tastatur-Layout (`none`, `text`, `decimal`, `numeric`, `tel`, `search`, `email`, `url`), unabhängig von `type` und Validierung.\n- `enterkeyhint`: Beschriftet die Return-Taste mobil kontextgerecht (`enter`, `done`, `go`, `next`, `previous`, `search`, `send`). Beide sind globale Attribute (auch für `contenteditable`).',
    codeExample: `<!-- 6-stelliger 2FA-Code mit führenden Nullen erlaubt -->
<label for="otp">Sicherheitscode</label>
<input
  id="otp"
  type="text"
  inputmode="numeric"
  pattern="[0-9]{6}"
  autocomplete="one-time-code"
  enterkeyhint="done"
/>

<!-- Preis mit Dezimaltrennzeichen -->
<label for="price">Betrag</label>
<input id="price" type="text" inputmode="decimal" enterkeyhint="next" />`,
    pitfalls: [
      '`type="number"` für PLZ, Kreditkarten oder PINs nutzen statt `type="text" inputmode="numeric"`.',
      '`inputmode="numeric"` mit Validierung verwechseln: Am Desktop kann man trotzdem Buchstaben eintippen, daher immer mit `pattern` absichern.',
    ],
    tags: ['inputmode', 'enterkeyhint', 'mobile', 'ux', 'tastatur'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inputmode',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-master',
    ...SYSTEM_META,
  },
  {
    id: 'html-mst-07',
    language: 'html',
    level: 'master',
    topic: 'Strukturierte Daten & SEO',
    title: 'JSON-LD (<script type="application/ld+json">) & Open Graph',
    prompt:
      'Wie stellst du strukturierte Schema.org-Daten via JSON-LD und Link-Vorschauen via Open Graph im `<head>` bereit?',
    readAloud:
      '„Dieses Daten-Script beschreibt den Seiteninhalt maschinenlesbar als Schema.org-Objekt im JSON-LD-Format; Open-Graph-Tags liefern Titel und Bild für Social-Media-Vorschauen.“',
    whyItMatters:
      'Suchmaschinen nutzen JSON-LD für Rich Results (Kurse, FAQs, Artikel, Rezepte), während Messenger und soziale Netzwerke beim Teilen eines Links Open-Graph-Metadaten auslesen.',
    syntax:
      '<meta property="og:title" content="Titel" />\n<script type="application/ld+json">{ "@context": "https://schema.org", "@type": "Course" }</script>',
    answer:
      '- **JSON-LD**: Ein `<script type="application/ld+json">` mit gültigem JSON (`@context: "https://schema.org"`, `@type`, Eigenschaften) wird nicht als JavaScript ausgeführt, sondern von Suchmaschinen geparst.\n- **Open Graph**: `<meta property="og:title" | "og:type" | "og:image" | "og:url" content="...">` definiert die Vorschaukarte beim Teilen.',
    codeExample: `<head>
  <meta property="og:title" content="CodeForge – HTML5 Mastery" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://example.de/html" />
  <meta property="og:image" content="https://example.de/og-html.png" />

  <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "Course",
      "name": "HTML5 Mastery",
      "inLanguage": "de"
    }
  </script>
</head>`,
    pitfalls: [
      'Bei Open Graph `name="og:title"` statt `property="og:title"` schreiben – Open Graph nutzt zwingend das RDFa-Attribut `property`.',
      'Trailing Commas oder Kommentare im JSON-LD-Block hinterlassen – JSON-LD muss strikt valides JSON sein.',
    ],
    tags: ['json-ld', 'open-graph', 'seo', 'schema-org', 'metadaten'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Glossary/Metadata',
    specVersion: 'JSON-LD 1.1 / Open Graph Protocol',
    verified: true,
    relatedChallengeId: 'html-ch-grandmaster',
    ...SYSTEM_META,
  },

  // =========================================================================
  // GRANDMASTER (5 Karten, difficulty: 3)
  // =========================================================================
  {
    id: 'html-gm-01',
    language: 'html',
    level: 'grandmaster',
    topic: 'Form-Associated Custom Elements',
    title: 'formAssociated = true & ElementInternals (inkl. ARIA-Mapping)',
    prompt:
      'Wie integrierst du ein eigenes Web Component vollwertig in `<form>`, `FormData`, Validierung und den Accessibility Tree?',
    readAloud:
      '„Mit static formAssociated = true wird das Custom Element zum echten Formularfeld; attachInternals liefert Formwert, Validierung und Standard-ARIA-Rollen direkt am Element.“',
    whyItMatters:
      'Ohne `ElementInternals` erscheinen Custom Elements weder in `FormData`, noch lassen sie sich mit `<form>` zurücksetzen oder validieren – und man musste früher hässliche `role`-Attribute nach außen spiegeln.',
    syntax:
      'class MyInput extends HTMLElement {\n  static formAssociated = true;\n  #internals = this.attachInternals();\n  // setFormValue(), setValidity(), role/ariaChecked auf #internals\n}',
    answer:
      'Mit `static formAssociated = true` und `this.attachInternals()` erhält die Klasse ein `ElementInternals`-Objekt:\n- `setFormValue(value, state)`: übergibt den Wert an `<form>` / `FormData`.\n- `setValidity(flags, message, anchor)`: bindet sich in `checkValidity()`/`reportValidity()` ein.\n- Lebenszyklus-Callbacks: `formResetCallback()`, `formDisabledCallback(disabled)`, `formStateRestoreCallback()`.\n- **ARIA-Mapping**: Über `internals.role = "checkbox"` und `internals.ariaChecked = "true"` setzt man Standard-Semantik intern, ohne das HTML mit `role="..."`-Attributen zu verschmutzen.',
    codeExample: `class CustomSwitch extends HTMLElement {
  static formAssociated = true;
  #internals;
  #checked = false;

  constructor() {
    super();
    this.#internals = this.attachInternals();
    // Standard-ARIA-Semantik direkt über ElementInternals setzen
    this.#internals.role = 'switch';
    this.#internals.ariaChecked = 'false';
    this.#internals.setFormValue(null);
  }

  toggle() {
    this.#checked = !this.#checked;
    this.#internals.ariaChecked = String(this.#checked);
    this.#internals.setFormValue(this.#checked ? 'on' : null);
  }

  formResetCallback() {
    this.#checked = false;
    this.#internals.ariaChecked = 'false';
    this.#internals.setFormValue(null);
  }
}`,
    pitfalls: [
      '`attachInternals()` mehrmals auf derselben Instanz aufrufen – das wirft einen `NotSupportedError`.',
      'Beim Aufruf von `setValidity({ valueMissing: true }, "Pflichtfeld")` vergessen, bei gültiger Eingabe `setValidity({})` wieder zu leeren.',
    ],
    tags: ['element-internals', 'form-associated', 'web-components', 'aom', 'aria'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/ElementInternals',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-gm-02',
    language: 'html',
    level: 'grandmaster',
    topic: 'XSS-Schutz im Browser',
    title: 'HTML Sanitizer API (setHTML()) & Trusted Types',
    prompt:
      'Wie greifen `element.setHTML()` und die Trusted Types API gegen DOM-XSS ineinander?',
    readAloud:
      '„setHTML bereinigt unsicheres HTML direkt nativ im Browser vor dem Einfügen; Trusted Types sperrt klassische gefährliche Senken wie innerHTML per CSP komplett ab.“',
    whyItMatters:
      'DOM-XSS entsteht durch unkontrolliertes Zuweisen von Strings an `innerHTML`. Die Kombination aus nativer Sanitization und typgeprüften Senken verhindert ganze Fehlerklassen strukturell.',
    syntax:
      'el.setHTML(untrustedHtml);\n// CSP: Content-Security-Policy: require-trusted-types-for \'script\';',
    answer:
      '- **HTML Sanitizer API**: `element.setHTML(html)` (und `shadowRoot.setHTML()`) entfernt standardmäßig automatisch XSS-Vektoren wie `<script>`, `<iframe>`, `onload`/`onerror`-Handler und `javascript:`-URLs und garantiert immer einen XSS-sicheren Basis-Output (weshalb kein Trusted-Types-Objekt nötig ist). Im Gegensatz dazu ist `setHTMLUnsafe()` für deklaratives Shadow DOM / benutzerdefinierte Fälle gedacht und unterliegt Trusted Types.\n- **Trusted Types**: Über CSP `require-trusted-types-for \'script\'` blockiert der Browser rohe Strings an `innerHTML` & Co. und akzeptiert nur noch `TrustedHTML`-Objekte aus `trustedTypes.createPolicy(...)`.',
    codeExample: `const untrusted = '<p>Hallo <img src="x" onerror="alert(1)"></p><script>steal()</script>';

// 1. Nativ bereinigt einfügen (Safe-Methode, kein XSS möglich):
const target = document.getElementById('comment-body');
if (typeof target.setHTML === 'function') {
  target.setHTML(untrusted); // Entfernt <script> und onerror automatisch
}

// 2. Trusted Types Policy als Schutzschicht für ältere innerHTML-Pfade:
if (window.trustedTypes) {
  const policy = trustedTypes.createPolicy('app-sanitizer', {
    createHTML: (raw) => sanitizeWithLibrary(raw),
  });
  // target.innerHTML = policy.createHTML(untrusted);
}`,
    pitfalls: [
      '`element.setHTMLUnsafe()` mit `element.setHTML()` verwechseln: `setHTMLUnsafe` bereinigt ohne übergebenen Sanitizer NICHT und fällt unter Trusted-Types-Prüfung.',
      'Bei Trusted Types eine Policy erstellen, die den Input ungeprüft durchreicht (`createHTML: s => s`) – das macht den Schutz wirkungslos.',
    ],
    tags: ['sanitizer-api', 'setHTML', 'trusted-types', 'xss', 'security'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/HTML_Sanitizer_API',
    specVersion: 'WICG Sanitizer API / W3C Trusted Types',
    verified: true,
    ...SYSTEM_META,
  },
  {
    id: 'html-gm-03',
    language: 'html',
    level: 'grandmaster',
    topic: 'Native Modul-Auflösung',
    title: 'Import Maps (<script type="importmap">)',
    prompt:
      'Welche Regeln gelten für `<script type="importmap">`, damit „bare specifiers“ wie `import "lit"` ohne Bundler im Browser funktionieren?',
    readAloud:
      '„Diese Import-Tabelle übersetzt nackte Modulnamen wie lit oder Präfixe wie app/ in echte URLs – und muss vor jedem ES-Modul im Dokument stehen.“',
    whyItMatters:
      'Import Maps ermöglichen Build-freie Setups, Cache-Busting über Hash-Dateinamen ohne Kaskaden-Invalidierung im Import-Graph und gezielte `scopes` für Versionskonflikte.',
    syntax:
      '<script type="importmap">\n{\n  "imports": { "lit": "/vendor/lit.js", "app/": "/src/app/" },\n  "scopes": { "/legacy/": { "lit": "/vendor/lit-v2.js" } }\n}\n</script>',
    answer:
      'Ein `<script type="importmap">` enthält inline ein JSON-Objekt mit `"imports"` (und optional `"scopes"`/`"integrity"`). Wichtige Spezifikationsregeln:\n1. Es muss **vor** dem ersten `<script type="module">` stehen, das betroffene Spezifizierer lädt.\n2. Attribute wie `src`, `async`, `defer`, `crossorigin`, `integrity` oder `referrerpolicy` sind **verboten**.\n3. Pfad-Präfixe müssen auf `/` enden (`"app/": "/src/app/"`).\n4. Gilt für `import`/`import()` im Dokument (nicht für klassische `<script src>`-Tags).',
    codeExample: `<head>
  <!-- 1. Import Map vor allen Modulen definieren -->
  <script type="importmap">
    {
      "imports": {
        "lit": "/vendor/lit-3.2.js",
        "app/": "/src/app/"
      }
    }
  </script>

  <!-- 2. Modul nutzt den aufgelösten Spezifizierer -->
  <script type="module">
    import { html } from 'lit';
    import { init } from 'app/main.js';
  </script>
</head>`,
    pitfalls: [
      'Das `<script type="importmap">` erst nach einem `<script type="module">` einbinden oder ein `src`-Attribut anhängen – beides macht es ungültig.',
      'Beim Präfix-Mapping den abschließenden Slash `/` vergessen (`"app": "/src/app"` mappt dann nur exakt `"app"`, nicht `"app/main.js"`).',
    ],
    tags: ['importmap', 'es-modules', 'bundler-free', 'script'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script/type/importmap',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    relatedChallengeId: 'html-ch-grandmaster',
    ...SYSTEM_META,
  },
  {
    id: 'html-gm-04',
    language: 'html',
    level: 'grandmaster',
    topic: 'Spekulatives Laden',
    title: 'Speculation Rules API (<script type="speculationrules">)',
    prompt:
      'Wie unterscheidet sich `"prefetch"` von `"prerender"` in `<script type="speculationrules">` und welche Attribute sind am `<script>`-Tag verboten?',
    readAloud:
      '„Spekulationsregeln laden wahrscheinliche nächste Seiten vor: prefetch holt nur die HTML-Antwort, prerender rendert die Zielseite bereits unsichtbar im Hintergrund.“',
    whyItMatters:
      'Die Speculation Rules API löst das alte `<link rel="prerender">` ab und erreicht nahezu verzögerungsfreie Seitenwechsel (0 ms LCP bei Treffern), unterstützt progressive Verbesserung und feinsteuerbare `eagerness`-Stufen.',
    syntax:
      '<script type="speculationrules">\n{\n  "prefetch": [{ "source": "list", "urls": ["/next.html"] }],\n  "prerender": [{ "where": { "href_matches": "/docs/*" }, "eagerness": "moderate" }]\n}\n</script>',
    answer:
      '- `"prefetch"`: Lädt nur die Haupt-Dokumentantwort (kein Subresource-Fetch, kein JS-Execute).\n- `"prerender"`: Lädt und rendert die komplette Seite inklusive Subressourcen und JS in einem unsichtbaren Hintergrund-Kontext (Navigation erfolgt sofort).\n- Quellen: `"list"` (explizite `urls`) oder `"document"` (`where`-Regeln auf Links in der Seite) mit `eagerness` (`"immediate"`, `"eager"`, `"moderate"`, `"conservative"`).\n- Wie bei Import Maps sind `src`, `async`, `defer`, `nomodule`, `crossorigin`, `integrity`, `referrerpolicy` verboten.',
    codeExample: `<script type="speculationrules">
  {
    "prefetch": [
      {
        "source": "list",
        "urls": ["/lektion-2.html", "/glossar.html"]
      }
    ],
    "prerender": [
      {
        "where": { "href_matches": "/kurse/*" },
        "eagerness": "moderate"
      }
    ]
  }
</script>`,
    pitfalls: [
      'Agressive `prerender`-Regeln auf Links mit Nebeneffekten (z. B. `/logout` oder Warenkorb-Aktionen) anwenden – sie werden sonst vor dem Klick ausgeführt!',
      'Vergessen, dass nicht unterstützende Browser `<script type="speculationrules">` gefahrlos ignorieren (Progressive Enhancement) und keine `src`/`defer`-Attribute erlaubt sind.',
    ],
    tags: ['speculation-rules', 'prefetch', 'prerender', 'performance'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script/type/speculationrules',
    specVersion: 'WICG Speculation Rules / WHATWG HTML',
    verified: true,
    relatedChallengeId: 'html-ch-grandmaster',
    ...SYSTEM_META,
  },
  {
    id: 'html-gm-05',
    language: 'html',
    level: 'grandmaster',
    topic: 'Content Security Policy',
    title: 'CSP-Härtung: frame-ancestors, base-uri & object-src',
    prompt:
      'Warum reicht `default-src \'self\'` allein NICHT aus und weshalb musst du `frame-ancestors`, `base-uri` und `object-src` explizit härten (inkl. `<meta>`-Falle)?',
    readAloud:
      '„default-src schützt viele Ressourcen, fällt aber NICHT auf frame-ancestors und base-uri zurück; daher sperren wir Einbettung, base-Tag-Hijacking und Plugins explizit auf none oder self.“',
    whyItMatters:
      'Ohne `base-uri` können Angreifende per injiziertem `<base href="https://evil.com/">` relative Skript-URLs umleiten. Ohne `frame-ancestors` droht Clickjacking. Und `frame-ancestors` wird in `<meta>` stillschweigend ignoriert!',
    syntax:
      "Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';",
    answer:
      '- **`object-src \'none\'`**: Blockiert veraltete/gefährliche Plugin-Tags (`<object>`, `<embed>`).\n- **`base-uri \'self\'` (oder `\'none\'`)**: Verhindert `<base>`-Tag-Injection (fällt **nicht** auf `default-src` zurück!).\n- **`frame-ancestors \'none\'` (oder `\'self\'`)**: Schützt modern vor Clickjacking (ersetzt `X-Frame-Options`; fällt **nicht** auf `default-src` zurück!).\n- **Wichtige `<meta>`-Grenze**: `<meta http-equiv="Content-Security-Policy">` unterstützt `object-src` und `base-uri`, ignoriert aber `frame-ancestors`, `report-uri` und `sandbox` – diese müssen per HTTP-Header kommen!',
    codeExample: `<!-- HTTP-Response-Header (empfohlen für volle CSP inkl. frame-ancestors):
Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none';
-->

<!-- Im HTML-<meta> greifen u. a. object-src & base-uri (NICHT frame-ancestors): -->
<meta
  http-equiv="Content-Security-Policy"
  content="default-src 'self'; object-src 'none'; base-uri 'self';"
/>`,
    pitfalls: [
      '`frame-ancestors` nur in ein `<meta http-equiv="Content-Security-Policy">` schreiben: Der Browser ignoriert die Direktive dort komplett!',
      'Annehmen, `default-src \'self\'` schränke automatisch `<base>` oder Framing ein – weder `base-uri` noch `frame-ancestors` erben von `default-src`.',
    ],
    tags: ['csp', 'security', 'frame-ancestors', 'base-uri', 'object-src'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP',
    specVersion: 'W3C Content Security Policy Level 3',
    verified: true,
    relatedChallengeId: 'html-ch-grandmaster',
    ...SYSTEM_META,
  },
] as const;
