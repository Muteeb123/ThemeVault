import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buildCatalogHref } from '@/lib/catalogParams';
import styles from './Pagination.module.css';

/** Crawlable pagination with rel=prev/next hints for search engines. */
export default function Pagination({ basePath, params, page, totalPages }) {
  if (totalPages <= 1) return null;
  const hrefFor = (target) => buildCatalogHref(basePath, params, { page: target });
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav className={styles.nav} aria-label="Pagination">
      {page > 1 && <link rel="prev" href={hrefFor(page - 1)} />}
      {page < totalPages && <link rel="next" href={hrefFor(page + 1)} />}
      <ul className={styles.list}>
        <li>
          {page > 1 ? (
            <Link href={hrefFor(page - 1)} className={styles.link} rel="prev">
              <ChevronLeft size={16} aria-hidden="true" />
              Prev
            </Link>
          ) : (
            <span className={`${styles.link} ${styles.disabled}`} aria-disabled="true">
              <ChevronLeft size={16} aria-hidden="true" />
              Prev
            </span>
          )}
        </li>
        {pages.map((target) => (
          <li key={target}>
            {target === page ? (
              <span className={`${styles.link} ${styles.current}`} aria-current="page">
                <span className="visually-hidden">Page </span>
                {target}
              </span>
            ) : (
              <Link href={hrefFor(target)} className={styles.link}>
                <span className="visually-hidden">Page </span>
                {target}
              </Link>
            )}
          </li>
        ))}
        <li>
          {page < totalPages ? (
            <Link href={hrefFor(page + 1)} className={styles.link} rel="next">
              Next
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <span className={`${styles.link} ${styles.disabled}`} aria-disabled="true">
              Next
              <ChevronRight size={16} aria-hidden="true" />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
