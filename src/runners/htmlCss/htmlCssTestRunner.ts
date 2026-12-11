/**
 * Automatisierter Test-Runner für HTML- und CSS-Lernaufgaben sowie Mini-Projekte.
 *
 * Sicherheits- und Architekturprinzipien:
 * 1. Im echten Browser laufen Tests in einem unsichtbaren, kurzlebigen
 *    `<iframe sandbox="allow-scripts">` OHNE `allow-same-origin`. Die Ergebnisse
 *    kommen sicher per `postMessage` mit eindeutiger `runId` und 3-Sekunden-Timeout zurück.
 * 2. In Vitest (`jsdom`) oder als sicherer Fallback wertet `evaluateHtmlCssAssertionsInDocument`
 *    alle Prüfregeln deterministisch direkt gegen ein geparstes Dokument plus
 *    eingebautem CSS-Kaskaden-Resolver aus (inkl. CSS-Variablen, Kurzschreibweisen & Vererbung).
 */

import type {
  CodeMatchesAssertion,
  CssComputedStyleAssertion,
  DomAttributeAssertion,
  DomExistsAssertion,
  DomTextContainsAssertion,
  TestAssertion,
} from '@/types/content';
import type { CodeFiles, ConsoleEntry, RunResult, TestResult } from '@/types/runner';
import { analyzeHtmlCssDiagnostics } from '@/engine/errorTranslator/htmlCss';
import { buildHtmlCssSrcDoc, SANDBOX_MESSAGE_SOURCE } from './buildSrcDoc';
import { createRunId, parseSandboxMessageEvent, sandboxMessageToConsoleEntry } from './htmlCssRunner';

/**
 * Standard-CSS-Farbnamen als RGB-Tripel für zuverlässige Farbvergleiche
 * (z. B. `white` === `#fff` === `#ffffff` === `rgb(255, 255, 255)`).
 */
const NAMED_CSS_COLORS: Record<string, [number, number, number, number]> = {
  transparent: [0, 0, 0, 0],
  aliceblue: [240, 248, 255, 1],
  antiquewhite: [250, 235, 215, 1],
  aqua: [0, 255, 255, 1],
  aquamarine: [127, 255, 212, 1],
  azure: [240, 255, 255, 1],
  beige: [245, 245, 220, 1],
  bisque: [255, 228, 196, 1],
  black: [0, 0, 0, 1],
  blue: [0, 0, 255, 1],
  blueviolet: [138, 43, 226, 1],
  brown: [165, 42, 42, 1],
  cadetblue: [95, 158, 160, 1],
  chocolate: [210, 105, 30, 1],
  coral: [255, 127, 80, 1],
  cornflowerblue: [100, 149, 237, 1],
  crimson: [220, 20, 60, 1],
  cyan: [0, 255, 255, 1],
  darkblue: [0, 0, 139, 1],
  darkcyan: [0, 139, 139, 1],
  darkgray: [169, 169, 169, 1],
  darkgreen: [0, 100, 0, 1],
  darkgrey: [169, 169, 169, 1],
  darkorange: [255, 140, 0, 1],
  darkred: [139, 0, 0, 1],
  darkslateblue: [72, 61, 139, 1],
  darkslategray: [47, 79, 79, 1],
  darkslategrey: [47, 79, 79, 1],
  deeppink: [255, 20, 147, 1],
  deepskyblue: [0, 191, 255, 1],
  dimgray: [105, 105, 105, 1],
  dimgrey: [105, 105, 105, 1],
  dodgerblue: [30, 144, 255, 1],
  firebrick: [178, 34, 34, 1],
  floralwhite: [255, 250, 240, 1],
  forestgreen: [34, 139, 34, 1],
  fuchsia: [255, 0, 255, 1],
  gainsboro: [220, 220, 220, 1],
  ghostwhite: [248, 248, 255, 1],
  gold: [255, 215, 0, 1],
  goldenrod: [218, 165, 32, 1],
  gray: [128, 128, 128, 1],
  green: [0, 128, 0, 1],
  greenyellow: [173, 255, 47, 1],
  grey: [128, 128, 128, 1],
  hotpink: [255, 105, 180, 1],
  indianred: [205, 92, 92, 1],
  indigo: [75, 0, 130, 1],
  ivory: [255, 255, 240, 1],
  khaki: [240, 230, 140, 1],
  lavender: [230, 230, 250, 1],
  lightblue: [173, 216, 230, 1],
  lightcoral: [240, 128, 128, 1],
  lightgray: [211, 211, 211, 1],
  lightgreen: [144, 238, 144, 1],
  lightgrey: [211, 211, 211, 1],
  lightpink: [255, 182, 193, 1],
  lightsalmon: [255, 160, 122, 1],
  lightseagreen: [32, 178, 170, 1],
  lightskyblue: [135, 206, 250, 1],
  lightslategray: [119, 136, 153, 1],
  lightslategrey: [119, 136, 153, 1],
  lightsteelblue: [176, 196, 222, 1],
  lightyellow: [255, 255, 224, 1],
  lime: [0, 255, 0, 1],
  limegreen: [50, 205, 50, 1],
  linen: [250, 240, 230, 1],
  magenta: [255, 0, 255, 1],
  maroon: [128, 0, 0, 1],
  mediumblue: [0, 0, 205, 1],
  mediumseagreen: [60, 179, 113, 1],
  mediumslateblue: [123, 104, 238, 1],
  midnightblue: [25, 25, 112, 1],
  mintcream: [245, 255, 250, 1],
  mistyrose: [255, 228, 225, 1],
  navy: [0, 0, 128, 1],
  oldlace: [253, 245, 230, 1],
  olive: [128, 128, 0, 1],
  orange: [255, 165, 0, 1],
  orangered: [255, 69, 0, 1],
  orchid: [218, 112, 214, 1],
  palegreen: [152, 251, 152, 1],
  paleturquoise: [175, 238, 238, 1],
  papayawhip: [255, 239, 213, 1],
  peachpuff: [255, 218, 185, 1],
  peru: [205, 133, 63, 1],
  pink: [255, 192, 203, 1],
  plum: [221, 160, 221, 1],
  powderblue: [176, 224, 230, 1],
  purple: [128, 0, 128, 1],
  rebeccapurple: [102, 51, 153, 1],
  red: [255, 0, 0, 1],
  rosybrown: [188, 143, 143, 1],
  royalblue: [65, 105, 225, 1],
  saddlebrown: [139, 69, 19, 1],
  salmon: [250, 128, 114, 1],
  sandybrown: [244, 164, 96, 1],
  seagreen: [46, 139, 87, 1],
  seashell: [255, 245, 238, 1],
  sienna: [160, 82, 45, 1],
  silver: [192, 192, 192, 1],
  skyblue: [135, 206, 235, 1],
  slateblue: [106, 90, 205, 1],
  slategray: [112, 128, 144, 1],
  slategrey: [112, 128, 144, 1],
  snow: [255, 250, 250, 1],
  springgreen: [0, 255, 127, 1],
  steelblue: [70, 130, 180, 1],
  tan: [210, 180, 140, 1],
  teal: [0, 128, 128, 1],
  thistle: [216, 191, 216, 1],
  tomato: [255, 99, 71, 1],
  turquoise: [64, 224, 208, 1],
  violet: [238, 130, 238, 1],
  wheat: [245, 222, 179, 1],
  white: [255, 255, 255, 1],
  whitesmoke: [245, 245, 245, 1],
  yellow: [255, 255, 0, 1],
  yellowgreen: [154, 205, 50, 1],
};

