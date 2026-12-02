'use client';

import { useEffect, useState } from 'react';
import styles from './ThemeTabs.module.css';

/** Underlined tab list for the theme detail body (Description, Features, Files, …). */
export default function ThemeTabs({ tabs }) {
  const items = tabs.filter(Boolean);
  const [active, setActive] = useState(items[0]?.id);

  const tabIds = items.map((tab) => tab.id).join(',');

  useEffect(() => {
    function applyHash() {
      const id = window.location.hash.replace(/^#/, '');
      if (id && tabIds.split(',').includes(id)) setActive(id);
    }
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, [tabIds]);

  if (!items.length) return null;
  const current = items.some((tab) => tab.id === active) ? active : items[0].id;

  return (
    <div className={styles.tabs}>
      <div className={styles.list} role="tablist" aria-label="Theme details">
        {items.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${tab.id}-tab`}
            aria-controls={tab.id}
            aria-selected={current === tab.id}
            className={styles.tab}
            onClick={() => {
              setActive(tab.id);
              if (tab.id === 'license') {
                history.replaceState(null, '', '#license');
              } else if (window.location.hash) {
                history.replaceState(null, '', window.location.pathname + window.location.search);
              }
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {items.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={tab.id}
          aria-labelledby={`${tab.id}-tab`}
          hidden={current !== tab.id}
          className={styles.panel}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
