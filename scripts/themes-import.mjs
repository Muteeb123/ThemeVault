/**
 * Imports theme packages into ThemeVault (DB + private archive storage + media storage).
 *
 *   npm run themes:import -- <zip-of-packages | folder-of-packages> [--dry-run] [--only=text]
 *                            [--max-archive-mb=N] [--min-image=300x200] [--report=file.json] [--no-publish]
 *
 * - Every package ZIP (top level or one folder deep) is one theme. Extracted folders that duplicate
 *   a ZIP, "(1)" copies and older timestamped versions of the same package are skipped.
 * - The original package ZIP becomes the theme's private download (private/themes/<uuid>.zip, SHA-256).
 * - Metadata comes only from the package: WordPress style.css headers, Shopify settings_schema.json,
 *   Elementor kit manifest.json, package.json, documentation.html and readme files.
 * - Images: real screenshots/previews from the package (validated like admin uploads, with a
 *   smaller minimum size), stored as WebP and capped at 1600px wide (thumbs 800px), never upscaled;
 *   otherwise a generated placeholder thumbnail.
 * - Idempotent by slug: re-running updates the theme; an unchanged archive (same SHA-256) is kept.
 * Requires Node's react-server condition (set by the npm script) to reuse the app's storage helpers.
 */
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdtemp, readdir, rename, rm, stat, unlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import mysql from 'mysql2/promise';
import { dbConfig, loadEnv } from './lib/env.mjs';
import { openZip } from './lib/zip.mjs';
import { makePlaceholder } from './lib/placeholder.mjs';
import {
  cleanVersion, docIntro, featuresFromPackageJson, featuresFromTags, goodSentence, guessCategory, humanize,
  WP_OFFICIAL_TAGS, headerDescription, parseCssHeaders, parsePackageName, readmeParts, slugify, splitBaseName, stripHtml, versionFromPath,
} from './lib/import-meta.mjs';
import { IMAGE_RULES, readImageInfo } from '../src/lib/storage/imageInfo.js';
import { MAX_IMAGE_BYTES, MEDIA_URL_PREFIX, archiveDir, archivePath, ensureDir, maxArchiveBytes, mediaDir, mediaPath } from '../src/lib/storage/paths.js';
import { MAX_SCREENSHOT_WIDTH, MAX_THUMB_WIDTH, processImage } from '../src/lib/storage/processImage.js';

loadEnv();
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const input = args.find((a) => !a.startsWith('--'));
if (!input) {
  console.error('Usage: npm run themes:import -- <zip-or-folder> [--dry-run] [--only=text] [--max-archive-mb=N] [--report=file.json]');
  process.exit(1);
}
const DRY = flag('dry-run');
const ONLY = option('only')?.toLowerCase();
const MAX_ARCHIVE = option('max-archive-mb') ? Number(option('max-archive-mb')) * 1048576 : maxArchiveBytes();
const [MIN_W, MIN_H] = (option('min-image') || '300x200').split('x').map(Number);
const PUBLISH = !flag('no-publish');
const NESTED_MAX = 80 * 1048576; // nested theme ZIPs read into memory up to this size
const TEXT_MAX = 2 * 1048576;

const report = { mode: DRY ? 'dry-run' : 'import', input, startedAt: new Date().toISOString(), themes: [], skipped: [] };
const log = (...parts) => console.log(...parts);

// ---------- 1. List packages ----------
async function listPackages() {
  const info = await stat(input);
  if (info.isDirectory()) {
    const found = [];
    for (const dirent of await readdir(input, { withFileTypes: true })) {
      const full = path.join(input, dirent.name);
      if (dirent.isFile() && /\.zip$/i.test(dirent.name)) found.push({ name: dirent.name, size: (await stat(full)).size, file: full });
      else if (dirent.isDirectory()) {
        for (const inner of await readdir(full, { withFileTypes: true })) {
          if (inner.isFile() && /\.zip$/i.test(inner.name)) found.push({ name: inner.name, size: (await stat(path.join(full, inner.name))).size, file: path.join(full, inner.name) });
          else if (inner.isDirectory()) found.push({ name: inner.name, folder: true });
        }
      }
    }
    return { packages: found, close: async () => {} };
  }
  const outer = await openZip(input);
  const packages = [];
  const folders = new Map();
  for (const entry of outer.entries) {
    const parts = entry.name.split('/').filter(Boolean);
    if (!entry.isDirectory && /\.zip$/i.test(entry.name) && parts.length <= 2) packages.push({ name: parts.at(-1), size: entry.size, entry });
    else if (parts.length >= 2) {
      const key = parts.length === 2 && entry.isDirectory ? parts[1] : parts.length > 2 ? parts[1] : null;
      if (key) {
        const folder = folders.get(key) ?? { name: key, folder: true, files: 0 };
        if (!entry.isDirectory) folder.files += 1;
        folders.set(key, folder);
      }
    }
  }
  return { packages: [...packages, ...folders.values()], outer, close: () => outer.close() };
}