const CSS_COLOR_PROPERTIES = new Set([
  'color',
  'background-color',
  'border-color',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'outline-color',
  'text-decoration-color',
  'caret-color',
  'accent-color',
  'fill',
  'stroke',
]);

const INHERITED_CSS_PROPERTIES = new Set([
  'color',
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'letter-spacing',
  'line-height',
  'list-style',
  'list-style-type',
  'text-align',
  'text-transform',
  'visibility',
  'white-space',
  'cursor',
]);

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function formatRgba(r: number, g: number, b: number, a: number): string {
  const cr = clampByte(r);
  const cg = clampByte(g);
  const cb = clampByte(b);
  const clampedAlpha = Math.max(0, Math.min(1, a));
  const roundedAlpha = Math.round(clampedAlpha * 1000) / 1000;

  if (roundedAlpha === 1) {
    return `rgb(${cr}, ${cg}, ${cb})`;
  }
  return `rgba(${cr}, ${cg}, ${cb}, ${roundedAlpha})`;
}

function parseRgbChannel(token: string): number | null {
  const trimmed = token.trim();
  if (trimmed.endsWith('%')) {
    const pct = Number.parseFloat(trimmed.slice(0, -1));
    return Number.isFinite(pct) ? (pct / 100) * 255 : null;
  }
  const num = Number.parseFloat(trimmed);
  return Number.isFinite(num) ? num : null;
}

function parseAlphaChannel(token: string): number | null {
  const trimmed = token.trim();
  if (trimmed.endsWith('%')) {
    const pct = Number.parseFloat(trimmed.slice(0, -1));
    return Number.isFinite(pct) ? pct / 100 : null;
  }
  const num = Number.parseFloat(trimmed);
  return Number.isFinite(num) ? num : null;
}

/**
 * Normalisiert CSS-Farbangaben (`#fff`, `#ffffff`, `#0071e380`, `rgb(...)`, `rgba(...)`,
 * benannte Farben wie `white`, `black`, `red`, `blue`, `transparent`) in ein einheitliches
 * Format (`rgb(r, g, b)` bzw. `rgba(r, g, b, a)`).
 */
export function normalizeCssColor(value: string): string {
  const cleaned = value.trim().replace(/\s*!important\s*$/i, '').replace(/\s+/g, ' ').toLowerCase();
  if (!cleaned) {
    return '';
  }

  // 1. Benannte CSS-Farbe
  const named = NAMED_CSS_COLORS[cleaned];
  if (named) {
    return formatRgba(named[0], named[1], named[2], named[3]);
  }

  // 2. Hex-Farbe (#rgb, #rgba, #rrggbb, #rrggbbaa)
  const hexMatch = cleaned.match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (hexMatch) {
    const hex = hexMatch[1];
    if (hex.length === 3 || hex.length === 4) {
      const r = Number.parseInt(hex[0] + hex[0], 16);
      const g = Number.parseInt(hex[1] + hex[1], 16);
      const b = Number.parseInt(hex[2] + hex[2], 16);
      const a = hex.length === 4 ? Number.parseInt(hex[3] + hex[3], 16) / 255 : 1;
      return formatRgba(r, g, b, a);
    }
    const r = Number.parseInt(hex.slice(0, 2), 16);
    const g = Number.parseInt(hex.slice(2, 4), 16);
    const b = Number.parseInt(hex.slice(4, 6), 16);
    const a = hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1;
    return formatRgba(r, g, b, a);
  }

  // 3. rgb(...) / rgba(...) – klassisch mit Komma oder modern mit Leerzeichen & `/`
  const rgbMatch = cleaned.match(/^rgba?\(\s*([^)]+)\s*\)$/);
  if (rgbMatch) {
    const inner = rgbMatch[1].trim();
    let channelsPart = inner;
    let alphaPart: string | undefined;

    if (inner.includes('/')) {
      const splitSlash = inner.split('/');
      if (splitSlash.length !== 2) {
        return cleaned;
      }
      channelsPart = splitSlash[0].trim();
      alphaPart = splitSlash[1].trim();
    }

    const parts = channelsPart.includes(',')
      ? channelsPart.split(',').map((p) => p.trim()).filter(Boolean)
      : channelsPart.split(/\s+/).filter(Boolean);

    if (parts.length === 4 && alphaPart === undefined) {
      alphaPart = parts[3];
    }

    if (parts.length >= 3) {
      const r = parseRgbChannel(parts[0]);
      const g = parseRgbChannel(parts[1]);
      const b = parseRgbChannel(parts[2]);
      const a = alphaPart !== undefined ? parseAlphaChannel(alphaPart) : 1;

      if (r !== null && g !== null && b !== null && a !== null) {
        return formatRgba(r, g, b, a);
      }
    }
  }

  return cleaned;
}

/**
 * Prüft, ob ein Token eine erkennbare CSS-Farbe ist (z. B. beim Zerlegen von `background` oder `border`).
 */
function isRecognizableCssColor(token: string): boolean {
  const lower = token.trim().toLowerCase();
  if (!lower) return false;
  if (lower in NAMED_CSS_COLORS) return true;
  if (/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(lower)) return true;
  if (/^rgba?\([^)]+\)$/.test(lower)) return true;
  return false;
}

/**
 * Normalisiert CSS-Eigenschaftswerte für robuste Vergleiche zwischen Browser, jsdom und Aufgabenlösungen:
 * - Farben (`#fff`, `white`, `rgb(255, 255, 255)` -> `rgb(255, 255, 255)`)
 * - Nullwerte mit Einheit (`0px`, `0rem`, `0%` -> `0`)
 * - `font-weight` (`bold` -> `700`, `normal` -> `400`)
 * - Leerzeichen, Groß-/Kleinschreibung und `!important`
 */
export function normalizeCssValue(property: string, value: string): string {
  const prop = property.trim().toLowerCase();
  let cleaned = value
    .trim()
    .replace(/\s*!important\s*$/i, '')
    .replace(/\s+/g, ' ');

  if (!cleaned) {
    return '';
  }

  if (CSS_COLOR_PROPERTIES.has(prop)) {
    return normalizeCssColor(cleaned);
  }

  if (prop === 'background' && isRecognizableCssColor(cleaned)) {
    return normalizeCssColor(cleaned);
  }

  if (prop === 'font-weight') {
    const lowerWeight = cleaned.toLowerCase();
    if (lowerWeight === 'bold') return '700';
    if (lowerWeight === 'normal') return '400';
    return lowerWeight;
  }

  // Bei border/outline-Kurzschreibweisen enthaltene Farbtokens mit normalisieren
  if (prop.startsWith('border') || prop === 'outline') {
    cleaned = cleaned.replace(
      /(rgba?\([^)]+\)|#[0-9a-fA-F]{3,8}\b|\b[a-zA-Z]+\b)/g,
      (token) => (isRecognizableCssColor(token) ? normalizeCssColor(token) : token.toLowerCase()),
    );
  } else {
    cleaned = cleaned.toLowerCase();
  }

  // Einheit bei 0 entfernen (`0px` -> `0`, `0.0rem` -> `0`)
  cleaned = cleaned.replace(
    /(^|[\s,(])0(?:\.0+)?(?:px|em|rem|%|vh|vw|vmin|vmax|pt|pc|in|cm|mm|ch|ex)\b/g,
    '$10',
  );

  // Überflüssige Nachkomma-Nullen kürzen (`16.0px` -> `16px`, `1.50` -> `1.5`)
  cleaned = cleaned.replace(/(\d+)\.0+(?=[a-z%]|\s|,|\)|$)/g, '$1');
  cleaned = cleaned.replace(/(\d+\.\d*?[1-9])0+(?=[a-z%]|\s|,|\)|$)/g, '$1');

  // Leerzeichen rund um Kommas vereinheitlichen
  cleaned = cleaned.replace(/\s*,\s*/g, ', ');

  return cleaned.trim();
}

