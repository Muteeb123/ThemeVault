'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import styles from './ThemesMenu.module.css';

/**
 * "Themes" disclosure menu listing technologies.
 * Button toggles (aria-expanded); Escape, Tab-out and clicks outside close it;
 * Arrow keys / Home / End move between links.
 */
export default function ThemesMenu({ technologies }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();

  const links = () => Array.from(rootRef.current?.querySelectorAll('[data-menu-link]') ?? []);

  useEffect(() => {
    if (!open) return undefined;
    function onPointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  function focusLink(index) {
    const items = links();
    if (!items.length) return;
    items[(index + items.length) % items.length].focus();
  }

  function onButtonKeyDown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      const first = event.key === 'ArrowDown';
      requestAnimationFrame(() => focusLink(first ? 0 : -1));
    }
  }

  function onPanelKeyDown(event) {
    const items = links();
    const index = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusLink(index + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusLink(index - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusLink(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusLink(-1);
    }
  }

  function onRootKeyDown(event) {
    if (open && event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    }
  }

  function onBlur(event) {
    if (!rootRef.current?.contains(event.relatedTarget)) setOpen(false);
  }

  return (
    <div ref={rootRef} className={styles.root} onBlur={onBlur} onKeyDown={onRootKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.button}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={onButtonKeyDown}
      >
        Themes
        <ChevronDown size={16} aria-hidden="true" className={styles.chevron} />
      </button>
      <div id={panelId} className={styles.panel} hidden={!open} onKeyDown={onPanelKeyDown}>
        <p className={styles.heading}>Browse by technology</p>
        <ul className={styles.list}>
          {technologies.map((item) => (
            <li key={item.slug}>
              <Link href={`/technologies/${item.slug}`} className={styles.link} data-menu-link onClick={() => setOpen(false)}>
                <span className={styles.name}>{item.name}</span>
                {typeof item.themeCount === 'number' && <span className={styles.count}>{item.themeCount}</span>}
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/themes" className={styles.all} data-menu-link onClick={() => setOpen(false)}>
          All themes
        </Link>
      </div>
    </div>
  );
}
