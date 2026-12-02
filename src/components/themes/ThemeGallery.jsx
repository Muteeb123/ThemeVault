'use client';

import { useRef, useState } from 'react';
import ThemeImage from '@/components/common/ThemeImage';
import { Maximize2 } from 'lucide-react';
import Button from '@/components/common/Button';
import ThemeLightbox from './ThemeLightbox';
import styles from './ThemeGallery.module.css';

/** Accessible screenshot gallery: padded preview panel, thumbnail buttons, full-resolution lightbox. */
export default function ThemeGallery({ screenshots, title }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const buttonsRef = useRef([]);
  const active = screenshots[activeIndex];
  const isTall = active?.height > active?.width;

  function handleKeyDown(event) {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!(event.key in keys) && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    let next = activeIndex + (keys[event.key] ?? 0);
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = screenshots.length - 1;
    next = (next + screenshots.length) % screenshots.length;
    setActiveIndex(next);
    buttonsRef.current[next]?.focus();
  }

  function openLightbox() {
    setLightboxOpen(true);
  }

  if (!screenshots.length) return null;

  return (
    <section className={styles.gallery} aria-label={`${title} screenshots`}>
      <div className={styles.panel}>
        <figure
          className={isTall ? `${styles.stage} ${styles.stageTall}` : styles.stage}
        >
          {/* unoptimized: files are already compressed WebP; skipping /_next/image avoids a second lossy encode. */}
          <ThemeImage
            key={active.src}
            src={active.src}
            alt={active.alt}
            width={active.width}
            height={active.height}
            unoptimized
            className={styles.mainImage}
            preload={activeIndex === 0}
            fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
            onClick={openLightbox}
          />
          <figcaption className={styles.caption} aria-live="polite">
            {activeIndex + 1} / {screenshots.length}
            <span className="visually-hidden">: {active.alt}</span>
          </figcaption>
        </figure>
        <Button
          type="button"
          variant="outline"
          className={styles.previewButton}
          onClick={openLightbox}
          aria-haspopup="dialog"
        >
          <Maximize2 size={16} aria-hidden="true" />
          Preview
        </Button>
      </div>
      {screenshots.length > 1 && (
        <ul className={styles.thumbs} aria-label="Choose a screenshot">
          {screenshots.map((shot, index) => (
            <li key={shot.src}>
              <button
                ref={(node) => {
                  buttonsRef.current[index] = node;
                }}
                type="button"
                className={styles.thumbButton}
                aria-current={index === activeIndex}
                aria-label={`Show screenshot ${index + 1}: ${shot.alt}`}
                tabIndex={index === activeIndex ? 0 : -1}
                onClick={() => setActiveIndex(index)}
                onKeyDown={handleKeyDown}
              >
                <ThemeImage
                  src={shot.src}
                  alt=""
                  width={320}
                  height={200}
                  sizes="160px"
                  className={styles.thumbImage}
                  loading="lazy"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
      <ThemeLightbox
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        screenshots={screenshots}
        index={activeIndex}
        onIndexChange={setActiveIndex}
        title={title}
      />
    </section>
  );
}
