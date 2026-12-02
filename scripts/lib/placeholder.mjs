/**
 * Placeholder thumbnails (1200×900 PNG) for imported themes that ship no preview image.
 * Renders the theme name on a neutral, token-coloured card: on Windows with System.Drawing
 * (PowerShell), elsewhere with headless Chrome (CHROME_PATH or a standard path). If neither is
 * available it writes a plain gradient PNG without text.
 */
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { deflateSync } from 'node:zlib';

const run = promisify(execFile);
const W = 1200;
const H = 900;
const CANDIDATES = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const browser = CANDIDATES.find((candidate) => existsSync(candidate)) ?? null;

const escape = (value) => String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function html(title, subtitle) {
  const size = title.length > 40 ? 64 : title.length > 22 ? 80 : 104;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden}
  body{display:flex;flex-direction:column;justify-content:center;gap:28px;padding:0 110px;box-sizing:border-box;
    background:linear-gradient(135deg,#f7fafa 0%,#e6f3f1 100%);font-family:"Segoe UI",Inter,system-ui,sans-serif;color:#0f172a}
  .bar{width:96px;height:10px;border-radius:999px;background:#10756c}
  h1{margin:0;font-size:${size}px;line-height:1.08;font-weight:700;letter-spacing:-0.02em;overflow-wrap:anywhere}
  p{margin:0;font-size:34px;color:#566578}
  .tag{position:absolute;right:110px;bottom:90px;font-size:26px;color:#10756c;font-weight:600}
  </style></head><body><div class="bar"></div><h1>${escape(title)}</h1><p>${escape(subtitle)}</p><div class="tag">No preview image in package</div></body></html>`;
}

function crc32(buffer) {
  let crc = ~0;
  for (const byte of buffer) {
    crc ^= byte;
    for (let k = 0; k < 8; k += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function plainPng() {
  const rows = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y += 1) {
    const t = y / H;
    const r = Math.round(247 + (230 - 247) * t);
    const g = Math.round(250 + (243 - 250) * t);
    const b = Math.round(250 + (241 - 250) * t);
    const row = y * (W * 3 + 1);
    for (let x = 0; x < W; x += 1) rows.set([r, g, b], row + 1 + x * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

const PS_SCRIPT = String.raw`
Add-Type -AssemblyName System.Drawing
$title = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($env:TV_PH_TITLE))
$subtitle = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($env:TV_PH_SUB))
$bmp = New-Object Drawing.Bitmap 1200, 900
$g = [Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'AntiAlias'; $g.TextRenderingHint = 'AntiAliasGridFit'
$rect = New-Object Drawing.Rectangle 0, 0, 1200, 900
$bg = New-Object Drawing.Drawing2D.LinearGradientBrush $rect, ([Drawing.Color]::FromArgb(247,250,250)), ([Drawing.Color]::FromArgb(230,243,241)), 45
$g.FillRectangle($bg, $rect)
$teal = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(16,117,108))
$g.FillRectangle($teal, 110, 330, 96, 10)
$size = if ($title.Length -gt 40) { 50 } elseif ($title.Length -gt 22) { 62 } else { 80 }
$font = New-Object Drawing.Font 'Segoe UI', $size, ([Drawing.FontStyle]::Bold), ([Drawing.GraphicsUnit]::Pixel)
$ink = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(15,23,42))
$g.DrawString($title, $font, $ink, (New-Object Drawing.RectangleF 104, 370, 990, 300))
$small = New-Object Drawing.Font 'Segoe UI', 30, ([Drawing.FontStyle]::Regular), ([Drawing.GraphicsUnit]::Pixel)
$muted = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(86,101,120))
$g.DrawString($subtitle, $small, $muted, 110, 680)
$tag = New-Object Drawing.Font 'Segoe UI', 24, ([Drawing.FontStyle]::Bold), ([Drawing.GraphicsUnit]::Pixel)
$g.DrawString('No preview image in package', $tag, $teal, 110, 790)
$bmp.Save($env:TV_PH_OUT, [Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
`;

async function windowsPlaceholder(title, subtitle, tmpDir) {
  const out = path.join(tmpDir, `ph-${Date.now()}-${Math.random().toString(36).slice(2)}.png`);
  const scriptPath = path.join(tmpDir, 'placeholder.ps1');
  await writeFile(scriptPath, PS_SCRIPT);
  const env = { ...process.env, TV_PH_TITLE: Buffer.from(title).toString('base64'), TV_PH_SUB: Buffer.from(subtitle).toString('base64'), TV_PH_OUT: out };
  try {
    await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptPath], { env, timeout: 60000 });
    const buffer = await readFile(out);
    return buffer.length > 1000 ? buffer : null;
  } catch {
    return null;
  } finally {
    await unlink(out).catch(() => {});
  }
}

export async function makePlaceholder({ title, subtitle, tmpDir }) {
  if (process.platform === 'win32') {
    const buffer = await windowsPlaceholder(title, subtitle, tmpDir);
    if (buffer) return { buffer, generator: 'System.Drawing' };
  }
  if (browser) {
    const name = `ph-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const htmlPath = path.join(tmpDir, `${name}.html`);
    const pngPath = path.join(tmpDir, `${name}.png`);
    try {
      await writeFile(htmlPath, html(title, subtitle));
      await run(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--window-size=${W},${H}`, `--screenshot=${pngPath}`, pathToFileURL(htmlPath).href], { timeout: 30000 });
      const buffer = await readFile(pngPath);
      if (buffer.length > 1000) return { buffer, generator: path.basename(browser) };
    } catch {
      /* fall back below */
    } finally {
      await unlink(htmlPath).catch(() => {});
      await unlink(pngPath).catch(() => {});
    }
  }
  return { buffer: plainPng(), generator: 'plain' };
}
