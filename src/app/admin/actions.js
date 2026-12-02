'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isDbConfigured } from '@/lib/db';
import { attemptLogin } from '@/lib/auth/login';
import { destroySession, requireAdmin } from '@/lib/auth/session';
import { parseTaxonomyForm, parseThemeForm } from '@/services/admin/validation';
import {
  createTheme,
  deleteScreenshot,
  deleteTheme,
  getThemeRef,
  isThemeSlugTaken,
  listTaxonomyOptions,
  removeArchive,
  updateTheme,
} from '@/services/admin/themeAdmin';
import { listProviders } from '@/services/ads/registry';
import { saveAdSettings } from '@/services/ads/settings';
import { parseAdSettingsForm } from '@/services/ads/validation';
import { deleteTaxonomyItem, isTaxonomySlugTaken, listTaxonomy, saveTaxonomyItem } from '@/services/admin/taxonomyAdmin';

/*
 * Admin Server Actions. Every action re-checks the session against the database
 * (requireAdmin) and validates input on the server. Next.js rejects Server Action
 * requests whose Origin does not match the host (CSRF), and the session cookie is SameSite=Lax.
 */

const toId = (value) => {
  const id = Number.parseInt(String(value ?? ''), 10);
  return Number.isInteger(id) && id > 0 ? id : 0;
};

/** Public pages are cached; refresh them after any catalog change. */
const refreshPublicSite = () => revalidatePath('/', 'layout');

function safeNext(value) {
  const next = String(value || '');
  return next.startsWith('/admin') && !next.startsWith('//') && !next.includes('\\') && !next.startsWith('/admin/login') ? next : '/admin/themes';
}

export async function loginAction(_previous, formData) {
  if (!isDbConfigured()) return { error: 'The database is not configured yet. See README › Phase 2 setup.' };
  const email = String(formData.get('email') || '');
  const result = await attemptLogin(email, formData.get('password'));
  if (!result.ok) return { error: result.error, email };
  redirect(safeNext(formData.get('next')));
}

export async function logoutAction() {
  await destroySession();
  redirect('/admin/login');
}

export async function saveThemeAction(_previous, formData) {
  await requireAdmin();
  const id = toId(formData.get('id'));
  const { technologies, categories } = await listTaxonomyOptions();
  const { values, errors } = parseThemeForm(formData, { technologySlugs: technologies.map((t) => t.slug), categorySlugs: categories.map((c) => c.slug) });

  if (!errors.slug && (await isThemeSlugTaken(values.slug, id))) errors.slug = 'Another theme already uses this slug.';
  let existing = null;
  if (id) {
    existing = await getThemeRef(id);
    if (!existing) return { errors: { form: 'This theme no longer exists.' }, values };
  }
  if (values.status === 'published' && !existing?.thumbnail_src) {
    errors.status = id ? 'Upload a thumbnail before publishing.' : 'Save as a draft first, upload a thumbnail, then publish.';
  }
  if (Object.keys(errors).length) return { errors, values, message: 'Please fix the highlighted fields.' };

  if (id) {
    await updateTheme(id, values);
    refreshPublicSite();
    return { values, saved: true, message: 'Changes saved.' };
  }
  const newId = await createTheme(values);
  refreshPublicSite();
  redirect(`/admin/themes/${newId}?created=1`);
}

export async function deleteThemeAction(formData) {
  await requireAdmin();
  const id = toId(formData.get('id'));
  if (id) await deleteTheme(id);
  refreshPublicSite();
  redirect('/admin/themes?deleted=1');
}

export async function deleteScreenshotAction(formData) {
  await requireAdmin();
  const themeId = toId(formData.get('themeId'));
  await deleteScreenshot(themeId, toId(formData.get('screenshotId')));
  refreshPublicSite();
  revalidatePath(`/admin/themes/${themeId}`);
}

export async function removeArchiveAction(formData) {
  await requireAdmin();
  const themeId = toId(formData.get('themeId'));
  if (themeId) await removeArchive(themeId);
  refreshPublicSite();
  revalidatePath(`/admin/themes/${themeId}`);
}

const KIND_PATH = { category: '/admin/categories', technology: '/admin/technologies' };

export async function saveTaxonomyAction(_previous, formData) {
  await requireAdmin();
  const kind = formData.get('kind') === 'technology' ? 'technology' : 'category';
  const id = toId(formData.get('id'));
  const all = await listTaxonomy(kind);
  const { values, errors } = parseTaxonomyForm(formData, { kind, allSlugs: all.map((item) => item.slug) });
  if (!errors.slug && (await isTaxonomySlugTaken(kind, values.slug, id))) errors.slug = 'This slug is already used.';
  if (Object.keys(errors).length) return { errors, values, message: 'Please fix the highlighted fields.' };
  await saveTaxonomyItem(kind, id, values);
  refreshPublicSite();
  redirect(`${KIND_PATH[kind]}?saved=1`);
}

export async function deleteTaxonomyAction(formData) {
  await requireAdmin();
  const kind = formData.get('kind') === 'technology' ? 'technology' : 'category';
  const result = await deleteTaxonomyItem(kind, toId(formData.get('id')));
  if (!result.ok) redirect(`${KIND_PATH[kind]}?error=${result.code}`);
  refreshPublicSite();
  redirect(`${KIND_PATH[kind]}?deleted=1`);
}

export async function saveAdSettingsAction(_previous, formData) {
  const admin = await requireAdmin();
  const { values, errors } = parseAdSettingsForm(formData, listProviders());
  if (Object.keys(errors).length) return { errors, values, message: 'Please fix the highlighted fields.' };
  await saveAdSettings(values, admin.id);
  refreshPublicSite();
  return { values, saved: true, message: 'Ad settings saved. Public pages refresh within a few seconds.' };
}
