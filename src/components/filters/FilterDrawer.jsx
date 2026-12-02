'use client';

import { useEffect, useRef, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import Button from '@/components/common/Button';
import styles from './FilterDrawer.module.css';

/**
 * Renders filters once: a sticky sidebar on desktop and an off-canvas drawer on
 * mobile. Closes on Escape, backdrop click or when a filter link is chosen.
 */
export default function FilterDrawer({ children, activeCount = 0 }) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const toggle = toggleRef.current;
    panelRef.current?.querySelector('button, a')?.focus();
    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      toggle?.focus();
    };
  }, [open]);

  function handlePanelClick(event) {
    if (event.target.closest('a')) setOpen(false);
  }

  return (
    <div className={open ? styles.open : undefined}>
      <Button ref={toggleRef} variant="outline" className={styles.toggle} onClick={() => setOpen(true)} aria-expanded={open} aria-controls="catalog-filters">
        <SlidersHorizontal size={18} aria-hidden="true" />
        Filters{activeCount > 0 ? ` (${activeCount})` : ''}
      </Button>
      <button type="button" className={styles.backdrop} aria-label="Close filters" tabIndex={-1} onClick={() => setOpen(false)} />
      <aside id="catalog-filters" ref={panelRef} className={styles.panel} aria-label="Filters" onClick={handlePanelClick}>
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Filters</h2>
          <button type="button" className={styles.close} onClick={() => setOpen(false)} aria-label="Close filters">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {children}
      </aside>
    </div>
  );
}
