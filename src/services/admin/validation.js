import 'server-only';
import { icons } from '@/components/common/icons';

/** Server-side validation for admin forms. Returns { values, errors }; errors is keyed by field. */

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ICON_KEYS = Object.keys(icons);

export function slugify(text) {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
    .replace(/-+$/g, '');
}

const text = (formData, key) => String(formData.get(key) ?? '').replace(/\r\n/g, '\n').trim();
const lines = (value) => value.split('\n').map((line) => line.trim()).filter(Boolean);
const paragraphs = (value) => value.split(/\n\s*\n/).map((part) => part.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);

function checkText(errors, key, value, { label, min = 1, max }) {
  if (value.length < min) errors[key] = min === 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`;
  else if (value.length > max) errors[key] = `${label} must be ${max} characters or fewer.`;
}

function checkList(errors, key, list, { label, min = 0, maxItems, maxLength = 255 }) {
  if (list.length < min) errors[key] = `Add at least ${min} ${label.toLowerCase()} (one per line).`;
  else if (list.length > maxItems) errors[key] = `${label}: ${maxItems} lines at most.`;
  else if (list.some((item) => item.length > maxLength)) errors[key] = `${label}: each line must be ${maxLength} characters or fewer.`;
}

function checkSlug(errors, slug) {
  if (!slug) errors.slug = 'Slug is required.';
  else if (slug.length > 100 || !SLUG_PATTERN.test(slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens (e.g. aurora-store).';
}

export function parseThemeForm(formData, { technologySlugs, categorySlugs }) {
  const errors = {};
  const title = text(formData, 'title');
  const values = {
    title,
    slug: text(formData, 'slug') || slugify(title),
    shortDescription: text(formData, 'shortDescription'),
    descriptionText: text(formData, 'description'),
    technology: text(formData, 'technology'),
    category: text(formData, 'category'),
    version: text(formData, 'version'),
    featuresText: text(formData, 'features'),
    includedFilesText: text(formData, 'includedFiles'),
    installationText: text(formData, 'installation'),
    licenseStatus: text(formData, 'licenseStatus'),
    licenseName: text(formData, 'licenseName'),
    licenseSummary: text(formData, 'licenseSummary'),
    licenseRedistribution: text(formData, 'licenseRedistribution'),
    fileFormat: text(formData, 'fileFormat') || 'ZIP',
    isFeatured: formData.get('isFeatured') === 'on',
    isTrending: formData.get('isTrending') === 'on',
    status: text(formData, 'status') === 'published' ? 'published' : 'draft',
  };
  values.description = paragraphs(values.descriptionText);
  values.features = lines(values.featuresText);
  values.includedFiles = lines(values.includedFilesText);
  values.installation = lines(values.installationText);

  checkText(errors, 'title', title, { label: 'Title', min: 2, max: 120 });
  checkSlug(errors, values.slug);
  checkText(errors, 'shortDescription', values.shortDescription, { label: 'Short description', min: 20, max: 255 });
  if (!values.description.length) errors.description = 'Description is required.';
  else if (values.description.length > 12 || values.descriptionText.length > 8000) errors.description = 'Description is too long (12 paragraphs / 8,000 characters at most).';
  if (!technologySlugs.includes(values.technology)) errors.technology = 'Choose a technology.';
  if (!categorySlugs.includes(values.category)) errors.category = 'Choose a category.';
  if (values.version && !/^\d{1,3}(\.\d{1,4}){1,3}$/.test(values.version)) errors.version = 'Use a version like 1.0.0 (or leave empty).';
  checkList(errors, 'features', values.features, { label: 'Features', maxItems: 30 });
  checkList(errors, 'includedFiles', values.includedFiles, { label: 'Included files', min: 1, maxItems: 30 });
  checkList(errors, 'installation', values.installation, { label: 'Installation steps', maxItems: 20, maxLength: 500 });
  if (!['free', 'open-source'].includes(values.licenseStatus)) errors.licenseStatus = 'Choose a license type.';
  checkText(errors, 'licenseName', values.licenseName, { label: 'License name', max: 120 });
  checkText(errors, 'licenseSummary', values.licenseSummary, { label: 'License summary', max: 255 });
  checkText(errors, 'licenseRedistribution', values.licenseRedistribution, { label: 'Redistribution terms', max: 2000 });
  checkText(errors, 'fileFormat', values.fileFormat, { label: 'File format', max: 40 });

  return { values, errors };
}

export function parseTaxonomyForm(formData, { kind, allSlugs }) {
  const errors = {};
  const name = text(formData, 'name');
  const related = formData.getAll('relatedSlugs').map(String);
  const values = {
    name,
    slug: text(formData, 'slug') || slugify(name),
    icon: text(formData, 'icon'),
    summary: text(formData, 'summary'),
    description: text(formData, 'description'),
    fileFormat: text(formData, 'fileFormat') || 'ZIP',
    sortOrder: Number.parseInt(text(formData, 'sortOrder') || '0', 10),
    relatedSlugs: [...new Set(related)],
  };
  checkText(errors, 'name', name, { label: 'Name', min: 2, max: 80 });
  checkSlug(errors, values.slug);
  if (values.slug.length > 80) errors.slug = 'Slug must be 80 characters or fewer.';
  if (!ICON_KEYS.includes(values.icon)) errors.icon = 'Choose an icon.';
  checkText(errors, 'summary', values.summary, { label: 'Summary', min: 10, max: 255 });
  checkText(errors, 'description', values.description, { label: 'Description', min: 20, max: 4000 });
  if (kind === 'technology') checkText(errors, 'fileFormat', values.fileFormat, { label: 'File format', max: 120 });
  if (!Number.isInteger(values.sortOrder) || values.sortOrder < 0 || values.sortOrder > 9999) errors.sortOrder = 'Use a whole number from 0 to 9999.';
  if (values.relatedSlugs.some((slug) => !allSlugs.includes(slug) || slug === values.slug)) errors.relatedSlugs = 'Choose related items from the list.';
  if (values.relatedSlugs.length > 6) errors.relatedSlugs = 'Choose up to 6 related items.';
  return { values, errors };
}
