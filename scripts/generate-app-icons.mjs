import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

/**
 * Erzeugt scharfe, kantengeglättete App-Icons (192x192 PNG, 512x512 PNG, 64x64 ICO)
 * direkt aus der CodeForge-Vektorgeometrie (32x32 Grid aus `public/favicon.svg`)
 * ohne externe Native-Dependencies.
 */
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(rootDir, 'public');

// Kobalt-Markenfarbe #2563eb und Weiß #ffffff
const COBALT = [0x25, 0x63, 0xeb];
const WHITE = [0xff, 0xff, 0xff];

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothAlpha(dist, pixelSize) {
  // Weiche Kantenglättung über 1 Pixelbreite
  return clamp(0.5 - dist / pixelSize, 0, 1);
}

function sdRoundedRect(px, py, x, y, w, h, r) {
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const hx = w * 0.5 - r;
  const hy = h * 0.5 - r;
  const dx = Math.abs(px - cx) - hx;
  const dy = Math.abs(py - cy) - hy;
  const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inside = Math.min(Math.max(dx, dy), 0);
  return outside + inside - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const vx = px - ax;
  const vy = py - ay;
  const ux = bx - ax;
  const uy = by - ay;
  const lenSq = ux * ux + uy * uy;
  const t = lenSq > 0 ? clamp((vx * ux + vy * uy) / lenSq, 0, 1) : 0;
  return Math.hypot(vx - ux * t, vy - uy * t);
}

function renderCodeForgeIconRgba(size) {
  const buf = Buffer.alloc(size * size * 4);
  const scale = 32 / size;
  const strokeRadius = 2.6 * 0.5;

  for (let y = 0; y < size; y += 1) {
    const gy = (y + 0.5) * scale;
    for (let x = 0; x < size; x += 1) {
      const gx = (x + 0.5) * scale;

      // Hintergrund: <rect width="32" height="32" rx="8" fill="#2563eb"/>
      const bgDist = sdRoundedRect(gx, gy, 0, 0, 32, 32, 8);
      const bgAlpha = smoothAlpha(bgDist, scale);

      if (bgAlpha <= 0) {
        continue;
      }

      // Weiße Glyphen: `<`, `>`, `/` und Keycap-Unterstrich
      const dLeft1 = sdSegment(gx, gy, 11.5, 8, 6.5, 13.5) - strokeRadius;
      const dLeft2 = sdSegment(gx, gy, 6.5, 13.5, 11.5, 19) - strokeRadius;
      const dRight1 = sdSegment(gx, gy, 20.5, 8, 25.5, 13.5) - strokeRadius;
      const dRight2 = sdSegment(gx, gy, 25.5, 13.5, 20.5, 19) - strokeRadius;
      const dSlash = sdSegment(gx, gy, 17.75, 6.5, 14.25, 20.5) - strokeRadius;
      const dBar = sdRoundedRect(gx, gy, 9, 23, 14, 2.75, 1.375);

      const fgDist = Math.min(dLeft1, dLeft2, dRight1, dRight2, dSlash, dBar);
      const fgAlpha = smoothAlpha(fgDist, scale);

      const r = Math.round(COBALT[0] * (1 - fgAlpha) + WHITE[0] * fgAlpha);
      const g = Math.round(COBALT[1] * (1 - fgAlpha) + WHITE[1] * fgAlpha);
      const b = Math.round(COBALT[2] * (1 - fgAlpha) + WHITE[2] * fgAlpha);
      const a = Math.round(bgAlpha * 255);

      const idx = (y * size + x) * 4;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = a;
    }
  }

  return buf;
}

// CRC32-Tabelle für gültige PNG-Chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = (crcTable[(c ^ buffer[i]) & 0xff] ^ (c >>> 8)) >>> 0;
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit Tiefe
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // Jede Bildzeile erhält Filter-Byte 0 (None)
  const stride = width * 4;
  const rawScanlines = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const destRow = y * (stride + 1);
    rawScanlines[destRow] = 0;
    rgbaBuffer.copy(rawScanlines, destRow + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(rawScanlines, { level: 9 });
  return Buffer.concat([
    signature,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function encodeIcoFromPng(size, pngBuffer) {
  // Modernes Windows-ICO-Format mit eingebettetem PNG-Stream (Vista / Win10 / Win11)
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // 1 = Icon
  header.writeUInt16LE(1, 4); // 1 Bild

  const dirEntry = Buffer.alloc(16);
  dirEntry[0] = size >= 256 ? 0 : size;
  dirEntry[1] = size >= 256 ? 0 : size;
  dirEntry[2] = 0;
  dirEntry[3] = 0;
  dirEntry.writeUInt16LE(1, 4); // Color planes
  dirEntry.writeUInt16LE(32, 6); // 32 bpp
  dirEntry.writeUInt32LE(pngBuffer.length, 8);
  dirEntry.writeUInt32LE(6 + 16, 12); // Offset direkt nach Header + Directory

  return Buffer.concat([header, dirEntry, pngBuffer]);
}

fs.mkdirSync(publicDir, { recursive: true });

const png64 = encodePng(64, 64, renderCodeForgeIconRgba(64));
const png192 = encodePng(192, 192, renderCodeForgeIconRgba(192));
const png512 = encodePng(512, 512, renderCodeForgeIconRgba(512));
const ico64 = encodeIcoFromPng(64, png64);

fs.writeFileSync(path.join(publicDir, 'icon-192.png'), png192);
fs.writeFileSync(path.join(publicDir, 'icon-512.png'), png512);
fs.writeFileSync(path.join(publicDir, 'codeforge.ico'), ico64);

console.log('[generate-app-icons] Erzeugt: public/icon-192.png, public/icon-512.png, public/codeforge.ico');
