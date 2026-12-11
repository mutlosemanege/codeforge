import type { CodeChallenge } from '../../types/domain';

export const HTML_CHALLENGES: readonly CodeChallenge[] = [
  // 1. ASPIRANT
  {
    id: 'html-ch-aspirant',
    language: 'html',
    level: 'aspirant',
    difficulty: 1,
    topic: 'Semantik, Landmarks & Interaktion',
    title: 'Semantische Profilseite mit Navigation',
    description:
      'Baue eine saubere, barrierefreie Profilseite mit den zentralen HTML5-Landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), korrekter Überschriftenhierarchie, einem sicheren externen Link, einem `<article>`-Bild mit Layout-Stabilität und einem echten Aktions-Button.',
    instructions: [
      'Erstelle `<header>`, `<main>` und `<footer>` als direkte Struktur-Landmarks.',
      'Platziere im `<header>` ein `<nav aria-label="Hauptnavigation">` mit einer `<ul>`-Liste und mindestens 2 `<a>`-Links (mindestens ein externer Link mit `target="_blank"` und `rel="noopener noreferrer"`).',
      'Setze in `<main>` genau eine `<h1>`-Überschrift sowie ein `<article>` mit einer `<h2>`-Überschrift.',
      'Füge im `<article>` ein `<img>` mit aussagekräftigem `alt`-Text sowie `width` und `height` Attributen ein.',
      'Ergänze im `<article>` einen interaktiven `<button type="button">` (z. B. „Profil folgen“).',
    ],
    starterCode: `<!-- Ergänze die fehlenden semantischen Tags und Attribute -->
<div class="header">
  <nav>
    <a href="#ueber">Über mich</a>
    <a href="https://developer.mozilla.org" target="_blank">MDN</a>
  </nav>
</div>

<div class="main">
  <h3>Ada Lovelace</h3>
  <div>
    <h4>Biografie</h4>
    <img src="ada.png" />
    <span onclick="alert('Gefolgt')">Folgen</span>
  </div>
</div>

<div class="footer">
  <p>&copy; 2026 CodeForge</p>
</div>`,
    solutionCode: `<header>
  <nav aria-label="Hauptnavigation">
    <ul>
      <li><a href="#ueber">Über mich</a></li>
      <li>
        <a
          href="https://developer.mozilla.org"
          target="_blank"
          rel="noopener noreferrer"
        >
          MDN Web Docs (extern)
        </a>
      </li>
    </ul>
  </nav>
</header>

<main id="ueber">
  <h1>Ada Lovelace</h1>
  <article>
    <h2>Biografie</h2>
    <img
      src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Crect width='120' height='120' fill='%23f97316'/%3E%3C/svg%3E"
      alt="Porträt-Symbol von Ada Lovelace"
      width="120"
      height="120"
    />
    <p>Pionierin der Programmierung und mathematischer Algorithmen.</p>
    <button type="button">Profil folgen</button>
  </article>
</main>

<footer>
  <p>&copy; 2026 CodeForge</p>
</footer>`,
    hints: [
      'Ersetze die `<div>`-Wrapper durch `<header>`, `<nav aria-label="...">`, `<main>` und `<footer>`. Links in `<nav>` gehören in `<ul><li><a>...</a></li></ul>`.',
      'Beim externen Link mit `target="_blank"` ergänze `rel="noopener noreferrer"`. Beim `<img>` sind `alt`, `width` und `height` Pflicht. Statt `<span onclick>` nutze `<button type="button">`.',
    ],
    relatedCardIds: [
      'html-asp-02',
      'html-asp-03',
      'html-asp-04',
      'html-asp-05',
      'html-asp-06',
      'html-asp-07',
      'html-asp-08',
    ],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/main',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    testScript: `
      test('landmarks', 'Header, Nav mit aria-label, genau ein Main und Footer vorhanden', async () => {
        assertTrue(Boolean(root.querySelector('header')), '<header> fehlt');
        const nav = root.querySelector('header nav');
        assertTrue(Boolean(nav), '<nav> innerhalb von <header> fehlt');
        assertTrue(
          Boolean(nav && nav.getAttribute('aria-label') && nav.getAttribute('aria-label').trim().length > 0),
          '<nav> benötigt ein nicht-leeres aria-label'
        );
        const mains = root.querySelectorAll('main');
        assertEqual(mains.length, 1, 'Es muss genau ein <main> existieren');
        assertTrue(Boolean(root.querySelector('footer')), '<footer> fehlt');
      });

      test('nav-list-links', 'Navigation nutzt <ul>/<li> mit sicherem externem Link', async () => {
        const items = root.querySelectorAll('nav ul > li > a');
        assertTrue(items.length >= 2, 'Mindestens 2 <a>-Links in nav > ul > li erwartet');
        const blankLink = root.querySelector('a[target="_blank"]');
        assertTrue(Boolean(blankLink), 'Ein externer Link mit target="_blank" wird erwartet');
        const rel = (blankLink && blankLink.getAttribute('rel')) || '';
        assertTrue(rel.includes('noopener') && rel.includes('noreferrer'), 'rel="noopener noreferrer" fehlt beim target="_blank"-Link');
      });

      test('headings-article', 'Saubere Überschriftenhierarchie (<h1> -> <h2> in <article>)', async () => {
        const h1s = root.querySelectorAll('main h1');
        assertEqual(h1s.length, 1, 'Genau eine <h1> in <main> erwartet');
        const h2 = root.querySelector('main article h2');
        assertTrue(Boolean(h2), '<h2> innerhalb von <main> <article> fehlt');
      });

      test('img-and-button', '<img> hat alt, width & height; Aktion nutzt <button type="button">', async () => {
        const img = root.querySelector('article img');
        assertTrue(Boolean(img), '<img> im <article> fehlt');
        const alt = img && img.getAttribute('alt');
        assertTrue(Boolean(alt && alt.trim().length > 0), '<img> braucht einen nicht-leeren alt-Text');
        assertTrue(Boolean(img && img.getAttribute('width')), '<img> braucht ein width-Attribut');
        assertTrue(Boolean(img && img.getAttribute('height')), '<img> braucht ein height-Attribut');

        const btn = root.querySelector('article button[type="button"]');
        assertTrue(Boolean(btn), '<button type="button"> im <article> fehlt');
      });
    `,
  },

  // 2. APPRENTICE
  {
    id: 'html-ch-apprentice',
    language: 'html',
    level: 'apprentice',
    difficulty: 1,
    topic: 'Formulare, Gruppierung & Tabellen',
    title: 'Zugängliches Bestellformular & Tarif-Tabelle',
    description:
      'Erstelle ein barrierefreies POST-Formular mit `<fieldset>`/`<legend>`, explizit verknüpften `<label>`-Elementen, `<select>`/`<optgroup>` und Radio-Buttons sowie eine semantische Preis-Tabelle.',
    instructions: [
      'Erstelle ein `<form method="post" action="/bestellung">`.',
      'Gruppiere die Kontaktdaten in einem `<fieldset>` mit `<legend>` und verknüpfe `<label for="customer-email">` mit `<input id="customer-email" type="email" name="email" required>`.',
      'Füge ein `<select id="topic-select" name="topic">` mit zugehörigem `<label for="topic-select">` und mindestens einer `<optgroup label="...">` mit mindestens 2 `<option>`s ein.',
      'Erstelle eine zweite Gruppe mit `<fieldset>`/`<legend>` und 2 Radio-Buttons (`type="radio"`), die denselben `name="plan"` teilen.',
      'Ergänze eine `<table>` mit `<caption>`, `<thead>`, `<tbody>` und mindestens 2 `<th scope="col">` im Kopf sowie `<th scope="row">` in den Zeilen.',
    ],
    starterCode: `<form>
  <div>
    <h3>Kundendaten</h3>
    <input type="text" placeholder="E-Mail-Adresse" />
    <select>
      <option>HTML</option>
      <option>CSS</option>
    </select>
  </div>

  <div>
    <input type="radio" name="plan_a" value="basis" /> Basis
    <input type="radio" name="plan_b" value="pro" /> Pro
  </div>

  <button>Absenden</button>
</form>

<table>
  <tr>
    <td>Tarif</td>
    <td>Preis</td>
  </tr>
  <tr>
    <td>Pro</td>
    <td>19 €</td>
  </tr>
</table>`,
    solutionCode: `<form method="post" action="/bestellung">
  <fieldset>
    <legend>Kontaktdaten &amp; Themenwahl</legend>
    <div>
      <label for="customer-email">E-Mail-Adresse</label>
      <input
        id="customer-email"
        type="email"
        name="email"
        required
      />
    </div>
    <div>
      <label for="topic-select">Schwerpunkt</label>
      <select id="topic-select" name="topic">
        <optgroup label="Frontend-Grundlagen">
          <option value="html">HTML5</option>
          <option value="css">CSS3</option>
        </optgroup>
      </select>
    </div>
  </fieldset>

  <fieldset>
    <legend>Tarif wählen</legend>
    <input id="plan-basis" type="radio" name="plan" value="basis" checked />
    <label for="plan-basis">Basis</label>

    <input id="plan-pro" type="radio" name="plan" value="pro" />
    <label for="plan-pro">Pro</label>
  </fieldset>

  <button type="submit">Bestellung absenden</button>
</form>

<table>
  <caption>Tarifübersicht 2026</caption>
  <thead>
    <tr>
      <th scope="col">Tarif</th>
      <th scope="col">Monatspreis</th>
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
    hints: [
      'Jedes `<fieldset>` benötigt direkt als erstes Kind ein `<legend>`. Radio-Buttons gehören mit demselben `name="plan"` zusammen.',
      'Prüfe bei `<label for="...">`, dass die `id` am Input/Select exakt übereinstimmt. Die Tabelle braucht `<caption>`, `<thead>`, `<tbody>` und `scope="col"` bzw. `scope="row"`.',
    ],
    relatedCardIds: [
      'html-asp-10',
      'html-app-01',
      'html-app-02',
      'html-app-03',
      'html-app-04',
      'html-app-05',
    ],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/fieldset',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    testScript: `
      test('form-attributes', 'Formular nutzt method="post" und action', async () => {
        const form = root.querySelector('form');
        assertTrue(Boolean(form), '<form> fehlt');
        assertEqual((form.getAttribute('method') || '').toLowerCase(), 'post', 'method="post" erwartet');
        assertTrue(Boolean(form.getAttribute('action')), 'action-Attribut am <form> erwartet');
      });

      test('fieldset-and-labels', 'Fieldsets mit Legend und expliziten Labels', async () => {
        const fieldsets = root.querySelectorAll('form fieldset');
        assertTrue(fieldsets.length >= 2, 'Mindestens 2 <fieldset>-Gruppen erwartet');
        fieldsets.forEach((fs, idx) => {
          assertTrue(Boolean(fs.querySelector('legend')), 'Fieldset #' + (idx + 1) + ' braucht ein <legend>');
        });

        const emailLabel = root.querySelector('label[for="customer-email"]');
        const emailInput = root.querySelector('input#customer-email[type="email"][name="email"]');
        assertTrue(Boolean(emailLabel), '<label for="customer-email"> fehlt');
        assertTrue(Boolean(emailInput), '<input id="customer-email" type="email" name="email"> fehlt');
        assertTrue(emailInput.hasAttribute('required'), 'E-Mail-Input sollte required sein');
      });

      test('select-optgroup-radio', 'Select mit Optgroup und zusammengehörige Radio-Gruppe', async () => {
        const selectLabel = root.querySelector('label[for="topic-select"]');
        const select = root.querySelector('select#topic-select[name="topic"]');
        assertTrue(Boolean(selectLabel && select), '<select id="topic-select" name="topic"> mit Label fehlt');
        const options = select.querySelectorAll('optgroup > option');
        assertTrue(options.length >= 2, '<optgroup> mit mindestens 2 <option>-Elementen erwartet');

        const radios = root.querySelectorAll('input[type="radio"][name="plan"]');
        assertTrue(radios.length >= 2, 'Mindestens 2 Radio-Buttons mit identischem name="plan" erwartet');
      });

      test('semantic-table', 'Tabelle mit caption, thead, tbody und th[scope]', async () => {
        const table = root.querySelector('table');
        assertTrue(Boolean(table), '<table> fehlt');
        assertTrue(Boolean(table.querySelector('caption')), '<caption> in <table> fehlt');
        const colHeaders = table.querySelectorAll('thead th[scope="col"]');
        assertTrue(colHeaders.length >= 2, 'Mindestens 2 <th scope="col"> im <thead> erwartet');
        const rowHeaders = table.querySelectorAll('tbody th[scope="row"]');
        assertTrue(rowHeaders.length >= 1, 'Mindestens ein <th scope="row"> im <tbody> erwartet');
      });
    `,
  },

  // 3. ADEPT
  {
    id: 'html-ch-adept',
    language: 'html',
    level: 'adept',
    difficulty: 2,
    topic: 'Constraint Validation & Responsive Medien',
    title: 'Validiertes Profil-Formular & Responsive <picture>',
    description:
      'Kombiniere native Constraint Validation (`required`, `minlength`, `pattern`, `autocomplete`), `<datalist>` + `<output>`, `<progress>` und ein responsives `<picture>`-Element mit `loading="lazy"` und `fetchpriority`.',
    instructions: [
      'Erstelle im `<form>` ein `<input id="handle" name="handle" type="text">` mit `required`, `minlength="3"`, `pattern="[a-zA-Z0-9_]+"` und `autocomplete="username"` (plus passendem `<label>`).',
      'Ergänze ein `<input id="role" list="role-list" name="role">` verknüpft mit `<datalist id="role-list">` (mind. 2 `<option>`s) sowie ein `<output name="status">` Element.',
      'Füge ein `<progress value="60" max="100">` Element für den Profil-Fortschritt ein.',
      'Baue ein `<picture>` mit mindestens einem `<source media="(min-width: 768px)" srcset="..." sizes="...">` und einem Fallback-`<img>` mit `alt`, `loading="lazy"` und `fetchpriority="low"`.',
    ],
    starterCode: `<form>
  <label for="handle">Kürzel</label>
  <input id="handle" name="handle" type="text" />

  <label for="role">Rolle</label>
  <input id="role" name="role" type="text" />

  <div>Fortschritt: 60%</div>
</form>

<img src="banner.jpg" alt="Banner" />`,
    solutionCode: `<form>
  <div>
    <label for="handle">Benutzerkürzel</label>
    <input
      id="handle"
      name="handle"
      type="text"
      required
      minlength="3"
      pattern="[a-zA-Z0-9_]+"
      autocomplete="username"
    />
  </div>

  <div>
    <label for="role">Schwerpunkt</label>
    <input id="role" name="role" type="text" list="role-list" />
    <datalist id="role-list">
      <option value="Frontend"></option>
      <option value="Accessibility"></option>
    </datalist>
  </div>

  <div>
    <label for="profile-progress">Profil-Vollständigkeit</label>
    <progress id="profile-progress" value="60" max="100">60 %</progress>
    <output name="status" for="handle role">Bereit</output>
  </div>
</form>

<picture>
  <source
    media="(min-width: 768px)"
    srcset="banner-800.webp 800w, banner-1400.webp 1400w"
    sizes="(min-width: 768px) 80vw, 100vw"
    type="image/webp"
  />
  <img
    src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='200'%3E%3Crect width='400' height='200' fill='%233b82f6'/%3E%3C/svg%3E"
    alt="Vorschaubild des Lernpfads"
    width="400"
    height="200"
    loading="lazy"
    fetchpriority="low"
  />
</picture>`,
    hints: [
      'Achte darauf, dass `<input list="role-list">` auf `<datalist id="role-list">` zeigt. Das `pattern`-Attribut prüft ohne führendes `^` und abschließendes `$`.',
      'In `<picture>` muss `<source>` vor `<img>` stehen. `loading="lazy"` und `fetchpriority="low"` gehören an das `<img>`-Element.',
    ],
    relatedCardIds: [
      'html-adp-01',
      'html-adp-02',
      'html-adp-03',
      'html-adp-04',
      'html-adp-06',
      'html-adp-07',
    ],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation',
    specVersion: 'WHATWG HTML Living Standard',
    verified: true,
    testScript: `
      test('validation-and-autocomplete', 'Constraint Validation & autocomplete am Kürzel-Input', async () => {
        const input = root.querySelector('input#handle');
        assertTrue(Boolean(input), '<input id="handle"> fehlt');
        assertTrue(input.hasAttribute('required'), 'required fehlt');
        assertEqual(input.getAttribute('minlength'), '3', 'minlength="3" erwartet');
        assertTrue(Boolean(input.getAttribute('pattern')), 'pattern-Attribut fehlt');
        assertEqual(input.getAttribute('autocomplete'), 'username', 'autocomplete="username" erwartet');

        // Constraint Validation prüfen (Hinweis: minlength greift im Standard nur bei User-Eingabe, required & pattern sofort)
        input.value = '';
        assertEqual(input.checkValidity(), false, 'Leerer Wert muss wegen required ungültig sein');
        input.value = 'ada!';
        assertEqual(input.checkValidity(), false, 'Wert "ada!" muss wegen pattern ungültig sein');
        input.value = 'ada_01';
        assertEqual(input.checkValidity(), true, 'Wert "ada_01" muss gültig sein');
      });

      test('datalist-output-progress', 'Datalist, Output und Progress korrekt verknüpft', async () => {
        const roleInput = root.querySelector('input#role[list]');
        assertTrue(Boolean(roleInput), '<input id="role" list="..."> fehlt');
        const listId = roleInput.getAttribute('list');
        const datalist = root.querySelector('datalist#' + listId);
        assertTrue(Boolean(datalist), '<datalist id="' + listId + '"> fehlt');
        assertTrue(datalist.querySelectorAll('option').length >= 2, 'Mindestens 2 <option>s in <datalist> erwartet');

        const output = root.querySelector('output');
        assertTrue(Boolean(output), '<output>-Element fehlt');

        const progress = root.querySelector('progress');
        assertTrue(Boolean(progress), '<progress>-Element fehlt');
        assertEqual(progress.getAttribute('max'), '100', 'max="100" erwartet');
      });

      test('responsive-picture', '<picture> mit <source>, srcset, sizes, lazy und fetchpriority', async () => {
        const picture = root.querySelector('picture');
        assertTrue(Boolean(picture), '<picture> fehlt');
        const source = picture.querySelector('source');
        assertTrue(Boolean(source), '<source> in <picture> fehlt');
        assertTrue(Boolean(source.getAttribute('media')), 'media-Attribut an <source> fehlt');
        assertTrue(Boolean(source.getAttribute('srcset')), 'srcset-Attribut an <source> fehlt');
        assertTrue(Boolean(source.getAttribute('sizes')), 'sizes-Attribut an <source> fehlt');

        const img = picture.querySelector('img');
        assertTrue(Boolean(img), 'Fallback-<img> in <picture> fehlt');
        assertTrue(Boolean(img.getAttribute('alt')), 'alt am <img> fehlt');
        assertEqual(img.getAttribute('loading'), 'lazy', 'loading="lazy" am <img> erwartet');
        assertEqual(img.getAttribute('fetchpriority'), 'low', 'fetchpriority="low" am <img> erwartet');
      });
    `,
  },

  // 4. SPECIALIST
  {
    id: 'html-ch-specialist',
    language: 'html',
    level: 'specialist',
    difficulty: 2,
    topic: 'Dialog, Popover & WAI-ARIA',
    title: 'Natives <dialog>, Popover & barrierefreie Landmarks',
    description:
      'Setze moderne native UI-Primitives zusammen mit WCAG-konformer Barrierefreiheit um: Skip-Link auf fokussierbares `<main>`, Popover API, natives `<dialog>` mit `<form method="dialog">` und eine `aria-live="polite"` Statusregion.',
    instructions: [
      'Erstelle ganz oben einen Skip-Link `<a href="#hauptinhalt">` und ein `<main id="hauptinhalt" tabindex="-1">`.',
      'Baue einen `<button type="button" popovertarget="hilfe-popover">` und ein passendes `<div id="hilfe-popover" popover="auto">`.',
      'Erstelle ein `<dialog id="confirm-dialog" aria-labelledby="dlg-title">` (ohne `role="dialog"` und ohne `aria-modal`!) mit `<h2 id="dlg-title">` und einem `<form method="dialog">` samt `<button value="confirm">`.',
      'Füge eine Status-Region `<div role="status" aria-live="polite">` hinzu.',
    ],
    starterCode: `<a href="#content">Zum Inhalt</a>
<div id="content">
  <button>Hilfe</button>
  <div id="hilfe-popover">Hilfetext</div>

  <div role="dialog" aria-modal="true" id="confirm-dialog">
    <h2>Löschen bestätigen</h2>
    <button>Bestätigen</button>
  </div>

  <div id="status"></div>
</div>`,
    solutionCode: `<a href="#hauptinhalt" class="skip-link">Direkt zum Inhalt</a>

<main id="hauptinhalt" tabindex="-1">
  <h1>Einstellungen</h1>

  <button type="button" popovertarget="hilfe-popover">
    Kurzhilfe anzeigen
  </button>
  <div id="hilfe-popover" popover="auto">
    <p>Drücke Esc oder klicke außerhalb zum Schließen.</p>
  </div>

  <dialog id="confirm-dialog" aria-labelledby="dlg-title">
    <h2 id="dlg-title">Eintrag wirklich löschen?</h2>
    <form method="dialog">
      <button value="cancel">Abbrechen</button>
      <button value="confirm">Löschen</button>
    </form>
  </dialog>

  <div role="status" aria-live="polite">Bereit</div>
</main>`,
    hints: [
      'Das `<main>` braucht `id="hauptinhalt"` und `tabindex="-1"`, damit der Skip-Link per `href="#hauptinhalt"` den Tastaturfokus dorthin verschieben kann.',
      'Nutze echtes `<dialog>` ohne redundantes `role="dialog"` oder `aria-modal`. Innerhalb von `<dialog>` setzt `<form method="dialog">` den `returnValue` auf das `value` des geklickten Buttons.',
    ],
    relatedCardIds: [
      'html-spc-01',
      'html-spc-02',
      'html-spc-04',
      'html-spc-05',
      'html-spc-06',
    ],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog',
    specVersion: 'WHATWG HTML Living Standard / WAI-ARIA 1.2',
    verified: true,
    testScript: `
      test('skip-link', 'Skip-Link verweist auf <main id="hauptinhalt" tabindex="-1">', async () => {
        const skip = root.querySelector('a[href="#hauptinhalt"]');
        const main = root.querySelector('main#hauptinhalt');
        assertTrue(Boolean(skip), 'Skip-Link <a href="#hauptinhalt"> fehlt');
        assertTrue(Boolean(main), '<main id="hauptinhalt"> fehlt');
        assertEqual(main.getAttribute('tabindex'), '-1', '<main> benötigt tabindex="-1" für Skip-Link-Fokus');
      });

      test('popover-wiring', 'Popover-Button und popover="auto" korrekt verknüpft', async () => {
        const btn = root.querySelector('button[popovertarget="hilfe-popover"]');
        const pop = root.querySelector('#hilfe-popover[popover]');
        assertTrue(Boolean(btn), '<button popovertarget="hilfe-popover"> fehlt');
        assertTrue(Boolean(pop), '<div id="hilfe-popover" popover="auto"> fehlt');
        assertEqual(pop.getAttribute('popover'), 'auto', 'popover="auto" erwartet');
      });

      test('native-dialog', 'Natives <dialog> ohne redundante ARIA-Attribute und mit method="dialog"', async () => {
        const dlg = root.querySelector('dialog#confirm-dialog');
        assertTrue(Boolean(dlg), '<dialog id="confirm-dialog"> fehlt');
        assertTrue(!dlg.hasAttribute('role'), 'Kein redundantes role="dialog" auf nativem <dialog> setzen');
        assertTrue(!dlg.hasAttribute('aria-modal'), 'Kein manuelles aria-modal auf nativem <dialog> setzen');

        const labelledBy = dlg.getAttribute('aria-labelledby');
        assertTrue(Boolean(labelledBy && dlg.querySelector('#' + labelledBy)), 'aria-labelledby muss auf eine Überschrift im Dialog zeigen');

        const form = dlg.querySelector('form[method="dialog"]');
        assertTrue(Boolean(form), '<form method="dialog"> im <dialog> fehlt');
        assertTrue(Boolean(form.querySelector('button[value="confirm"]')), '<button value="confirm"> fehlt');

        if (typeof dlg.showModal === 'function' && typeof dlg.close === 'function') {
          dlg.showModal();
          assertEqual(dlg.open, true, 'dialog.showModal() sollte dialog.open = true setzen');
          dlg.close('confirm');
          assertEqual(dlg.open, false, 'dialog.close() sollte dialog.open = false setzen');
          assertEqual(dlg.returnValue, 'confirm', 'dialog.returnValue sollte "confirm" sein');
        }
      });

      test('live-region', 'aria-live="polite" Status-Region vorhanden', async () => {
        const live = root.querySelector('[aria-live="polite"]');
        assertTrue(Boolean(live), 'Element mit aria-live="polite" fehlt');
      });
    `,
  },

  // 5. MASTER
  {
    id: 'html-ch-master',
    language: 'html',
    level: 'master',
    difficulty: 3,
    topic: 'Invoker Commands, Declarative Shadow DOM & Mobile UX',
    title: 'Invoker Commands API, closedby & Template/Slot',
    description:
      'Nutze die moderne Invoker Commands API (`command` & `commandfor`, Baseline Dez 2025), `<dialog closedby="any">`, `<template>` mit benannten `<slot>`s, Declarative Shadow DOM (`shadowrootmode`) sowie mobile Tastatur-Hints.',
    instructions: [
      'Erstelle einen `<button type="button" commandfor="hilfe-dialog" command="show-modal">` und ein `<dialog id="hilfe-dialog" closedby="any">` mit einem Schließen-`<button type="button" commandfor="hilfe-dialog" command="close">`.',
      'Erstelle einen Custom-Command-Button `<button type="button" commandfor="vorschau" command="--refresh">` sowie ein Ziel `<div id="vorschau">`.',
      'Definiere ein `<template id="card-tpl">` mit einem benannten `<slot name="title">` und einem Default-`<slot></slot>`.',
      'Füge einen Host `<div id="dsd-host">` mit `<template shadowrootmode="open">` hinzu.',
      'Ergänze ein `<input type="text" inputmode="numeric" enterkeyhint="done">` für einen PIN-Code.',
    ],
    starterCode: `<button type="button">Hilfe öffnen</button>
<dialog id="hilfe-dialog">
  <p>Tastenkürzel</p>
  <button type="button">Schließen</button>
</dialog>

<button type="button">Neu laden</button>
<div id="vorschau"></div>

<template id="card-tpl"></template>

<div id="dsd-host"></div>

<input type="number" />`,
    solutionCode: `<button type="button" commandfor="hilfe-dialog" command="show-modal">
  Hilfe öffnen
</button>

<dialog id="hilfe-dialog" closedby="any">
  <h2>Tastenkürzel</h2>
  <p>Strg+Enter startet die Prüfung.</p>
  <button type="button" commandfor="hilfe-dialog" command="close">
    Schließen
  </button>
</dialog>

<button type="button" commandfor="vorschau" command="--refresh">
  Vorschau aktualisieren
</button>
<div id="vorschau">Status: bereit</div>

<template id="card-tpl">
  <article>
    <h3><slot name="title">Standardtitel</slot></h3>
    <div><slot></slot></div>
  </article>
</template>

<div id="dsd-host">
  <template shadowrootmode="open">
    <style>p { font-weight: 600; }</style>
    <p>Declarative Shadow DOM Inhalt</p>
  </template>
</div>

<label for="pin-code">PIN-Code</label>
<input
  id="pin-code"
  type="text"
  inputmode="numeric"
  enterkeyhint="done"
  pattern="[0-9]{4,6}"
/>`,
    hints: [
      'Achte bei eigenen Invoker Commands auf das doppelte Minus-Präfix: `command="--refresh"`.',
      'Bei `<template id="card-tpl">` liegen die `<slot>`-Elemente in `template.content` (nicht als direkte Kinder über `querySelector` auf `<template>`, sondern auf `tpl.content`!).',
    ],
    relatedCardIds: [
      'html-mst-01',
      'html-mst-02',
      'html-mst-04',
      'html-mst-05',
      'html-mst-06',
    ],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API',
    specVersion: 'WHATWG HTML Living Standard (Baseline Dez 2025)',
    verified: true,
    testScript: `
      test('invoker-dialog-closedby', 'Invoker Commands & closedby="any" am Dialog', async () => {
        const openBtn = root.querySelector('button[commandfor="hilfe-dialog"][command="show-modal"]');
        assertTrue(Boolean(openBtn), '<button commandfor="hilfe-dialog" command="show-modal"> fehlt');

        const dlg = root.querySelector('dialog#hilfe-dialog');
        assertTrue(Boolean(dlg), '<dialog id="hilfe-dialog"> fehlt');
        assertEqual(dlg.getAttribute('closedby'), 'any', 'closedby="any" am Dialog erwartet');

        const closeBtn = dlg.querySelector('button[commandfor="hilfe-dialog"][command="close"]');
        assertTrue(Boolean(closeBtn), 'Schließen-Button mit command="close" im Dialog fehlt');
      });

      test('custom-command', 'Custom Command mit --Präfix und Ziel-Element', async () => {
        const customBtn = root.querySelector('button[commandfor="vorschau"][command^="--"]');
        assertTrue(Boolean(customBtn), 'Button mit commandfor="vorschau" und Custom Command (--*) fehlt');
        assertEqual(customBtn.getAttribute('command'), '--refresh', 'command="--refresh" erwartet');
        assertTrue(Boolean(root.querySelector('#vorschau')), 'Zielelement #vorschau fehlt');
      });

      test('template-and-slots', '<template> enthält benannten und Default-<slot>', async () => {
        const tpl = root.querySelector('template#card-tpl');
        assertTrue(Boolean(tpl && tpl.content), '<template id="card-tpl"> fehlt');
        const namedSlot = tpl.content.querySelector('slot[name="title"]');
        const defaultSlot = tpl.content.querySelector('slot:not([name])');
        assertTrue(Boolean(namedSlot), '<slot name="title"> im Template fehlt');
        assertTrue(Boolean(defaultSlot), 'Default-<slot> ohne name im Template fehlt');
      });

      test('declarative-shadow-dom', 'Declarative Shadow DOM Template mit shadowrootmode="open"', async () => {
        const host = root.querySelector('#dsd-host');
        assertTrue(Boolean(host), '#dsd-host fehlt');
        const dsdTpl = host.querySelector('template[shadowrootmode="open"]');
        assertTrue(Boolean(host.shadowRoot || dsdTpl), '<template shadowrootmode="open"> in #dsd-host fehlt');
      });

      test('mobile-input-hints', 'inputmode="numeric" & enterkeyhint="done" auf text-Input', async () => {
        const input = root.querySelector('input[inputmode="numeric"][enterkeyhint="done"]');
        assertTrue(Boolean(input), '<input type="text" inputmode="numeric" enterkeyhint="done"> fehlt');
        assertEqual(input.getAttribute('type'), 'text', 'Für PINs type="text" (nicht type="number") verwenden');
      });
    `,
  },

  // 6. GRANDMASTER
  {
    id: 'html-ch-grandmaster',
    language: 'html',
    level: 'grandmaster',
    difficulty: 3,
    topic: 'Import Maps, Speculation Rules, JSON-LD & CSP',
    title: 'Moderne Dokument-Architektur: Import Maps, Speculation Rules & CSP',
    description:
      'Konfiguriere eine deklarative High-Performance- & Security-Architektur mit `<script type="importmap">`, `<script type="speculationrules">`, `<script type="application/ld+json">` und einer CSP-`<meta>`-Policy ohne typische Spezifikationsfehler.',
    instructions: [
      'Erstelle ein `<script type="importmap">` mit gültigem JSON (`"imports"` mappt `"lit"` -> `"/vendor/lit.js"` und `"app/"` -> `"/src/app/"`) und **ohne** verbotene Attribute (`src`, `async`, `defer`, `crossorigin`).',
      'Erstelle ein `<script type="speculationrules">` mit gültigem JSON (`"prefetch"` mit `source: "list"` und mindestens 1 URL; `"prerender"` mit mindestens 1 Regel) und ohne verbotene Attribute.',
      'Erstelle ein `<script type="application/ld+json">` mit gültigem Schema.org JSON (`"@context": "https://schema.org"`, `"@type"`, `"name"`).',
      'Ergänze ein `<meta http-equiv="Content-Security-Policy" content="...">` mit `object-src \'none\'` und `base-uri \'self\'` – und **ohne** `frame-ancestors` (da `frame-ancestors` im `<meta>`-Tag ignoriert wird und in den HTTP-Header gehört!).',
    ],
    starterCode: `<!-- 1. Import Map -->
<script type="importmap" defer>
  {
    "imports": {
      "lit": "/vendor/lit.js",
      "app": "/src/app"
    }
  }
</script>

<!-- 2. Speculation Rules -->
<script type="speculationrules">
  {
    "prefetch": []
  }
</script>

<!-- 3. JSON-LD fehlt -->

<!-- 4. CSP: Achtung auf frame-ancestors in <meta>! -->
<meta
  http-equiv="Content-Security-Policy"
  content="default-src 'self'; frame-ancestors 'none';"
/>`,
    solutionCode: `<!-- 1. Import Map ohne verbotene Attribute und mit abschließendem / bei Präfixen -->
<script type="importmap">
  {
    "imports": {
      "lit": "/vendor/lit.js",
      "app/": "/src/app/"
    }
  }
</script>

<!-- 2. Speculation Rules für Prefetch und Prerender -->
<script type="speculationrules">
  {
    "prefetch": [
      {
        "source": "list",
        "urls": ["/lektion-2.html"]
      }
    ],
    "prerender": [
      {
        "source": "list",
        "urls": ["/uebersicht.html"]
      }
    ]
  }
</script>

<!-- 3. Strukturierte Daten via JSON-LD -->
<script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Course",
    "name": "HTML5 Grandmaster Architektur",
    "inLanguage": "de"
  }
</script>

<!-- 4. Meta-CSP härtet object-src & base-uri (frame-ancestors gehört in den HTTP-Header) -->
<meta
  http-equiv="Content-Security-Policy"
  content="default-src 'self'; object-src 'none'; base-uri 'self';"
/>`,
    hints: [
      'Entferne `defer` vom `<script type="importmap">` und vergiss nicht das abschließende `/` bei `"app/": "/src/app/"`.',
      'In `<meta http-equiv="Content-Security-Policy">` darf kein `frame-ancestors` stehen – ersetze es durch `object-src \'none\'; base-uri \'self\';`.',
    ],
    relatedCardIds: [
      'html-mst-07',
      'html-gm-03',
      'html-gm-04',
      'html-gm-05',
    ],
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script/type/importmap',
    specVersion: 'WHATWG HTML / WICG Speculation Rules / CSP Level 3',
    verified: true,
    testScript: `
      test('importmap-valid', 'Valide Import Map ohne verbotene Attribute und mit Präfix-Slash', async () => {
        const el = root.querySelector('script[type="importmap"]');
        assertTrue(Boolean(el), '<script type="importmap"> fehlt');
        ['src', 'async', 'defer', 'crossorigin', 'integrity', 'referrerpolicy'].forEach((attr) => {
          assertTrue(!el.hasAttribute(attr), 'Verbotenes Attribut "' + attr + '" auf importmap gefunden');
        });
        const data = JSON.parse(el.textContent || '{}');
        assertTrue(Boolean(data.imports), '"imports"-Objekt fehlt');
        assertEqual(data.imports.lit, '/vendor/lit.js', 'Mapping für "lit" fehlt');
        assertEqual(data.imports['app/'], '/src/app/', 'Präfix-Mapping "app/" -> "/src/app/" mit Slash fehlt');
      });

      test('speculationrules-valid', 'Valide Speculation Rules mit prefetch und prerender', async () => {
        const el = root.querySelector('script[type="speculationrules"]');
        assertTrue(Boolean(el), '<script type="speculationrules"> fehlt');
        ['src', 'async', 'defer', 'nomodule', 'crossorigin'].forEach((attr) => {
          assertTrue(!el.hasAttribute(attr), 'Verbotenes Attribut "' + attr + '" auf speculationrules gefunden');
        });
        const data = JSON.parse(el.textContent || '{}');
        assertTrue(Array.isArray(data.prefetch) && data.prefetch.length >= 1, '"prefetch"-Regel fehlt');
        assertEqual(data.prefetch[0].source, 'list', 'prefetch[0].source sollte "list" sein');
        assertTrue(Array.isArray(data.prefetch[0].urls) && data.prefetch[0].urls.length >= 1, 'prefetch[0].urls fehlt');
        assertTrue(Array.isArray(data.prerender) && data.prerender.length >= 1, '"prerender"-Regel fehlt');
      });

      test('json-ld-valid', 'Valides JSON-LD mit Schema.org @context, @type und name', async () => {
        const el = root.querySelector('script[type="application/ld+json"]');
        assertTrue(Boolean(el), '<script type="application/ld+json"> fehlt');
        const data = JSON.parse(el.textContent || '{}');
        assertEqual(data['@context'], 'https://schema.org', '@context muss "https://schema.org" sein');
        assertTrue(Boolean(data['@type']), '@type fehlt');
        assertTrue(Boolean(data.name), 'name fehlt');
      });

      test('csp-meta-hardening', 'Meta-CSP setzt object-src und base-uri ohne frame-ancestors-Falle', async () => {
        const meta = root.querySelector('meta[http-equiv="Content-Security-Policy"]');
        assertTrue(Boolean(meta), '<meta http-equiv="Content-Security-Policy"> fehlt');
        const content = meta.getAttribute('content') || '';
        assertTrue(content.includes("object-src 'none'"), "object-src 'none' fehlt in der CSP");
        assertTrue(content.includes("base-uri 'self'") || content.includes("base-uri 'none'"), "base-uri 'self' oder 'none' fehlt in der CSP");
        assertTrue(!content.includes('frame-ancestors'), 'frame-ancestors wird in <meta> ignoriert und darf dort nicht stehen');
      });
    `,
  },
] as const;
