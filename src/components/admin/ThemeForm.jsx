'use client';

import { startTransition, useActionState, useState } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import Button from '@/components/common/Button';
import { saveThemeAction } from '@/app/admin/actions';
import FormField from './FormField';
import styles from './Admin.module.css';

const slugify = (text) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);

const EMPTY = {
  title: '',
  slug: '',
  shortDescription: '',
  descriptionText: '',
  technology: '',
  category: '',
  version: '1.0.0',
  featuresText: '',
  includedFilesText: '',
  installationText: '',
  licenseStatus: 'free',
  licenseName: 'ThemeVault Free License',
  licenseSummary: 'Free for personal and commercial projects, including client work.',
  licenseRedistribution: '',
  fileFormat: 'ZIP',
  isFeatured: false,
  isTrending: false,
  status: 'draft',
};

/**
 * Create/edit form for a theme. Validation runs on the server (saveThemeAction);
 * the form keeps the submitted values and shows field errors.
 */
export default function ThemeForm({ themeId = null, initialValues = EMPTY, technologies, categories, hasThumbnail = false }) {
  const [state, formAction, pending] = useActionState(saveThemeAction, { values: initialValues });
  const values = state?.values ?? initialValues;
  const errors = state?.errors ?? {};
  const [title, setTitle] = useState(values.title);
  const [slug, setSlug] = useState(values.slug);
  const [slugEdited, setSlugEdited] = useState(Boolean(themeId));

  // Submit manually so React doesn't reset the form (keeps selects and typed values on validation errors).
  function submitWithoutReset(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form action={formAction} onSubmit={submitWithoutReset} className={styles.form} noValidate>
      {themeId && <input type="hidden" name="id" value={themeId} />}

      {(state?.message || errors.form) && (
        <p className={`${styles.notice} ${state?.saved ? styles.noticeSuccess : styles.noticeError}`} role={state?.saved ? 'status' : 'alert'} style={{ marginBottom: 0 }}>
          {errors.form || state.message}
        </p>
      )}

      <section className={styles.panel}>
        <div className={`${styles.panelBody} ${styles.stack}`}>
          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>Basics</legend>
            <div className={styles.grid2}>
              <FormField
                name="title"
                label="Title"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  if (!slugEdited) setSlug(slugify(event.target.value));
                }}
                maxLength={120}
                required
                error={errors.title}
              />
              <FormField
                name="slug"
                label="Slug"
                value={slug}
                onChange={(event) => {
                  setSlugEdited(true);
                  setSlug(event.target.value);
                }}
                maxLength={100}
                hint={`URL: /themes/${slug || 'your-theme'}`}
                error={errors.slug}
              />
            </div>
            <FormField name="shortDescription" label="Short description" defaultValue={values.shortDescription} maxLength={255} hint="One sentence shown on cards and in search results (20–255 characters)." error={errors.shortDescription} />
            <FormField as="textarea" name="description" label="Description" defaultValue={values.descriptionText} rows={6} hint="Separate paragraphs with a blank line." error={errors.description} />
            <div className={styles.grid2}>
              <FormField as="select" name="technology" label="Technology" defaultValue={values.technology} error={errors.technology}>
                <option value="">Choose…</option>
                {technologies.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </FormField>
              <FormField as="select" name="category" label="Category" defaultValue={values.category} error={errors.category}>
                <option value="">Choose…</option>
                {categories.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </FormField>
              <FormField name="version" label="Version" defaultValue={values.version} maxLength={20} hint="e.g. 1.0.0 — leave empty if unknown" error={errors.version} />
              <FormField name="fileFormat" label="File format" defaultValue={values.fileFormat} maxLength={40} error={errors.fileFormat} />
            </div>
          </fieldset>

          <hr className={styles.divider} />

          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>Details</legend>
            <FormField as="textarea" name="features" label="Features" defaultValue={values.featuresText} rows={6} hint="One feature per line." error={errors.features} />
            <div className={styles.grid2}>
              <FormField as="textarea" name="includedFiles" label="Included files" defaultValue={values.includedFilesText} rows={5} hint="One item per line." error={errors.includedFiles} />
              <FormField as="textarea" name="installation" label="Installation steps" defaultValue={values.installationText} rows={5} hint="One step per line. Wrap commands in `backticks`." error={errors.installation} />
            </div>
          </fieldset>

          <hr className={styles.divider} />

          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>License</legend>
            <div className={styles.grid2}>
              <FormField as="select" name="licenseStatus" label="License type" defaultValue={values.licenseStatus} error={errors.licenseStatus}>
                <option value="free">Free</option>
                <option value="open-source">Open source</option>
              </FormField>
              <FormField name="licenseName" label="License name" defaultValue={values.licenseName} maxLength={120} error={errors.licenseName} />
            </div>
            <FormField name="licenseSummary" label="License summary" defaultValue={values.licenseSummary} maxLength={255} error={errors.licenseSummary} />
            <FormField as="textarea" name="licenseRedistribution" label="Redistribution terms" defaultValue={values.licenseRedistribution} rows={3} error={errors.licenseRedistribution} />
          </fieldset>

          <hr className={styles.divider} />

          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>Visibility</legend>
            <div className={styles.grid2}>
              <FormField
                as="select"
                name="status"
                label="Status"
                defaultValue={values.status}
                hint={hasThumbnail ? 'Published themes appear on the public site.' : 'Upload a thumbnail before publishing.'}
                error={errors.status}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </FormField>
              <div className={styles.field}>
                <span className={styles.label}>Highlights</span>
                <div className={styles.checkRow}>
                  <label className={styles.check}>
                    <input type="checkbox" name="isFeatured" defaultChecked={values.isFeatured} /> Featured
                  </label>
                  <label className={styles.check}>
                    <input type="checkbox" name="isTrending" defaultChecked={values.isTrending} /> Trending
                  </label>
                </div>
              </div>
            </div>
          </fieldset>
        </div>
      </section>

      <div className={styles.formActions}>
        <Button type="submit" disabled={pending} aria-busy={pending}>
          {pending ? <LoaderCircle size={18} aria-hidden="true" /> : <Save size={18} aria-hidden="true" />}
          {pending ? 'Saving…' : themeId ? 'Save changes' : 'Create theme'}
        </Button>
        {!themeId && <p className={styles.formMessage}>You can add images and the ZIP file after creating the theme.</p>}
      </div>
    </form>
  );
}