/* -------------------------------------------------------------------------- */
/* Leichtgewichtiger CSS-Kaskaden-Resolver (Fallback für jsdom & CSS-Vars)     */
/* -------------------------------------------------------------------------- */

interface ParsedCssDeclaration {
  property: string;
  value: string;
  important: boolean;
}

interface ParsedCssRule {
  selector: string;
  specificity: [number, number, number];
  order: number;
  declarations: ParsedCssDeclaration[];
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/**
 * Entfernt einfache `@layer ... { ... }` Wrapper, da `jsdom` Cascade Layers noch nicht
 * überall nativ unterstützt, der Inhalt aber normale Regeln enthält.
 */
function unwrapAtLayerBlocks(css: string): string {
  let result = '';
  let i = 0;

  while (i < css.length) {
    const rest = css.slice(i);
    const layerMatch = rest.match(/^@layer\b[^{;]*\{/i);
    if (layerMatch) {
      const openIndex = i + layerMatch[0].length - 1;
      let depth = 1;
      let cursor = openIndex + 1;
      while (cursor < css.length && depth > 0) {
        if (css[cursor] === '{') depth += 1;
        else if (css[cursor] === '}') depth -= 1;
        cursor += 1;
      }
      result += unwrapAtLayerBlocks(css.slice(openIndex + 1, cursor - 1));
      i = cursor;
      continue;
    }

    result += css[i];
    i += 1;
  }

  return result;
}

/**
 * Berechnet die klassische CSS-Spezifität `[ids, classes/attrs/pseudo-classes, tags]`.
 */
function computeSelectorSpecificity(selector: string): [number, number, number] {
  const cleaned = selector
    .replace(/:not\(([^)]*)\)/g, ' $1 ')
    .replace(/::[a-zA-Z0-9_-]+/g, ' ')
    .trim();

  const idCount = (cleaned.match(/#[a-zA-Z0-9_-]+/g) ?? []).length;
  const classCount = (cleaned.match(/\.[a-zA-Z0-9_-]+/g) ?? []).length;
  const attrCount = (cleaned.match(/\[[^\]]+\]/g) ?? []).length;
  const pseudoClassCount = (cleaned.match(/:[a-zA-Z0-9_-]+(?:\([^)]*\))?/g) ?? []).length;

  const withoutIdsAndClasses = cleaned
    .replace(/#[a-zA-Z0-9_-]+/g, ' ')
    .replace(/\.[a-zA-Z0-9_-]+/g, ' ')
    .replace(/\[[^\]]+\]/g, ' ')
    .replace(/:[a-zA-Z0-9_-]+(?:\([^)]*\))?/g, ' ')
    .replace(/[>+~*]/g, ' ');

  const tagCount = (withoutIdsAndClasses.match(/\b[a-zA-Z][a-zA-Z0-9-]*\b/g) ?? []).length;

  return [idCount, classCount + attrCount + pseudoClassCount, tagCount];
}

function compareSpecificity(
  a: [number, number, number],
  b: [number, number, number],
): number {
  if (a[0] !== b[0]) return a[0] - b[0];
  if (a[1] !== b[1]) return a[1] - b[1];
  return a[2] - b[2];
}

function splitTopLevel(input: string, delimiter: string): string[] {
  const parts: string[] = [];
  let current = '';
  let parenDepth = 0;
  let bracketDepth = 0;
  let inQuote: '"' | "'" | null = null;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (inQuote) {
      current += ch;
      if (ch === inQuote && input[i - 1] !== '\\') {
        inQuote = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      inQuote = ch;
      current += ch;
      continue;
    }

    if (ch === '(') parenDepth += 1;
    else if (ch === ')' && parenDepth > 0) parenDepth -= 1;
    else if (ch === '[') bracketDepth += 1;
    else if (ch === ']' && bracketDepth > 0) bracketDepth -= 1;

    if (ch === delimiter && parenDepth === 0 && bracketDepth === 0) {
      parts.push(current);
      current = '';
      continue;
    }

    current += ch;
  }

  if (current.length > 0) {
    parts.push(current);
  }

  return parts;
}

/**
 * Erweitert häufige CSS-Kurzschreibweisen (`padding`, `margin`, `border-radius`,
 * `background`, `gap`, `border`) zusätzlich in ihre Langformen, damit Prüfungen sowohl
 * auf `padding` als auch auf `padding-top` oder `background-color` zuverlässig greifen.
 */
function expandShorthandDeclaration(decl: ParsedCssDeclaration): ParsedCssDeclaration[] {
  const expanded: ParsedCssDeclaration[] = [decl];
  const { property, value, important } = decl;

  if (property === 'padding' || property === 'margin') {
    const tokens = splitTopLevel(value, ' ').map((t) => t.trim()).filter(Boolean);
    if (tokens.length >= 1 && tokens.length <= 4) {
      const [top, right = top, bottom = top, left = right] = tokens;
      expanded.push(
        { property: `${property}-top`, value: top, important },
        { property: `${property}-right`, value: right, important },
        { property: `${property}-bottom`, value: bottom, important },
        { property: `${property}-left`, value: left, important },
      );
    }
  } else if (property === 'border-radius') {
    const beforeSlash = value.split('/')[0].trim();
    const tokens = splitTopLevel(beforeSlash, ' ').map((t) => t.trim()).filter(Boolean);
    if (tokens.length >= 1 && tokens.length <= 4) {
      const [tl, tr = tl, br = tl, bl = tr] = tokens;
      expanded.push(
        { property: 'border-top-left-radius', value: tl, important },
        { property: 'border-top-right-radius', value: tr, important },
        { property: 'border-bottom-right-radius', value: br, important },
        { property: 'border-bottom-left-radius', value: bl, important },
      );
    }
  } else if (property === 'gap') {
    const tokens = splitTopLevel(value, ' ').map((t) => t.trim()).filter(Boolean);
    if (tokens.length === 1) {
      expanded.push(
        { property: 'row-gap', value: tokens[0], important },
        { property: 'column-gap', value: tokens[0], important },
      );
    } else if (tokens.length === 2) {
      expanded.push(
        { property: 'row-gap', value: tokens[0], important },
        { property: 'column-gap', value: tokens[1], important },
      );
    }
  } else if (property === 'background') {
    const tokens = splitTopLevel(value, ' ').map((t) => t.trim()).filter(Boolean);
    for (const token of tokens) {
      if (isRecognizableCssColor(token) || /^var\(/i.test(token)) {
        expanded.push({ property: 'background-color', value: token, important });
        break;
      }
    }
  } else if (property === 'border') {
    const tokens = splitTopLevel(value, ' ').map((t) => t.trim()).filter(Boolean);
    for (const token of tokens) {
      if (isRecognizableCssColor(token) || /^var\(/i.test(token)) {
        expanded.push({ property: 'border-color', value: token, important });
      } else if (/^(solid|dashed|dotted|double|groove|ridge|inset|outset|none|hidden)$/i.test(token)) {
        expanded.push({ property: 'border-style', value: token, important });
      } else if (/^(thin|medium|thick|\d)/i.test(token)) {
        expanded.push({ property: 'border-width', value: token, important });
      }
    }
  }

  return expanded;
}

function parseDeclarationsBlock(blockText: string): ParsedCssDeclaration[] {
  const declarations: ParsedCssDeclaration[] = [];
  const rawEntries = splitTopLevel(blockText, ';');

  for (const rawEntry of rawEntries) {
    const entry = rawEntry.trim();
    if (!entry) continue;

    const colonIndex = entry.indexOf(':');
    if (colonIndex <= 0) continue;

    const rawProp = entry.slice(0, colonIndex).trim();
    const rawVal = entry.slice(colonIndex + 1).trim();
    if (!rawProp || !rawVal) continue;

    const important = /!important\s*$/i.test(rawVal);
    const cleanedVal = rawVal.replace(/\s*!important\s*$/i, '').trim();
    const property = rawProp.startsWith('--') ? rawProp : rawProp.toLowerCase();

    declarations.push(
      ...expandShorthandDeclaration({ property, value: cleanedVal, important }),
    );
  }

  return declarations;
}

/**
 * Parst CSS-Quelltext in eine flache Liste normaler Regeln (inkl. `@media`-Blöcken,
 * aber unter Ausschluss von `@keyframes`-Frames).
 */
function parseCssRules(cssText: string): ParsedCssRule[] {
  const cleaned = unwrapAtLayerBlocks(stripCssComments(cssText));
  const rules: ParsedCssRule[] = [];
  let order = 0;

  function scan(source: string): void {
    let i = 0;
    const len = source.length;

    while (i < len) {
      // Leerraum und einzelne Semikolons überspringen
      while (i < len && /[\s;]/.test(source[i])) {
        i += 1;
      }
      if (i >= len) break;

      const start = i;
      let inQuote: '"' | "'" | null = null;
      let braceIndex = -1;
      let semiIndex = -1;

      while (i < len) {
        const ch = source[i];
        if (inQuote) {
          if (ch === inQuote && source[i - 1] !== '\\') inQuote = null;
        } else if (ch === '"' || ch === "'") {
          inQuote = ch;
        } else if (ch === '{') {
          braceIndex = i;
          break;
        } else if (ch === ';') {
          semiIndex = i;
          break;
        }
        i += 1;
      }

      // Statement ohne Block (z. B. `@charset` oder `@import`)
      if (semiIndex !== -1 && (braceIndex === -1 || semiIndex < braceIndex)) {
        i = semiIndex + 1;
        continue;
      }

      if (braceIndex === -1) {
        break;
      }

      const prelude = source.slice(start, braceIndex).trim();
      let depth = 1;
      let cursor = braceIndex + 1;
      inQuote = null;

      while (cursor < len && depth > 0) {
        const ch = source[cursor];
        if (inQuote) {
          if (ch === inQuote && source[cursor - 1] !== '\\') inQuote = null;
        } else if (ch === '"' || ch === "'") {
          inQuote = ch;
        } else if (ch === '{') {
          depth += 1;
        } else if (ch === '}') {
          depth -= 1;
        }
        cursor += 1;
      }

      const body = source.slice(braceIndex + 1, depth === 0 ? cursor - 1 : cursor);
      i = cursor;

      if (!prelude) continue;

      if (prelude.startsWith('@')) {
        // `@keyframes` enthält Animations-Steps, keine Element-Selektoren
        if (/^@(?:-\w+-)?keyframes\b/i.test(prelude)) {
          continue;
        }
        // In `@supports` oder `@media` nur allgemeine / Desktop-Regeln rekursiv auswerten
        if (/^@supports\b/i.test(prelude)) {
          scan(body);
        }
        continue;
      }

      const declarations = parseDeclarationsBlock(body);
      if (declarations.length === 0) continue;

      const selectors = splitTopLevel(prelude, ',').map((s) => s.trim()).filter(Boolean);
      for (const selector of selectors) {
        order += 1;
        rules.push({
          selector,
          specificity: computeSelectorSpecificity(selector),
          order,
          declarations,
        });
      }
    }
  }

  scan(cleaned);
  return rules;
}

function safeElementMatches(element: Element, selector: string): boolean {
  try {
    // Pseudo-Elemente (::before/::after) oder Interaktions-Pseudoklassen (:hover) matchen im Ruhezustand nicht
    if (/::|:hover\b|:active\b|:focus\b|:focus-visible\b/i.test(selector)) {
      return false;
    }
    return element.matches(selector);
  } catch {
    return false;
  }
}

/**
 * Ermittelt den gewinnenden CSS-Wert einer Eigenschaft (oder CSS-Variable) für ein Element
 * anhand von Inline-Styles, Regel-Spezifität, Quellreihenfolge und Vererbung.
 */
function resolveCascadedProperty(
  element: Element,
  property: string,
  rules: ParsedCssRule[],
  depth = 0,
): string | null {
  if (depth > 8) return null;

  const isCustomProp = property.startsWith('--');
  const prop = isCustomProp ? property : property.toLowerCase();

  let bestValue: string | null = null;
  let bestImportant = false;
  let bestSpecificity: [number, number, number] = [-1, -1, -1];
  let bestOrder = -1;

  // 1. Stylesheet-Regeln prüfen
  for (const rule of rules) {
    if (!safeElementMatches(element, rule.selector)) continue;

    for (const decl of rule.declarations) {
      if (decl.property !== prop) continue;

      const wins =
        bestValue === null ||
        (decl.important && !bestImportant) ||
        (decl.important === bestImportant &&
          (compareSpecificity(rule.specificity, bestSpecificity) > 0 ||
            (compareSpecificity(rule.specificity, bestSpecificity) === 0 &&
              rule.order >= bestOrder)));

      if (wins) {
        bestValue = decl.value;
        bestImportant = decl.important;
        bestSpecificity = rule.specificity;
        bestOrder = rule.order;
      }
    }
  }

  // 2. Inline-Styles (`style="..."`) haben höhere Spezifität als normale Regeln
  const inlineStyleAttr = element.getAttribute('style');
  if (inlineStyleAttr) {
    const inlineDecls = parseDeclarationsBlock(inlineStyleAttr);
    for (const decl of inlineDecls) {
      if (decl.property !== prop) continue;
      if (!bestImportant || decl.important) {
        bestValue = decl.value;
        bestImportant = decl.important;
      }
    }
  }

  // 3. Vererbung entlang der Elternkette (für CSS-Variablen und vererbbare Eigenschaften)
  if (bestValue === null && (isCustomProp || INHERITED_CSS_PROPERTIES.has(prop))) {
    if (element.parentElement) {
      return resolveCascadedProperty(element.parentElement, prop, rules, depth + 1);
    }
    return null;
  }

  if (bestValue === null) {
    return null;
  }

  // 4. `var(--name, fallback)` auflösen
  if (bestValue.includes('var(')) {
    return bestValue.replace(
      /var\(\s*(--[a-zA-Z0-9_-]+)\s*(?:,\s*([^)]+))?\)/g,
      (_match, varName: string, fallback?: string) => {
        const resolved = resolveCascadedProperty(element, varName, rules, depth + 1);
        if (resolved !== null && resolved.trim().length > 0) {
          return resolved.trim();
        }
        return fallback ? fallback.trim() : '';
      },
    );
  }

  return bestValue;
}

/* -------------------------------------------------------------------------- */
/* Einzelne Assertions gegen ein DOM-Dokument auswerten                        */
/* -------------------------------------------------------------------------- */

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function evaluateDomExists(doc: Document, assertion: DomExistsAssertion): TestResult {
  const minCount = assertion.minCount ?? 1;
  let elements: NodeListOf<Element>;
  try {
    elements = doc.querySelectorAll(assertion.selector);
  } catch {
    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed: false,
      message: `Ungültiger Selektor: ${assertion.selector}`,
      hint: assertion.failureHint,
    };
  }

  const passed = elements.length >= minCount;
  return {
    assertionId: assertion.id,
    description: assertion.description,
    passed,
    expected: minCount === 1 ? `Mindestens 1× ${assertion.selector}` : `Mindestens ${minCount}× ${assertion.selector}`,
    actual: `${elements.length} gefunden`,
    ...(!passed && assertion.failureHint ? { hint: assertion.failureHint } : {}),
  };
}

function evaluateDomTextContains(doc: Document, assertion: DomTextContainsAssertion): TestResult {
  let elements: Element[];
  try {
    elements = Array.from(doc.querySelectorAll(assertion.selector));
  } catch {
    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed: false,
      message: `Ungültiger Selektor: ${assertion.selector}`,
      hint: assertion.failureHint,
    };
  }

