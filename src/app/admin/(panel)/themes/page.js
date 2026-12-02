import Link from 'next/link';
import { Pencil, Plus, Search } from 'lucide-react';
import { ButtonLink } from '@/components/common/Button';
import ConfirmDelete from '@/components/admin/ConfirmDelete';
import { deleteThemeAction } from '@/app/admin/actions';
import { listAdminThemes } from '@/services/admin/themeAdmin';
import styles from '@/components/admin/Admin.module.css';

export const metadata = { title: 'Themes' };

export default async function AdminThemesPage({ searchParams }) {
  const { q = '', deleted } = await searchParams;
  const search = typeof q === 'string' ? q.trim().slice(0, 100) : '';
  const themes = await listAdminThemes(search);

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>Themes</h1>
          <p className={styles.pageLead}>Drafts are hidden from the public site until published.</p>
        </div>
        <ButtonLink href="/admin/themes/new">
          <Plus size={18} aria-hidden="true" />
          New theme
        </ButtonLink>
      </div>

      {deleted && (
        <p className={`${styles.notice} ${styles.noticeSuccess}`} role="status">
          Theme deleted.
        </p>
      )}

      <section className={styles.panel} aria-label="Theme list">
        <div className={styles.toolbar}>
          <form className={styles.searchForm} role="search" action="/admin/themes">
            <label htmlFor="admin-theme-search" className="visually-hidden">
              Search themes
            </label>
            <input id="admin-theme-search" name="q" type="search" defaultValue={search} placeholder="Search by title or slug" className={styles.input} maxLength={100} />
            <button type="submit" className={styles.textButton}>
              <Search size={15} aria-hidden="true" />
              Search
            </button>
          </form>
          <p className={styles.count}>
            {themes.length} {themes.length === 1 ? 'theme' : 'themes'}
            {search && ` matching “${search}”`}
          </p>
        </div>

        {themes.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Theme</th>
                  <th scope="col">Technology</th>
                  <th scope="col" className={styles.hideSm}>
                    Category
                  </th>
                  <th scope="col">Status</th>
                  <th scope="col" className={styles.hideSm}>
                    File
                  </th>
                  <th scope="col">Downloads</th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {themes.map((theme) => (
                  <tr key={theme.id}>
                    <td>
                      <Link href={`/admin/themes/${theme.id}`} className={styles.cellTitle}>
                        {theme.title}
                      </Link>
                      <span className={styles.cellSub}>
                        /{theme.slug} · v{theme.version}
                        {theme.is_featured ? ' · Featured' : ''}
                        {theme.is_trending ? ' · Trending' : ''}
                      </span>
                    </td>
                    <td>{theme.technology_name}</td>
                    <td className={styles.hideSm}>{theme.category_name}</td>
                    <td>
                      <span className={`${styles.status} ${theme.status === 'published' ? styles.statusPublished : ''}`}>{theme.status === 'published' ? 'Published' : 'Draft'}</span>
                    </td>
                    <td className={styles.hideSm}>{theme.file_available ? 'Uploaded' : '—'}</td>
                    <td>{theme.download_count.toLocaleString('en-US')}</td>
                    <td>
                      <div className={styles.rowActions}>
                        <Link href={`/admin/themes/${theme.id}`} className={styles.textButton} aria-label={`Edit ${theme.title}`}>
                          <Pencil size={15} aria-hidden="true" />
                        </Link>
                        <ConfirmDelete
                          compact
                          action={deleteThemeAction}
                          fields={{ id: theme.id }}
                          title={`Delete “${theme.title}”?`}
                          description="This permanently removes the theme, its uploaded screenshots and its archive file. This cannot be undone."
                          confirmLabel="Delete theme"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.empty}>{search ? 'No themes match your search.' : 'No themes yet. Create the first one.'}</p>
        )}
      </section>
    </>
  );
}
