import 'server-only';
import { dialect, parseJson, query, transaction } from '@/lib/db';
import { MEDIA_URL_PREFIX } from '@/lib/storage/paths';
import { getStorage } from '@/lib/storage/driver';

/** Admin-side theme data access (includes drafts). Storage keys never leave the server. */

export async function listTaxonomyOptions() {
  const [technologies, categories] = await Promise.all([
    query('SELECT id, slug, name FROM technologies ORDER BY sort_order, name'),
    query('SELECT id, slug, name FROM categories ORDER BY sort_order, name'),
  ]);
  return { technologies, categories };
}

export async function listAdminThemes(search = '') {
  const like = `%${search.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
  return query(
    `SELECT t.id, t.slug, t.title, t.status, t.version, t.file_available, t.is_featured, t.is_trending, t.updated_at, t.download_count,
            c.name AS category_name, g.name AS technology_name
     FROM themes t JOIN categories c ON c.id = t.category_id JOIN technologies g ON g.id = t.technology_id
     WHERE (? = '' OR t.title LIKE ? OR t.slug LIKE ?)
     ORDER BY t.updated_at DESC, t.id DESC LIMIT 500`,
    [search, like, like],
  );
}

/** Full editable record for the admin edit form (plus media and current file metadata). */
export async function getAdminTheme(id) {
  const [row] = await query(
    `SELECT t.*, c.slug AS category_slug, g.slug AS technology_slug FROM themes t
     JOIN categories c ON c.id = t.category_id JOIN technologies g ON g.id = t.technology_id WHERE t.id = ?`,
    [id],
  );
  if (!row) return null;
  const [features, screenshots, files] = await Promise.all([
    query('SELECT text FROM theme_features WHERE theme_id = ? ORDER BY position, id', [id]),
    query('SELECT id, src, alt, width, height FROM theme_screenshots WHERE theme_id = ? ORDER BY position, id', [id]),
    query('SELECT original_name, size_bytes, sha256, created_at FROM theme_files WHERE theme_id = ? AND is_current = 1 ORDER BY id DESC LIMIT 1', [id]),
  ]);
  return {
    id: row.id,
    publicId: row.public_id,
    status: row.status,
    values: {
      title: row.title,
      slug: row.slug,
      shortDescription: row.short_description,
      descriptionText: parseJson(row.description, []).join('\n\n'),
      technology: row.technology_slug,
      category: row.category_slug,
      version: row.version,
      featuresText: features.map((item) => item.text).join('\n'),
      includedFilesText: parseJson(row.included_files, []).join('\n'),
      installationText: parseJson(row.installation, []).join('\n'),
      licenseStatus: row.license_status,
      licenseName: row.license_name,
      licenseSummary: row.license_summary,
      licenseRedistribution: row.license_redistribution,
      fileFormat: row.file_format,
      isFeatured: Boolean(row.is_featured),
      isTrending: Boolean(row.is_trending),
      status: row.status,
    },
    thumbnail: row.thumbnail_src ? { src: row.thumbnail_src, alt: row.thumbnail_alt, width: row.thumbnail_width, height: row.thumbnail_height } : null,
    screenshots,
    file: files[0] ? { originalName: files[0].original_name, sizeBytes: Number(files[0].size_bytes), sha256: files[0].sha256, uploadedAt: files[0].created_at } : null,
    fileAvailable: Boolean(row.file_available),
  };
}

/** Real download stats for the admin edit page: total and the most recent events. */
export async function getThemeDownloadStats(id, limit = 10) {
  const [[theme], recent, [last7]] = await Promise.all([
    query('SELECT download_count FROM themes WHERE id = ?', [id]),
    query(
      `SELECT e.created_at, e.file_version, f.original_name FROM download_events e
       LEFT JOIN theme_files f ON f.id = e.theme_file_id WHERE e.theme_id = ? ORDER BY e.id DESC LIMIT ?`,
      [id, limit],
    ),
    query('SELECT COUNT(*) AS total FROM download_events WHERE theme_id = ? AND created_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL 7 DAY)', [id]),
  ]);
  return { total: Number(theme?.download_count ?? 0), last7Days: Number(last7.total), recent };
}

export async function getThemeRef(id) {
  const [row] = await query('SELECT id, slug, title, thumbnail_src FROM themes WHERE id = ?', [id]);
  return row ?? null;
}

export async function isThemeSlugTaken(slug, exceptId = 0) {
  const rows = await query('SELECT id FROM themes WHERE slug = ? AND id <> ?', [slug, exceptId]);
  return rows.length > 0;
}

function themeColumns(values, techId, catId) {
  return {
    slug: values.slug,
    status: values.status,
    title: values.title,
    short_description: values.shortDescription,
    description: JSON.stringify(values.description),
    technology_id: techId,
    category_id: catId,
    version: values.version,
    included_files: JSON.stringify(values.includedFiles),
    installation: JSON.stringify(values.installation),
    license_status: values.licenseStatus,
    license_name: values.licenseName,
    license_summary: values.licenseSummary,
    license_redistribution: values.licenseRedistribution,
    file_format: values.fileFormat,
    is_featured: values.isFeatured ? 1 : 0,
    is_trending: values.isTrending ? 1 : 0,
  };
}

async function resolveTaxonomyIds(connection, values) {
  const [[tech]] = await connection.query('SELECT id FROM technologies WHERE slug = ?', [values.technology]);
  const [[cat]] = await connection.query('SELECT id FROM categories WHERE slug = ?', [values.category]);
  return { techId: tech.id, catId: cat.id };
}

async function replaceFeatures(connection, themeId, features) {
  await connection.query('DELETE FROM theme_features WHERE theme_id = ?', [themeId]);
  if (features.length) {
    await connection.query('INSERT INTO theme_features (theme_id, position, text) VALUES ?', [features.map((text, position) => [themeId, position, text])]);
  }
}

export async function createTheme(values) {
  return transaction(async (connection) => {
    const { techId, catId } = await resolveTaxonomyIds(connection, values);
    // Serialise public_id allocation. Postgres does not allow FOR UPDATE with aggregates, so it
    // takes a transaction-scoped advisory lock instead (released on COMMIT/ROLLBACK).
    const pg = dialect() === 'postgres';
    if (pg) await connection.query('SELECT pg_advisory_xact_lock(?)', [7305001]);
    const [[{ next }]] = await connection.query(
      `SELECT COALESCE(MAX(CAST(SUBSTRING(public_id, 4) AS UNSIGNED)), 0) + 1 AS next FROM themes WHERE public_id LIKE 'tv-%'${pg ? '' : ' FOR UPDATE'}`,
    );
    const today = new Date().toISOString().slice(0, 10);
    const [result] = await connection.query('INSERT INTO themes SET ?', [
      { ...themeColumns(values, techId, catId), public_id: `tv-${String(next).padStart(4, '0')}`, published_on: today, content_updated_on: today },
    ]);
    await replaceFeatures(connection, result.insertId, values.features);
    return result.insertId;
  });
}

export async function updateTheme(id, values) {
  await transaction(async (connection) => {
    const { techId, catId } = await resolveTaxonomyIds(connection, values);
    const today = new Date().toISOString().slice(0, 10);
    await connection.query('UPDATE themes SET ?, content_updated_on = ? WHERE id = ?', [themeColumns(values, techId, catId), today, id]);
    await replaceFeatures(connection, id, values.features);
  });
}

/** Removes a stored file and ignores "already gone". Only uploaded media (/media/…) and private archives are deleted. */
export async function removeStoredFile(kind, keyOrSrc) {
  try {
    const storage = getStorage();
    if (kind === 'archive') await storage.removeArchive(keyOrSrc);
    else if (typeof keyOrSrc === 'string' && keyOrSrc.startsWith(MEDIA_URL_PREFIX)) await storage.removeMedia(keyOrSrc.slice(MEDIA_URL_PREFIX.length));
  } catch (error) {
    if (error.code !== 'ENOENT') console.error(`[ThemeVault] Could not remove stored ${kind}: ${error.message}`);
  }
}

export async function deleteTheme(id) {
  const [theme] = await query('SELECT thumbnail_src FROM themes WHERE id = ?', [id]);
  if (!theme) return false;
  const [shots, files] = await Promise.all([
    query('SELECT src FROM theme_screenshots WHERE theme_id = ?', [id]),
    query('SELECT storage_key FROM theme_files WHERE theme_id = ?', [id]),
  ]);
  await query('DELETE FROM themes WHERE id = ?', [id]); // cascades to features, screenshots, files
  await Promise.all([
    removeStoredFile('media', theme.thumbnail_src),
    ...shots.map((shot) => removeStoredFile('media', shot.src)),
    ...files.map((file) => removeStoredFile('archive', file.storage_key)),
  ]);
  return true;
}

export async function setThumbnail(id, image) {
  const [old] = await query('SELECT thumbnail_src FROM themes WHERE id = ?', [id]);
  await query('UPDATE themes SET thumbnail_src = ?, thumbnail_alt = ?, thumbnail_width = ?, thumbnail_height = ? WHERE id = ?', [image.src, image.alt, image.width, image.height, id]);
  if (old?.thumbnail_src && old.thumbnail_src !== image.src) await removeStoredFile('media', old.thumbnail_src);
}

export async function addScreenshot(id, image) {
  const [[{ next }]] = [await query('SELECT COALESCE(MAX(position), -1) + 1 AS next FROM theme_screenshots WHERE theme_id = ?', [id])];
  await query('INSERT INTO theme_screenshots SET ?', [{ theme_id: id, position: next, src: image.src, alt: image.alt, width: image.width, height: image.height, storage_key: image.storageKey }]);
}

export async function deleteScreenshot(themeId, screenshotId) {
  const [shot] = await query('SELECT src FROM theme_screenshots WHERE id = ? AND theme_id = ?', [screenshotId, themeId]);
  if (!shot) return false;
  await query('DELETE FROM theme_screenshots WHERE id = ?', [screenshotId]);
  await removeStoredFile('media', shot.src);
  return true;
}

export async function countScreenshots(id) {
  const [row] = await query('SELECT COUNT(*) AS total FROM theme_screenshots WHERE theme_id = ?', [id]);
  return Number(row.total);
}

/** Records a newly stored archive as the current file, retires (and deletes) older ones, and marks the theme downloadable. */
export async function recordArchive(themeId, file, adminId) {
  const oldKeys = await transaction(async (connection) => {
    const [old] = await connection.query('SELECT id, storage_key FROM theme_files WHERE theme_id = ? FOR UPDATE', [themeId]);
    if (old.length) await connection.query('DELETE FROM theme_files WHERE theme_id = ?', [themeId]);
    await connection.query('INSERT INTO theme_files SET ?', [
      { theme_id: themeId, storage_key: file.storageKey, original_name: file.originalName, size_bytes: file.sizeBytes, sha256: file.sha256, mime: file.mime, is_current: 1, uploaded_by: adminId },
    ]);
    await connection.query('UPDATE themes SET file_available = 1 WHERE id = ?', [themeId]);
    return old.map((row) => row.storage_key);
  });
  await Promise.all(oldKeys.map((key) => removeStoredFile('archive', key)));
}

export async function removeArchive(themeId) {
  const files = await query('SELECT storage_key FROM theme_files WHERE theme_id = ?', [themeId]);
  await query('DELETE FROM theme_files WHERE theme_id = ?', [themeId]);
  await query('UPDATE themes SET file_available = 0 WHERE id = ?', [themeId]);
  await Promise.all(files.map((file) => removeStoredFile('archive', file.storage_key)));
}
