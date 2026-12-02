'use client';

import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import styles from './Modal.module.css';

/**
 * Accessible modal built on the native <dialog> element:
 * focus is trapped, Escape closes it and focus returns to the trigger.
 * Add `data-autofocus` to the element that should receive focus when opened.
 */
export default function Modal({ open, onClose, title, icon, variant = 'dialog', tone = 'light', children, labelledBy }) {
  const dialogRef = useRef(null);
  const generatedId = useId();
  const titleId = labelledBy ?? `${generatedId}-title`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Native autofocus is not rendered by React; honour data-autofocus instead.
      dialog.querySelector('[data-autofocus]')?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function handleBackdropClick(event) {
    if (event.target === dialogRef.current) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={[styles.dialog, variant === 'drawer' && styles.drawer, tone === 'dark' && styles.dark].filter(Boolean).join(' ')}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={handleBackdropClick}
    >
      {open && (
        <>
          <div className={styles.header}>
            <h2 id={titleId} className={styles.title}>
              {icon}
              {title}
            </h2>
            <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <div className={styles.body}>{children}</div>
        </>
      )}
    </dialog>
  );
}
