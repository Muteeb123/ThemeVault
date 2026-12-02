import ThemeImage from '@/components/common/ThemeImage';
import Link from 'next/link';
import { Download } from 'lucide-react';
import { formatCompactNumber } from '@/utils/format';
import styles from './ThemeCard.module.css';

export default function ThemeCard({ theme, priority = false, headingLevel: Heading = 'h3', sizes = '(max-width: 480px) 100vw, 360px' }) {
  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <ThemeImage
          src={theme.thumbnail.src}
          alt={theme.thumbnail.alt}
          width={theme.thumbnail.width}
          height={theme.thumbnail.height}
          sizes={sizes}
          quality={82}
          className={styles.image}
          {...(priority ? { preload: true, fetchPriority: 'high' } : { loading: 'lazy' })}
        />
      </div>
      <div className={styles.body}>
        <p className={styles.meta}>
          {theme.technologyName} · {theme.categoryName}
        </p>
        <Heading className={styles.title}>
          <Link href={`/themes/${theme.slug}`} className={styles.link}>
            {theme.title}
          </Link>
        </Heading>
        <div className={styles.footer}>
          <span>
            {[theme.version && `v${theme.version}`, theme.isFeatured && 'Featured', theme.isTrending && 'Trending'].filter(Boolean).join(' · ')}
          </span>
          {theme.downloads > 0 && (
            <span className={styles.stat}>
              <Download size={12} aria-hidden="true" />
              {formatCompactNumber(theme.downloads)}
              <span className="visually-hidden">{theme.downloads === 1 ? 'download' : 'downloads'}</span>
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
