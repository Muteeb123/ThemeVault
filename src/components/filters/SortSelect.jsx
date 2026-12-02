'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import styles from './SortSelect.module.css';

/** options: [{ value, label, href }] — hrefs are prebuilt on the server. */
export default function SortSelect({ options, value }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleChange(event) {
    const option = options.find((item) => item.value === event.target.value);
    if (option) startTransition(() => router.push(option.href, { scroll: false }));
  }

  return (
    <div className={styles.wrapper}>
      <label htmlFor="catalog-sort">Sort by</label>
      <span className={styles.field}>
        <select id="catalog-sort" className={styles.select} value={value} onChange={handleChange} aria-busy={isPending}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className={styles.chevron} size={16} aria-hidden="true" />
      </span>
    </div>
  );
}
