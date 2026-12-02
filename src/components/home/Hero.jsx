import ThemeImage from '@/components/common/ThemeImage';
import { ArrowRight } from 'lucide-react';
import { ButtonLink } from '@/components/common/Button';
import { siteConfig } from '@/config/site';
import styles from './Hero.module.css';

/**
 * Dark full-bleed hero that runs behind the floating header.
 * Left: pitch and two calls to action. Behind/right: a decorative, perspective-tilted
 * wall of our own theme screenshots, faded into the background for legibility.
 */
export default function Hero({ wall = [] }) {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      {wall.length > 0 && (
        <div className={styles.scene} aria-hidden="true">
          <div className={styles.wall}>
            {wall.map((theme, index) => (
              <div key={theme.slug} className={styles.tile}>
                <ThemeImage
                  src={theme.thumbnail.src}
                  alt=""
                  width={theme.thumbnail.width}
                  height={theme.thumbnail.height}
                  sizes="(max-width: 768px) 45vw, 300px"
                  className={styles.tileImage}
                  {...(index === 0 ? { preload: true, fetchPriority: 'high' } : { loading: 'lazy' })}
                />
              </div>
            ))}
          </div>
        </div>
      )}
      <div className={styles.shade} aria-hidden="true" />

      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          <h1 id="hero-title" className={styles.title}>
            Free website themes and templates
          </h1>
          <p className={styles.lead}>Browse and download themes for every stack on {siteConfig.name}.</p>
          <div className={styles.actions}>
            <ButtonLink href="/themes" size="large">
              Explore themes
              <ArrowRight size={18} aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/categories" size="large" variant="dark">
              Browse categories
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
