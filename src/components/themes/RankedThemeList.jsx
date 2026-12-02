import ThemeImage from '@/components/common/ThemeImage';
import Link from 'next/link';
import { Download } from 'lucide-react';
import { formatNumber } from '@/utils/format';
import styles from './RankedThemeList.module.css';

export default function RankedThemeList({ themes }) {
  return (
    <ol className={styles.list}>
      {themes.map((theme, index) => (
        <li key={theme.id} className={styles.item}>
          <span className={styles.rank} aria-hidden="true">
            {index + 1}
          </span>
          <ThemeImage src={theme.thumbnail.src} alt="" width={240} height={150} sizes="120px" className={styles.thumb} loading="lazy" />
          <div>
            <h3 className={styles.title}>
              <Link href={`/themes/${theme.slug}`} className={styles.link}>
                {theme.title}
              </Link>
            </h3>
            <p className={styles.sub}>
              {theme.technologyName} · {theme.categoryName}
            </p>
          </div>
          <span className={styles.count}>
            <Download size={14} aria-hidden="true" />
            {formatNumber(theme.downloads)}
            <span className="visually-hidden">{theme.downloads === 1 ? 'download' : 'downloads'}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
