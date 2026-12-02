import Link from 'next/link';
import Badge from '@/components/common/Badge';
import DownloadButton from './DownloadButton';
import { adModes, getAdSettings } from '@/services/ads/settings';
import { formatDate, formatFileSize, pluralize } from '@/utils/format';
import styles from './DownloadPanel.module.css';

export default async function DownloadPanel({ theme }) {
  const adMode = adModes(await getAdSettings()).download;
  const rows = [
    { label: 'Technology', value: <Link href={`/technologies/${theme.technology}`}>{theme.technologyName}</Link> },
    { label: 'Category', value: <Link href={`/categories/${theme.category}`}>{theme.categoryName}</Link> },
    theme.version && { label: 'Version', value: theme.version },
    { label: 'Last updated', value: <time dateTime={theme.updatedAt}>{formatDate(theme.updatedAt)}</time> },
    { label: 'File format', value: theme.file.format },
    { label: 'File size', value: formatFileSize(theme.file.sizeBytes) ?? 'Not available yet' },
    { label: 'Downloads', value: theme.downloads > 0 ? pluralize(theme.downloads, 'download') : 'None yet' },
    { label: 'License', value: <a href="#license">{theme.license.name}</a> },
  ].filter(Boolean);

  return (
    <div className={styles.panel}>
      <div className={styles.free}>
        <span className={styles.freeLabel}>Free download</span>
        <Badge variant="accent">{theme.license.status === 'open-source' ? 'Open source' : 'Free license'}</Badge>
      </div>
      <DownloadButton slug={theme.slug} themeTitle={theme.title} adMode={adMode} />
      <dl className={styles.list}>
        {rows.map(({ label, value }) => (
          <div key={label} className={styles.row}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.note}>Downloads are checked on the server. No account required.</p>
    </div>
  );
}
