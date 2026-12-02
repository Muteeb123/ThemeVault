import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Pencil, Plus } from 'lucide-react';
import { ButtonLink } from '@/components/common/Button';
import Icon from '@/components/common/Icon';
import ConfirmDelete from './ConfirmDelete';
import TaxonomyForm from './TaxonomyForm';
import { deleteTaxonomyAction } from '@/app/admin/actions';
import { ICON_KEYS } from '@/services/admin/validation';
import { getTaxonomyItem, listTaxonomy } from '@/services/admin/taxonomyAdmin';
import styles from './Admin.module.css';

const LABELS = {
  category: { plural: 'Categories', singular: 'category', path: '/admin/categories' },
  technology: { plural: 'Technologies', singular: 'technology', path: '/admin/technologies' },
};

const ERRORS = {
  'in-use': 'This item is still used by one or more themes. Move those themes to another one first.',
  'not-found': 'That item no longer exists.',
};

/** Shared list page for categories and technologies. */
export async function TaxonomyListPage({ kind, searchParams }) {
  const label = LABELS[kind];
  const [items, { saved, deleted, error }] = await Promise.all([listTaxonomy(kind), searchParams]);
  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>{label.plural}</h1>
          <p className={styles.pageLead}>Items in use by a theme cannot be deleted.</p>
        </div>
        <ButtonLink href={`${label.path}/new`}>
          <Plus size={18} aria-hidden="true" /> New {label.singular}
        </ButtonLink>
      </div>
      {(saved || deleted) && (
        <p className={`${styles.notice} ${styles.noticeSuccess}`} role="status">
          {saved ? 'Saved.' : 'Deleted.'}
        </p>
      )}
      {ERRORS[error] && (
        <p className={`${styles.notice} ${styles.noticeError}`} role="alert">
          {ERRORS[error]}
        </p>
      )}
      <section className={styles.panel} aria-label={`${label.plural} list`}>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col" className={styles.hideSm}>
                  Summary
                </th>
                <th scope="col">Themes</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <Link href={`${label.path}/${item.id}`} className={styles.cellTitle} style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                      <Icon name={item.icon} size={16} aria-hidden="true" />
                      {item.name}
                    </Link>
                    <span className={styles.cellSub}>/{item.slug}</span>
                  </td>
                  <td className={styles.hideSm}>{item.summary}</td>
                  <td>{item.theme_count}</td>
                  <td>
                    <div className={styles.rowActions}>
                      <Link href={`${label.path}/${item.id}`} className={styles.textButton} aria-label={`Edit ${item.name}`}>
                        <Pencil size={15} aria-hidden="true" />
                      </Link>
                      <ConfirmDelete
                        compact
                        action={deleteTaxonomyAction}
                        fields={{ kind, id: item.id }}
                        title={`Delete “${item.name}”?`}
                        description={item.theme_count ? `It is used by ${item.theme_count} theme${item.theme_count === 1 ? '' : 's'}, so it can’t be deleted until they are moved.` : 'This cannot be undone.'}
                        confirmLabel="Delete"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!items.length && <p className={styles.empty}>Nothing here yet.</p>}
      </section>
    </>
  );
}

/** Shared create/edit page. Pass `id` for edit. */
export async function TaxonomyEditPage({ kind, id = null }) {
  const label = LABELS[kind];
  const numericId = id == null ? null : Number.parseInt(id, 10);
  if (id != null && (!Number.isInteger(numericId) || numericId < 1)) notFound();
  const [item, all] = await Promise.all([numericId ? getTaxonomyItem(kind, numericId) : null, listTaxonomy(kind)]);
  if (numericId && !item) notFound();
  const others = all.filter((other) => other.id !== item?.id).map((other) => ({ slug: other.slug, name: other.name }));
  return (
    <>
      <Link href={label.path} className={styles.backLink}>
        <ArrowLeft size={15} aria-hidden="true" /> All {label.plural.toLowerCase()}
      </Link>
      <div className={styles.pageHead}>
        <h1 className={styles.pageTitle}>{item ? item.name : `New ${label.singular}`}</h1>
      </div>
      <TaxonomyForm kind={kind} item={item} iconKeys={ICON_KEYS} others={others} />
    </>
  );
}
