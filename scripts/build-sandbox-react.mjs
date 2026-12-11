import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const outFile = path.join(projectRoot, 'src', 'sandbox', 'generated-react-runtime.ts');

const entryCode = `
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';

const reactExports = {
  ...React,
  default: React.default ?? React,
};

const domClientExports = {
  ...ReactDOMClient,
  flushSync: ReactDOM.flushSync,
  createPortal: ReactDOM.createPortal,
};

globalThis.__SandboxReact = reactExports;
globalThis.__SandboxReactDOM = ReactDOM;
globalThis.__SandboxReactDOMClient = domClientExports;
`;

async function main() {
  const result = await build({
    stdin: {
      contents: entryCode,
      resolveDir: projectRoot,
      sourcefile: 'sandbox-react-entry.js',
      loader: 'js',
    },
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['es2022'],
    minify: true,
    write: false,
    define: {
      'process.env.NODE_ENV': '"production"',
    },
  });

  if (result.outputFiles.length === 0) {
    throw new Error('esbuild hat keine Ausgabedatei für die React-Sandbox erzeugt.');
  }

  // Escape </script so inline <script> inside srcdoc cannot be closed prematurely
  const rawBundle = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

  const tsContent = `// Automatisch erzeugt durch scripts/build-sandbox-react.mjs – nicht manuell bearbeiten.
/* eslint-disable */
export const REACT_SANDBOX_RUNTIME: string = ${JSON.stringify(rawBundle)};
`;

  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, tsContent, 'utf8');

  const sizeKb = (Buffer.byteLength(rawBundle, 'utf8') / 1024).toFixed(1);
  console.log(`[build-sandbox-react] Erzeugt: ${path.relative(projectRoot, outFile)} (${sizeKb} KB)`);
}

main().catch((err) => {
  console.error('[build-sandbox-react] Fehler:', err);
  process.exit(1);
});
