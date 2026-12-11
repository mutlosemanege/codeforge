import type { Flashcard } from '../../types/domain';

const SYSTEM_TIMESTAMP = '2026-12-09T12:00:00.000Z';

export const CSS_CARDS: readonly Flashcard[] = [
  // =========================================================================
  // ASPIRANT (10 Karten, difficulty: 1)
  // =========================================================================
  {
    id: 'css-asp-01',
    language: 'css',
    level: 'aspirant',
    topic: 'Selektoren',
    title: 'CSS-Selektoren & Kombinatoren',
    prompt:
      'Wie wählst du Elemente über Typ, Klasse, ID, Attribut oder ihre Beziehung im DOM-Baum gezielt aus?',
    readAloud:
      '„card > p“ liest sich: „Jeder Absatz p, der ein direktes Kind von einem Element mit der Klasse card ist.“ „input[type="email"]“ heißt: „Jedes input-Feld, dessen Attribut type genau email lautet.“',
    whyItMatters:
      'Saubere Selektoren halten Stylesheets wartbar, vermeiden überflüssige Klassen im HTML und steuern exakt, welche Elemente eine Regel trifft.',
    syntax:
      'typ | .klasse | #id | [attr="wert"] | A B (Nachfahre) | A > B (Kind) | A + B (nächster Nachbar) | A ~ B (folgende Geschwister)',
    answer:
      'Typ-Selektoren (z. B. `p`) wählen HTML-Tags, Klassen (`.card`) wiederverwendbare Gruppen, IDs (`#hero`) ein einzelnes Element und Attribut-Selektoren (`[disabled]`, `[type="email"]`) HTML-Attribute. Kombinatoren verknüpfen Elemente nach Verwandtschaft: Leerzeichen für beliebige Nachfahren, `>` für direkte Kinder, `+` für den direkt folgenden Nachbarn und `~` für alle folgenden Geschwister.',
    codeExample: `/* Direktes Kind-Element ansprechen */
.card > .title {
  margin-bottom: 0.5rem;
}

/* Direkt nach einem Label folgendes Eingabefeld */
label + input[type="email"] {
  border-color: #3b82f6;
}`,
    pitfalls: [
      'ID-Selektoren (#header) erzeugen extrem hohe Spezifität (1-0-0) und lassen sich später kaum überschreiben – nutze im Styling fast immer Klassen.',
      'Der Nachfahren-Kombinator (.nav a) gilt über beliebig viele Ebenen hinweg; bei verschachtelten Submenüs trifft er oft ungewollt auch tiefere Links.',
    ],
    tags: ['selektoren', 'kombinatoren', 'grundlagen'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_selectors',
    specVersion: 'Selectors Level 3 / Level 4',
    verified: true,
    relatedChallengeId: 'css-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-asp-02',
    language: 'css',
    level: 'aspirant',
    topic: 'Box-Modell',
    title: 'Das CSS-Box-Modell & Margin Collapsing',
    prompt:
      'Aus welchen vier Schichten besteht jede CSS-Box, und was passiert beim vertikalen Aufeinandertreffen zweier Margins?',
    readAloud:
      '„padding: 16px; border: 2px solid; margin: 24px;“ liest sich: „16 Pixel Innenabstand um den Inhalt, darum ein 2 Pixel breiter Rahmen und außen 24 Pixel Abstand zum Nachbarelement.“',
    whyItMatters:
      'Jedes Layout in CSS basiert auf rechteckigen Boxen. Wer Innenabstand, Rahmen und Außenabstand nicht sauber trennt, wundert sich über unerwartete Lücken oder Umbrüche.',
    syntax:
      'Inhalt (content) -> Innenabstand (padding) -> Rahmen (border) -> Außenabstand (margin)',
    answer:
      'Jede Box besteht von innen nach außen aus Content, Padding (erhält den Hintergrund der Box), Border (Rahmen) und Margin (transparenter Außenabstand). Treffen zwei vertikale Margins (oben/unten) zweier Block-Elemente im normalen Fluss direkt aufeinander, verschmelzen sie zum größeren der beiden Werte (Margin Collapsing) statt sich zu addieren.',
    codeExample: `.article-box {
  padding: 16px;         /* Innenabstand: Hintergrund sichtbar */
  border: 2px solid #cbd5e1;
  margin-block: 24px;    /* Außenabstand: vertikale Margins können kollabieren */
}`,
    pitfalls: [
      'Margin Collapsing passiert nur vertikal bei Block-Layouts – in Flexbox oder CSS Grid kollabieren Margins von Flex-/Grid-Items NICHT.',
      'Ein negativer oder vertikaler Margin auf reinem inline-Element (z. B. <span>) hat keinen Einfluss auf die Zeilenhöhe nach oben/unten.',
    ],
    tags: ['box-modell', 'margin', 'padding', 'layout'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_box_model/Introduction_to_the_CSS_box_model',
    specVersion: 'CSS Box Model Level 3',
    verified: true,
    relatedChallengeId: 'css-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-asp-03',
    language: 'css',
    level: 'aspirant',
    topic: 'Box-Modell',
    title: 'box-sizing: border-box vs. content-box',
    prompt:
      'Warum setzt fast jedes moderne Stylesheet global `box-sizing: border-box` auf alle Elemente?',
    readAloud:
      '„*, *::before, *::after { box-sizing: border-box; }“ liest sich: „Für jedes Element und jedes Pseudo-Element zählen Breite und Höhe inklusive Innenabstand und Rahmen.“',
    whyItMatters:
      'Mit dem Standardwert `content-box` addiert der Browser Padding und Border auf `width` auf – eine `100%`-Box mit `padding: 20px` sprengt dann sofort ihren Container.',
    syntax: 'box-sizing: content-box | border-box;',
    answer:
      'Bei `content-box` (Browser-Standard) beschreibt `width` nur den reinen Inhaltsbereich; Padding und Border kommen außen drauf. Bei `border-box` sind Content, Padding und Border in der angegebenen `width`/`height` bereits enthalten. So bleiben z. B. `width: 280px` auch mit `padding: 20px` exakt `280px` Gesamtbreite.',
    codeExample: `/* Bewährter Global-Reset für vorhersagbare Box-Größen */
*,
*::before,
*::after {
  box-sizing: border-box;
}

.card {
  width: 280px;
  padding: 20px;
  border: 4px solid #3b82f6;
  /* Gesamtbreite bleibt exakt 280px statt 328px */
}`,
    pitfalls: [
      'Der Universal-Selektor * allein trifft keine ::before- und ::after-Pseudo-Elemente – sie müssen explizit im Reset aufgeführt werden.',
      'Margin gehört bei box-sizing: border-box weiterhin NICHT zur width/height, sondern liegt immer außerhalb des Rahmens.',
    ],
    tags: ['box-sizing', 'border-box', 'reset'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/box-sizing',
    specVersion: 'CSS Box Sizing Level 3',
    verified: true,
    relatedChallengeId: 'css-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-asp-04',
    language: 'css',
    level: 'aspirant',
    topic: 'Display',
    title: 'display: block, inline, inline-block & none',
    prompt:
      'Wie unterscheiden sich `block`, `inline`, `inline-block` und `none` beim Fluss und der Größensteuerung?',
    readAloud:
      '„display: inline-block;“ liest sich: „Reihe dich wie ein Wort in die Textzeile ein, erlaube aber trotzdem eigene Breite, Höhe und vertikale Abstände.“',
    whyItMatters:
      'Die Wahl des `display`-Werts entscheidet, ob Elemente untereinander oder nebeneinander stehen und ob `width`/`height` überhaupt greifen.',
    syntax: 'display: block | inline | inline-block | none;',
    answer:
      '`block` startet eine neue Zeile und nimmt standardmäßig 100 % der verfügbaren Breite ein (`width`/`height` wirken). `inline` fließt im Text mit, bricht um und ignoriert `width`, `height` sowie vertikale `margin`s. `inline-block` fließt ebenfalls inline mit, akzeptiert aber `width`, `height` und alle Margins. `none` entfernt das Element komplett aus Layout und Accessibility-Tree.',
    codeExample: `.badge {
  /* Fließt mit Text mit, erlaubt aber Padding & Maße */
  display: inline-block;
  padding: 4px 10px;
}

.sr-hidden-panel {
  /* Weder sichtbar noch im Layout/Screenreader */
  display: none;
}`,
    pitfalls: [
      'display: none versteckt Elemente auch vor Screenreadern – wenn Inhalt nur visuell unsichtbar bleiben soll, nutzt man stattdessen ein .visually-hidden-Pattern.',
      'Anders als visibility: hidden gibt display: none keinen Platz im Layout frei, sondern entfernt den Platz komplett.',
    ],
    tags: ['display', 'block', 'inline', 'layout'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/display',
    specVersion: 'CSS Display Module Level 3',
    verified: true,
    relatedChallengeId: 'css-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-asp-05',
    language: 'css',
    level: 'aspirant',
    topic: 'Einheiten',
    title: 'CSS-Einheiten: px, rem, em und %',
    prompt:
      'Wann solltest du `rem`, `em`, `%` oder `px` einsetzen – und worauf beziehen sich `rem` und `em`?',
    readAloud:
      '„font-size: 1.25rem; padding: 0.75em;“ liest sich: „Schriftgröße ist das 1,25-Fache der Root-Schriftgröße, Innenabstand ist das 0,75-Fache der eigenen aktuellen Schriftgröße.“',
    whyItMatters:
      'Wer Schriftgrößen in `px` fixiert, ignoriert Browsereinstellungen sehbehinderter Nutzer. `rem` respektiert die Root-Präferenz, `em` skaliert proportional zur Komponente.',
    syntax: 'px (absolut) | rem (relativ zu :root) | em (relativ zu font-size) | % (relativ zum Elternteil)',
    answer:
      '`px` ist eine feste CSS-Referenzeinheit (gut für `1px`-Rahmen). `rem` (Root `em`) bezieht sich immer auf die `font-size` von `<html>` (Standard: `16px`) und verschachtelt sich nicht. `em` bezieht sich auf die `font-size` des aktuellen Elements (bei `font-size` selbst auf das Elternelement). `%` bezieht sich bei Breite/Padding meist auf die Breite des Containing Blocks.',
    codeExample: `:root {
  font-size: 100%; /* Respektiert Browser-Standard (meist 16px) */
}

.button {
  font-size: 1rem;      /* 16px bei Standard-Einstellung */
  padding: 0.5em 1.2em; /* Skaliert automatisch mit der Button-Schrift */
  border: 1px solid currentColor;
}`,
    pitfalls: [
      'Verschachtelte em-Werte bei font-size multiplizieren sich (Compounding Effect: 1.2em in 1.2em = 1.44x) – für Schriftgrößen besser rem nutzen.',
      'Prozentwerte bei padding-top und padding-bottom beziehen sich überraschenderweise auf die BREITE des Elternelements, nicht auf dessen Höhe.',
    ],
    tags: ['einheiten', 'rem', 'em', 'accessibility'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Values_and_units',
    specVersion: 'CSS Values and Units Level 3',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-asp-06',
    language: 'css',
    level: 'aspirant',
    topic: 'Typografie',
    title: 'Typografie: font-size, line-height & font-weight',
    prompt:
      'Warum sollte `line-height` fast immer als einheitenlose Zahl (z. B. `1.5`) statt in `px` oder `em` angegeben werden?',
    readAloud:
      '„font-size: 1.125rem; line-height: 1.6; font-weight: 600;“ liest sich: „Schriftgröße 1,125 rem, Zeilenhöhe das 1,6-Fache der jeweiligen Schriftgröße und halbfette Strichstärke 600.“',
    whyItMatters:
      'Gute Lesbarkeit hängt vom Verhältnis aus Schriftgröße, Zeilenabstand und Zeilenlänge ab. Eine falsch vererbte `line-height` führt zu überlappenden Überschriften.',
    syntax: 'font-size: <length>; line-height: <number>; font-weight: 100..900 | normal | bold;',
    answer:
      'Eine einheitenlose `line-height` (z. B. `1.5`) vererbt den *Faktor* an Kindelemente, sodass Überschriften mit größerer `font-size` automatisch einen proportionalen Zeilenabstand behalten. Bei `px` oder `em` wird dagegen der *berechnete Pixelwert* vererbt! `font-weight` steuert die Strichstärke numerisch von `100` bis `900` (`400` = `normal`, `700` = `bold`).',
    codeExample: `body {
  font-size: 1rem;
  line-height: 1.6; /* Faktor 1.6 wird sauber vererbt */
  font-weight: 400;
}

h2 {
  font-size: 1.75rem;
  line-height: 1.25; /* Engerer Zeilenabstand für kurze Überschriften */
  font-weight: 700;
}`,
    pitfalls: [
      'line-height: 1.5em auf body berechnet einmal z. B. 24px und vererbt dann stur 24px an eine 36px-H1 – die Zeilen kleben zusammen!',
      'Wenn die eingebundene Webfont nur Gewicht 400 und 700 mitbringt, erzeugt font-weight: 600 ggf. unscharfe Faux-Bold-Synthese.',
    ],
    tags: ['typografie', 'line-height', 'font-size'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/line-height',
    specVersion: 'CSS Fonts Level 4 / Inline Layout Level 3',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-asp-07',
    language: 'css',
    level: 'aspirant',
    topic: 'Farben & Formen',
    title: 'Farbformate (Hex, RGB, HSL) & border-radius',
    prompt:
      'Wie funktionieren Hex-, `rgb()`- und `hsl()`-Farben (inkl. Transparenz) sowie `border-radius` für runde Ecken?',
    readAloud:
      '„background-color: hsl(217 91% 60% / 0.15); border-radius: 12px;“ liest sich: „Hintergrundfarbe ist Farbton 217 Grad (Blau), 91 % Sättigung, 60 % Helligkeit bei 15 % Deckkraft, mit 12 Pixel abgerundeten Ecken.“',
    whyItMatters:
      '`hsl()` macht Farbtöne und Abdunkelungen intuitiv lesbar; die moderne Space-Syntax mit `/` vereinheitlicht Transparenz über alle Farbfunktionen hinweg.',
    syntax:
      '#RRGGBB | rgb(r g b / a) | hsl(h s% l% / a) | border-radius: <length-percentage>{1,4};',
    answer:
      'Hex (`#3b82f6`, optional 8-stellig `#3b82f680` mit Alpha) kodiert Rot/Grün/Blau hexadezimal. `rgb(59 130 246 / 0.5)` nutzt Dezimalwerte `0–255`. `hsl(217 91% 60%)` trennt Farbton (`0–360`), Sättigung und Helligkeit. `border-radius` rundet Ecken ab – `50%` verwandelt ein Quadrat in einen perfekten Kreis, `9999px` erzeugt eine Pill-Form.',
    codeExample: `.pill-tag {
  color: #1d4ed8;
  /* Moderne Space-Syntax mit Alpha nach dem Schrägstrich */
  background-color: hsl(217 91% 60% / 0.14);
  border-radius: 9999px;
}

.avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%; /* Kreis bei quadratischer Box */
}`,
    pitfalls: [
      'Bei nicht-quadratischen Rechtecken erzeugt border-radius: 50% eine Ellipse statt einer Pille – für Pill-Buttons daher einen großen px-Wert wie 9999px nutzen.',
      'Eine Abrundung am Elternelement schneidet Kind-Inhalte (z. B. Bilder) nicht automatisch ab, solange overflow nicht auf hidden oder clip steht.',
    ],
    tags: ['farben', 'hsl', 'border-radius'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/color_value',
    specVersion: 'CSS Color Level 4 / Backgrounds Level 3',
    verified: true,
    relatedChallengeId: 'css-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-asp-08',
    language: 'css',
    level: 'aspirant',
    topic: 'Pseudo-Klassen',
    title: 'Interaktive Zustände: :hover, :focus-visible & :active',
    prompt:
      'Warum ersetzt `:focus-visible` heute meist `:focus` für Fokusringe, und in welcher Reihenfolge wirken `:hover` und `:active`?',
    readAloud:
      '„.btn:focus-visible { outline: 3px solid #2563eb; }“ liest sich: „Wenn der Button über Tastatur oder Hilfstechnik fokussiert wird und der Browser einen Fokusindikator für sinnvoll hält, zeichne außen eine 3 Pixel blaue Kontur.“',
    whyItMatters:
      'Tastaturnutzer sind auf sichtbare Fokusringe angewiesen (WCAG), während Mausnutzer bei Klicks keinen störenden Rahmen um Buttons erwarten.',
    syntax: 'a:hover | button:focus-visible | button:active',
    answer:
      '`:hover` greift beim Überfahren mit dem Zeiger, `:active` während des Drückens, und `:focus-visible` nur dann, wenn das Element den Fokus erhält und die Eingabemethode (z. B. Tab-Taste) einen sichtbaren Indikator erfordert. In der Kaskade sollte `:active` nach `:hover` stehen (LVHA-Merkregel: Link, Visited, Hover, Active), damit Klick-Styles beim Gedrückthalten sichtbar bleiben.',
    codeExample: `.action-btn:hover {
  background-color: #1d4ed8;
}

.action-btn:focus-visible {
  outline: 3px solid #93c5fd;
  outline-offset: 2px;
}

.action-btn:active {
  transform: translateY(1px);
}`,
    pitfalls: [
      'outline: none ohne Ersatz zerstört die Tastatur-Barrierefreiheit komplett – nutze stattdessen :focus-visible mit deutlichem outline.',
      'Steht :hover im Stylesheet NACH :active, überschreibt der Hover-Zustand den Klick-Zustand, weil der Mauszeiger beim Klicken weiter über dem Element schwebt.',
    ],
    tags: ['pseudo-klassen', 'accessibility', 'focus-visible'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible',
    specVersion: 'Selectors Level 4',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-asp-09',
    language: 'css',
    level: 'aspirant',
    topic: 'Pseudo-Elemente',
    title: 'Pseudo-Elemente ::before & ::after mit content',
    prompt:
      'Welche Pflichteigenschaft benötigen `::before` und `::after`, damit sie überhaupt gerendert werden?',
    readAloud:
      '„.card-title::before { content: "★ "; }“ liest sich: „Füge direkt vor dem Inhalt von .card-title ein virtuelles Inline-Element mit einem Sternchen und Leerzeichen ein.“',
    whyItMatters:
      'Dekorative Icons, Trenner oder Akzent-Balken lassen sich über `::before`/`::after` im CSS ergänzen, ohne das HTML mit leeren `<span>`-Tags zuzumüllen.',
    syntax: 'selektor::before { content: "..."; } | selektor::after { content: ""; }',
    answer:
      '`::before` erzeugt das erste und `::after` das letzte virtuelle Kind-Element *innerhalb* des getroffenen Elements (nicht außerhalb!). Ohne die Eigenschaft `content` (mindestens `content: ""`) erzeugt der Browser das Pseudo-Element gar nicht.',
    codeExample: `.required-label::after {
  content: " *";
  color: #dc2626;
}

.quote-box::before {
  content: ""; /* Pflicht, auch für rein dekorative Formen */
  display: inline-block;
  width: 4px;
  height: 1em;
}`,
    pitfalls: [
      'Ersetzte Elemente wie <img>, <input> oder <br> besitzen keinen inneren Inhalt und unterstützen daher keine ::before/::after-Pseudo-Elemente.',
      'Text in content: "..." wird von manchen Screenreadern vorgelesen – rein dekorativer Text braucht im CSS Alt-Text via content: "★" / "" (mit Schrägstrich) oder sollte rein grafisch bleiben.',
    ],
    tags: ['pseudo-elemente', 'before', 'after', 'content'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/::before',
    specVersion: 'CSS Pseudo-Elements Level 4',
    verified: true,
    relatedChallengeId: 'css-ch-aspirant',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-asp-10',
    language: 'css',
    level: 'aspirant',
    topic: 'Kaskade & Spezifität',
    title: 'Spezifität, Kaskade & Vererbung (Inheritance)',
    prompt:
      'In welcher Reihenfolge entscheidet der Browser bei konkurrierenden CSS-Regeln auf demselben Element?',
    readAloud:
      '„Spezifität (ID, Klasse, Typ)“ liest sich wie ein dreistelliger Punktestand: „(1, 0, 0) schlägt (0, 10, 0) – eine einzige ID wiegt schwerer als zehn Klassen.“',
    whyItMatters:
      'Wer versteht, warum eine Regel gewinnt oder verliert, vermeidet `!important`-Kriege und endlose Selektorketten.',
    syntax: 'Kaskade: Ursprung & !important -> @layer -> Spezifität (ID, Klasse/Attr/Pseudo-Klasse, Typ/Pseudo-Element) -> Quellreihenfolge',
    answer:
      'Bei gleicher Wichtigkeit (`!important`) und Schicht prüft CSS zuerst die Spezifität als Tupel `(A, B, C)`: `A` = ID-Selektoren, `B` = Klassen, Attribute und Pseudo-Klassen, `C` = Typ-Selektoren und Pseudo-Elemente. Erst bei exaktem Gleichstand gewinnt die Regel, die weiter unten im CSS steht. Typografische Eigenschaften wie `color` und `font-family` werden zudem an Kinder vererbt, Box-Eigenschaften wie `border` oder `padding` nicht.',
    codeExample: `/* Spezifität (0, 2, 1) -> gewinnt gegen (0, 1, 1) weiter unten */
ul.menu li.active {
  color: #2563eb;
}

li.active {
  color: #64748b; /* Verliert trotz späterer Position */
}`,
    pitfalls: [
      'Inline-Styles (style="...") stehen in der Spezifität über jedem ID-Selektor – nur !important oder höhere Ursprünge überschreiben sie.',
      'Der Universal-Selektor * und Kombinatoren (>, +, ~) tragen (0, 0, 0) zur Spezifität bei.',
    ],
    tags: ['spezifität', 'kaskade', 'vererbung'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/Specificity',
    specVersion: 'CSS Cascading and Inheritance Level 4',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },

  // =========================================================================
  // APPRENTICE (10 Karten, difficulty: 1)
  // =========================================================================
  {
    id: 'css-app-01',
    language: 'css',
    level: 'apprentice',
    topic: 'Flexbox',
    title: 'Flexbox-Container: Achsen, Ausrichtung & gap',
    prompt:
      'Welche Achsen steuern `justify-content` und `align-items` in Flexbox, und wie verhält sich `gap`?',
    readAloud:
      '„display: flex; justify-content: space-between; align-items: center; gap: 1rem;“ liest sich: „Ordne die Kinder entlang der Hauptachse mit maximalem Zwischenraum dazwischen, zentriere sie auf der Querachse und halte mindestens 1 rem Abstand.“',
    whyItMatters:
      'Flexbox löst eindimensionale Ausrichtungen (Navigationsleisten, Toolbars, Button-Gruppen) sauber ohne Floats oder Margin-Hacks.',
    syntax:
      'display: flex; flex-direction: row | column; justify-content: ...; align-items: ...; flex-wrap: wrap; gap: <length>;',
    answer:
      '`justify-content` richtet Items entlang der Hauptachse (`main axis`, Standard `row` = horizontal) aus, `align-items` entlang der Querachse (`cross axis`, Standard vertikal). Wechselt `flex-direction` auf `column`, drehen sich beide Achsen mit! `gap` erzeugt Abstand ausschließlich *zwischen* den Flex-Items, nicht am äußeren Rand. `flex-wrap: wrap` erlaubt Umbrüche bei Platzmangel.',
    codeExample: `.toolbar {
  display: flex;
  flex-direction: row;
  justify-content: space-between; /* Hauptachse */
  align-items: center;            /* Querachse */
  flex-wrap: wrap;
  gap: 16px;
}`,
    pitfalls: [
      'Bei flex-direction: column steuert justify-content die VERTIKALE Verteilung und align-items die HORIZONTALE – Anfänger verwechseln das oft.',
      'Ohne flex-wrap: wrap quetschen sich Flex-Items in eine einzige Zeile und laufen ggf. rechts über den Container hinaus.',
    ],
    tags: ['flexbox', 'justify-content', 'align-items', 'gap'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout/Basic_concepts_of_flexbox',
    specVersion: 'CSS Flexible Box Layout Level 1',
    verified: true,
    relatedChallengeId: 'css-ch-apprentice',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-app-02',
    language: 'css',
    level: 'apprentice',
    topic: 'Flexbox',
    title: 'Flexbox-Items: flex: 1, grow, shrink, basis & align-self',
    prompt:
      'Was genau setzt die Kurzschreibweise `flex: 1` im Vergleich zu den Standardwerten eines Flex-Items?',
    readAloud:
      '„flex: 1;“ liest sich: „Dieses Flex-Item darf mit Faktor 1 wachsen und schrumpfen, startet aber bei einer Basisgröße von 0 Prozent statt seiner Inhaltsbreite.“',
    whyItMatters:
      'Nur mit dem richtigen `flex-basis`-Verständnis werden Spalten wirklich gleich breit statt ungleichmäßig nach Textlänge verteilt.',
    syntax: 'flex: <flex-grow> <flex-shrink> <flex-basis>; | align-self: auto | stretch | center | flex-end;',
    answer:
      'Standardmäßig hat jedes Flex-Item `flex: 0 1 auto` (wächst nicht, schrumpft bei Bedarf, startet bei eigener Breite). Die Kurzform `flex: 1` entspricht `flex: 1 1 0%`: Weil `flex-basis` auf `0%` gesetzt wird, verteilen mehrere `flex: 1`-Items den gesamten verfügbaren Platz exakt gleichmäßig – unabhängig von ihrem Textinhalt. `align-self` übersteuert `align-items` für ein einzelnes Item.',
    codeExample: `.search-input {
  flex: 1; /* Nimmt den gesamten verbleibenden Platz ein */
  min-width: 0; /* Verhindert Überlauf bei langen Werten */
}

.close-btn {
  flex: 0 0 auto; /* Weder wachsen noch schrumpfen */
  align-self: flex-start;
}`,
    pitfalls: [
      'Flex-Items haben standardmäßig min-width: auto – langer Text oder <pre>-Code verhindert dann das Schrumpfen, bis man min-width: 0 setzt.',
      'flex-grow: 1 allein lässt flex-basis auf auto und verteilt nur den ÜBRIGEN Restplatz, wodurch unterschiedlich volle Items ungleich breit bleiben.',
    ],
    tags: ['flexbox', 'flex-grow', 'flex-basis', 'align-self'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/flex',
    specVersion: 'CSS Flexible Box Layout Level 1',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-app-03',
    language: 'css',
    level: 'apprentice',
    topic: 'CSS Grid',
    title: 'CSS Grid Basics: fr, repeat() & minmax()',
    prompt:
      'Wie definierst du mit CSS Grid gleichmäßige Spalten, und was bedeutet die Einheit `1fr` gegenüber `minmax(0, 1fr)`?',
    readAloud:
      '„grid-template-columns: repeat(3, minmax(0, 1fr));“ liest sich: „Erzeuge 3 Spalten, die jeweils mindestens 0 breit werden dürfen und sich den freien Platz zu gleichen Anteilen (1 fr) teilen.“',
    whyItMatters:
      'CSS Grid ist das Werkzeug für zweidimensionale Layouts (Spalten + Zeilen gleichzeitig). `minmax(0, 1fr)` verhindert hässliche Überläufe in Grids.',
    syntax: 'display: grid; grid-template-columns: repeat(<count>, <track>); gap: <length>;',
    answer:
      'Die Einheit `fr` (Fraction) verteilt den *verfügbaren* Platz im Grid-Container nach Abzug fester Spuren und `gap`s. `repeat(3, 1fr)` ist die Kurzform für `1fr 1fr 1fr`. Da `1fr` implizit `minmax(auto, 1fr)` bedeutet, können breite Inhalte eine Spalte aufblähen; `minmax(0, 1fr)` erzwingt exakt gleich breite Spalten.',
    codeExample: `.card-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}`,
    pitfalls: [
      '1fr ist NICHT dasselbe wie 33.33%: Mit gap: 16px würden drei 33.33%-Spalten den Container sprengen, während fr das gap automatisch abzieht.',
      'Ohne minmax(0, 1fr) dehnt ein langes URL-Wort oder ein Code-Block eine 1fr-Spalte über das geplante Raster hinaus.',
    ],
    tags: ['grid', 'fr', 'repeat', 'minmax'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout/Basic_concepts_of_grid_layout',
    specVersion: 'CSS Grid Layout Level 1',
    verified: true,
    relatedChallengeId: 'css-ch-apprentice',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-app-04',
    language: 'css',
    level: 'apprentice',
    topic: 'CSS Grid',
    title: 'Grid: auto-fit vs. auto-fill & grid-column span',
    prompt:
      'Wann wählst du in `repeat(..., minmax(240px, 1fr))` `auto-fit` statt `auto-fill`, und wie streckt sich ein Item über mehrere Spalten?',
    readAloud:
      '„grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));“ liest sich: „Passe automatisch so viele mindestens 240 Pixel breite Spalten ein wie möglich und kollabiere leere Spalten, damit vorhandene Karten die volle Breite ausfüllen.“',
    whyItMatters:
      'Dieses Einzeiler-Muster baut komplett responsive Kartenraster – ganz ohne Media Queries.',
    syntax: 'repeat(auto-fit | auto-fill, minmax(min, 1fr)); | grid-column: span 2 | 1 / -1;',
    answer:
      'Beide füllen die Zeile mit so vielen Spalten der Mindestbreite, wie hineinpassen. Sind weniger Items vorhanden als Spaltenplätze (z. B. nur 2 Karten auf breitem Screen), belässt `auto-fill` leere Platzhalter-Spalten, während `auto-fit` leere Spalten auf `0px` zusammenfaltet, sodass die vorhandenen Karten auf `1fr` gestreckt werden. Mit `grid-column: span 2` oder `1 / -1` (volle Breite) überspannt ein einzelnes Item mehrere Spalten.',
    codeExample: `.responsive-cards {
  display: grid;
  /* Bei nur 2 Karten nutzen sie dank auto-fit die ganze Breite */
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
}

.featured-card {
  grid-column: 1 / -1; /* Von erster bis letzter Grid-Linie */
}`,
    pitfalls: [
      'Wenn der Container schmaler als 220px ist, läuft minmax(220px, 1fr) rechts über! Sicherer ist minmax(min(220px, 100%), 1fr).',
      'grid-column: span 3 erzwingt ein 3-spaltiges Grid, selbst wenn das Layout auf dem Smartphone nur 1 Spalte hätte.',
    ],
    tags: ['grid', 'auto-fit', 'auto-fill', 'responsive'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/repeat',
    specVersion: 'CSS Grid Layout Level 1',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-app-05',
    language: 'css',
    level: 'apprentice',
    topic: 'Positionierung',
    title: 'position: relative, absolute, fixed & sticky',
    prompt:
      'Woran orientieren sich `top`/`left`/`inset` bei `relative`, `absolute`, `fixed` und `sticky`?',
    readAloud:
      '„position: sticky; top: 0;“ liest sich: „Bleibe im normalen Fluss, bis deine Oberkante beim Scrollen 0 Pixel Abstand zum Scroll-Container erreicht, und hafte dort fest.“',
    whyItMatters:
      'Badges auf Karten, fixierte Kopfzeilen und schwebende Tooltips basieren auf dem richtigen Bezugssystem (`Containing Block`).',
    syntax: 'position: static | relative | absolute | fixed | sticky; inset: <length>;',
    answer:
      '`relative` verschiebt das Element relativ zu seiner ursprünglichen Position (der alte Platz bleibt reserviert) und dient gleichzeitig als Anker für `absolute`-Kinder. `absolute` nimmt das Element aus dem Fluss und positioniert es am nächsten Vorfahren mit `position !== static` (oder dem Initial Containing Block). `fixed` haftet am Viewport. `sticky` bleibt im Fluss, klebt aber beim Scrollen innerhalb seines Scroll-Containers an `top`/`inset-block-start`.',
    codeExample: `.card {
  position: relative; /* Bezugspunkt für .badge */
}

.card .badge {
  position: absolute;
  top: 12px;
  right: 12px;
}

.section-header {
  position: sticky;
  top: 0;
}`,
    pitfalls: [
      'position: sticky funktioniert nicht, wenn ein Vorfahre overflow: hidden, scroll oder auto ohne entsprechende Höhe besitzt – nutze stattdessen overflow: clip.',
      'position: fixed orientiert sich plötzlich nicht mehr am Viewport, sobald ein Vorfahre transform, filter oder perspective ungleich none hat.',
    ],
    tags: ['position', 'sticky', 'absolute', 'fixed'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/position',
    specVersion: 'CSS Positioned Layout Level 3',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-app-06',
    language: 'css',
    level: 'apprentice',
    topic: 'Overflow & Stapelung',
    title: 'overflow (visible, hidden, auto, clip) & z-index',
    prompt:
      'Worin unterscheiden sich `overflow: hidden` und `overflow: clip`, und wann hat `z-index` überhaupt eine Wirkung?',
    readAloud:
      '„overflow: clip;“ liest sich: „Schneide überstehenden Inhalt hart an der Box-Kante ab, ohne daraus einen Scroll-Container zu machen.“',
    whyItMatters:
      'Viele Sticky-Header brechen wegen `overflow: hidden` am Wrapper, und `z-index: 999` bleibt wirkungslos, wenn die Positionierung fehlt.',
    syntax: 'overflow: visible | hidden | clip | scroll | auto; z-index: auto | <integer>;',
    answer:
      '`overflow: auto` zeigt Scrollbalken nur bei Überlauf; `hidden` versteckt den Überlauf, erzeugt aber intern weiter einen programmatisch scrollbaren Container (was `sticky` stören kann). `overflow: clip` schneidet ebenfalls ab, erzeugt aber keinen Scroll-Container und lässt `sticky` intakt. `z-index` steuert die Stapelreihenfolge entlang der Z-Achse, wirkt aber nur auf positionierte Elemente (`position !== static`) oder direkte Flex-/Grid-Items.',
    codeExample: `.page-wrapper {
  overflow-x: clip; /* Verhindert horizontales Scrollen ohne sticky zu brechen */
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50; /* Wirkt durch position: fixed */
}`,
    pitfalls: [
      'z-index auf einem Element mit position: static (Standard) wird komplett ignoriert – außer es ist ein direktes Flex- oder Grid-Kind.',
      'overflow: hidden auf einer Seite verhindert zwar sichtbares Overflow, erlaubt aber weiterhin Scrollen per JavaScript oder Anker-Fokus.',
    ],
    tags: ['overflow', 'clip', 'z-index'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/overflow',
    specVersion: 'CSS Overflow Module Level 3',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-app-07',
    language: 'css',
    level: 'apprentice',
    topic: 'Custom Properties',
    title: 'CSS Custom Properties (--var & var(--x, fallback))',
    prompt:
      'Wie definierst und liest du CSS-Variablen mit Fallback, und wodurch unterscheiden sie sich von Sass-Variablen?',
    readAloud:
      '„color: var(--brand-fg, #0f172a);“ liest sich: „Nutze den Wert der Custom Property --brand-fg, oder falle auf #0f172a zurück, falls sie nicht gesetzt ist.“',
    whyItMatters:
      'Custom Properties leben zur Laufzeit im DOM: Sie vererben sich, reagieren auf Media Queries, Themes sowie JS und ersparen doppelten CSS-Code.',
    syntax: ':root { --name: wert; } | eigenschaft: var(--name, fallback);',
    answer:
      'Custom Properties beginnen mit `--` (z. B. `--gap-md: 16px`), sind case-sensitive und werden entlang des DOM-Baums vererbt. Abgerufen werden sie über `var(--name)` oder `var(--name, fallback)`. Im Gegensatz zu Präprozessor-Variablen (Sass) bleiben sie im Browser aktiv und können pro Element, Dark Mode oder Media Query dynamisch überschrieben werden.',
    codeExample: `.layout {
  --gap-md: 16px;
  --accent: #3b82f6;
}

.layout .toolbar {
  gap: var(--gap-md, 12px); /* Fallback 12px falls --gap-md fehlt */
}`,
    pitfalls: [
      'Custom Properties funktionieren nicht in Media-Query-Bedingungen wie @media (min-width: var(--bp)) – dort sind nur feste Längen oder Environment-Werte gültig.',
      'Ungültige Werte in einer Variable (z. B. --gap: rot; width: var(--gap)) lösen keinen Fallback aus, sondern machen die Property "invalid at computed-value time" (Reset auf initial/inherited).',
    ],
    tags: ['custom-properties', 'variablen', 'theming'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties',
    specVersion: 'CSS Custom Properties Level 1',
    verified: true,
    relatedChallengeId: 'css-ch-apprentice',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-app-08',
    language: 'css',
    level: 'apprentice',
    topic: 'Responsive Design',
    title: 'Media Queries mit min-width & Mobile-First',
    prompt:
      'Warum setzt Mobile-First auf `@media (min-width: ...)` statt auf `max-width`, und wie liest sich die Range-Syntax?',
    readAloud:
      '„@media (min-width: 48rem)“ liest sich: „Wende diese Regeln zusätzlich an, sobald der Viewport mindestens 48 rem (ca. 768 Pixel) breit ist.“',
    whyItMatters:
      'Mobile-First hält das Basis-CSS schlank und addiert Komplexität (mehr Spalten, größere Abstände) erst schrittweise für breitere Bildschirme.',
    syntax: '@media (min-width: 48rem) { ... } | @media (width >= 48rem) { ... }',
    answer:
      'Beim Mobile-First-Ansatz gelten einspaltige, schmale Layouts als Standard ohne Media Query. Mit `@media (min-width: 48rem)` (oder moderner Range-Syntax `@media (width >= 48rem)`) werden Regeln für Tablets/Desktops schichtweise ergänzt, statt zuvor gesetzte Desktop-Styles wieder zurücksetzen zu müssen.',
    codeExample: `.grid {
  display: grid;
  grid-template-columns: 1fr; /* Mobile Basis */
  gap: 1rem;
}

@media (min-width: 48rem) {
  .grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}`,
    pitfalls: [
      'em/rem in @media-Bedingungen beziehen sich IMMER auf die Browser-Standard-Schriftgröße (meist 16px), NICHT auf eine geänderte font-size auf :root.',
      'Media Queries prüfen die gesamte Viewport-Breite – für wiederverwendbare Komponenten in schmalen Sidebars sind Container Queries (@container) oft passender.',
    ],
    tags: ['media-queries', 'responsive', 'mobile-first'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Using_media_queries',
    specVersion: 'Media Queries Level 3 / Level 4',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-app-09',
    language: 'css',
    level: 'apprentice',
    topic: 'Animation',
    title: 'CSS Transitions: property, duration & timing-function',
    prompt:
      'Welche Eigenschaften steuert `transition`, und warum sollte man `transition: all` in Produktion vermeiden?',
    readAloud:
      '„transition: transform 200ms ease-out, opacity 200ms ease-out;“ liest sich: „Animiere Änderungen an transform und opacity sanft über 200 Millisekunden, zum Ende hin abbremsend.“',
    whyItMatters:
      'Gezielte Transitions machen UI-Feedback flüssig, ohne dass teure Layout-Eigenschaften oder unerwünschte Farbwechsel mitanimiert werden.',
    syntax: 'transition: <property> <duration> <timing-function> <delay>;',
    answer:
      '`transition` glättet den Übergang zwischen zwei Zuständen (z. B. `:hover` oder Klassenwechsel). Die Shorthand vereint `transition-property`, `transition-duration`, `transition-timing-function` (z. B. `ease-out`, `cubic-bezier(...)`) und optional `transition-delay`. Anstelle von `all` listet man genau die gewünschten Eigenschaften auf, vorzugsweise GPU-freundliche wie `transform` und `opacity`.',
    codeExample: `.card {
  transition: transform 180ms ease-out, box-shadow 180ms ease-out;
}

.card:hover {
  transform: translateY(-3px);
}`,
    pitfalls: [
      'transition: all animiert versehentlich auch Layout-Sprünge beim Laden oder Theme-Wechsel und verschlechtert die Performance.',
      'Diskrete Eigenschaften wie display: none -> block lassen sich ohne transition-behavior: allow-discrete nicht per Standard-transition ausblenden.',
    ],
    tags: ['transition', 'animation', 'performance'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_transitions/Using_CSS_transitions',
    specVersion: 'CSS Transitions Level 1',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-app-10',
    language: 'css',
    level: 'apprentice',
    topic: 'Transformationen',
    title: 'CSS transform: translate, scale & rotate',
    prompt:
      'Warum bewegt `transform: translateX(12px)` Elemente flüssiger als `left: 12px` oder `margin-left: 12px`?',
    readAloud:
      '„transform: translateY(-4px) scale(1.02);“ liest sich: „Verschiebe das Element visuell um 4 Pixel nach oben und vergrößere es um 2 Prozent, ohne das restliche Layout zu verschieben.“',
    whyItMatters:
      'Transformationen laufen meist direkt auf dem Compositor-Thread der GPU und lösen keinen teuren Layout-Reflow der Nachbarelemente aus.',
    syntax: 'transform: translate(x, y) | scale(n) | rotate(deg); | translate: x y;',
    answer:
      '`transform` verändert Position (`translate`), Größe (`scale`), Drehung (`rotate`) oder Neigung (`skew`) ausschließlich visuell während des Compositing-Schritts. Der ursprüngliche Platz im Layout-Fluss bleibt exakt erhalten, sodass Nachbarelemente nicht mitruckeln. Prozentwerte in `translate(50%, -50%)` beziehen sich immer auf die Maße des Elements selbst.',
    codeExample: `.center-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  /* -50% bezieht sich auf eigene Breite/Höhe des Overlays */
  transform: translate(-50%, -50%);
}`,
    pitfalls: [
      'Die Reihenfolge in transform: translateX(50px) rotate(45deg) macht einen Unterschied: Erst verschieben, dann drehen ergibt etwas anderes als erst drehen, dann verschieben.',
      'Jedes Element mit transform !== none erzeugt einen neuen Stacking Context und wird zum Containing Block für position: fixed-Kinder.',
    ],
    tags: ['transform', 'translate', 'compositor'],
    difficulty: 1,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/transform',
    specVersion: 'CSS Transforms Level 1 / Level 2',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },

  // =========================================================================
  // ADEPT (10 Karten, difficulty: 2)
  // =========================================================================
  {
    id: 'css-ade-01',
    language: 'css',
    level: 'adept',
    topic: 'Mathematische Funktionen',
    title: 'clamp() für fluide Typografie & WCAG-Zoomregel',
    prompt:
      'Wie nutzt du `clamp(min, preferred, max)` für fluide Schriftgrößen, ohne WCAG 1.4.4 (200 % Zoombarkeit) zu verletzen?',
    readAloud:
      '„font-size: clamp(1rem, 2.5vw + 0.5rem, 2rem);“ liest sich: „Halte die Schriftgröße zwischen mindestens 1 rem und höchstens 2 rem, und skaliere dazwischen fließend mit 2,5 % der Viewport-Breite plus 0,5 rem.“',
    whyItMatters:
      'Reine `vw`-Schriftgrößen ignorieren den Browser-Textzoom und können die Barrierefreiheit brechen. Die Kombination mit `rem` und Begrenzung schützt Nutzer.',
    syntax: 'clamp(<min>, <preferred>, <max>)',
    answer:
      '`clamp(min, val, max)` begrenzt einen dynamischen Wert nach unten (`min`) und oben (`max`). Für barrierefreie fluide Typografie nach WCAG 1.4.4 (Text auf 200 % vergrößerbar) gilt laut MDN die Faustregel: `max` (in `rem`) darf höchstens etwa `2x` bis `2.5x` so groß sein wie `min` (ebenfalls in `rem`), und der mittlere Wert sollte einen `rem`-Anteil enthalten (z. B. `1rem + 2vw`), damit Browser-Schriftgrößen-Zoom weiterhin wirkt.',
    codeExample: `h1 {
  /* Min 1.5rem, Max 3rem (<= 2x..2.5x Min), skaliert mit rem + vw */
  font-size: clamp(1.5rem, 1rem + 2.5vw, 3rem);
}`,
    pitfalls: [
      'Reine vw-Mitte wie clamp(1rem, 4vw, 3.5rem) kann dazu führen, dass Browser-Zoom um 200 % bei manchen Viewport-Breiten kaum Schriftwachstum bewirkt.',
      'Fehlende Leerzeichen um + oder - in clamp(1rem + 2vw) führen zu einem Syntaxfehler: Operatoren brauchen zwingend Leerzeichen links und rechts.',
    ],
    tags: ['clamp', 'typografie', 'wcag', 'responsive'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/clamp',
    specVersion: 'CSS Values and Units Level 4',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-ade-02',
    language: 'css',
    level: 'adept',
    topic: 'Viewport-Einheiten',
    title: 'Dynamische Viewport-Einheiten: dvh, svh & lvh',
    prompt:
      'Welches Problem löst `100dvh` gegenüber `100vh` auf Mobilgeräten, und wann ist `svh` die ruhigere Wahl?',
    readAloud:
      '„min-height: 100dvh;“ liest sich: „Mindesthöhe ist 100 Prozent der aktuell dynamisch sichtbaren Viewport-Höhe – inklusive aus- oder eingeklappter Browser-Leisten.“',
    whyItMatters:
      'Auf Smartphones ragt `100vh` oft unter die Adressleiste hinaus und verdeckt wichtige Buttons am unteren Bildschirmrand.',
    syntax: 'svh (Small Viewport) | lvh (Large Viewport) | dvh (Dynamic Viewport)',
    answer:
      '`vh` entspricht historisch dem *Large Viewport* (Adressleiste ausgeblendet), wodurch `100vh` beim ersten Laden unten abgeschnitten wird. `svh` misst die *kleinste* Viewport-Höhe (Adressleiste sichtbar – springt beim Scrollen nicht). `lvh` misst die größte Höhe. `dvh` passt sich dynamisch an den aktuellen Zustand der Browser-Chrome an.',
    codeExample: `.hero-screen {
  min-height: 100vh;  /* Fallback für sehr alte Browser */
  min-height: 100dvh; /* Passt sich Mobil-Adressleiste an */
}

.fixed-drawer {
  max-height: 100svh; /* Ruhige Höhe ohne Sprünge beim Scrollen */
}`,
    pitfalls: [
      'dvh kann beim Scrollen auf Mobilgeräten Layout-Sprünge oder Ruckeln auslösen, wenn die Adressleiste ein- und ausfährt – für ruhige Layouts oft besser svh nutzen.',
      'Auf Desktop-Browsern ohne dynamische Leisten sind svh, lvh, dvh und vh praktisch identisch, weshalb man den Unterschied nur mobil oder im Emulator bemerkt.',
    ],
    tags: ['viewport', 'dvh', 'svh', 'mobile'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/length#relative_length_units_based_on_viewport',
    specVersion: 'CSS Values and Units Level 4',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-ade-03',
    language: 'css',
    level: 'adept',
    topic: 'Medien & Proportionen',
    title: 'aspect-ratio & object-fit: cover / contain',
    prompt:
      'Wie verhinderst du Layout-Sprünge (CLS) und verzerrte Bilder bei responsiven Medienkarten?',
    readAloud:
      '„aspect-ratio: 16 / 9; object-fit: cover;“ liest sich: „Halte die Box im Seitenverhältnis 16 zu 9 und fülle sie mit dem Bild komplett aus, indem überstehende Ränder sauber beschnitten werden.“',
    whyItMatters:
      'Ohne festes Seitenverhältnis springt die Seite beim Nachladen von Bildern; ohne `object-fit` werden Fotos gequetscht.',
    syntax: 'aspect-ratio: <width> / <height>; object-fit: cover | contain | fill | none;',
    answer:
      '`aspect-ratio` reserviert anhand einer bekannten Achse (z. B. `width: 100%`) sofort die passende Höhe im Verhältnis `16 / 9` oder `1 / 1`. Auf `<img>`/`<video>` sorgt `object-fit: cover` dafür, dass das Bild den Rahmen ohne Verzerrung vollständig füllt (Ränder beschnitten), während `contain` das gesamte Motiv innerhalb der Box sichtbar lässt.',
    codeExample: `.thumb {
  width: 160px;
  aspect-ratio: 16 / 9; /* Ergibt automatisch 90px Höhe */
  object-fit: cover;
  object-position: center top;
}`,
    pitfalls: [
      'Sind gleichzeitig feste width UND height gesetzt, greift aspect-ratio nicht mehr – mindestens eine Achse muss auto bleiben.',
      'Ein Bild mit object-fit: cover schneidet ohne object-position gern Köpfe bei Porträts ab.',
    ],
    tags: ['aspect-ratio', 'object-fit', 'bilder', 'cls'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/aspect-ratio',
    specVersion: 'CSS Box Sizing Level 4',
    verified: true,
    relatedChallengeId: 'css-ch-adept',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-ade-04',
    language: 'css',
    level: 'adept',
    topic: 'Logische Eigenschaften',
    title: 'Logische Eigenschaften: inline-size, block-size & padding-inline',
    prompt:
      'Warum ersetzen logische Eigenschaften wie `inline-size` und `padding-inline` zunehmend `width` und `padding-left`/`right`?',
    readAloud:
      '„padding-inline: 24px; padding-block: 16px;“ liest sich: „Setze 24 Pixel Innenabstand entlang der Schreibrichtung (links/rechts) und 16 Pixel quer zur Schreibrichtung (oben/unten).“',
    whyItMatters:
      'Internationale Apps (z. B. Arabisch RTL oder vertikale Schriften) spiegeln automatisch mit, und Shorthands wie `margin-inline: auto` sparen Code.',
    syntax: 'inline-size | block-size | padding-inline | margin-block | inset-inline-start',
    answer:
      'Logische Eigenschaften orientieren sich an der Schreibachse (`inline` = Textflussrichtung, `block` = Block-Stapelrichtung) statt an physischen Kanten (`left`/`right`/`top`/`bottom`). In horizontalen LTR-Sprachen entspricht `inline-size` `width`, `block-size` `height`, `padding-inline` links+rechts und `margin-block` oben+unten.',
    codeExample: `.panel {
  inline-size: min(100%, 42rem);
  margin-inline: auto;    /* Zentriert horizontal */
  padding-inline: 24px;
  padding-block: 16px;
}`,
    pitfalls: [
      'Wird auf demselben Element sowohl padding-left als auch padding-inline gesetzt, gewinnt in derselben Schicht die zuletzt notierte Deklaration.',
      'Logische Kurzformen wie margin-inline: 1rem 2rem bedeuten Start und Ende, nicht oben und unten.',
    ],
    tags: ['logical-properties', 'i18n', 'layout'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values',
    specVersion: 'CSS Logical Properties Level 1',
    verified: true,
    relatedChallengeId: 'css-ch-adept',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-ade-05',
    language: 'css',
    level: 'adept',
    topic: 'Selektoren',
    title: ':is(), :where() (0-Spezifität) & :not()',
    prompt:
      'Worin liegt der entscheidende Unterschied zwischen `:is()` und `:where()`, und wie verhalten sie sich bei ungültigen Selektoren?',
    readAloud:
      '„:where(.panel) { padding-inline: 24px; }“ liest sich: „Wähle .panel mit Spezifität null, sodass jede spätere oder auch einfache Regel sie mühelos überschreiben kann.“',
    whyItMatters:
      '`:where()` ermöglicht saubere Standard-Resets ohne Spezifitäts-Schulden; `:is()` und `:not()` kürzen lange Selektorlisten drastisch ab.',
    syntax: ':is(s1, s2) | :where(s1, s2) | :not(s1, s2)',
    answer:
      '`:is()` und `:where()` fassen Selektorlisten zusammen und tolerieren dank „forgiving selector list“ einzelne unbekannte Selektoren in der Liste, ohne die ganze Regel wegzuwerfen. Der Kernunterschied: `:is()` übernimmt die höchste Spezifität aus seinen Argumenten, `:where()` hat immer exakt Spezifität `(0, 0, 0)`. `:not()` (Selectors Level 4) akzeptiert ebenfalls Listen und nimmt die höchste Spezifität seiner Argumente an.',
    codeExample: `/* Basis-Reset mit 0 Spezifität -> leicht überschreibbar */
:where(.card, .panel) {
  border: 2px solid #cbd5e1;
}

/* Kompakte Gruppierung mehrerer Überschriften */
.article :is(h2, h3, h4) {
  margin-block-start: 1.5em;
}`,
    pitfalls: [
      'Wird in :is(.btn, #special) auch nur ein ID-Selektor übergeben, steigt die Spezifität für ALLE Treffer (auch .btn!) auf ID-Niveau (1, 0, 0).',
      'Innerhalb von :is() und :where() sind keine Pseudo-Elemente wie ::before erlaubt.',
    ],
    tags: ['selektoren', 'where', 'is', 'spezifität'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/:where',
    specVersion: 'Selectors Level 4',
    verified: true,
    relatedChallengeId: 'css-ch-adept',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-ade-06',
    language: 'css',
    level: 'adept',
    topic: 'Selektoren',
    title: ':has() Relational Selector („Eltern-Selektor“)',
    prompt:
      'Wie stylst du mit `:has()` ein Elternelement abhängig von seinem Inhalt oder Nachbarelement?',
    readAloud:
      '„.panel:has(.panel-check:checked)“ liest sich: „Wähle jede .panel-Box, die irgendwo in sich eine angehakte Checkbox .panel-check enthält.“',
    whyItMatters:
      'Früher brauchte man JavaScript-Klassen am Parent (z. B. `is-checked`, `has-error`). `:has()` erledigt Eltern- und Geschwister-Abhängigkeiten rein deklarativ in CSS.',
    syntax: 'parent:has(relativer-selektor) | h2:has(+ p)',
    answer:
      '`:has()` prüft, ob mindestens ein Element auf die relative Selektorliste passt, und stylt dann das Element *vor* `:has()`. Es beherrscht Nachfahren (`:has(img)`), direkte Kinder (`:has(> svg)`), direkte Nachbarn (`h2:has(+ p)`) und Formularzustände (`form:has(:invalid)`). Die Spezifität entspricht der des spezifischsten Arguments in `:has()`.',
    codeExample: `.panel:has(.panel-check:checked) {
  border-color: #2563eb;
  background-color: #eff6ff;
}

/* Überschrift ohne direkt folgenden Absatz anders absetzen */
h2:not(:has(+ p)) {
  margin-bottom: 1rem;
}`,
    pitfalls: [
      ':has() darf NICHT in einem weiteren :has() verschachtelt werden (:has(:has(...)) ist ungültig), um Endlosschleifen zu verhindern.',
      'Zu breite :has()-Abfragen auf :root (z. B. body:has(*:hover)) zwingen den Browser bei jeder Bewegung zu großen Style-Neuberechnungen.',
    ],
    tags: ['has', 'selektoren', 'relational'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/:has',
    specVersion: 'Selectors Level 4',
    verified: true,
    relatedChallengeId: 'css-ch-adept',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-ade-07',
    language: 'css',
    level: 'adept',
    topic: 'Syntax & Struktur',
    title: 'Natives CSS Nesting (&)',
    prompt:
      'Wie funktioniert natives CSS Nesting mit `&`, und was unterscheidet es vom alten Sass-Nesting?',
    readAloud:
      '„.btn { &:hover { opacity: 0.9; } }“ liest sich: „Innerhalb der Regel für .btn gilt: Wenn das Elternelement selbst (&) gehovert wird, setze opacity auf 0.9.“',
    whyItMatters:
      'Zusammengehörige Komponenten-Regeln, Pseudo-Klassen und `@media`/`@container`-Queries lassen sich ohne Build-Tool direkt im Browser gruppieren.',
    syntax: '.parent { & .child { ... } &:hover { ... } @media (...) { ... } }',
    answer:
      'Beim nativen CSS Nesting verweist `&` auf den umschließenden Eltern-Selektor. In aktuellen Browsern dürfen verschachtelte Selektoren auch ohne führendes `&` mit Tag- oder Klassennamen beginnen (`.child`), doch bei Compound-Selektoren auf demselben Element (`&:hover`, `&.active`) ist `&` Pflicht. Intern entspricht die Auflösung `:is(parent) ...`, wodurch immer die höchste Spezifität der Elternliste greift.',
    codeExample: `.card {
  padding: 1rem;

  &:hover {
    border-color: #3b82f6;
  }

  .title {
    font-weight: 700;
  }

  @media (min-width: 48rem) {
    padding: 1.5rem;
  }
}`,
    pitfalls: [
      'Anders als in Sass lassen sich BEM-Klassennamen mit & NICHT konkatenieren – &__item in nativem CSS funktioniert nicht als String-Verkettung (.card__item).',
      'Pseudo-Elemente wie &::before können nicht mit & weiterverschachtelt werden, weil :is() keine Pseudo-Elemente matcht.',
    ],
    tags: ['nesting', 'syntax', 'modern-css'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_nesting',
    specVersion: 'CSS Nesting Module',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-ade-08',
    language: 'css',
    level: 'adept',
    topic: 'Animation & Accessibility',
    title: '@keyframes & prefers-reduced-motion',
    prompt:
      'Wie erstellst du mehrstufige Animationen mit `@keyframes`, und wie schützt du bewegungssensible Nutzer?',
    readAloud:
      '„@media (prefers-reduced-motion: reduce)“ liest sich: „Wenn der Nutzer im Betriebssystem reduzierte Bewegung aktiviert hat, deaktiviere oder beruhige alle großen Animationen.“',
    whyItMatters:
      'Vestibuläre Störungen können durch Parallax- oder Zoom-Animationen Übelkeit auslösen; `prefers-reduced-motion` ist Pflicht für barrierefreie Motion.',
    syntax: '@keyframes name { from { ... } to { ... } } | @media (prefers-reduced-motion: reduce)',
    answer:
      '`@keyframes` definiert benannte Zwischenschritte (`from`/`0%` bis `to`/`100%`), die über `animation: name duration timing-function iteration-count fill-mode` eingebunden werden. Über `@media (prefers-reduced-motion: reduce)` schaltet man große Bewegungen ab oder ersetzt sie durch dezente `opacity`-Fades.',
    codeExample: `@keyframes pulse-in {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}

.toast {
  animation: pulse-in 240ms ease-out both;
}

@media (prefers-reduced-motion: reduce) {
  .toast {
    animation: none;
  }
}`,
    pitfalls: [
      'Ohne animation-fill-mode: both (oder forwards) springt ein animiertes Element nach Ende der Keyframes sofort auf seine Ausgangswerte zurück.',
      'prefers-reduced-motion: reduce bedeutet nicht zwingend "gar keine Transition", sondern "keine großen räumlichen Bewegungen" – sanfte Farbfades bleiben meist angenehm.',
    ],
    tags: ['keyframes', 'animation', 'prefers-reduced-motion', 'accessibility'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion',
    specVersion: 'CSS Animations Level 1 / Media Queries Level 5',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-ade-09',
    language: 'css',
    level: 'adept',
    topic: 'Formulare',
    title: 'accent-color für native Formularelemente',
    prompt:
      'Wie färbst du Checkboxen, Radio-Buttons und `<progress>` im Marken-Design ein, ohne native Accessibility zu verlieren?',
    readAloud:
      '„input, progress { accent-color: #2563eb; }“ liest sich: „Färbe die Akzentfläche nativer Formular-Steuerelemente in Markenblau ein, während der Browser automatisch für passenden Kontrast des Häkchens sorgt.“',
    whyItMatters:
      'Eigenbau-Checkboxen verlieren leicht Tastaturfokus, Screenreader-Rollen oder High-Contrast-Support; `accent-color` löst das mit einer einzigen Zeile.',
    syntax: 'accent-color: auto | <color>;',
    answer:
      '`accent-color` färbt den aktiven Bereich nativer UI-Steuerelemente (`<input type="checkbox">`, `radio`, `range`, `<progress>`). Der Browser berechnet automatisch eine kontrastreiche Vordergrundfarbe (z. B. weißes oder dunkles Häkchen) passend zur gewählten Akzentfarbe.',
    codeExample: `:root {
  accent-color: #2563eb; /* Vererbt sich an alle Formularfelder */
}`,
    pitfalls: [
      'accent-color wirkt nicht auf <select>, Text-Inputs oder eigene Buttons – nur auf die vier nativen Akzent-Widgets (checkbox, radio, range, progress).',
      'Wer zusätzlich appearance: none setzt, schaltet das native Widget komplett ab und verliert damit auch die Wirkung von accent-color.',
    ],
    tags: ['accent-color', 'formulare', 'ui'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/accent-color',
    specVersion: 'CSS Basic User Interface Level 4',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-ade-10',
    language: 'css',
    level: 'adept',
    topic: 'Scrollverhalten',
    title: 'overscroll-behavior: contain',
    prompt:
      'Wie verhinderst du, dass das Scrollen am Ende eines Modals oder Chat-Fensters die ganze Hintergrundseite weiterscrollt?',
    readAloud:
      '„overscroll-behavior: contain;“ liest sich: „Halte das Scrollen innerhalb dieses Containers gefangen und leite überschüssiges Scrollen nicht an übergeordnete Scroll-Container weiter.“',
    whyItMatters:
      'Ohne `overscroll-behavior: contain` rutscht der Nutzer beim Scrollen in Drawern oder Sidebars versehentlich auf der Hauptseite nach unten (Scroll Chaining).',
    syntax: 'overscroll-behavior: auto | contain | none;',
    answer:
      '`overscroll-behavior: contain` stoppt das sogenannte *Scroll Chaining* an der Grenze eines Scroll-Containers: Erreicht man den Boden eines Modals, scrollt `<body>` dahinter nicht mit. Lokale Gummiband-Effekte (Overscroll Glow) bleiben bei `contain` aktiv, während `none` auch diese sowie Pull-to-Refresh-Gesten unterdrückt.',
    codeExample: `.modal-scroll-area {
  max-height: 70dvh;
  overflow-y: auto;
  overscroll-behavior: contain; /* Kein Mitschrollen des Body */
}`,
    pitfalls: [
      'overscroll-behavior greift nur, wenn das Element selbst überhaupt scrollbar ist (overflow: auto/scroll und Inhalt größer als Box).',
      'Auf html/body deaktiviert overscroll-behavior-y: contain auf Mobilgeräten ggf. die Pull-to-Refresh-Geste – bewusst abwägen!',
    ],
    tags: ['overscroll-behavior', 'scroll', 'modals'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/overscroll-behavior',
    specVersion: 'CSS Overscroll Behavior Level 1',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },

  // =========================================================================
  // SPECIALIST (8 Karten, difficulty: 2)
  // =========================================================================
  {
    id: 'css-spe-01',
    language: 'css',
    level: 'specialist',
    topic: 'Kaskade & Architektur',
    title: 'Cascade Layers (@layer)',
    prompt:
      'Wie kontrolliert `@layer` die Priorität von Regelgruppen unabhängig von ihrer Selektor-Spezifität?',
    readAloud:
      '„@layer base, components, overrides;“ liest sich: „Lege drei Schichten in aufsteigender Priorität fest: Alles in overrides schlägt components, und components schlägt base – egal wie komplex die Selektoren darin sind.“',
    whyItMatters:
      'Drittanbieter-CSS oder Resets lassen sich in niedrige Layer verpacken, sodass einfache Utility-Klassen sie ohne `!important` sauber überschreiben.',
    syntax: '@layer a, b, c; | @layer components { ... }',
    answer:
      'Cascade Layers stehen in der Kaskade *über* der Spezifität. Zuerst wird die Reihenfolge der Layer verglichen: Später deklarierte Layer gewinnen über frühere – selbst wenn der frühere Layer einen `#id`-Selektor und der spätere nur `.btn` nutzt. **Unlayered CSS** (außerhalb jedes `@layer`) hat für normale Regeln immer die *höchste* Priorität über alle Layer. Bei `!important` kehrt sich die Layer-Reihenfolge um.',
    codeExample: `/* Reihenfolge einmalig oben festlegen: base < overrides */
@layer base, overrides;

@layer base {
  div.widget-shell article.widget { border-width: 1px; }
}

@layer overrides {
  .widget { border-width: 4px; } /* Gewinnt trotz kleinerer Spezifität! */
}`,
    pitfalls: [
      'Unlayered-Regeln gewinnen immer gegen ALLE @layer-Regeln – mischt man unlayered Code unbedacht, hebelt man das Layer-System aus.',
      'Bei !important dreht sich die Logik um: !important in einem FRÜHEREN Layer schlägt !important in einem späteren Layer.',
    ],
    tags: ['layer', 'kaskade', 'architektur'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/@layer',
    specVersion: 'CSS Cascading and Inheritance Level 5',
    verified: true,
    relatedChallengeId: 'css-ch-specialist',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-spe-02',
    language: 'css',
    level: 'specialist',
    topic: 'Container Queries',
    title: 'Container Size Queries (container-type & @container)',
    prompt:
      'Wie passt sich eine Komponente per `@container` an den Platz ihres Eltern-Wrappers statt an die Viewport-Breite an?',
    readAloud:
      '„container-type: inline-size; @container (min-width: 360px)“ liest sich: „Mache diesen Wrapper zum Größen-Container auf der Inline-Achse; sobald er mindestens 360 Pixel breit ist, greifen die Regeln für seine Kinder.“',
    whyItMatters:
      'Dieselbe Karte funktioniert sowohl breit im Hauptbereich als auch schmal in der Sidebar – echte modulare Komponenten ohne Viewport-Hack.',
    syntax: 'container-type: inline-size | size; container-name: <name>; @container (<condition>) { ... }',
    answer:
      'Ein Vorfahren-Element braucht `container-type: inline-size` (meist besser als `size`, damit die Höhe weiter vom Inhalt bestimmt wird). Kindelemente lassen sich dann über `@container (min-width: 360px)` (oder `width >= 360px`) stylen. Zusätzlich liefert CSS Container Query Units wie `cqi` (1 % der Container-Inline-Größe).',
    codeExample: `.widget-shell {
  container-type: inline-size;
  container-name: widget;
}

.widget-body {
  display: flex;
  flex-direction: column;
}

@container widget (min-width: 360px) {
  .widget-body {
    flex-direction: row;
  }
}`,
    pitfalls: [
      'Ein Container kann sich NICHT selbst mit @container abfragen – die abgefragten Regeln müssen für Nachfahren-Elemente gelten.',
      'container-type: size aktiviert auch Block-Size-Containment: Ohne explizite Höhe kollabiert der Container auf 0px Höhe!',
    ],
    tags: ['container-queries', 'responsive', 'komponenten'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries',
    specVersion: 'CSS Containment Module Level 3',
    verified: true,
    relatedChallengeId: 'css-ch-specialist',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-spe-03',
    language: 'css',
    level: 'specialist',
    topic: 'CSS Grid',
    title: 'CSS Subgrid (grid-template-rows/columns: subgrid)',
    prompt:
      'Wie synchronisierst du mit `subgrid` Überschriften, Beschreibungen und Buttons über mehrere Karten hinweg?',
    readAloud:
      '„display: grid; grid-row: span 3; grid-template-rows: subgrid;“ liest sich: „Spanne 3 Zeilen im Eltern-Grid und übernimm exakt dessen Zeilenlinien für meine eigenen Kinder.“',
    whyItMatters:
      'Unterschiedlich lange Titel in benachbarten Karten bleiben exakt auf einer horizontalen Linie ausgerichtet – ohne feste Pixelhöhen.',
    syntax: 'grid-template-columns: subgrid; | grid-template-rows: subgrid;',
    answer:
      'Setzt ein Grid-Item `display: grid` und auf einer oder beiden Achsen `subgrid`, teilt es sich die tatsächlichen Grid-Tracks des Eltern-Grids. Dadurch orientiert sich eine Zeilenhöhe im Eltern-Grid an dem *längsten* Titel aller Nachbarkarten, und alle anderen Karten richten sich bündig daran aus.',
    codeExample: `.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
}

.card {
  display: grid;
  grid-row: span 3;             /* Titel, Text, Button */
  grid-template-rows: subgrid;  /* Erbt Eltern-Zeilenhöhen */
}`,
    pitfalls: [
      'Der Eltern-Span (z. B. grid-row: span 3) muss zur Anzahl der inneren Kinder passen, sonst entstehen überzählige implizite Tracks oder Überlappungen.',
      'Subgrid übernimmt auch das gap des Eltern-Grids, sofern auf dem Subgrid kein eigenes gap überschrieben wird.',
    ],
    tags: ['subgrid', 'grid', 'alignment'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout/Subgrid',
    specVersion: 'CSS Grid Layout Level 2',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-spe-04',
    language: 'css',
    level: 'specialist',
    topic: 'Theming & Farben',
    title: 'color-scheme & die light-dark()-Funktion',
    prompt:
      'Wie vereinfachen `color-scheme` und `light-dark()` Light- und Dark-Mode-Themes ohne doppelte Media Queries?',
    readAloud:
      '„color: light-dark(#0f172a, #f8fafc);“ liest sich: „Nimm im hellen Farbschema #0f172a und im dunklen Farbschema automatisch #f8fafc.“',
    whyItMatters:
      '`light-dark()` reduziert Theme-Variablen auf eine einzige Deklaration, während `color-scheme` auch Scrollbars und native Inputs automatisch anpasst.',
    syntax: 'color-scheme: light dark; | color: light-dark(<light>, <dark>);',
    answer:
      '`color-scheme: light dark` signalisiert dem Browser, dass die Seite beide Schemata unterstützt (so färbt er auch Scrollbars, Systemfarben und `<input>` um). Die Funktion `light-dark(hell, dunkel)` wählt automatisch den ersten Wert bei hellem oder unbekanntem Schema und den zweiten bei dunklem Schema – sowohl bei OS-Präferenz als auch bei manuellem Umschalten via `color-scheme: dark` auf `:root`.',
    codeExample: `:root {
  color-scheme: light dark; /* Pflicht für light-dark() */
  --surface: light-dark(#ffffff, #0f172a);
  --ink: light-dark(#0f172a, #f1f5f9);
}

/* Manueller Toggle ohne doppelte Variablen möglich: */
:root[data-theme="dark"] {
  color-scheme: dark;
}`,
    pitfalls: [
      'Ohne gesetztes color-scheme: light dark (Standard ist normal) gibt light-dark() IMMER nur den ersten (hellen) Wert zurück!',
      'light-dark() akzeptiert laut Spezifikation Farben (bzw. in neueren Specs Bilder), aber keine Zahlen oder Längen.',
    ],
    tags: ['color-scheme', 'light-dark', 'dark-mode', 'theming'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/light-dark',
    specVersion: 'CSS Color Module Level 5',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-spe-05',
    language: 'css',
    level: 'specialist',
    topic: 'Moderne Farbräume',
    title: 'oklch() & color-mix() in Design-Systemen',
    prompt:
      'Warum liefern `oklch()` und `color-mix(in oklch, ...)` harmonischere Paletten und Hover-Zustände als `hsl()` oder sRGB?',
    readAloud:
      '„color-mix(in oklch, var(--brand) 85%, black)“ liest sich: „Mische im wahrnehmungsgleichen OKLCH-Farbraum 85 Prozent der Markenfarbe mit 15 Prozent Schwarz.“',
    whyItMatters:
      'In `hsl()` wirkt 50 % Gelb viel heller als 50 % Blau. `oklch()` garantiert konsistente gefühlte Helligkeit und verhindert graue „matschige“ Mischfarben.',
    syntax: 'oklch(L C h [/ a]) | color-mix(in oklch, <color1> <pct>?, <color2> <pct>?)',
    answer:
      '`oklch(Lightness Chroma Hue)` arbeitet wahrnehmungsgleich: Gleiches `L` (z. B. `65%`) fühlt sich bei Gelb, Grün und Blau gleich hell an, was WCAG-Kontraste vorhersagbar macht. `color-mix(in oklch, ...)` mischt zwei Farben direkt im CSS ohne Graustich – ideal um Hover-, Disabled- oder transparente Flächen aus einer einzigen Basisvariable abzuleiten.',
    codeExample: `:root {
  --brand: oklch(62% 0.21 255);
}

.btn-primary:hover {
  background-color: color-mix(in oklch, var(--brand), black 15%);
}

.btn-soft {
  background-color: color-mix(in oklch, var(--brand) 18%, transparent);
}`,
    pitfalls: [
      'Sehr hohes Chroma (z. B. C = 0.35) liegt außerhalb des sRGB-Gamuts – ältere Monitore clippen die Farbe auf die nächste darstellbare Grenze.',
      'Werden die Prozentanteile in color-mix() auf über 100 % summiert, werden sie normalisiert; liegen sie unter 100 %, entsteht anteilige Transparenz.',
    ],
    tags: ['oklch', 'color-mix', 'farben', 'design-system'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/oklch',
    specVersion: 'CSS Color Module Level 4 / Level 5',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-spe-06',
    language: 'css',
    level: 'specialist',
    topic: 'Scroll & Snap',
    title: 'scroll-snap-type & scroll-margin-top',
    prompt:
      'Wie baust du ein flüssiges Karussell per CSS Scroll Snap, und wie verhinderst du, dass Sticky-Header Sprungziele verdecken?',
    readAloud:
      '„scroll-snap-type: x mandatory; scroll-margin-top: 5rem;“ liest sich: „Raste auf der X-Achse zwingend am nächsten Slide ein, und halte beim Anspringen per Anker 5 rem Abstand nach oben zum fixierten Header.“',
    whyItMatters:
      'Scroll Snap ersetzt ruckelige JS-Slider mit nativem Touch-Momentum, und `scroll-margin-top` löst abgeschnittene `#anker`-Überschriften unter Sticky-Navs.',
    syntax: 'scroll-snap-type: x | y mandatory | proximity; scroll-snap-align: start | center; scroll-margin-top: <length>;',
    answer:
      'Der Scroll-Container erhält `scroll-snap-type: x mandatory` (rastet immer ein) oder `proximity` (rastet nur in Nähe ein), die Kind-Slides `scroll-snap-align: start` oder `center`. Für `#hash`-Anker oder `scrollIntoView()` reserviert `scroll-margin-top` auf dem *Ziel-Element* einen Sicherheitsabstand nach oben, sodass ein Sticky-Header den Titel nicht verdeckt.',
    codeExample: `.carousel {
  display: flex;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
}

.slide {
  flex: 0 0 100%;
  scroll-snap-align: center;
}

section[id] {
  scroll-margin-top: 4.5rem; /* Platz für Sticky-Navbar */
}`,
    pitfalls: [
      'scroll-margin-top gehört auf das ZIEL-Element (z. B. section[id]), während scroll-padding-top auf den SCROLL-Container (z. B. html) gehört.',
      'scroll-snap-type: y mandatory kann sehr lange Sektionen unlesbar machen, wenn man nicht mehr dazwischen anhalten kann – vertikal meist besser proximity.',
    ],
    tags: ['scroll-snap', 'scroll-margin-top', 'ux'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/scroll-snap-type',
    specVersion: 'CSS Scroll Snap Module Level 1',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-spe-07',
    language: 'css',
    level: 'specialist',
    topic: 'Visuelle Effekte',
    title: 'backdrop-filter & clip-path',
    prompt:
      'Wie erzeugen `backdrop-filter` und `clip-path` Milchglas-Effekte sowie beliebige geometrische Masken?',
    readAloud:
      '„backdrop-filter: blur(12px); clip-path: polygon(0 0, 100% 0, 100% 85%, 0 100%);“ liest sich: „Zeichne alles hinter dieser halbtransparenten Fläche mit 12 Pixel Weichzeichner und schneide das Element unten schräg als Polygon zu.“',
    whyItMatters:
      'Beide Effekte laufen GPU-beschleunigt, werten Navigationen/Overlays auf und schneiden Formen zu, ohne das Layout zu beeinflussen.',
    syntax: 'backdrop-filter: blur(<length>) saturate(...); clip-path: circle() | inset() | polygon(...);',
    answer:
      '`backdrop-filter` wendet Filter (z. B. `blur(12px)`) auf den *Hintergrund hinter dem Element* an – dafür muss die eigene `background-color` teiltransparent sein (`rgb(... / 0.7)`). `clip-path` maskiert das Element per Form (`circle()`, `inset()`, `polygon()`), wobei außerhalb liegende Bereiche auch keine Maus-Klicks mehr abfangen.',
    codeExample: `.glass-header {
  background-color: rgb(255 255 255 / 0.72);
  backdrop-filter: blur(12px) saturate(160%);
}

.angled-banner {
  clip-path: polygon(0 0, 100% 0, 100% 88%, 0 100%);
}`,
    pitfalls: [
      'Bei komplett deckendem background (#ffffff) ist backdrop-filter unsichtbar; zudem erzeugen backdrop-filter und clip-path einen neuen Stacking Context.',
      'Großflächige backdrop-filter: blur() über animierten Videos kosten auf schwachen Mobil-GPUs spürbar Framerate.',
    ],
    tags: ['backdrop-filter', 'clip-path', 'effekte'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter',
    specVersion: 'Filter Effects Level 2 / CSS Masking Level 1',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-spe-08',
    language: 'css',
    level: 'specialist',
    topic: 'Progressive Enhancement',
    title: 'Feature Queries mit @supports & selector()',
    prompt:
      'Wie prüfst du direkt im CSS, ob der Browser eine neue Property oder einen modernen Selektor wie `:has()` versteht?',
    readAloud:
      '„@supports selector(:has(*))“ liest sich: „Führe diesen Block nur aus, wenn die Browser-Engine die Selektor-Syntax :has(*) tatsächlich parsen und unterstützen kann.“',
    whyItMatters:
      'Mit `@supports` baust du Fallbacks und fortschrittliche Verbesserungen (Progressive Enhancement) ganz ohne JavaScript-Browserweichen.',
    syntax: '@supports (<property>: <value>) { ... } | @supports selector(<selector>) { ... }',
    answer:
      '`@supports` wertet Eigenschaften (`(display: grid)`), Werte (`(color: oklch(50% 0.2 240))`) oder mit `selector(...)` neue Pseudo-Klassen (`selector(:has(*))`) per `and`, `or` und `not` aus. Unterstützt der Browser das Feature, wird der Block aktiv; andernfalls bleibt der Basis-Fallback in Kraft.',
    codeExample: `.panel {
  border-color: #cbd5e1;
}

@supports (color: oklch(60% 0.2 250)) {
  .panel {
    border-color: oklch(60% 0.2 250);
  }
}

@supports not selector(:has(*)) {
  /* Fallback-Hinweis nur für ältere Engines */
  .fallback-note { display: block; }
}`,
    pitfalls: [
      'Die Bedingung in @supports (display: grid) muss zwingend in Klammern stehen – @supports display: grid ohne Klammern ist ungültig.',
      '@supports prüft nur, ob der Browser die Syntax kennt, nicht ob ein Effekt (z. B. scroll-driven animation auf Hardware) performant läuft.',
    ],
    tags: ['supports', 'feature-queries', 'progressive-enhancement'],
    difficulty: 2,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/@supports',
    specVersion: 'CSS Conditional Rules Level 3 / Level 4',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },

  // =========================================================================
  // MASTER (7 Karten, difficulty: 3)
  // =========================================================================
  {
    id: 'css-mas-01',
    language: 'css',
    level: 'master',
    topic: 'Scoping & Kaskade',
    title: '@scope & Scoping Proximity (inkl. Donut Scope)',
    prompt:
      'Wie begrenzt `@scope` Styles auf einen Teilbaum, und warum gewinnt dabei der näher liegende Scope (Scoping Proximity)?',
    readAloud:
      '„@scope (.card) to (.slot) { p { color: #1e293b; } }“ liest sich: „Style jedes p innerhalb von .card, aber stoppe die Reichweite, sobald du auf .slot triffst (Donut Scope).“',
    whyItMatters:
      'Komponenten-Styles lecken nicht mehr in fremde verschachtelte Kinder hinein, und innere Themes überschreiben äußere automatisch ohne BEM-Suffixe.',
    syntax: '@scope (<root>) [to (<limit>)]? { ... }',
    answer:
      '`@scope (.root) to (.limit)` definiert eine obere Grenze (`root`) und optional eine untere Stopp-Grenze (`to`, sog. Donut Scope). Bei gleicher Spezifität greift vor der Quellreihenfolge **Scoping Proximity**: Es gewinnt die Regel, deren Scope-Root im DOM-Baum weniger Schritte (Hops) vom getroffenen Element entfernt ist.',
    codeExample: `/* Selbst wenn .outer-scope später steht, gewinnt .inner-scope durch Proximity */
@scope (.inner-scope) {
  .scoped-label { padding-left: 32px; }
}

@scope (.outer-scope) to (.nested-widget) {
  .scoped-label { padding-left: 8px; }
}`,
    pitfalls: [
      'Scoping Proximity kommt in der Kaskade NACH Spezifität! Hat der äußere Scope eine höhere Selektor-Spezifität, schlägt er die Nähe des inneren Scopes.',
      'Ohne to (...) gilt ein Scope bis ganz nach unten ins DOM – Donut Scopes sind daher entscheidend für Container mit beliebigen Slot-Kindern.',
    ],
    tags: ['scope', 'scoping-proximity', 'kaskade'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/@scope',
    specVersion: 'CSS Cascading and Inheritance Level 6',
    verified: true,
    relatedChallengeId: 'css-ch-master',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-mas-02',
    language: 'css',
    level: 'master',
    topic: 'Transitions & Top Layer',
    title: '@starting-style & transition-behavior: allow-discrete',
    prompt:
      'Wie animierst du Ein- und Ausblendungen eines `<dialog>` oder `[popover]` beim Wechsel zwischen `display: none` und `display: block`?',
    readAloud:
      '„@starting-style { [popover]:popover-open { opacity: 0; } }“ liest sich: „Wenn das Popover erstmals von display: none nach sichtbar wechselt, starte die Transition von opacity 0 aus.“',
    whyItMatters:
      'Früher brauchte man JavaScript-Timeouts, um Modals oder Popovers vor dem `display: none` auszufaden. Jetzt läuft das komplett nativ in CSS.',
    syntax: '@starting-style { ... } | transition: opacity 0.3s, display 0.3s allow-discrete;',
    answer:
      'Für den **Eintritt** (`display: none` -> `block`) definiert `@starting-style` die Anfangswerte vor dem ersten Frame, von denen aus der Browser sanft zum Endzustand übergeht. Für den **Austritt** (`block` -> `none`) sorgt `transition-behavior: allow-discrete` (oder `allow-discrete` im Shorthand) dafür, dass der Browser `display: none` erst am *Ende* der `transition-duration` setzt.',
    codeExample: `[popover] {
  opacity: 0;
  transform: scale(0.96);
  transition: opacity 250ms ease, transform 250ms ease,
              display 250ms allow-discrete, overlay 250ms allow-discrete;
}

[popover]:popover-open {
  opacity: 1;
  transform: scale(1);
}

@starting-style {
  [popover]:popover-open {
    opacity: 0;
    transform: scale(0.96);
  }
}`,
    pitfalls: [
      'Bei Top-Layer-Elementen (dialog, popover) muss auch die overlay-Eigenschaft mit allow-discrete animiert werden, sonst verlässt das Element den Top Layer vorzeitig.',
      'Reihenfolge beachten: Steht @starting-style VOR der Zielregel, überschreibt die spätere Zielregel denselben Selektor und verhindert die Startwerte.',
    ],
    tags: ['starting-style', 'allow-discrete', 'popover', 'dialog'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/@starting-style',
    specVersion: 'CSS Transitions Level 2',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-mas-03',
    language: 'css',
    level: 'master',
    topic: 'Anchor Positioning',
    title: 'CSS Anchor Positioning (anchor-name, position-anchor & anchor())',
    prompt:
      'Wie positionierst du Tooltips oder Dropdowns ohne JavaScript-Koordinaten relativ zu einem anderen Element im Dokument?',
    readAloud:
      '„position-anchor: --trigger; top: anchor(bottom); left: anchor(left);“ liest sich: „Binde dieses Overlay an den Anker --trigger und klebe seine Oberkante an die Unterkante sowie seine linke Kante bündig an die linke Kante des Ankers.“',
    whyItMatters:
      'Popovers und Tooltips müssen im Top Layer liegen, um nicht von `overflow: hidden` abgeschnitten zu werden – Anchor Positioning verknüpft sie trotzdem pixelgenau mit dem Auslöser.',
    syntax: 'anchor-name: --id; | position: fixed | absolute; position-anchor: --id; top: anchor(bottom);',
    answer:
      'Das Referenzelement deklariert `anchor-name: --mein-anker`. Das schwebende Element erhält `position: absolute` oder `fixed`, verweist via `position-anchor: --mein-anker` darauf und bezieht sich in `top`/`bottom`/`left`/`right`/`inset-*` über `anchor(side)` (z. B. `anchor(bottom)`, `anchor(center)`) auf Kanten des Ankers – inklusive automatischem Fallback via `@position-try`.',
    codeExample: `.info-btn {
  anchor-name: --info-trigger;
}

.tooltip {
  position: fixed;
  position-anchor: --info-trigger;
  top: anchor(bottom);
  left: anchor(center);
  translate: -50% 8px;
}`,
    pitfalls: [
      'anchor() funktioniert ausschließlich in Inset-Eigenschaften (top, left, inset-block-start usw.) auf positionierten Elementen, nicht in width oder transform.',
      'Anker-Namen müssen zwingend mit zwei Bindestrichen (--name) beginnen; fehlen sie, ist die Deklaration ungültig.',
    ],
    tags: ['anchor-positioning', 'popover', 'tooltip', 'layout'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_anchor_positioning',
    specVersion: 'CSS Anchor Positioning Level 1',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-mas-04',
    language: 'css',
    level: 'master',
    topic: 'Scroll-Driven Animations',
    title: 'Scroll-Driven Animations: scroll() & view()',
    prompt:
      'Wodurch unterscheiden sich `animation-timeline: scroll()` und `view()` bei scroll-gesteuerten CSS-Animationen?',
    readAloud:
      '„animation-timeline: view(); animation-range: entry 0% cover 40%;“ liest sich: „Steuere den Animationsfortschritt anhand der Sichtbarkeit dieses Elements im Viewport, beginnend beim Eintritt (0 %) bis zu 40 % Abdeckung.“',
    whyItMatters:
      'Lese-Fortschrittsbalken, Parallax-Effekte und Reveal-Effekte laufen ruckelfrei auf dem Compositor – ohne `scroll`-Event-Listener in JS.',
    syntax: 'animation-timeline: scroll(<scroller> <axis>) | view(<axis> <inset>); animation-range: ...;',
    answer:
      '`scroll()` koppelt den Keyframe-Fortschritt an die **Scroll-Position eines Containers** (`root`, `nearest` oder `self`) – ideal für Lese-Fortschrittsbalken von `0%` bis `100%`. `view()` koppelt die Animation an den **Eintritt und Durchgang des Elements selbst** durch den sichtbaren Bereich (z. B. verfeinert per `animation-range: entry 0% cover 30%`).',
    codeExample: `.reading-progress {
  animation: scale-x linear both;
  animation-timeline: scroll(root block);
}

.reveal-card {
  animation: fade-up linear both;
  animation-timeline: view();
  animation-range: entry 0% cover 30%;
}`,
    pitfalls: [
      'Wird die Kurzform animation: name ... NACH animation-timeline notiert, setzt die Kurzform animation-timeline wieder auf auto zurück! animation-timeline immer danach schreiben.',
      'Scroll-Driven Animations müssen in @media (prefers-reduced-motion: reduce) ebenso berücksichtigt werden wie zeitbasierte Animationen.',
    ],
    tags: ['scroll-driven-animations', 'animation-timeline', 'view', 'scroll'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll-driven_animations',
    specVersion: 'Scroll-driven Animations Module Level 1',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-mas-05',
    language: 'css',
    level: 'master',
    topic: 'Container Queries',
    title: 'Container Style Queries (@container style(...))',
    prompt:
      'Wie reagierst du mit `@container style(--token: wert)` auf die berechneten Custom Properties eines Elternelements?',
    readAloud:
      '„@container style(--tone: highlight)“ liest sich: „Wenn der nächste Container-Vorfahre die Custom Property --tone auf den Wert highlight gesetzt hat, wende diese Styles auf seine Nachfahren an.“',
    whyItMatters:
      'Ein einziges Theme- oder Varianten-Token am Container schaltet komplexe Kind-Styles um, ohne zusätzliche CSS-Klassen auf jedem einzelnen Kind zu verteilen.',
    syntax: '@container style(--var: wert) { ... } | @container not style(--var: a) { ... }',
    answer:
      'Im Gegensatz zu Size Queries benötigt eine Style Query **kein** `container-type: inline-size` – jedes Element im DOM ist automatisch ein Style-Container! Browser prüfen darin aktuell Custom Properties (`style(--tone: highlight)` oder Existenz `style(--tone)`). Logische Verknüpfung erfolgt mit `and`, `or` und `not`.',
    codeExample: `.theme-box {
  --tone: highlight;
}

@container style(--tone: highlight) {
  .card {
    border-left: 6px solid #3b82f6;
  }
}`,
    pitfalls: [
      'Wie bei Size Queries kann auch style() kein Element für sich selbst abfragen – nur Kind- und Nachfahren-Elemente innerhalb des Containers.',
      'Reguläre CSS-Properties wie style(display: flex) werden von Browsern aktuell noch kaum/uneinheitlich unterstützt; produktiv verlässlich sind Custom Properties (--*).',
    ],
    tags: ['style-queries', 'container-queries', 'custom-properties'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_size_and_style_queries',
    specVersion: 'CSS Containment Module Level 3',
    verified: true,
    relatedChallengeId: 'css-ch-master',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-mas-06',
    language: 'css',
    level: 'master',
    topic: 'Rendering-Performance',
    title: 'content-visibility: auto & contain-intrinsic-size',
    prompt:
      'Wie überspringst du mit `content-visibility: auto` das Rendering weit entfernter Seitenabschnitte ohne Springen der Scrollbar?',
    readAloud:
      '„content-visibility: auto; contain-intrinsic-size: auto 500px;“ liest sich: „Überspringe Layout und Paint, solange dieser Abschnitt außerhalb des Viewports liegt; schätze seine Höhe zunächst auf 500 Pixel und merke dir danach seine echte Höhe.“',
    whyItMatters:
      'Lange Feeds oder Dokumentationen mit tausenden DOM-Knoten laden und scrollen deutlich schneller, weil der Browser nur sichtbare Bereiche rendert.',
    syntax: 'content-visibility: visible | hidden | auto; contain-intrinsic-size: auto <length>;',
    answer:
      '`content-visibility: auto` weist den Browser an, Layout, Style und Paint für Offscreen-Sektionen auszusetzen (mit impliziter Layout-/Paint-/Style-Containment-Wirkung), behält sie aber für Strg+F-Suche und Accessibility im DOM. Damit die ungerenderte Box nicht auf `0px` kollabiert und der Scrollbalken beim Scrollen zittert, liefert `contain-intrinsic-size: auto 500px` eine Schätzhöhe und merkt sich nach dem ersten Rendern automatisch die reale Größe.',
    codeExample: `.feed-section {
  content-visibility: auto;
  /* 420px Platzhalter bis zum ersten Render, danach gemerkte echte Größe */
  contain-intrinsic-size: auto 420px;
}`,
    pitfalls: [
      'Ohne contain-intrinsic-size schrumpfen Offscreen-Sektionen auf 0px Höhe und verschieben beim Scrollen die Scrollbar-Position spürbar.',
      'Im Gegensatz zu content-visibility: hidden bleiben Elemente mit auto weiterhin über Strg+F auffindbar.',
    ],
    tags: ['content-visibility', 'contain-intrinsic-size', 'performance'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility',
    specVersion: 'CSS Containment Module Level 2',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-mas-07',
    language: 'css',
    level: 'master',
    topic: 'Custom Properties',
    title: '@property: Typisierte CSS Custom Properties',
    prompt:
      'Welche drei Vorteile bietet das Registrieren einer Custom Property über `@property` gegenüber einem normalen `--var`?',
    readAloud:
      '„@property --progress { syntax: "<number>"; inherits: false; initial-value: 0; }“ liest sich: „Registriere --progress streng als Zahl, die sich nicht an Kinder vererbt und standardmäßig 0 ist.“',
    whyItMatters:
      'Ohne `@property` sind CSS-Variablen nur untypisierte Token-Strings – man kann sie weder animieren noch vor Fehlwerten schützen oder Vererbung stoppen.',
    syntax: '@property --name { syntax: "<type>"; inherits: true | false; initial-value: <value>; }',
    answer:
      '`@property` registriert eine Custom Property im Browser mit fester Typprüfung (`syntax`, z. B. `"<color>"`, `"<number>"`, `"<length>"`), Vererbungsregel (`inherits: false` stoppt Vererbung an Kinder!) und typsicherem Standardwert (`initial-value`). Weil der Browser nun den Datentyp kennt, lassen sich registrierte Variablen erstmals direkt mit `transition` und `@keyframes` interpolieren (z. B. animierte `conic-gradient`-Winkel!). Ungültige Werte fallen sauber auf `initial-value` zurück.',
    codeExample: `@property --progress {
  syntax: "<number>";
  inherits: false;
  initial-value: 0;
}

.card {
  --progress: 0.75;
  /* Kinder erben --progress nicht, sondern erhalten initial-value: 0 */
}`,
    pitfalls: [
      'initial-value darf bei spezifischem Typ (außer "*") keine relativen Einheiten wie em oder % enthalten, sondern muss berechnungsunabhängig (z. B. px oder Zahl) sein.',
      'Fehlt einer der drei Pflicht-Deskriptoren (syntax, inherits, initial-value bei Typ !== "*"), wird die gesamte @property-Regel ignoriert.',
    ],
    tags: ['property', 'custom-properties', 'animation', 'typsicherheit'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/@property',
    specVersion: 'CSS Properties and Values API Level 1',
    verified: true,
    relatedChallengeId: 'css-ch-master',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },

  // =========================================================================
  // GRANDMASTER (5 Karten, difficulty: 3)
  // =========================================================================
  {
    id: 'css-gm-01',
    language: 'css',
    level: 'grandmaster',
    topic: 'Stapelkontexte',
    title: 'Stacking Contexts & Containing Blocks im Detail',
    prompt:
      'Wann erzeugen `transform`, `filter`, `opacity < 1` oder `isolation: isolate` einen neuen Stacking Context – und welche Nebeneffekte hat das?',
    readAloud:
      '„isolation: isolate;“ liest sich: „Erzeuge für dieses Element einen eigenen geschlossenen Stapelkontext, ohne dafür hacks wie z-index: 0 oder transform zu missbrauchen.“',
    whyItMatters:
      'Fast alle „Mein `z-index: 9999` funktioniert nicht!“-Bugs entstehen dadurch, dass ein Vorfahre unbemerkt einen eigenen Stacking Context geschlossen hat.',
    syntax: 'isolation: isolate; | position: relative; z-index: 0; | transform: translateZ(0);',
    answer:
      'Ein Stacking Context kapselt alle `z-index`-Werte seiner Nachfahren vollständig nach außen ab: Ein Kind mit `z-index: 9999` innerhalb eines Kontexts mit `z-index: 1` liegt *immer* hinter einem Geschwister-Kontext mit `z-index: 2`. Auslöser sind u. a. `position` + `z-index !== auto`, `opacity < 1`, `transform !== none`, `filter !== none`, `backdrop-filter !== none`, `contain: layout|paint` sowie explizit `isolation: isolate`. Zusätzlich machen `transform`, `filter` und `perspective` das Element zum **Containing Block** für `position: fixed`-Kinder!',
    codeExample: `.layer-a {
  isolation: isolate; /* Schließt alle inneren z-index-Werte ein */
  position: relative;
  z-index: 1;
}

.layer-a .badge-high {
  position: relative;
  z-index: 9999; /* Bleibt trotzdem hinter .layer-b (z-index: 2)! */
}

.layer-b {
  position: relative;
  z-index: 2;
}`,
    pitfalls: [
      'transform: scale(1.01) auf einer Karte bricht darin enthaltene position: fixed-Modals, weil sie nicht mehr am Viewport, sondern an der Karte kleben.',
      'opacity: 0.99 auf einem Wrapper erzeugt stillschweigend einen neuen Stacking Context und zieht das Element plötzlich unter/über benachbarte Tooltips.',
    ],
    tags: ['stacking-context', 'containing-block', 'isolation', 'z-index'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_positioned_layout/Understanding_z-index/Stacking_context',
    specVersion: 'CSS Positioned Layout Level 3 / Compositing Level 1',
    verified: true,
    relatedChallengeId: 'css-ch-grandmaster',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-gm-02',
    language: 'css',
    level: 'grandmaster',
    topic: 'Containment',
    title: 'CSS Containment: contain: layout style paint',
    prompt:
      'Welche Garantien gibst du der Browser-Engine mit `contain: layout style paint` (bzw. `contain: content` / `strict`)?',
    readAloud:
      '„contain: layout style paint;“ liest sich: „Isoliere diesen Teilbaum so, dass weder sein inneres Layout noch CSS-Counter noch überstehende Zeichnungen Auswirkungen nach außen haben.“',
    whyItMatters:
      'In hochfrequenten Dashboards oder Virtual-Scrolling-Listen verhindert Containment globale Reflows über das ganze Dokument.',
    syntax: 'contain: none | strict | content | [ size || inline-size || layout || style || paint ];',
    answer:
      '`contain: layout` isoliert das innere Layout vom Rest der Seite (und bildet einen Containing Block für `absolute`/`fixed` sowie einen Stacking Context). `paint` schneidet Überläufe hart an der Box ab und erlaubt dem Browser, Offscreen-Subtrees beim Zeichnen zu überspringen. `style` begrenzt CSS-Counter (`counter-increment`) und `quotes` auf den Teilbaum. `contain: content` ist die Kurzform für `layout style paint`, `contain: strict` ergänzt zusätzlich `size`.',
    codeExample: `.perf-widget {
  /* Isoliert Layout-, Style- und Paint-Berechnungen auf dieses Widget */
  contain: layout style paint;
}`,
    pitfalls: [
      'contain: strict enthält size-Containment – ohne explizite Breite/Höhe oder contain-intrinsic-size fällt das Element auf 0x0 zusammen!',
      'Da contain: layout und paint einen Containing Block und Clipping erzeugen, werden über den Widget-Rand ragende Dropdowns abgeschnitten.',
    ],
    tags: ['contain', 'containment', 'performance', 'rendering'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/contain',
    specVersion: 'CSS Containment Module Level 2',
    verified: true,
    relatedChallengeId: 'css-ch-grandmaster',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-gm-03',
    language: 'css',
    level: 'grandmaster',
    topic: 'Intrinsic Sizing',
    title: 'Intrinsic Sizing (min-/max-/fit-content) & interpolate-size',
    prompt:
      'Wie unterscheiden sich `min-content`, `max-content` und `fit-content`, und wie animierst du seit CSS Values 5 zu `height: auto`?',
    readAloud:
      '„interpolate-size: allow-keywords;“ liest sich: „Erlaube Übergängen und Animationen, zwischen festen Längen wie 0px und intrinsischen Schlüsselwörtern wie auto zu interpolieren.“',
    whyItMatters:
      'Akkordeons von `height: 0` auf `height: auto` scheiterten jahrzehntelang in reinem CSS – `interpolate-size: allow-keywords` und `calc-size()` lösen das endlich.',
    syntax: 'width: min-content | max-content | fit-content; | interpolate-size: allow-keywords;',
    answer:
      '`min-content` schrumpft eine Box auf die Breite ihres längsten untrennbaren Stücks (z. B. längstes Wort), `max-content` dehnt sie so weit, dass kein Zeilenumbruch nötig wird, und `fit-content` entspricht `max-content`, gedeckelt durch den verfügbaren Container-Platz. Dank der vererbten Eigenschaft `interpolate-size: allow-keywords` (oder `calc-size(auto, size)`) interpoliert der Browser Transitions zwischen `0` und `auto`, `min-content` oder `fit-content` flüssig.',
    codeExample: `:root {
  interpolate-size: allow-keywords;
}

.accordion-body {
  height: 0;
  overflow: hidden;
  transition: height 280ms ease;
}

.accordion-body.open {
  height: auto; /* Animiert dank allow-keywords weich auf! */
}`,
    pitfalls: [
      'Auch mit interpolate-size: allow-keywords muss mindestens ein Ende der Transition eine numerische Länge sein (0 -> auto geht, min-content -> max-content direkt nicht).',
      'fit-content ohne Klammern ist ein Schlüsselwort für width/height; fit-content(300px) mit Klammern wird speziell in CSS-Grid-Spalten genutzt.',
    ],
    tags: ['intrinsic-sizing', 'interpolate-size', 'fit-content', 'accordion'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/interpolate-size',
    specVersion: 'CSS Values and Units Level 5 / Box Sizing Level 3',
    verified: true,
    relatedChallengeId: 'css-ch-grandmaster',
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-gm-04',
    language: 'css',
    level: 'grandmaster',
    topic: 'View Transitions',
    title: 'View Transitions API: ::view-transition-old() & ::view-transition-new()',
    prompt:
      'Welche Pseudo-Elemente erzeugt eine View Transition, und wie animierst du einzelne Elemente über `view-transition-name` separat?',
    readAloud:
      '„::view-transition-old(hero-card)“ liest sich: „Der statische Snapshot des Elements hero-card unmittelbar VOR der Zustandsänderung.“',
    whyItMatters:
      'Nahtlose Hero-Übergänge zwischen Views oder DOM-Zuständen gelingen mit `document.startViewTransition()` und wenigen Zeilen CSS statt schwerer Animations-Bibliotheken.',
    syntax: 'view-transition-name: <ident>; | ::view-transition-old(<name>) | ::view-transition-new(<name>)',
    answer:
      'Beim Start einer View Transition erstellt der Browser ein Overlay aus `::view-transition` -> `::view-transition-group(name)` -> `::view-transition-image-pair(name)` mit den beiden ersetzten Kindern `::view-transition-old(name)` (statisches Vorher-Bild) und `::view-transition-new(name)` (Live-Nachher-Ansicht). Standardmäßig blendet der Browser beide per Cross-Fade über; über eigene Keyframes lassen sich beliebige Slide-/Morph-Effekte stylen.',
    codeExample: `.hero-card {
  view-transition-name: hero-card; /* Muss eindeutig im DOM sein! */
}

::view-transition-old(hero-card) {
  animation: 250ms ease-in both slide-out;
}

::view-transition-new(hero-card) {
  animation: 250ms ease-out both slide-in;
}`,
    pitfalls: [
      'Kommt derselbe view-transition-name in einem Snapshot zweimal gleichzeitig im sichtbaren DOM vor, bricht der Browser die komplette View Transition sofort ab!',
      'Da ::view-transition-old/new wie ersetzte Elemente (wie <img>) agieren, müssen sich ändernde Seitenverhältnisse ggf. mit object-fit: cover oder height: 100% abgestimmt werden.',
    ],
    tags: ['view-transitions', 'pseudo-elemente', 'animation'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/::view-transition-old',
    specVersion: 'CSS View Transitions Module Level 1',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
  {
    id: 'css-gm-05',
    language: 'css',
    level: 'grandmaster',
    topic: 'Accessibility & System-UI',
    title: 'Forced Colors Mode (@media (forced-colors: active))',
    prompt:
      'Wie verhält sich der Browser im Forced Colors Mode (z. B. Windows High Contrast), und warum sind Systemfarben dabei entscheidend?',
    readAloud:
      '„@media (forced-colors: active) { .card { border: 1px solid CanvasText; } }“ liest sich: „Wenn eine erzwungene Kontrastpalette aktiv ist, gib der Karte einen 1-Pixel-Rahmen in der System-Textfarbe.“',
    whyItMatters:
      'Im Forced Colors Mode werden `box-shadow` und Hintergrund-Farbunterschiede entfernt – Karten ohne echten `border` verschwimmen sonst zu einer unsichtbaren Fläche.',
    syntax: '@media (forced-colors: active) { ... } | forced-color-adjust: auto | none;',
    answer:
      'Bei `(forced-colors: active)` erzwingt das System eine stark kontrastierende Palette und überschreibt `color`, `background-color`, `border-color`, `outline-color` und SVG-`fill` mit Systemfarben (`Canvas`, `CanvasText`, `ButtonText`, `LinkText`, `Highlight`), während `box-shadow` deaktiviert wird. Deshalb nutzt man transparente Rahmen (`border: 1px solid transparent`), die im Normalmodus unsichtbar bleiben und im Forced-Colors-Modus sofort sichtbar umgefärbt werden. `forced-color-adjust: none` sollte nur in Ausnahmen (z. B. Farbmuster) verwendet werden.',
    codeExample: `.card {
  box-shadow: 0 2px 8px rgb(0 0 0 / 0.12);
  /* Im Normalmodus unsichtbar, im High-Contrast-Modus sichtbarer Rahmen */
  border: 1px solid transparent;
}

@media (forced-colors: active) {
  .badge-selected {
    background-color: Highlight;
    color: HighlightText;
  }
}`,
    pitfalls: [
      'forced-color-adjust: none darf niemals pauschal auf ganze Seiten oder Buttons gelegt werden – damit blockiert man eine essenzielle Sehhilfe.',
      'Reine Hintergrund-Farbflächen ohne Rahmen werden im Forced Colors Mode alle zu Canvas – Status-Badges brauchen dort border oder Systemfarben.',
    ],
    tags: ['forced-colors', 'accessibility', 'high-contrast', 'system-colors'],
    difficulty: 3,
    docUrl: 'https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors',
    specVersion: 'Media Queries Level 5 / CSS Color Adjustment Level 1',
    verified: true,
    isCustom: false,
    user_id: 'system',
    created_at: SYSTEM_TIMESTAMP,
    updated_at: SYSTEM_TIMESTAMP,
    is_deleted: false,
  },
];
