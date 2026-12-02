'use client';

import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import styles from './ThemeLightbox.module.css';

/**
 * Full-resolution screenshot lightbox. The image is drawn at its intrinsic
 * pixel size (never upscaled). If it is larger than the viewport, the
 * content area scrolls. Prev/Next and arrow keys are available when there
 * is more than one screenshot.
 */
export default function ThemeLightbox({
  open,
  onClose,
  screenshots,
  index,
  onIndexChange,
  title,
}) {
  const dialogRef = useRef(null);
  const touchStartX = useRef(null);
  // When we close the dialog ourselves (effect or unmount), ignore the native
  // `close` event so React Strict Mode remounts do not clear the parent's open state.
  const ignoreCloseRef = useRef(false);
  const shot = screenshots[index];
  const hasMany = screenshots.length > 1;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    function closeQuietly() {
      if (!dialog.open) return;
      ignoreCloseRef.current = true;
      dialog.close();
      ignoreCloseRef.current = false;
    }

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
        dialog.querySelector('[data-autofocus]')?.focus();
      }
    } else {
      closeQuietly();
    }

    return closeQuietly;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !hasMany) return undefined;

    function handleKey(event) {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onIndexChange((index - 1 + screenshots.length) % screenshots.length);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        onIndexChange((index + 1) % screenshots.length);
      }
    }

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, hasMany, index, screenshots.length, onIndexChange]);

  function go(step) {
    const next = (index + step + screenshots.length) % screenshots.length;
    onIndexChange(next);
  }

  function handleBackdropClick(event) {
    if (event.target === dialogRef.current) onClose();
  }

  function handleTouchStart(event) {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event) {
    if (touchStartX.current == null || !hasMany) return;
    const dx = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (dx > 50) go(-1);
    else if (dx < -50) go(1);
  }

  if (!shot) return null;

  return (
    <dialog
      ref={dialogRef}
      className={styles.lightbox}
      aria-label={`${title} screenshot ${index + 1} of ${screenshots.length}`}
      onClose={() => {
        if (!ignoreCloseRef.current) onClose();
      }}
      onClick={handleBackdropClick}
    >
      {open && (
        <>
          <div className={styles.toolbar}>
            <p className={styles.counter} aria-live="polite">
              {index + 1} / {screenshots.length}
            </p>
            <button
              type="button"
              className={styles.iconButton}
              onClick={onClose}
              aria-label="Close preview"
              data-autofocus
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          {hasMany && (
            <button
              type="button"
              className={`${styles.iconButton} ${styles.prev}`}
              onClick={() => go(-1)}
              aria-label="Previous screenshot"
            >
              <ChevronLeft size={24} aria-hidden="true" />
            </button>
          )}
          {hasMany && (
            <button
              type="button"
              className={`${styles.iconButton} ${styles.next}`}
              onClick={() => go(1)}
              aria-label="Next screenshot"
            >
              <ChevronRight size={24} aria-hidden="true" />
            </button>
          )}

          <div
            className={styles.scroller}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Native img at intrinsic CSS pixels so the file is not resampled or upscaled. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={shot.src}
              src={shot.src}
              alt={shot.alt}
              width={shot.width}
              height={shot.height}
              className={styles.image}
              style={{ width: `${shot.width}px`, height: `${shot.height}px` }}
            />
          </div>
        </>
      )}
    </dialog>
  );
}
