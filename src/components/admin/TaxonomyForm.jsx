'use client';

import { startTransition, useActionState, useState } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import Button from '@/components/common/Button';
import { saveTaxonomyAction } from '@/app/admin/actions';
import FormField from './FormField';
import styles from './Admin.module.css';

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

/** Create/edit form for a category or technology (validated by saveTaxonomyAction). */
export default function TaxonomyForm({ kind, item = null, iconKeys, others }) {
  const initial = {
    name: item?.name ?? '',
    slug: item?.slug ?? '',
    icon: item?.icon ?? '',
    summary: item?.summary ?? '',
    description: item?.description ?? '',
    fileFormat: item?.file_format ?? 'ZIP',
    sortOrder: item?.sort_order ?? 0,
    relatedSlugs: item?.related_slugs ?? [],
  };
  const [state, formAction, pending] = useActionState(saveTaxonomyAction, { values: initial });
  const values = state?.values ?? initial;
  const errors = state?.errors ?? {};
  const [name, setName] = useState(values.name);
  const [slug, setSlug] = useState(values.slug);
  const [slugEdited, setSlugEdited] = useState(Boolean(item));
  const noun = kind === 'technology' ? 'technology' : 'category';

  // Submit manually so React doesn't reset the form (keeps selects and typed values on validation errors).
  function submitWithoutReset(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form action={formAction} onSubmit={submitWithoutReset} className={styles.form} noValidate>
      <input type="hidden" name="kind" value={kind} />
      {item && <input type="hidden" name="id" value={item.id} />}
      {state?.message && (
        <p className={`${styles.notice} ${styles.noticeError}`} role="alert" style={{ marginBottom: 0 }}>
          {state.message}
        </p>
      )}
      <section className={styles.panel}>
        <div className={`${styles.panelBody} ${styles.stack}`}>
          <div className={styles.grid2}>
            <FormField
              name="name"
              label="Name"
              value={name}
              maxLength={80}
              onChange={(event) => {
                setName(event.target.value);
                if (!slugEdited) setSlug(slugify(event.target.value));
              }}
              error={errors.name}
            />
            <FormField
              name="slug"
              label="Slug"
              value={slug}
              maxLength={80}
              onChange={(event) => {
                setSlugEdited(true);
                setSlug(event.target.value);
              }}
              hint={`URL: /${kind === 'technology' ? 'technologies' : 'categories'}/${slug || `your-${noun}`}`}
              error={errors.slug}
            />
            <FormField as="select" name="icon" label="Icon" defaultValue={values.icon} error={errors.icon}>
              <option value="">Choose…</option>
              {iconKeys.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </FormField>
            <FormField name="sortOrder" label="Sort order" type="number" min={0} max={9999} defaultValue={values.sortOrder} hint="Lower numbers come first." error={errors.sortOrder} />
            {kind === 'technology' && <FormField name="fileFormat" label="File format" defaultValue={values.fileFormat} maxLength={120} hint="e.g. ZIP (WordPress theme)" error={errors.fileFormat} />}
          </div>
          <FormField name="summary" label="Summary" defaultValue={values.summary} maxLength={255} hint="One line shown on cards and menus." error={errors.summary} />
          <FormField as="textarea" name="description" label="Description" defaultValue={values.description} rows={5} error={errors.description} />
          <fieldset className={styles.fieldset} aria-describedby={errors.relatedSlugs ? 'related-error' : undefined}>
            <legend className={styles.label}>Related {kind === 'technology' ? 'technologies' : 'categories'}</legend>
            <div className={styles.relatedGrid}>
              {others.map((other) => (
                <label key={other.slug} className={styles.check}>
                  <input type="checkbox" name="relatedSlugs" value={other.slug} defaultChecked={values.relatedSlugs.includes(other.slug)} /> {other.name}
                </label>
              ))}
            </div>
            {errors.relatedSlugs && (
              <p id="related-error" className={styles.error}>
                {errors.relatedSlugs}
              </p>
            )}
          </fieldset>
        </div>
      </section>
      <div className={styles.formActions}>
        <Button type="submit" disabled={pending} aria-busy={pending}>
          {pending ? <LoaderCircle size={18} aria-hidden="true" /> : <Save size={18} aria-hidden="true" />}
          {pending ? 'Saving…' : item ? 'Save changes' : `Create ${noun}`}
        </Button>
      </div>
    </form>
  );
}