  if (elements.length === 0) {
    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed: false,
      expected: assertion.expected,
      actual: `Kein Element für „${assertion.selector}“ gefunden`,
      ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
    };
  }

  const normalizedExpected = collapseWhitespace(assertion.expected);
  const expectedCompare = assertion.caseInsensitive
    ? normalizedExpected.toLowerCase()
    : normalizedExpected;

  const actualTexts = elements.map((el) => collapseWhitespace(el.textContent ?? ''));
  const passed = actualTexts.some((text) => {
    const candidate = assertion.caseInsensitive ? text.toLowerCase() : text;
    return candidate.includes(expectedCompare);
  });

  return {
    assertionId: assertion.id,
    description: assertion.description,
    passed,
    expected: assertion.expected,
    actual: actualTexts[0] || '(leer)',
    ...(!passed && assertion.failureHint ? { hint: assertion.failureHint } : {}),
  };
}

function evaluateDomAttribute(doc: Document, assertion: DomAttributeAssertion): TestResult {
  let elements: Element[];
  try {
    elements = Array.from(doc.querySelectorAll(assertion.selector));
  } catch {
    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed: false,
      message: `Ungültiger Selektor: ${assertion.selector}`,
      hint: assertion.failureHint,
    };
  }

  if (elements.length === 0) {
    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed: false,
      expected: `${assertion.attribute}="${assertion.expected}"`,
      actual: `Kein Element für „${assertion.selector}“ gefunden`,
      ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
    };
  }

  const attrLower = assertion.attribute.toLowerCase();
  const expectedTrimmed = assertion.expected.trim();

  const matchesElement = (el: Element): boolean => {
    const raw = el.getAttribute(assertion.attribute);
    if (raw === null) {
      return false;
    }
    const rawTrimmed = raw.trim();
    if (rawTrimmed === expectedTrimmed) {
      return true;
    }
    // Bei `class` auch prüfen, ob alle erwarteten Klassennamen im Attribut vorkommen
    if (attrLower === 'class' && expectedTrimmed.length > 0) {
      const actualClasses = new Set(rawTrimmed.split(/\s+/));
      const expectedClasses = expectedTrimmed.split(/\s+/);
      return expectedClasses.every((cls) => actualClasses.has(cls));
    }
    return false;
  };

  const passed = elements.some(matchesElement);
  const firstActual = elements[0].getAttribute(assertion.attribute);

  return {
    assertionId: assertion.id,
    description: assertion.description,
    passed,
    expected: `${assertion.attribute}="${assertion.expected}"`,
    actual:
      firstActual !== null
        ? `${assertion.attribute}="${firstActual}"`
        : `Attribut „${assertion.attribute}“ fehlt`,
    ...(!passed && assertion.failureHint ? { hint: assertion.failureHint } : {}),
  };
}

