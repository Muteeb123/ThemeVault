import Link from 'next/link';
import { buildCatalogHref } from '@/lib/catalogParams';
import styles from './FilterPanel.module.css';

function FilterGroup({ legend, name, options, params, basePath }) {
  const current = params[name];
  const entries = [{ slug: '', name: `All ${legend.toLowerCase()}`, icon: null, themeCount: null }, ...options];

  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{legend}</legend>
      <ul className={styles.options}>
        {entries.map((option) => {
          const selected = current === option.slug;
          return (
            <li key={option.slug || 'all'}>
              <Link
                href={buildCatalogHref(basePath, params, { [name]: option.slug })}
                className={`${styles.option} ${selected ? styles.selected : ''}`}
                aria-current={selected ? 'true' : undefined}
                rel="nofollow"
                scroll={false}
              >
                <span className={styles.label}>
                  {option.name}
                </span>
                {option.themeCount !== null && <span className={styles.count}>{option.themeCount}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

/** Link-based filters: crawlable, work without JavaScript and keep state in the URL. */
export default function FilterPanel({ params, basePath, technologies, categories }) {
  return (
    <div className={styles.panel}>
      {technologies && <FilterGroup legend="Technologies" name="technology" options={technologies} params={params} basePath={basePath} />}
      {categories && <FilterGroup legend="Categories" name="category" options={categories} params={params} basePath={basePath} />}
    </div>
  );
}
