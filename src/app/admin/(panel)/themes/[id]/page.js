import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import ArchiveUploader from '@/components/admin/ArchiveUploader';
import ConfirmDelete from '@/components/admin/ConfirmDelete';
import ImageUploader from '@/components/admin/ImageUploader';
import ThemeForm from '@/components/admin/ThemeForm';
import { deleteScreenshotAction, deleteThemeAction, removeArchiveAction } from '@/app/admin/actions';
import { MAX_IMAGE_BYTES, maxArchiveBytes } from '@/lib/storage/paths';
import { getAdminTheme, getThemeDownloadStats, listTaxonomyOptions } from '@/services/admin/themeAdmin';
import styles from '@/components/admin/Admin.module.css';

export const metadata = { title: 'Edit theme' };

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export default async function EditThemePage({ params, searchParams }) {
  const id = Number.parseInt((await params).id, 10);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [theme, options, { created }, downloads] = await Promise.all([getAdminTheme(id), listTaxonomyOptions(), searchParams, getThemeDownloadStats(id)]);
  if (!theme) notFound();
  const imageMb = Math.round(MAX_IMAGE_BYTES() / 1048576);
  const archiveMb = Math.round(maxArchiveBytes() / 1048576);

  return (
    <>
      <Link href="/admin/themes" className={styles.backLink}>
        <ArrowLeft size={15} aria-hidden="true" /> All themes
      </Link>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>{theme.values.title}</h1>
          <p className={styles.pageLead}>
            {theme.publicId} · {theme.status === 'published' ? 'Published' : 'Draft'}
          </p>
        </div>
        <div className={styles.formActions}>
          {theme.status === 'published' && (
            <Link href={`/themes/${theme.values.slug}`} className={styles.textButton} target="_blank" rel="noopener">
              <ExternalLink size={15} aria-hidden="true" /> View on site
            </Link>
          )}
          <ConfirmDelete
            action={deleteThemeAction}
            fields={{ id: theme.id }}
            title={`Delete “${theme.values.title}”?`}
            description="This permanently removes the theme, its uploaded screenshots and its archive file. This cannot be undone."
            triggerLabel="Delete theme"
            confirmLabel="Delete theme"
          />
        </div>
      </div>

      {created && (
        <p className={`${styles.notice} ${styles.noticeSuccess}`} role="status">
          Theme created as a draft. Upload a thumbnail, screenshots and the ZIP file, then publish.
        </p>
      )}

      <div className={styles.stack}>
        <ThemeForm themeId={theme.id} initialValues={theme.values} technologies={options.technologies} categories={options.categories} hasThumbnail={Boolean(theme.thumbnail)} />

        <section className={styles.panel} aria-labelledby="media-title">
          <div className={styles.panelBody}>
            <h2 id="media-title" className={styles.panelTitle}>
              Thumbnail
            </h2>
            <p className={styles.panelLead}>Shown on theme cards. Required before publishing.</p>
            {theme.thumbnail && (
              <div className={styles.thumbPreview}>
                <Image src={theme.thumbnail.src} alt={theme.thumbnail.alt || ''} width={theme.thumbnail.width} height={theme.thumbnail.height} sizes="360px" />
              </div>
            )}
            <ImageUploader themeId={theme.id} kind="thumbnail" maxMb={imageMb} />
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="shots-title">
          <div className={styles.panelBody}>
            <h2 id="shots-title" className={styles.panelTitle}>
              Screenshots
            </h2>
            <p className={styles.panelLead}>Shown in the gallery on the theme page, in this order. Up to 12.</p>
            {theme.screenshots.length > 0 && (
              <ul className={styles.mediaGrid} role="list">
                {theme.screenshots.map((shot, index) => (
                  <li key={shot.id} className={styles.mediaItem}>
                    <Image src={shot.src} alt={shot.alt} width={shot.width} height={shot.height} sizes="200px" />
                    <div className={styles.mediaMeta}>
                      <span>
                        #{index + 1} · {shot.width}×{shot.height}
                      </span>
                      <ConfirmDelete
                        compact
                        action={deleteScreenshotAction}
                        fields={{ themeId: theme.id, screenshotId: shot.id }}
                        title={`Remove screenshot #${index + 1}?`}
                        description="The image is removed from the gallery. Uploaded files are deleted from storage."
                        confirmLabel="Remove"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <ImageUploader themeId={theme.id} kind="screenshot" maxMb={imageMb} />
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="archive-title">
          <div className={styles.panelBody}>
            <h2 id="archive-title" className={styles.panelTitle}>
              Theme archive
            </h2>
            <p className={styles.panelLead}>The downloadable ZIP. It is stored privately and is never reachable by a public URL.</p>
            {theme.file ? (
              <dl className={styles.fileFacts}>
                <dt>File</dt>
                <dd>{theme.file.originalName}</dd>
                <dt>Size</dt>
                <dd>{formatBytes(theme.file.sizeBytes)}</dd>
                <dt>SHA-256</dt>
                <dd className={styles.mono}>{theme.file.sha256}</dd>
                <dt>Uploaded</dt>
                <dd>{theme.file.uploadedAt}</dd>
              </dl>
            ) : (
              <p className={styles.formMessage} style={{ marginBottom: 'var(--space-4)' }}>
                No archive uploaded yet. Visitors see “File not found” until one is uploaded.
              </p>
            )}
            <ArchiveUploader themeId={theme.id} maxMb={archiveMb} hasFile={Boolean(theme.file)} />
            {theme.file && (
              <div style={{ marginTop: 'var(--space-4)' }}>
                <ConfirmDelete
                  action={removeArchiveAction}
                  fields={{ themeId: theme.id }}
                  title="Remove the archive?"
                  description="The ZIP is deleted from private storage and the theme is marked as not downloadable."
                  triggerLabel="Remove archive"
                  confirmLabel="Remove archive"
                />
              </div>
            )}
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="downloads-title">
          <div className={styles.panelBody}>
            <h2 id="downloads-title" className={styles.panelTitle}>
              Downloads
            </h2>
            <p className={styles.panelLead}>
              Real, completed downloads: <strong>{downloads.total.toLocaleString('en-US')}</strong> total · {downloads.last7Days.toLocaleString('en-US')} in the last 7 days.
            </p>
            {downloads.recent.length ? (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <caption className="visually-hidden">Most recent downloads</caption>
                  <thead>
                    <tr>
                      <th scope="col">Time (UTC)</th>
                      <th scope="col">Version</th>
                      <th scope="col">File</th>
                    </tr>
                  </thead>
                  <tbody>
                    {downloads.recent.map((event, index) => (
                      <tr key={`${event.created_at}-${index}`}>
                        <td>{event.created_at}</td>
                        <td>{event.file_version ? `v${event.file_version}` : '—'}</td>
                        <td>{event.original_name ?? 'Replaced file'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className={styles.formMessage}>No downloads yet.</p>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