function evaluateCssComputedStyle(
  doc: Document,
  assertion: CssComputedStyleAssertion,
  parsedRules: ParsedCssRule[],
): TestResult {
  let elements: Element[];
  try {
    elements = Array.from(doc.querySelectorAll(assertion.selector));
  } catch {
    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed: false,
      message: `Ungültiger Selektor: ${assertion.selector}`,
      hint: assertion.failureHint,
    };
  }

  if (elements.length === 0) {
    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed: false,
      expected: `${assertion.property}: ${assertion.expected}`,
      actual: `Kein Element für „${assertion.selector}“ gefunden`,
      ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
    };
  }

  const prop = assertion.property.trim().toLowerCase();
  const normalizedExpected = normalizeCssValue(prop, assertion.expected);

  let sampleActual = '';

  for (const el of elements) {
    const candidates: string[] = [];

    // 1. Echter Browser-Computed-Style (wenn verfügbar)
    const computedRaw = doc.defaultView?.getComputedStyle(el)?.getPropertyValue(prop)?.trim();
    if (computedRaw) {
      candidates.push(computedRaw);
    }

    // 2. Direkter Inline-Style
    const inlineRaw = (el as HTMLElement).style?.getPropertyValue?.(prop)?.trim();
    if (inlineRaw) {
      candidates.push(inlineRaw);
    }

    // 3. Eigener Kaskaden-Resolver (löst CSS-Variablen, Kurzformen & jsdom-Lücken zuverlässig auf)
    const cascadedRaw = resolveCascadedProperty(el, prop, parsedRules);
    if (cascadedRaw) {
      candidates.push(cascadedRaw);
    }

    if (!sampleActual && candidates.length > 0) {
      sampleActual = candidates[0];
    }

    const matched = candidates.some(
      (candidate) => normalizeCssValue(prop, candidate) === normalizedExpected,
    );

    if (matched) {
      return {
        assertionId: assertion.id,
        description: assertion.description,
        passed: true,
        expected: assertion.expected,
        actual: candidates[0],
      };
    }
  }

  return {
    assertionId: assertion.id,
    description: assertion.description,
    passed: false,
    expected: assertion.expected,
    actual: sampleActual || '(nicht gesetzt)',
    ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
  };
}

