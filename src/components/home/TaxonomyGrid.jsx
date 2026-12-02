import Link from 'next/link';
import { pluralize } from '@/utils/format';
import styles from './TaxonomyGrid.module.css';

/** Grid of categories or technologies. `basePath` is /categories or /technologies. */
export default function TaxonomyGrid({ items, basePath, compact = false, minWidth, headingLevel: Heading = 'h3', plain = false }) {
  return (
    <ul
      className={`${styles.grid} ${compact ? styles.compact : ''} ${plain ? styles.plain : ''}`}
      style={minWidth ? { '--min': minWidth } : undefined}
    >
      {items.map((item) => {
        const empty = !item.themeCount;
        return (
          <li key={item.slug} className={plain && empty ? styles.empty : undefined}>
            <div className={styles.card}>
              <div className={styles.text}>
                <Heading className={styles.name}>
                  <Link href={`${basePath}/${item.slug}`} className={styles.link}>
                    {item.name}
                  </Link>
                </Heading>
                {compact && <span className={styles.count}>{item.themeCount}</span>}
                <p className={styles.summary}>{item.summary}</p>
                {!compact && <span className={styles.count}>{pluralize(item.themeCount, 'theme')}</span>}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