function dedupe(packages) {
  const zips = packages.filter((p) => !p.folder);
  const zipBases = new Set(zips.map((p) => p.name.replace(/\.zip$/i, '').toLowerCase()));
  const keep = new Map();
  for (const p of packages.filter((x) => x.folder)) {
    report.skipped.push({ package: `${p.name}/`, reason: zipBases.has(p.name.toLowerCase()) ? 'extracted folder duplicating its ZIP' : `extracted folder without a ZIP (${p.files ?? '?'} files) — zip it to import` });
  }
  for (const p of [...zips].sort((a, b) => Number(/ \(\d+\)\.zip$/i.test(a.name)) - Number(/ \(\d+\)\.zip$/i.test(b.name)))) {
    const meta = parsePackageName(p.name);
    const current = keep.get(meta.base);
    const candidate = { ...p, ...meta };
    if (!current) keep.set(meta.base, candidate);
    else {
      const newer = candidate.stamp > current.stamp || (candidate.stamp === current.stamp && !candidate.copy && current.copy);
      const loser = newer ? current : candidate;
      if (newer) keep.set(meta.base, candidate);
      const winner = newer ? candidate : current;
      report.skipped.push({ package: loser.name, reason: loser.copy && loser.size === winner.size ? `duplicate copy of ${winner.name}` : `older version of ${winner.name}` });
    }
  }
  return [...keep.values()].sort((a, b) => a.base.localeCompare(b.base));
}

// ---------- 2. Package analysis ----------
const isJunk = (name) => /(^|\/)(__MACOSX|node_modules|\.git|\.next|vendor|bower_components)\//i.test(name) || /(^|\/)\._/.test(name) || /\.DS_Store$/i.test(name);
const depth = (name) => name.split('/').length;

async function readText(zip, entry) {
  if (!entry || entry.size > TEXT_MAX) return '';
  try {
    return (await zip.readEntry(entry)).toString('utf8').replace(/^\uFEFF/, '');
  } catch {
    return '';
  }
}

function shallowest(entries, test) {
  return entries.filter((e) => !e.isDirectory && !isJunk(e.name) && test(e.name)).sort((a, b) => depth(a.name) - depth(b.name) || a.name.length - b.name.length)[0] ?? null;
}