function evaluateCodeMatches(files: CodeFiles, assertion: CodeMatchesAssertion): TestResult {
  const source =
    assertion.file !== undefined
      ? (files[assertion.file] ?? '')
      : Object.values(files).join('\n');

  let regex: RegExp;
  try {
    regex = new RegExp(assertion.pattern, assertion.flags ?? '');
  } catch {
    return {
      assertionId: assertion.id,
      description: assertion.description,
      passed: false,
      message: `Ungültiger regulärer Ausdruck: ${assertion.pattern}`,
      hint: assertion.failureHint,
    };
  }

  const matched = regex.test(source);
  const passed = assertion.negate ? !matched : matched;

  return {
    assertionId: assertion.id,
    description: assertion.description,
    passed,
    expected: assertion.negate
      ? `Muster darf nicht vorkommen (${assertion.pattern})`
      : `Muster vorhanden (${assertion.pattern})`,
    actual: matched ? 'Im Code gefunden' : 'Nicht im Code gefunden',
    ...(!passed && assertion.failureHint ? { hint: assertion.failureHint } : {}),
  };
}

/**
 * Sammelt alle benutzerdefinierten CSS-Quellen aus `files['styles.css']` und
 * den `<style>`-Tags des Dokuments (ohne den internen CodePfad-Basis-Reset).
 */
function collectAllCssText(doc: Document, files: CodeFiles): string {
  const chunks: string[] = [];

  const styleElements = Array.from(doc.querySelectorAll('style'));
  for (const styleEl of styleElements) {
    if (styleEl.hasAttribute('data-codepfad-reset')) {
      continue;
    }
    const text = styleEl.textContent ?? '';
    if (text.trim()) {
      chunks.push(text);
    }
  }

  const stylesCss = files['styles.css'] ?? '';
  if (stylesCss.trim() && !chunks.some((c) => c.trim() === stylesCss.trim())) {
    chunks.push(stylesCss);
  }

  return chunks.join('\n\n');
}

/**
 * Wertet alle HTML/CSS-Assertions deterministisch gegen ein `Document` + `CodeFiles` aus.
 * Funktioniert sowohl in Vitest (`jsdom`) als auch im Browser.
 */
