import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import type { Connect, Plugin } from 'vite';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Sicherheits-Header für Cross-Origin Isolation (COOP/COEP).
 *
 * Warum brauchen wir das?
 * Browser schalten `SharedArrayBuffer` nur frei, wenn die Seite isoliert läuft.
 * Pyodide (unser lokaler Python-Runner im Web Worker) nutzt SharedArrayBuffer,
 * damit `input()` im Python-Code sauber auf Benutzereingaben warten kann.
 */
const crossOriginIsolationHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
const pyodideSourceDir = path.resolve(projectRoot, 'node_modules/pyodide');
const sqlWasmSourceFile = path.resolve(projectRoot, 'node_modules/sql.js/dist/sql-wasm.wasm');

/**
 * Kern-Dateien von Pyodide, die beim Produktions-Build nach `dist/pyodide/`
 * kopiert werden (komplett lokal, ohne CDN).
 */
const PYODIDE_RUNTIME_FILES = [
  'pyodide.mjs',
  'pyodide.js',
  'pyodide.asm.mjs',
  'pyodide.asm.js',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
  'package.json',
];

function getRuntimeMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.wasm':
      return 'application/wasm';
    case '.js':
    case '.mjs':
      return 'application/javascript; charset=utf-8';
    case '.json':
    case '.map':
      return 'application/json; charset=utf-8';
    case '.zip':
      return 'application/zip';
    default:
      return 'application/octet-stream';
  }
}

/**
 * Middleware für Dev- und Preview-Server:
 * Liefert Pyodide (`/pyodide/*`) und SQLite-WASM (`/sqljs/sql-wasm.wasm`)
 * direkt aus `node_modules/` aus – inklusive `Cross-Origin-Resource-Policy: same-origin`,
 * damit COEP (`require-corp`) die lokalen Ressourcen nicht blockiert.
 */
function createLocalRuntimeMiddleware(): Connect.NextHandleFunction {
  return (req, res, next) => {
    const rawUrl = req.url ?? '';
    const rawPath = rawUrl.split('?')[0] ?? '';

    let pathname: string;
    try {
      pathname = decodeURIComponent(rawPath);
    } catch {
      next();
      return;
    }

    let targetFile: string | null = null;

    if (pathname === '/sqljs/sql-wasm.wasm') {
      targetFile = sqlWasmSourceFile;
    } else if (pathname.startsWith('/pyodide/')) {
      const relativeFile = pathname.slice('/pyodide/'.length);
      // Schutz vor Path-Traversal (z. B. `/pyodide/../package.json`)
      if (
        !relativeFile ||
        relativeFile.includes('..') ||
        relativeFile.includes('\\') ||
        path.isAbsolute(relativeFile)
      ) {
        res.statusCode = 400;
        res.end('Ungültiger Pfad');
        return;
      }

      const candidate = path.resolve(pyodideSourceDir, relativeFile);
      if (candidate.startsWith(pyodideSourceDir + path.sep)) {
        targetFile = candidate;
      }
    }

    if (!targetFile || !fs.existsSync(targetFile) || !fs.statSync(targetFile).isFile()) {
      next();
      return;
    }

    res.setHeader('Content-Type', getRuntimeMimeType(targetFile));
    // Pflicht unter `Cross-Origin-Embedder-Policy: require-corp`
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    fs.createReadStream(targetFile).pipe(res);
  };
}

/**
 * Vite-Plugin für 100 % lokale WebAssembly-Laufzeiten (Pyodide & sql.js):
 * - Im Dev-/Preview-Server per Middleware aus `node_modules/`.
 * - Beim Build (`vite build`) durch Kopieren nach `dist/pyodide/` & `dist/sqljs/`.
 */
function localRuntimeAssetsPlugin(): Plugin {
  let resolvedOutDir = path.resolve(projectRoot, 'dist');

  return {
    name: 'codepfad-local-runtime-assets',
    configResolved(config) {
      resolvedOutDir = path.resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use(createLocalRuntimeMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(createLocalRuntimeMiddleware());
    },
    closeBundle() {
      if (fs.existsSync(pyodideSourceDir)) {
        const pyodideOutDir = path.join(resolvedOutDir, 'pyodide');
        fs.mkdirSync(pyodideOutDir, { recursive: true });
        for (const fileName of PYODIDE_RUNTIME_FILES) {
          const src = path.join(pyodideSourceDir, fileName);
          if (fs.existsSync(src) && fs.statSync(src).isFile()) {
            fs.copyFileSync(src, path.join(pyodideOutDir, fileName));
          }
        }
      }

      if (fs.existsSync(sqlWasmSourceFile)) {
        const sqlOutDir = path.join(resolvedOutDir, 'sqljs');
        fs.mkdirSync(sqlOutDir, { recursive: true });
        fs.copyFileSync(sqlWasmSourceFile, path.join(sqlOutDir, 'sql-wasm.wasm'));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localRuntimeAssetsPlugin()],
  resolve: {
    alias: {
      // Ermöglicht kurze Imports wie `@/types/content` statt `../../types/content`.
      // `fileURLToPath` stellt sicher, dass Leerzeichen im Dateipfad (z. B. "My Drive") korrekt aufgelöst werden.
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    // Pyodide lädt seine eigenen lokalen `.mjs`/`.wasm`-Dateien zur Laufzeit
    // und darf nicht von Vite vorab umgebündelt werden.
    exclude: ['pyodide'],
  },
  server: {
    headers: crossOriginIsolationHeaders,
  },
  preview: {
    headers: crossOriginIsolationHeaders,
  },
  worker: {
    // ES-Module-Format sorgt dafür, dass lokale Monaco-Editor-Worker (`?worker`)
    // und Sprach-Runner komplett lokal ohne CDN gebündelt werden.
    format: 'es',
  },
});
