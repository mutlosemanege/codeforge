import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Highlight, themes } from 'prism-react-renderer';
import type { LanguageId } from '../types/domain';

export interface IdeCodeBlockProps {
  code: string;
  language: LanguageId;
  filename?: string;
  specLabel?: string;
  showLineNumbers?: boolean;
  compact?: boolean;
}

const PRISM_LANGUAGE_MAP: Record<LanguageId, string> = {
  javascript: 'javascript',
  html: 'markup',
  css: 'css',
  react: 'tsx',
  typescript: 'typescript',
};

const DEFAULT_FILENAMES: Record<LanguageId, string> = {
  javascript: 'beispiel.js',
  html: 'index.html',
  css: 'styles.css',
  react: 'Component.tsx',
  typescript: 'types.ts',
};

export function IdeCodeBlock({
  code,
  language,
  filename,
  specLabel,
  showLineNumbers = true,
  compact = false,
}: IdeCodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const resolvedFilename = filename ?? DEFAULT_FILENAMES[language];
  const prismLanguage = PRISM_LANGUAGE_MAP[language];
  const normalizedCode = code.replace(/\r\n/g, '\n').replace(/\n$/, '');

  const handleCopy = async () => {
    if (!navigator.clipboard?.writeText) {
      return;
    }
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 2000);
    } catch {
      // Zwischenablage ist in eingeschränkten Kontexten eventuell gesperrt
    }
  };

  return (
    <div className={`ide-code-box${compact ? ' is-compact' : ''}`}>
      <div className="ide-code-header">
        <div className="ide-code-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <span className="ide-code-title">{resolvedFilename}</span>
        {specLabel && <span className="ide-code-spec">{specLabel}</span>}
        <button
          type="button"
          className="ide-copy-btn"
          aria-label={copied ? 'Code kopiert' : `Code aus ${resolvedFilename} kopieren`}
          onClick={() => void handleCopy()}
        >
          {copied ? (
            <>
              <Check size={14} aria-hidden="true" />
              <span>Kopiert</span>
            </>
          ) : (
            <>
              <Copy size={14} aria-hidden="true" />
              <span>Kopieren</span>
            </>
          )}
        </button>
      </div>

      <Highlight theme={themes.vsDark} code={normalizedCode} language={prismLanguage}>
        {({ className, style, tokens, getLineProps, getTokenProps }) => (
          <pre
            className={`ide-code-pre ${className}`}
            style={{ ...style, backgroundColor: 'transparent', overflowX: 'auto' }}
          >
            <code className="ide-code-body">
              {tokens.map((line, lineIndex) => {
                const lineProps = getLineProps({ line });
                const mergedLineClass = lineProps.className
                  ? `ide-line ${lineProps.className}`
                  : 'ide-line';

                return (
                  <div key={lineIndex} {...lineProps} className={mergedLineClass}>
                    {showLineNumbers && (
                      <span
                        className="ide-line-no"
                        style={{ userSelect: 'none' }}
                        aria-hidden="true"
                      >
                        {lineIndex + 1}
                      </span>
                    )}
                    <span className="ide-line-content">
                      {line.map((token, tokenIndex) => (
                        <span key={tokenIndex} {...getTokenProps({ token })} />
                      ))}
                    </span>
                  </div>
                );
              })}
            </code>
          </pre>
        )}
      </Highlight>
    </div>
  );
}