export function evaluateHtmlCssAssertionsInDocument(
  doc: Document,
  files: CodeFiles,
  assertions: TestAssertion[],
): TestResult[] {
  // Sicherstellen, dass `files['styles.css']` im `<head>` vorhanden ist (wichtig für jsdom)
  const stylesCss = files['styles.css'] ?? '';
  if (
    stylesCss.trim().length > 0 &&
    doc.head &&
    !doc.head.querySelector('style[data-codepfad-user]')
  ) {
    const styleEl = doc.createElement('style');
    styleEl.setAttribute('data-codepfad-user', '');
    styleEl.textContent = stylesCss;
    doc.head.appendChild(styleEl);
  }

  const parsedRules = parseCssRules(collectAllCssText(doc, files));

  return assertions.map((assertion) => {
    switch (assertion.kind) {
      case 'dom-exists':
        return evaluateDomExists(doc, assertion);
      case 'dom-text-contains':
        return evaluateDomTextContains(doc, assertion);
      case 'dom-attribute':
        return evaluateDomAttribute(doc, assertion);
      case 'css-computed-style':
        return evaluateCssComputedStyle(doc, assertion, parsedRules);
      case 'code-matches':
        return evaluateCodeMatches(files, assertion);
      default:
        return {
          assertionId: assertion.id,
          description: assertion.description,
          passed: false,
          message: `Prüftyp „${assertion.kind}“ wird vom HTML/CSS-Test-Runner nicht unterstützt.`,
          ...(assertion.failureHint ? { hint: assertion.failureHint } : {}),
        };
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Sandbox-Iframe-Test-Runner für den echten Browser                           */
/* -------------------------------------------------------------------------- */

function serializeJsonForScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * Erzeugt das Inline-Prüfskript, das im isolierten `<iframe sandbox="allow-scripts">`
 * ausgeführt wird und die strukturierten `TestResult[]` per `postMessage` zurückmeldet.
 */
function buildIframeAssertionScript(
  runId: string,
  files: CodeFiles,
  assertions: TestAssertion[],
): string {
  const safeSource = serializeJsonForScript(SANDBOX_MESSAGE_SOURCE);
  const safeRunId = serializeJsonForScript(runId);
  const safeFiles = serializeJsonForScript(files);
  const safeAssertions = serializeJsonForScript(assertions);
  const safeNamedColors = serializeJsonForScript(NAMED_CSS_COLORS);

  return `
(function () {
  var SOURCE = ${safeSource};
  var RUN_ID = ${safeRunId};
  var FILES = ${safeFiles};
  var ASSERTIONS = ${safeAssertions};
  var NAMED = ${safeNamedColors};

  var COLOR_PROPS = {
    'color': 1, 'background-color': 1, 'border-color': 1,
    'border-top-color': 1, 'border-right-color': 1, 'border-bottom-color': 1,
    'border-left-color': 1, 'outline-color': 1, 'text-decoration-color': 1,
    'caret-color': 1, 'accent-color': 1, 'fill': 1, 'stroke': 1
  };

  function collapseWs(s) {
    return String(s || '').replace(/\\s+/g, ' ').trim();
  }

  function clampByte(n) {
    return Math.max(0, Math.min(255, Math.round(n)));
  }

  function fmtRgba(r, g, b, a) {
    var alpha = Math.round(Math.max(0, Math.min(1, a)) * 1000) / 1000;
    if (alpha === 1) return 'rgb(' + clampByte(r) + ', ' + clampByte(g) + ', ' + clampByte(b) + ')';
    return 'rgba(' + clampByte(r) + ', ' + clampByte(g) + ', ' + clampByte(b) + ', ' + alpha + ')';
  }

  function normColor(val) {
    var c = String(val || '').trim().replace(/\\s*!important\\s*$/i, '').replace(/\\s+/g, ' ').toLowerCase();
    if (!c) return '';
    if (NAMED[c]) return fmtRgba(NAMED[c][0], NAMED[c][1], NAMED[c][2], NAMED[c][3]);
    var hm = c.match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
    if (hm) {
      var h = hm[1];
      if (h.length <= 4) {
        return fmtRgba(
          parseInt(h[0] + h[0], 16),
          parseInt(h[1] + h[1], 16),
          parseInt(h[2] + h[2], 16),
          h.length === 4 ? parseInt(h[3] + h[3], 16) / 255 : 1
        );
      }
      return fmtRgba(
        parseInt(h.slice(0, 2), 16),
        parseInt(h.slice(2, 4), 16),
        parseInt(h.slice(4, 6), 16),
        h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1
      );
    }
    var rm = c.match(/^rgba?\\(\\s*([^)]+)\\s*\\)$/);
    if (rm) {
      var inner = rm[1].trim();
      var alphaStr;
      var chStr = inner;
      if (inner.indexOf('/') !== -1) {
        var sp = inner.split('/');
        chStr = sp[0].trim();
        alphaStr = sp[1].trim();
      }
      var pts = chStr.indexOf(',') !== -1 ? chStr.split(',') : chStr.split(/\\s+/);
      var cleanPts = [];
      for (var k = 0; k < pts.length; k++) {
        var t = pts[k].trim();
        if (t) cleanPts.push(t);
      }
      if (cleanPts.length === 4 && alphaStr === undefined) alphaStr = cleanPts[3];
      if (cleanPts.length >= 3) {
        var r = cleanPts[0].slice(-1) === '%' ? (parseFloat(cleanPts[0]) / 100) * 255 : parseFloat(cleanPts[0]);
        var g = cleanPts[1].slice(-1) === '%' ? (parseFloat(cleanPts[1]) / 100) * 255 : parseFloat(cleanPts[1]);
        var b = cleanPts[2].slice(-1) === '%' ? (parseFloat(cleanPts[2]) / 100) * 255 : parseFloat(cleanPts[2]);
        var a = alphaStr !== undefined
          ? (alphaStr.slice(-1) === '%' ? parseFloat(alphaStr) / 100 : parseFloat(alphaStr))
          : 1;
        if (isFinite(r) && isFinite(g) && isFinite(b) && isFinite(a)) return fmtRgba(r, g, b, a);
      }
    }
    return c;
  }

  function normVal(prop, val) {
    var p = String(prop || '').trim().toLowerCase();
    var c = String(val || '').trim().replace(/\\s*!important\\s*$/i, '').replace(/\\s+/g, ' ');
    if (!c) return '';
    if (COLOR_PROPS[p]) return normColor(c);
    if (p === 'font-weight') {
      var lw = c.toLowerCase();
      if (lw === 'bold') return '700';
      if (lw === 'normal') return '400';
      return lw;
    }
    c = c.toLowerCase();
    c = c.replace(/(^|[\\s,(])0(?:\\.0+)?(?:px|em|rem|%|vh|vw|vmin|vmax|pt|pc|in|cm|mm|ch|ex)\\b/g, '$10');
    c = c.replace(/(\\d+)\\.0+(?=[a-z%]|\\s|,|\\)|$)/g, '$1');
    c = c.replace(/(\\d+\\.\\d*?[1-9])0+(?=[a-z%]|\\s|,|\\)|$)/g, '$1');
    c = c.replace(/\\s*,\\s*/g, ', ');
    return c.trim();
  }

  function runAll() {
    var results = [];
    for (var i = 0; i < ASSERTIONS.length; i++) {
      var a = ASSERTIONS[i];
      try {
        if (a.kind === 'dom-exists') {
          var minCount = typeof a.minCount === 'number' ? a.minCount : 1;
          var found = document.querySelectorAll(a.selector);
          var ok = found.length >= minCount;
          results.push({
            assertionId: a.id,
            description: a.description,
            passed: ok,
            expected: minCount === 1 ? 'Mindestens 1× ' + a.selector : 'Mindestens ' + minCount + '× ' + a.selector,
            actual: found.length + ' gefunden',
            hint: !ok ? a.failureHint : undefined
          });
        } else if (a.kind === 'dom-text-contains') {
          var els = document.querySelectorAll(a.selector);
          if (els.length === 0) {
            results.push({
              assertionId: a.id,
              description: a.description,
              passed: false,
              expected: a.expected,
              actual: 'Kein Element für „' + a.selector + '“ gefunden',
              hint: a.failureHint
            });
          } else {
            var exp = collapseWs(a.expected);
            var expCmp = a.caseInsensitive ? exp.toLowerCase() : exp;
            var hit = false;
            var firstText = '';
            for (var j = 0; j < els.length; j++) {
              var txt = collapseWs(els[j].textContent);
              if (j === 0) firstText = txt;
              var cmp = a.caseInsensitive ? txt.toLowerCase() : txt;
              if (cmp.indexOf(expCmp) !== -1) { hit = true; break; }
            }
            results.push({
              assertionId: a.id,
              description: a.description,
              passed: hit,
              expected: a.expected,
              actual: firstText || '(leer)',
              hint: !hit ? a.failureHint : undefined
            });
          }
        } else if (a.kind === 'dom-attribute') {
          var aEls = document.querySelectorAll(a.selector);
          if (aEls.length === 0) {
            results.push({
              assertionId: a.id,
              description: a.description,
              passed: false,
              expected: a.attribute + '="' + a.expected + '"',
              actual: 'Kein Element für „' + a.selector + '“ gefunden',
              hint: a.failureHint
            });
          } else {
            var attrHit = false;
            var expAttr = String(a.expected || '').trim();
            var isClass = String(a.attribute || '').toLowerCase() === 'class';
            for (var m = 0; m < aEls.length; m++) {
              var rawAttr = aEls[m].getAttribute(a.attribute);
              if (rawAttr !== null) {
                var trimmedAttr = rawAttr.trim();
                if (trimmedAttr === expAttr) { attrHit = true; break; }
                if (isClass && expAttr.length > 0) {
                  var have = trimmedAttr.split(/\\s+/);
                  var want = expAttr.split(/\\s+/);
                  var allIn = true;
                  for (var cIdx = 0; cIdx < want.length; cIdx++) {
                    if (have.indexOf(want[cIdx]) === -1) { allIn = false; break; }
                  }
                  if (allIn) { attrHit = true; break; }
                }
              }
            }
            var firstRaw = aEls[0].getAttribute(a.attribute);
            results.push({
              assertionId: a.id,
              description: a.description,
              passed: attrHit,
              expected: a.attribute + '="' + a.expected + '"',
              actual: firstRaw !== null ? a.attribute + '="' + firstRaw + '"' : 'Attribut „' + a.attribute + '“ fehlt',
              hint: !attrHit ? a.failureHint : undefined
            });
          }
        } else if (a.kind === 'css-computed-style') {
          var sEls = document.querySelectorAll(a.selector);
          if (sEls.length === 0) {
            results.push({
              assertionId: a.id,
              description: a.description,
              passed: false,
              expected: a.expected,
              actual: 'Kein Element für „' + a.selector + '“ gefunden',
              hint: a.failureHint
            });
          } else {
            var prop = String(a.property || '').trim().toLowerCase();
            var expNorm = normVal(prop, a.expected);
            var styleOk = false;
            var firstVal = '';
            for (var sIdx = 0; sIdx < sEls.length; sIdx++) {
              var comp = window.getComputedStyle(sEls[sIdx]).getPropertyValue(prop).trim();
              if (sIdx === 0) firstVal = comp;
              if (normVal(prop, comp) === expNorm) { styleOk = true; firstVal = comp; break; }
            }
            results.push({
              assertionId: a.id,
              description: a.description,
              passed: styleOk,
              expected: a.expected,
              actual: firstVal || '(nicht gesetzt)',
              hint: !styleOk ? a.failureHint : undefined
            });
          }
        } else if (a.kind === 'code-matches') {
          var src = a.file !== undefined ? (FILES[a.file] || '') : Object.keys(FILES).map(function (k) { return FILES[k] || ''; }).join('\\n');
          var re = new RegExp(a.pattern, a.flags || '');
          var matched = re.test(src);
          var cmOk = a.negate ? !matched : matched;
          results.push({
            assertionId: a.id,
            description: a.description,
            passed: cmOk,
            expected: a.negate ? 'Muster darf nicht vorkommen (' + a.pattern + ')' : 'Muster vorhanden (' + a.pattern + ')',
            actual: matched ? 'Im Code gefunden' : 'Nicht im Code gefunden',
            hint: !cmOk ? a.failureHint : undefined
          });
        } else {
          results.push({
            assertionId: a.id,
            description: a.description,
            passed: false,
            message: 'Prüftyp „' + a.kind + '“ wird vom HTML/CSS-Test-Runner nicht unterstützt.',
            hint: a.failureHint
          });
        }
      } catch (err) {
        results.push({
          assertionId: a.id,
          description: a.description,
          passed: false,
          message: err && err.message ? String(err.message) : 'Fehler bei der Auswertung',
          hint: a.failureHint
        });
      }
    }

    window.parent.postMessage({
      source: SOURCE,
      runId: RUN_ID,
      type: 'test-results',
      results: results,
      timestamp: Date.now()
    }, '*');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAll, { once: true });
  } else {
    runAll();
  }
})();
`;
}

function isJsdomEnvironment(): boolean {
  return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
}

function createParsedHtmlDocument(files: CodeFiles, runId: string): Document {
  const html = files['index.html'] ?? '';
  const css = files['styles.css'] ?? '';
  const srcDoc = buildHtmlCssSrcDoc({ html, css, runId });

  if (typeof DOMParser !== 'undefined') {
    return new DOMParser().parseFromString(srcDoc, 'text/html');
  }

  const fallbackDoc = document.implementation.createHTMLDocument('CodePfad Test');
  fallbackDoc.documentElement.innerHTML = srcDoc;
  return fallbackDoc;
}

function isValidTestResultArray(value: unknown): value is TestResult[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as TestResult).assertionId === 'string' &&
        typeof (item as TestResult).description === 'string' &&
        typeof (item as TestResult).passed === 'boolean',
    )
  );
}

export interface RunHtmlCssTestsOptions {
  /** Maximale Wartezeit auf das Sandbox-Iframe in Millisekunden (Standard: 3000 ms). */
  timeoutMs?: number;
  /** Erzwingt die direkte DOM-Auswertung ohne Iframe (z. B. für schnelle Unit-Tests). */
  forceDirectDom?: boolean;
}

/**
 * Führt automatisierte HTML/CSS-Tests gegen `files` aus und liefert ein einheitliches `RunResult`.
 *
 * - Im Browser: isoliertes, kurzlebiges `<iframe sandbox="allow-scripts">` (NIEMALS `allow-same-origin`!)
 *   mit `postMessage`-Rückmeldung, `runId`-Abgleich und sicherem 3-Sekunden-Timeout-Fallback.
 * - In Vitest/jsdom: direkte Auswertung via `evaluateHtmlCssAssertionsInDocument`, damit alle
 *   Lektions- und Projekt-Musterlösungen automatisiert im CI/Testlauf geprüft werden können.
 */
export async function runHtmlCssTests(
  files: CodeFiles,
  assertions: TestAssertion[],
  options?: RunHtmlCssTestsOptions,
): Promise<RunResult> {
  const startedAt = Date.now();
  const runId = createRunId();
  const html = files['index.html'] ?? '';
  const css = files['styles.css'] ?? '';

  const diagnostics = [
    ...(html.trim().length > 0
      ? analyzeHtmlCssDiagnostics({ code: html, language: 'html', file: 'index.html' })
      : []),
    ...(css.trim().length > 0
      ? analyzeHtmlCssDiagnostics({ code: css, language: 'css', file: 'styles.css' })
      : []),
  ];

  const runDirectDomEvaluation = (): RunResult => {
    const doc = createParsedHtmlDocument(files, runId);
    const testResults = evaluateHtmlCssAssertionsInDocument(doc, files, assertions);
    const allTestsPassed = testResults.every((r) => r.passed);
    return {
      status: allTestsPassed ? 'success' : 'error',
      language: 'web',
      durationMs: Math.max(0, Date.now() - startedAt),
      console: [],
      diagnostics,
      testResults,
      allTestsPassed,
    };
  };

  if (typeof document === 'undefined' || !document.body) {
    return {
      status: 'error',
      language: 'web',
      durationMs: Math.max(0, Date.now() - startedAt),
      console: [],
      diagnostics,
      testResults: assertions.map((a) => ({
        assertionId: a.id,
        description: a.description,
        passed: false,
        message: 'DOM-Umgebung ist aktuell nicht verfügbar.',
        ...(a.failureHint ? { hint: a.failureHint } : {}),
      })),
      allTestsPassed: false,
    };
  }

  if (isJsdomEnvironment() || options?.forceDirectDom) {
    return runDirectDomEvaluation();
  }

  // Echter Browser: kurzlebiges, streng isoliertes `<iframe sandbox="allow-scripts">`
  const timeoutMs = options?.timeoutMs ?? 3000;
  const consoleEntries: ConsoleEntry[] = [];

  return new Promise<RunResult>((resolve) => {
    const iframe = document.createElement('iframe');
    // KRITISCHE SICHERHEITSREGEL: Niemals `allow-same-origin` hinzufügen!
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.tabIndex = -1;
    iframe.style.position = 'fixed';
    iframe.style.left = '-99999px';
    iframe.style.top = '-99999px';
    iframe.style.width = '1280px';
    iframe.style.height = '720px';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    iframe.style.pointerEvents = 'none';

    let settled = false;
    let timerId: number | null = null;

    const cleanup = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      window.removeEventListener('message', handleMessage);
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    };

    const finish = (result: RunResult) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const handleMessage = (event: MessageEvent) => {
      if (!iframe.contentWindow || event.source !== iframe.contentWindow) {
        return;
      }

      const raw = event.data as Record<string, unknown> | null;
      if (
        raw &&
        typeof raw === 'object' &&
        raw.source === SANDBOX_MESSAGE_SOURCE &&
        raw.runId === runId &&
        raw.type === 'test-results' &&
        isValidTestResultArray(raw.results)
      ) {
        // Für CSS-Regeln wie `repeat(3, 1fr)`, die der Browser zu Pixeln umrechnet,
        // prüfen wir fehlgeschlagene `css-computed-style`-Checks einmalig gegen den Kaskaden-Resolver nach.
        const needsFallback = raw.results.some((r, idx) => {
          const assertion = assertions[idx];
          return !r.passed && assertion?.kind === 'css-computed-style';
        });

        let finalResults = raw.results;
        if (needsFallback) {
          const parsedDoc = createParsedHtmlDocument(files, runId);
          const directResults = evaluateHtmlCssAssertionsInDocument(parsedDoc, files, assertions);
          finalResults = raw.results.map((iframeResult, idx) => {
            const assertion = assertions[idx];
            if (
              !iframeResult.passed &&
              assertion?.kind === 'css-computed-style' &&
              directResults[idx]?.passed
            ) {
              return directResults[idx];
            }
            return iframeResult;
          });
        }

        const allTestsPassed = finalResults.every((r) => r.passed);
        finish({
          status: allTestsPassed ? 'success' : 'error',
          language: 'web',
          durationMs: Math.max(0, Date.now() - startedAt),
          console: consoleEntries,
          diagnostics,
          testResults: finalResults,
          allTestsPassed,
        });
        return;
      }

      const sandboxMsg = parseSandboxMessageEvent(event, runId, iframe.contentWindow);
      if (sandboxMsg) {
        const entry = sandboxMessageToConsoleEntry(sandboxMsg);
        if (entry) {
          consoleEntries.push(entry);
        }
      }
    };

    window.addEventListener('message', handleMessage);

    timerId = window.setTimeout(() => {
      // Sicherer Fallback, falls das Iframe nach 3 Sekunden nicht geantwortet hat
      const fallbackResult = runDirectDomEvaluation();
      finish({
        ...fallbackResult,
        console: consoleEntries,
        durationMs: Math.max(0, Date.now() - startedAt),
      });
    }, timeoutMs);

    const extraScript = buildIframeAssertionScript(runId, files, assertions);
    iframe.srcdoc = buildHtmlCssSrcDoc({ html, css, runId, extraScript });
    document.body.appendChild(iframe);
  });
}