async function analyse(zip, pkg) {
  const files = zip.entries.filter((e) => !e.isDirectory && !isJunk(e.name));
  const notes = [];
  if (!files.length || files.every((e) => e.size === 0)) return { skip: 'empty package' };
  const themeLike = files.some((e) => /\.(html?|php|liquid|css|scss|jsx?|tsx?|vue|svelte|tpl|twig|zip)$/i.test(e.name)) || files.some((e) => /manifest\.json$/i.test(e.name));
  if (!themeLike) return { skip: `not a theme (contains only ${[...new Set(files.map((e) => path.extname(e.name) || e.name))].slice(0, 4).join(', ')})` };

  // Nested ZIPs (theme, child theme, plugins, demo content) — open the useful ones.
  const nestedZips = [];
  for (const entry of files.filter((e) => /\.zip$/i.test(e.name))) {
    if (entry.size > NESTED_MAX) {
      notes.push(`nested ${path.basename(entry.name)} not inspected (too large)`);
      continue;
    }
    try {
      nestedZips.push({ entry, zip: await openZip(await zip.readEntry(entry, NESTED_MAX)) });
    } catch (error) {
      notes.push(`nested ${path.basename(entry.name)} unreadable (${error.message})`);
    }
  }
  const sources = [{ label: '', zip, entries: files }, ...nestedZips.map((n) => ({ label: `${n.entry.name}!`, zip: n.zip, entries: n.zip.entries.filter((e) => !e.isDirectory && !isJunk(e.name)) }))];
  const meta = { name: null, version: '', description: [], tags: '', features: [], installation: [], technology: null, techEvidence: '', images: [] };

  // WordPress: parent theme style.css
  for (const source of sources) {
    for (const css of source.entries.filter((e) => /(^|\/)style\.css$/i.test(e.name) && depth(e.name) <= 3)) {
      const headers = parseCssHeaders(await readText(source.zip, css));
      if (!headers['theme name'] || headers.template) continue;
      const cssDir = css.name.slice(0, css.name.lastIndexOf('/') + 1);
      if (!source.entries.some((e) => e.name === `${cssDir}index.php` || e.name === `${cssDir}functions.php`)) continue; // HTML templates also use this header
      meta.name ??= headers['theme name'];
      meta.version ||= cleanVersion(headers.version);
      if (headers.description) meta.wpDescription = headers.description;
      meta.wpName = true;
      meta.tags = headers.tags || meta.tags;
      meta.technology = 'wordpress';
      meta.techEvidence = `style.css "Theme Name: ${headers['theme name']}"`;
      const dir = css.name.slice(0, css.name.lastIndexOf('/') + 1);
      const shot = source.entries.find((e) => new RegExp(`^${dir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}screenshot\\.(png|jpe?g|webp)$`, 'i').test(e.name));
      if (shot) meta.images.push({ zip: source.zip, entry: shot, rank: 0, why: 'WordPress screenshot' });
      break;
    }
    if (meta.technology) break;
  }

  // Shopify: config/settings_schema.json theme_info, or layout/theme.liquid
  if (!meta.technology) {
    for (const source of sources) {
      const schema = source.entries.find((e) => /(^|\/)config\/settings_schema\.json$/i.test(e.name));
      const layout = source.entries.find((e) => /(^|\/)layout\/theme\.liquid$/i.test(e.name));
      if (!schema && !layout) continue;
      meta.technology = 'shopify';
      meta.techEvidence = schema ? 'config/settings_schema.json' : 'layout/theme.liquid';
      if (schema) {
        try {
          const info = JSON.parse(await readText(source.zip, schema)).find((item) => item.name === 'theme_info');
          if (info?.theme_name) meta.name ??= info.theme_name;
          meta.version ||= cleanVersion(info?.theme_version);
        } catch {
          /* invalid JSON */
        }
      }
      break;
    }
  }

  // Elementor / Envato template kit: manifest.json
  if (!meta.technology) {
    for (const source of sources) {
      const manifestEntry = source.entries.find((e) => /(^|\/)manifest\.json$/i.test(e.name) && depth(e.name) <= 3);
      if (!manifestEntry) continue;
      try {
        const manifest = JSON.parse(await readText(source.zip, manifestEntry));
        if (!manifest.templates && !manifest.page_builder) continue;
        meta.technology = 'wordpress';
        meta.techEvidence = `template kit manifest.json${manifest.page_builder ? ` (${manifest.page_builder})` : ''}`;
        meta.name ??= manifest.title || manifest.name || null;
        meta.kit = true;
        const templates = (manifest.templates || []).map((t) => t.name || t.title).filter(Boolean);
        if (templates.length) meta.features.push(`${templates.length} ${manifest.page_builder ? `${humanize(String(manifest.page_builder))} ` : ''}templates`, ...templates.slice(0, 10).map((t) => `Template: ${t}`));
        const base = manifestEntry.name.slice(0, manifestEntry.name.lastIndexOf('/') + 1);
        for (const t of (manifest.templates || []).slice(0, 6)) {
          const shotPath = t.screenshot || t.thumbnail || t.preview;
          const shot = shotPath && source.entries.find((e) => e.name === base + String(shotPath).replace(/^\.?\//, ''));
          if (shot) meta.images.push({ zip: source.zip, entry: shot, rank: 1, why: 'template kit screenshot' });
        }
      } catch {
        /* not a kit manifest */
      }
      if (meta.technology) break;
    }
  }

  // PrestaShop
  if (!meta.technology && (sources.some((s) => s.entries.some((e) => /(^|\/)config\/theme\.yml$/i.test(e.name))) || /prestashop/.test(pkg.base))) {
    meta.technology = 'prestashop';
    meta.techEvidence = /prestashop/.test(pkg.base) ? 'package name' : 'config/theme.yml';
  }

  // package.json → framework
  const pkgJsons = [];
  for (const source of sources) {
    for (const entry of source.entries.filter((e) => /(^|\/)package\.json$/i.test(e.name) && depth(e.name) <= 4).sort((a, b) => depth(a.name) - depth(b.name)).slice(0, 6)) {
      try {
        pkgJsons.push(JSON.parse(await readText(source.zip, entry)));
      } catch {
        /* ignore invalid package.json */
      }
    }
  }
  const rank = (p) => {
    const d = { ...(p.dependencies || {}), ...(p.devDependencies || {}) };
    return d.next ? 4 : d.nuxt || d.vue ? 3 : d.svelte || d['@sveltejs/kit'] ? 2 : d.react || d['react-native'] || d.expo ? 1 : 0;
  };
  const bestPkg = pkgJsons.sort((a, b) => rank(b) - rank(a))[0];
  if (bestPkg) {
    try {
      const pkgJson = bestPkg;
      const deps = { ...(pkgJson.dependencies || {}), ...(pkgJson.devDependencies || {}) };
      if (!meta.technology) {
        const pick = deps.next ? 'nextjs' : deps.nuxt || deps.vue ? 'vue' : deps.svelte || deps['@sveltejs/kit'] ? 'svelte' : deps.react || deps['react-native'] || deps.expo ? 'react' : null;
        if (pick) {
          meta.technology = pick;
          meta.techEvidence = `package.json (${pick === 'nextjs' ? 'next' : pick === 'react' ? (deps.expo ? 'expo/react-native' : 'react') : pick})`;
          if (deps.expo || deps['react-native']) notes.push('React Native / Expo mobile app mapped to React');
        }
      }
      if (!meta.kit && ['nextjs', 'vue', 'svelte', 'react'].includes(meta.technology)) meta.features.push(...featuresFromPackageJson(pkgJson));
      meta.version ||= cleanVersion(pkgJson.version);
      if (pkgJson.description) meta.description.push(pkgJson.description);
    } catch {
      /* ignore invalid package.json */
    }
  }

  // Laravel
  if (!meta.technology) {
    for (const source of sources) {
      const composer = shallowest(source.entries, (n) => /(^|\/)composer\.json$/i.test(n));
      if (composer && /laravel\/framework/.test(await readText(source.zip, composer))) {
        meta.technology = 'laravel';
        meta.techEvidence = 'composer.json (laravel/framework)';
        break;
      }
    }
  }

  // Plain HTML (Bootstrap if it ships bootstrap CSS)
  if (!meta.technology) {
    const html = files.filter((e) => /\.html?$/i.test(e.name) && !/documentation|docs?\//i.test(e.name));
    if (html.length) {
      const usesBootstrap = files.some((e) => /bootstrap(\.min)?\.css$/i.test(e.name));
      meta.technology = usesBootstrap ? 'bootstrap' : 'html-css';
      meta.techEvidence = `${html.length} HTML pages${usesBootstrap ? ' + bootstrap.css' : ''}`;
    }
  }
  if (!meta.technology && /wordpress|wp-theme|-wp-|-wp$|elementor|woocommerce/.test(pkg.base)) {
    meta.technology = 'wordpress';
    meta.techEvidence = 'package name';
    notes.push('technology taken from the package name');
  }
  if (!meta.technology && /shopify/.test(pkg.base)) {
    meta.technology = 'shopify';
    meta.techEvidence = 'package name';
    notes.push('technology taken from the package name');
  }

  // Documentation + readme
  const docEntry = shallowest(files, (n) => /(^|\/)(documentation[^/]*\.html?|docs?\/index\.html?|documentation\/index\.html?)$/i.test(n));
  if (docEntry) {
    const html = await readText(zip, docEntry);
    const intro = docIntro(html);
    if (intro) meta.description.push(intro);
    const title = stripHtml(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '');
    meta.docTitle = title.replace(/\s*[-|–:]\s*(documentation|docs|help|user guide).*$/i, '').replace(/\b(documentation|docs)\b/gi, '').trim() || null;
  }
  const readmeEntry = shallowest(files, (n) => /(^|\/)readme(\.txt|\.md)?$/i.test(n));
  if (readmeEntry) {
    const parts = readmeParts(await readText(zip, readmeEntry));
    if (parts.intro) meta.description.push(parts.intro);
    if (parts.installation.length) meta.installation = parts.installation;
  }

  // Preview images in the package (docs, previews, screenshots)
  for (const source of sources) {
    for (const entry of source.entries) {
      if (!/\.(png|jpe?g|webp)$/i.test(entry.name) || entry.size < 15000 || entry.size > MAX_IMAGE_BYTES()) continue;
      const lower = entry.name.toLowerCase();
      if (/(logo|icon|favicon|avatar|sprite|loader|pattern|flag|payment|author|user|client|team|testimonial)/.test(path.basename(lower))) continue;
      const named = /(^|[/_-])(screenshot|screen|preview|thumbnail|cover|mockup)s?[^/]*\.(png|jpe?g|webp)$/.test(lower);
      const inDocs = /(^|\/)(documentation|docs?|preview|previews|screenshots?|screens)\//.test(lower);
      if (named) meta.images.push({ zip: source.zip, entry, rank: inDocs ? 2 : 3, why: 'preview image' });
      else if (inDocs) meta.images.push({ zip: source.zip, entry, rank: 4, why: 'documentation image' });
    }
  }

  return { meta, notes, files, sources };
}

async function pickImages(meta) {
  const chosen = [];
  const seen = new Set();
  const candidates = meta.images.sort((a, b) => a.rank - b.rank || b.entry.size - a.entry.size).slice(0, 40);
  for (const candidate of candidates) {
    if (chosen.length >= 3) break;
    const key = `${candidate.entry.size}:${path.basename(candidate.entry.name)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    let buffer;
    try {
      buffer = await candidate.zip.readEntry(candidate.entry, MAX_IMAGE_BYTES());
    } catch {
      continue;
    }
    const info = readImageInfo(buffer);
    if (!info) continue;
    const ratio = info.width / info.height;
    if (info.width < MIN_W || info.height < MIN_H || info.width > IMAGE_RULES.maxWidth || info.height > IMAGE_RULES.maxHeight) continue;
    if (ratio < 0.45 || ratio > 2.6) continue; // skip strips, banners and tall full-page captures
    chosen.push({ buffer, info, why: candidate.why, from: candidate.entry.name, belowAdminMinimum: info.width < IMAGE_RULES.minWidth || info.height < IMAGE_RULES.minHeight });
  }
  return chosen;
}

// ---------- 3. Mapping ----------
const usedSlugs = new Set();
const TECH_NAMES = { wordpress: 'WordPress', shopify: 'Shopify', react: 'React', nextjs: 'Next.js', vue: 'Vue', svelte: 'Svelte', prestashop: 'PrestaShop', laravel: 'Laravel', 'html-css': 'HTML/CSS', bootstrap: 'Bootstrap' };
const GENERIC_NAMES = /^(theme|template|my-app|app|starter|nextjs|next-app|react-app|vite-project|frontend|client|admin|html|website|untitled)$/i;

function buildRecord(pkg, analysis, zip) {
  const { meta, notes } = analysis;
  const split = splitBaseName(pkg.base);
  const baseTitle = humanize(split.name);
  const nameOk = (name) => {
    if (!name || name.length > 60 || GENERIC_NAMES.test(slugify(name))) return false;
    if (meta.wpName) return true; // WordPress style.css "Theme Name" is authoritative
    const first = slugify(name).split('-')[0];
    return first.length >= 3 && pkg.base.split('-').includes(first); // Shopify/kit names must match the package name
  };
  const cleanName = (name) => name.replace(/\s+/g, ' ').replace(/\s*[-–]?\s*(elementor\s+)?(template\s+kits?|wordpress\s+theme|shopify\s+theme|html\s+template)$/i, '').trim();
  const metaName = nameOk(meta.name) ? cleanName(meta.name) : split.brand ? humanize(split.brand) : null;
  if (meta.name && !metaName) notes.push(`ignored theme name "${meta.name}" (does not match the package name)`);
  const tidyTitle = (t) =>
    t
      .replace(/^\([^)]*\)\s*/, '') // "(VamTam) Petmania" → "Petmania"
      .replace(/\s+(html5?\s+)?template\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  const title = (tidyTitle(metaName || baseTitle) || metaName || baseTitle).slice(0, 120);
  const slug = metaName && !usedSlugs.has(slugify(metaName)) ? slugify(metaName) : pkg.base;
  usedSlugs.add(slug);

  // Descriptor: the package name minus the theme name (e.g. "Fashion Hat Store").
  const nameSlug = slugify(metaName || '');
  let descriptor = '';
  if (split.brand) descriptor = split.name.slice(split.brand.length + 1);
  else if (nameSlug && split.name.startsWith(`${nameSlug}-`)) descriptor = split.name.slice(nameSlug.length + 1);
  else if (nameSlug && split.name.endsWith(`-${nameSlug}`)) descriptor = split.name.slice(0, -(nameSlug.length + 1));
  descriptor = descriptor ? humanize(descriptor) : '';
  if (descriptor.toLowerCase().startsWith(`${title.toLowerCase()} `)) descriptor = descriptor.slice(title.length + 1);

  const techName = TECH_NAMES[meta.technology] ?? 'Website';
  const typePhrase = meta.kit ? 'Elementor template kit' : notes.some((n) => n.includes('React Native')) ? 'React Native (Expo) app template' : ['wordpress', 'shopify', 'prestashop'].includes(meta.technology) ? `${techName} theme` : `${techName} template`;
  const nameWord = slugify(title).split('-')[0];
  const mentionsName = (text) => slugify(text).split('-').includes(nameWord);
  const candidates = [
    meta.wpDescription && headerDescription(meta.wpDescription),
    ...meta.description.map((d) => String(d).replace(/^\s*(product name|theme name|name)\s*:\s*/i, '')).filter(mentionsName).map((d) => goodSentence(d, { min: 25, max: 600 })),
  ].filter(Boolean);
  const descriptions = [...new Set(candidates)];
  let shortDescription = descriptions[0] && descriptions[0].length <= 255 ? descriptions[0] : null;
  const typed = (text) => (/\b(theme|template|kit)s?\b/i.test(text) ? `${text}.` : `${text} — ${typePhrase}.`);
  if (!shortDescription) shortDescription = typed(descriptor || title);
  shortDescription = shortDescription.slice(0, 255);
  const description = descriptions.filter((d) => d !== shortDescription).slice(0, 3);

  const specificTags = meta.tags.split(',').map((t) => t.trim().toLowerCase()).filter((t) => t && !WP_OFFICIAL_TAGS.has(t));
  const categoryText = `${split.name} ${specificTags.join(' ')} ${descriptions.join(' ')}`;
  const fromName = guessCategory(split.name);
  const fromAll = fromName ?? guessCategory(categoryText);
  let category = fromAll?.slug ?? 'business-corporate';
  let categoryNote = fromName ? `from name (${fromName.evidence})` : fromAll ? `from metadata (${fromAll.evidence})` : 'no evidence → default business-corporate';
  if (['shopify', 'prestashop'].includes(meta.technology) && category !== 'ecommerce') {
    categoryNote = `store theme → ecommerce (name suggested ${category})`;
    category = 'ecommerce';
  }

  let version = meta.version;
  if (!version) {
    const firstDir = zip.entries.find((e) => e.name.includes('/'))?.name.split('/')[0] ?? '';
    version = versionFromPath(firstDir) || versionFromPath(pkg.name) || '';
  }

  // Included files: the package's top-level layout (unwrapping a single root folder).
  const names = analysis.files.map((e) => e.name);
  const roots = [...new Set(names.map((n) => n.split('/')[0]))];
  const prefix = roots.length === 1 && names.every((n) => n.includes('/')) ? `${roots[0]}/` : '';
  const top = new Map();
  for (const n of names) {
    const rest = n.slice(prefix.length);
    const [head, ...tail] = rest.split('/');
    if (!head) continue;
    const item = top.get(head) ?? { name: head, dir: tail.length > 0, count: 0 };
    item.count += 1;
    top.set(head, item);
  }
  const includedFiles = [...top.values()]
    .sort((a, b) => Number(a.dir) - Number(b.dir) || a.name.localeCompare(b.name))
    .slice(0, 14)
    .map((item) => {
      if (!item.dir) {
        const lower = item.name.toLowerCase();
        const hint = /child\.zip$/.test(lower) ? ' (child theme)' : /plugin/.test(lower) ? ' (plugins)' : /\.zip$/.test(lower) ? ' (archive)' : /documentation|readme/.test(lower) ? ' (documentation)' : /licen[cs]e/.test(lower) ? ' (licence)' : '';
        return `${item.name}${hint}`;
      }
      return `${item.name}/ — ${item.count} file${item.count === 1 ? '' : 's'}`;
    });

  const hasLicenceFile = names.some((n) => /licen[cs]e|licensing/i.test(n));
  return {
    wpTags: meta.tags, slug, title, shortDescription, description, technology: meta.technology, techEvidence: meta.techEvidence, category, categoryNote, version,
    features: [...new Set([...featuresFromTags(meta.tags), ...meta.features])].slice(0, 20).map((f) => f.slice(0, 255)),
    installation: meta.installation.map((s) => s.slice(0, 500)),
    includedFiles,
    license: hasLicenceFile
      ? { name: 'Licence file included in the package', summary: 'Kept for personal, local use only. See the Licensing files inside the package for the terms.', redistribution: 'Not for redistribution. The licence terms in the package apply.' }
      : { name: 'Licence not stated in the package', summary: 'Kept for personal, local use only.', redistribution: 'No licence file was included in the package; do not redistribute.' },
    notes,
  };
}

// ---------- 4. Storage + DB ----------
async function storeImage(buffer, { maxWidth }) {
  const processed = await processImage(buffer, { maxWidth });
  await ensureDir(mediaDir());
  const storageKey = randomUUID();
  const fileName = `${storageKey}.${processed.ext}`;
  await writeFile(mediaPath(fileName), processed.buffer, { flag: 'wx' });
  return { src: `${MEDIA_URL_PREFIX}${fileName}`, width: processed.width, height: processed.height, storageKey };
}

async function removeMedia(src) {
  if (typeof src !== 'string' || !src.startsWith(MEDIA_URL_PREFIX)) return;
  await unlink(mediaPath(src.slice(MEDIA_URL_PREFIX.length))).catch(() => {});
}

async function upsertTheme(db, record, ids, archive, images, thumb) {
  const [[existing]] = await db.query('SELECT id, thumbnail_src FROM themes WHERE slug = ?', [record.slug]);
  const today = new Date().toISOString().slice(0, 10);
  const columns = {
    status: PUBLISH && thumb && archive ? 'published' : 'draft',
    title: record.title,
    short_description: record.shortDescription,
    description: JSON.stringify(record.description),
    technology_id: ids.tech.get(record.technology),
    category_id: ids.cat.get(record.category),
    version: record.version,
    included_files: JSON.stringify(record.includedFiles),
    installation: JSON.stringify(record.installation),
    license_status: 'free',
    license_name: record.license.name,
    license_summary: record.license.summary,
    license_redistribution: record.license.redistribution,
    file_format: 'ZIP',
    content_updated_on: today,
  };
  const oldMedia = [];
  let oldArchiveKeys = [];
  await db.beginTransaction();
  try {
    let id = existing?.id;
    if (id) {
      await db.query('UPDATE themes SET ? WHERE id = ?', [columns, id]);
      const [shots] = await db.query('SELECT src FROM theme_screenshots WHERE theme_id = ?', [id]);
      oldMedia.push(existing.thumbnail_src, ...shots.map((s) => s.src));
      await db.query('DELETE FROM theme_screenshots WHERE theme_id = ?', [id]);
      await db.query('DELETE FROM theme_features WHERE theme_id = ?', [id]);
    } else {
      const [[{ next }]] = await db.query("SELECT COALESCE(MAX(CAST(SUBSTRING(public_id, 4) AS UNSIGNED)), 0) + 1 AS next FROM themes WHERE public_id LIKE 'tv-%' FOR UPDATE");
      const [result] = await db.query('INSERT INTO themes SET ?', [{ ...columns, slug: record.slug, public_id: `tv-${String(next).padStart(4, '0')}`, published_on: today }]);
      id = result.insertId;
    }
    if (record.features.length) await db.query('INSERT INTO theme_features (theme_id, position, text) VALUES ?', [record.features.map((text, i) => [id, i, text])]);
    if (thumb) await db.query('UPDATE themes SET thumbnail_src = ?, thumbnail_alt = ?, thumbnail_width = ?, thumbnail_height = ? WHERE id = ?', [thumb.thumbnail.src, `${record.title} preview`, thumb.thumbnail.width, thumb.thumbnail.height, id]);
    for (const [position, image] of images.entries()) {
      await db.query('INSERT INTO theme_screenshots SET ?', [{ theme_id: id, position, src: image.stored.src, alt: `${record.title} screenshot ${position + 1}`, width: image.stored.width, height: image.stored.height, storage_key: image.stored.storageKey }]);
    }
    if (archive && !archive.unchanged) {
      const [old] = await db.query('SELECT storage_key FROM theme_files WHERE theme_id = ?', [id]);
      oldArchiveKeys = old.map((r) => r.storage_key);
      await db.query('DELETE FROM theme_files WHERE theme_id = ?', [id]);
      await db.query('INSERT INTO theme_files SET ?', [{ theme_id: id, storage_key: archive.storageKey, original_name: archive.originalName, size_bytes: archive.size, sha256: archive.sha256, mime: 'application/zip', is_current: 1, uploaded_by: null }]);
    }
    await db.query('UPDATE themes SET file_available = ? WHERE id = ?', [archive ? 1 : 0, id]);
    await db.commit();
    await Promise.all([...oldMedia.map(removeMedia), ...oldArchiveKeys.map((key) => unlink(archivePath(key)).catch(() => {}))]);
    return { id, created: !existing, status: columns.status };
  } catch (error) {
    await db.rollback();
    throw error;
  }
}

// ---------- 5. Main ----------
const db = await mysql.createConnection(dbConfig());
const [techRows] = await db.query('SELECT id, slug FROM technologies');
const [catRows] = await db.query('SELECT id, slug, name FROM categories');
const ids = { tech: new Map(techRows.map((r) => [r.slug, r.id])), cat: new Map(catRows.map((r) => [r.slug, r.id])) };
const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'tv-import-'));
const listing = await listPackages();
const packages = dedupe(listing.packages).filter((p) => !ONLY || p.name.toLowerCase().includes(ONLY));
log(`${DRY ? '[dry run] ' : ''}${packages.length} package(s) to process, ${report.skipped.length} skipped as duplicates/folders.`);
if (!DRY) await ensureDir(archiveDir());

let index = 0;
for (const pkg of packages) {
  index += 1;
  const started = Date.now();
  if (pkg.size === 0) {
    report.skipped.push({ package: pkg.name, reason: 'empty file' });
    continue;
  }
  if (pkg.size > MAX_ARCHIVE) {
    report.skipped.push({ package: pkg.name, reason: `archive larger than ${Math.round(MAX_ARCHIVE / 1048576)} MB (${Math.round(pkg.size / 1048576)} MB) — rerun with --max-archive-mb` });
    continue;
  }
  // Copy the package out of the outer ZIP while hashing (streamed; never fully in memory).
  const storageKey = randomUUID();
  const target = DRY ? path.join(tmpDir, `${storageKey}.zip`) : `${archivePath(storageKey)}.part`;
  const hash = createHash('sha256');
  let zip;
  let kept = false;
  let failed = false;
  const storedMedia = [];
  try {
    const sourceStream = pkg.entry ? await listing.outer.streamEntry(pkg.entry) : createReadStream(pkg.file);
    sourceStream.on('data', (chunk) => hash.update(chunk));
    await pipeline(sourceStream, createWriteStream(target, { flags: 'wx', mode: 0o600 }));
    const sha256 = hash.digest('hex');
    zip = await openZip(target);
    const analysis = await analyse(zip, pkg);
    if (analysis.skip) {
      report.skipped.push({ package: pkg.name, reason: analysis.skip });
      continue;
    }
    if (!analysis.meta.technology) {
      report.skipped.push({ package: pkg.name, reason: 'could not determine the technology (no style.css, settings_schema, package.json or HTML pages)' });
      continue;
    }
    const record = buildRecord(pkg, analysis, zip);
    if (!ids.tech.has(record.technology)) {
      report.skipped.push({ package: pkg.name, reason: `technology "${record.technology}" is not in the database (run npm run db:seed)` });
      continue;
    }
    const images = await pickImages(analysis.meta);
    const row = {
      package: pkg.name, slug: record.slug, title: record.title, technology: record.technology, techEvidence: record.techEvidence, category: record.category,
      categoryNote: record.categoryNote, version: record.version || null, shortDescription: record.shortDescription, descriptionParagraphs: record.description.length,
      features: record.features.length, installationSteps: record.installation.length, includedFiles: record.includedFiles.length,
      images: images.map((i) => `${i.why}: ${i.from.split('/').slice(-2).join('/')} ${i.info.width}×${i.info.height}${i.belowAdminMinimum ? ' (below admin minimum)' : ''}`),
      wpTags: record.wpTags || undefined, placeholder: images.length === 0, sizeMB: Math.round(pkg.size / 104857.6) / 10, notes: record.notes,
    };

    if (!DRY) {
      const [[current]] = await db.query('SELECT f.sha256 FROM themes t JOIN theme_files f ON f.theme_id = t.id AND f.is_current = 1 WHERE t.slug = ?', [record.slug]);
      const unchanged = current?.sha256 === sha256;
      await zip.close();
      zip = null;
      if (unchanged) await unlink(target);
      else await rename(target, archivePath(storageKey));
      kept = !unchanged;
      const archive = { storageKey, sha256, size: pkg.size, originalName: pkg.name.replace(/[^\w.\- ()]/g, '_').slice(0, 200), unchanged };
      const stored = [];
      for (const image of images) stored.push({ ...image, stored: await storeImage(image.buffer, { maxWidth: MAX_SCREENSHOT_WIDTH }) });
      storedMedia.push(...stored.map((image) => image.stored.src));
      let placeholder = null;
      const thumbSource = stored[0] ? { thumbnail: await storeImage(stored[0].buffer, { maxWidth: MAX_THUMB_WIDTH }) } : null;
      if (thumbSource) storedMedia.push(thumbSource.thumbnail.src);
      if (!thumbSource) {
        const png = await makePlaceholder({ title: record.title, subtitle: `${TECH_NAMES[record.technology]} · ${catRows.find((c) => c.slug === record.category)?.name ?? ''}`, tmpDir });
        placeholder = { thumbnail: await storeImage(png.buffer, { maxWidth: MAX_THUMB_WIDTH }), generator: png.generator };
        storedMedia.push(placeholder.thumbnail.src);
        row.placeholderGenerator = png.generator;
      }
      const result = await upsertTheme(db, record, ids, archive, stored, thumbSource ?? placeholder);
      row.result = `${result.created ? 'created' : 'updated'} #${result.id} ${result.status}${unchanged ? ' (archive unchanged)' : ''}`;
    }
    report.themes.push(row);
    log(`[${index}/${packages.length}] ${row.title} — ${row.technology}/${row.category} v${row.version ?? '?'} imgs=${images.length}${row.placeholder ? ' (placeholder)' : ''}${row.result ? ` → ${row.result}` : ''} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
  } catch (error) {
    failed = true;
    report.skipped.push({ package: pkg.name, reason: `error: ${error.message}` });
    log(`[${index}/${packages.length}] ${pkg.name} FAILED: ${error.message}`);
  } finally {
    if (zip) await zip.close().catch(() => {});
    await unlink(target).catch(() => {});
    if (failed && kept) await unlink(archivePath(storageKey)).catch(() => {});
    if (failed) await Promise.all(storedMedia.map(removeMedia));
  }
}

await listing.close();
await rm(tmpDir, { recursive: true, force: true });
await db.end();
report.finishedAt = new Date().toISOString();
report.summary = {
  processed: report.themes.length,
  published: report.themes.filter((t) => t.result?.includes('published')).length,
  placeholders: report.themes.filter((t) => t.placeholder).length,
  skipped: report.skipped.length,
};
const reportPath = option('report') || path.join('backups', `import-report-${DRY ? 'dry-run-' : ''}${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
await ensureDir(path.dirname(path.resolve(reportPath)));
await writeFile(reportPath, JSON.stringify(report, null, 2));
log(`\nSummary: ${JSON.stringify(report.summary)}\nSkipped:`);
for (const s of report.skipped) log(`  - ${s.package}: ${s.reason}`);
log(`Report: ${reportPath}`);
if (!DRY && report.themes.length) log('Public pages are cached for up to 5 minutes; save any theme in /admin (or restart the server) to refresh immediately.');
