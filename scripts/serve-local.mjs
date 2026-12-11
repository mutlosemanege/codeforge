import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Lokaler Zero-Dependency Production-Server für CodeForge (`dist/`).
 *
 * Sicherheits- & Architektur-Merkmale:
 * - Bindet strikt auf `127.0.0.1` (nur lokal auf diesem PC erreichbar, kein offener LAN-Port).
 * - Fester Standardport `4173` (`http://localhost:4173`), damit `localStorage` & `IndexedDB`
 *   (Lernfortschritt, SM-2-Karten, Streaks) dauerhaft unter derselben Origin erhalten bleiben.
 * - Setzt `Cross-Origin-Opener-Policy: same-origin` & `Cross-Origin-Embedder-Policy: require-corp`,
 *   damit Pyodide (`SharedArrayBuffer`), SQLite-WASM (`sql.js`) und Monaco-Worker offline laufen.
 * - Unterstützt `--daemon` (Hintergrundstart ohne offenes Terminalfenster), `--open-app`
 *   (öffnet CodeForge als eigenständiges Edge/Chrome-App-Fenster) und `--stop` (sauberer Stopp).
 */

const __filename = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(__filename), '..');
const distDir = path.join(projectRoot, 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');

const args = new Set(process.argv.slice(2));
const portArgIndex = process.argv.indexOf('--port');
const PORT =
  portArgIndex !== -1 && process.argv[portArgIndex + 1]
    ? Number(process.argv[portArgIndex + 1])
    : Number(process.env.CODEFORGE_PORT || 4173);
const HOST = '127.0.0.1';
const APP_URL = `http://localhost:${PORT}`;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.zip': 'application/zip',
  '.sql': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

function requestLocal(pathname, method = 'GET', headers = {}) {
  return new Promise((resolve) => {
    const req = http.request(
      {
        hostname: HOST,
        port: PORT,
        path: pathname,
        method,
        headers,
        timeout: 1200,
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            ok: res.statusCode === 200,
            status: res.statusCode ?? 0,
            body: Buffer.concat(chunks).toString('utf-8'),
          });
        });
      },
    );
    req.on('error', () => resolve({ ok: false, status: 0, body: '' }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, status: 0, body: '' });
    });
    req.end();
  });
}

async function isCodeForgeRunning() {
  const res = await requestLocal('/__codeforge_health');
  if (!res.ok) return false;
  try {
    const parsed = JSON.parse(res.body);
    return parsed && parsed.app === 'codeforge' && parsed.status === 'ok';
  } catch {
    return false;
  }
}

function findChromiumBrowserOnWindows() {
  if (process.platform !== 'win32') return null;
  const candidates = [
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe'),
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
  ];
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function openCodeForgeWindow(appMode) {
  if (process.platform === 'win32') {
    const browserExe = appMode ? findChromiumBrowserOnWindows() : null;
    if (browserExe) {
      const child = spawn(browserExe, [`--app=${APP_URL}`], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
      child.unref();
      return;
    }
    const fallback = spawn('cmd.exe', ['/c', 'start', '', APP_URL], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    fallback.unref();
    return;
  }

  const opener = process.platform === 'darwin' ? 'open' : 'xdg-open';
  const child = spawn(opener, [APP_URL], { detached: true, stdio: 'ignore' });
  child.unref();
}

function ensureProductionBuild() {
  if (fs.existsSync(indexHtmlPath)) {
    return;
  }
  console.log('[CodeForge] Erstelle initialen Production-Build (dist/)...');
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const result = spawnSync(npmCmd, ['run', 'build'], {
    cwd: projectRoot,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) {
    console.error('[CodeForge] Build fehlgeschlagen.');
    process.exit(result.status ?? 1);
  }
}

function applySecurityHeaders(res, filePath) {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const normalized = filePath.replace(/\\/g, '/');
  if (normalized.includes('/assets/')) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else {
    res.setHeader('Cache-Control', 'no-cache');
  }
}

async function runCliCommands() {
  if (args.has('--stop')) {
    const running = await isCodeForgeRunning();
    if (!running) {
      console.log(`[CodeForge] Kein aktiver lokaler Server auf ${APP_URL} gefunden.`);
      process.exit(0);
    }
    await requestLocal('/__codeforge_shutdown', 'POST', { 'X-CodeForge-Control': 'stop' });
    console.log(`[CodeForge] Lokaler Server auf ${APP_URL} wurde beendet.`);
    process.exit(0);
  }

  const shouldOpenApp = args.has('--open-app');
  const shouldOpenTab = args.has('--open');

  if (await isCodeForgeRunning()) {
    console.log(`[CodeForge] Server läuft bereits unter ${APP_URL}`);
    if (shouldOpenApp || shouldOpenTab) {
      openCodeForgeWindow(shouldOpenApp);
    }
    process.exit(0);
  }

  ensureProductionBuild();

  if (args.has('--daemon')) {
    const child = spawn(process.execPath, [__filename, '--port', String(PORT)], {
      cwd: projectRoot,
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();

    // Warte kurz, bis der Hintergrundserver bereit ist
    for (let attempt = 0; attempt < 25; attempt += 1) {
      if (await isCodeForgeRunning()) {
        console.log(`[CodeForge] Bereit unter ${APP_URL}`);
        if (shouldOpenApp || shouldOpenTab) {
          openCodeForgeWindow(shouldOpenApp);
        }
        process.exit(0);
      }
      await new Promise((r) => setTimeout(r, 120));
    }

    console.error(`[CodeForge] Zeitüberschreitung beim Start auf ${APP_URL}`);
    process.exit(1);
  }

  const server = http.createServer((req, res) => {
    const method = req.method ?? 'GET';
    const rawUrl = req.url ?? '/';
    const rawPath = rawUrl.split('?')[0] ?? '/';

    if (rawPath === '/__codeforge_health') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify({ app: 'codeforge', status: 'ok', port: PORT }));
      return;
    }

    if (
      rawPath === '/__codeforge_shutdown' &&
      method === 'POST' &&
      req.headers['x-codeforge-control'] === 'stop'
    ) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ stopped: true }));
      setTimeout(() => {
        server.close(() => process.exit(0));
      }, 50);
      return;
    }

    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    let decodedPath;
    try {
      decodedPath = decodeURIComponent(rawPath);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }

    const relativeTarget = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
    const candidatePath = path.resolve(distDir, relativeTarget);

    // Schutz vor Path-Traversal außerhalb von `dist/`
    if (candidatePath !== distDir && !candidatePath.startsWith(distDir + path.sep)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    let fileToServe = candidatePath;
    if (!fs.existsSync(fileToServe) || !fs.statSync(fileToServe).isFile()) {
      // SPA-Fallback nur für Routen ohne Dateiendung (nicht für fehlende `.js`/`.wasm`-Assets)
      if (!path.extname(relativeTarget)) {
        fileToServe = indexHtmlPath;
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
    }

    const ext = path.extname(fileToServe).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    const stat = fs.statSync(fileToServe);

    applySecurityHeaders(res, fileToServe);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
    });

    if (method === 'HEAD') {
      res.end();
      return;
    }

    fs.createReadStream(fileToServe).pipe(res);
  });

  server.on('error', (err) => {
    console.error(`[CodeForge] Server-Fehler auf ${HOST}:${PORT}:`, err.message);
    process.exit(1);
  });

  server.listen(PORT, HOST, () => {
    console.log(`[CodeForge] Lokaler Production-Server aktiv: ${APP_URL}`);
    if (shouldOpenApp || shouldOpenTab) {
      openCodeForgeWindow(shouldOpenApp);
    }
  });
}

void runCliCommands();
