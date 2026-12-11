import { Fragment, type ReactNode } from 'react';

export interface MarkdownViewProps {
  /** Markdown-Text in einfachem Deutsch (unterstützt Überschriften, Listen, Code & Hervorhebungen). */
  markdown: string;
  /** Optionale zusätzliche CSS-Klassen für den äußeren Container. */
  className?: string;
}

type BlockNode =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] };

const INLINE_TOKEN_SOURCE = '(`[^`]+`|\\*\\*[^*\\n]+\\*\\*|\\*[^*\\n]+\\*)';

/**
 * Zerlegt eine Textzeile sicher in React-Knoten (`code`, `strong`, `em` und reinen Text).
 * Durch ausschließliche Verwendung von React-Elementen ohne `dangerouslySetInnerHTML`
 * bleibt jedes HTML-Tag im Beispieltext automatisch XSS-sicher.
 */
function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let tokenIndex = 0;

  // Pro Aufruf eine eigene RegExp-Instanz verwenden, damit rekursive Aufrufe
  // bei `**...**` oder `*...*` niemals den `lastIndex` der äußeren Schleife überschreiben.
  const pattern = new RegExp(INLINE_TOKEN_SOURCE, 'g');
  let match: RegExpExecArray | null = pattern.exec(text);

  while (match !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-t-${tokenIndex}`;
    tokenIndex += 1;

    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      nodes.push(
        <code
          key={key}
          className="rounded-[6px] border px-1 py-0 font-mono text-[0.9em]"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      nodes.push(
        <strong
          key={key}
          className="font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          {renderInlineMarkdown(token.slice(2, -2), `${key}-b`)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*') && token.length >= 2) {
      nodes.push(
        <em key={key} className="italic">
          {renderInlineMarkdown(token.slice(1, -1), `${key}-i`)}
        </em>,
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
    match = pattern.exec(text);
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function isHeadingLine(line: string): boolean {
  return /^#{1,3}\s+/.test(line.trimStart());
}

function isFenceLine(line: string): boolean {
  return line.trimStart().startsWith('```');
}

function isBlockquoteLine(line: string): boolean {
  return /^>\s?/.test(line.trimStart());
}

function isUnorderedListLine(line: string): boolean {
  return /^\s*[-*]\s+/.test(line);
}

function isOrderedListLine(line: string): boolean {
  return /^\s*\d+\.\s+/.test(line);
}

function parseMarkdownBlocks(markdown: string): BlockNode[] {
  const normalized = markdown.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');
  const blocks: BlockNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (trimmed.length === 0) {
      i += 1;
      continue;
    }

    // 1. Fenced Code-Block (```lang ... ```)
    if (isFenceLine(rawLine)) {
      const language = rawLine.trimStart().slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !isFenceLine(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && isFenceLine(lines[i])) {
        i += 1;
      }
      blocks.push({
        type: 'code',
        language,
        code: codeLines.join('\n'),
      });
      continue;
    }

    // 2. Überschriften (#, ##, ###)
    const headingMatch = rawLine.trimStart().match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      const level = Math.min(3, headingMatch[1].length) as 1 | 2 | 3;
      blocks.push({
        type: 'heading',
        level,
        text: headingMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    // 3. Blockquote (> ...)
    if (isBlockquoteLine(rawLine)) {
      const quoteLines: string[] = [];
      while (i < lines.length && isBlockquoteLine(lines[i])) {
        quoteLines.push(lines[i].trimStart().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    // 4. Aufzählungsliste (- oder *)
    if (isUnorderedListLine(rawLine)) {
      const items: string[] = [];
      while (i < lines.length && isUnorderedListLine(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // 5. Nummerierte Liste (1. ...)
    if (isOrderedListLine(rawLine)) {
      const items: string[] = [];
      while (i < lines.length && isOrderedListLine(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // 6. Normaler Absatz (endet bei Leerzeile oder Beginn eines neuen Blocks)
    const paragraphLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim().length > 0 &&
      !isFenceLine(lines[i]) &&
      !isHeadingLine(lines[i]) &&
      !isBlockquoteLine(lines[i]) &&
      !isUnorderedListLine(lines[i]) &&
      !isOrderedListLine(lines[i])
    ) {
      paragraphLines.push(lines[i].trim());
      i += 1;
    }

    if (paragraphLines.length > 0) {
      blocks.push({
        type: 'paragraph',
        text: paragraphLines.join(' '),
      });
    }
  }

  return blocks;
}

/**
 * Ruhiger, sicherer Markdown-Renderer ohne externe Abhängigkeiten.
 * Nutzt ausschließlich React-Elemente (XSS-sicher) und folgt dem CodePfad-Designsystem.
 */
export function MarkdownView({ markdown, className = '' }: MarkdownViewProps) {
  const blocks = parseMarkdownBlocks(markdown);

  if (blocks.length === 0) {
    return null;
  }

  return (
    <div
      className={`flex flex-col gap-3 text-[15px] leading-relaxed ${className}`}
      style={{ color: 'var(--text-secondary)' }}
    >
      {blocks.map((block, index) => {
        const key = `md-block-${index}`;

        switch (block.type) {
          case 'heading': {
            if (block.level === 1 || block.level === 2) {
              return (
                <h2
                  key={key}
                  className="m-0 text-base font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {renderInlineMarkdown(block.text, key)}
                </h2>
              );
            }
            return (
              <h3
                key={key}
                className="m-0 text-sm font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {renderInlineMarkdown(block.text, key)}
              </h3>
            );
          }

          case 'paragraph':
            return (
              <p key={key} className="m-0">
                {renderInlineMarkdown(block.text, key)}
              </p>
            );

          case 'ul':
            return (
              <ul
                key={key}
                className="m-0 flex list-disc flex-col gap-2 pl-6"
                style={{ color: 'var(--text-secondary)' }}
              >
                {block.items.map((item, itemIdx) => (
                  <li key={`${key}-li-${itemIdx}`}>
                    {renderInlineMarkdown(item, `${key}-li-${itemIdx}`)}
                  </li>
                ))}
              </ul>
            );

          case 'ol':
            return (
              <ol
                key={key}
                className="m-0 flex list-decimal flex-col gap-2 pl-6"
                style={{ color: 'var(--text-secondary)' }}
              >
                {block.items.map((item, itemIdx) => (
                  <li key={`${key}-ol-${itemIdx}`}>
                    {renderInlineMarkdown(item, `${key}-ol-${itemIdx}`)}
                  </li>
                ))}
              </ol>
            );

          case 'blockquote':
            return (
              <blockquote
                key={key}
                className="m-0 rounded-[8px] border border-l-2 px-4 py-3 text-sm"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  borderLeftColor: 'var(--accent-primary)',
                  color: 'var(--text-secondary)',
                }}
              >
                {block.lines.map((line, lineIdx) => (
                  <Fragment key={`${key}-q-${lineIdx}`}>
                    {lineIdx > 0 && <br />}
                    {renderInlineMarkdown(line, `${key}-q-${lineIdx}`)}
                  </Fragment>
                ))}
              </blockquote>
            );

          case 'code':
            return (
              <div
                key={key}
                className="overflow-hidden rounded-[10px] border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {block.language && (
                  <div
                    className="border-b px-3 py-1 font-mono text-xs"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {block.language}
                  </div>
                )}
                <pre
                  className="m-0 overflow-x-auto p-3 font-mono text-xs leading-relaxed"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <code>{block.code}</code>
                </pre>
              </div>
            );
        }
      })}
    </div>
  );
}

export default MarkdownView;
