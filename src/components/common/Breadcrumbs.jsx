import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import JsonLd from './JsonLd';
import { breadcrumbSchema } from '@/lib/structuredData';
import styles from './Breadcrumbs.module.css';

/** items: [{ label, href? }] — the last item is the current page. */
export default function Breadcrumbs({ items, align }) {
  const centered = align === 'center';
  return (
    <nav aria-label="Breadcrumb" className={`${styles.nav} ${centered ? styles.center : ''}`}>
      <ol className={styles.list}>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={item.label} className={styles.item}>
              {isLast || !item.href ? (
                <span className={styles.current} aria-current={isLast ? 'page' : undefined}>
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} className={styles.link}>
                  {item.label}
                </Link>
              )}
              {!isLast && <ChevronRight size={14} aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
      <JsonLd data={breadcrumbSchema(items)} />
    </nav>
  );
}
