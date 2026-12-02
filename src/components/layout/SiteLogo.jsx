import Image from 'next/image';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import styles from './SiteLogo.module.css';

/** Text wordmark (or an image logo when one is configured). */
export default function SiteLogo() {
  const { logo, name } = siteConfig;
  const split = typeof logo.accentFrom === 'number' ? logo.accentFrom : name.length;
  return (
    <Link href="/" className={styles.logo} aria-label={`${name} home`}>
      {logo.image ? (
        <Image src={logo.image} alt={logo.alt} width={140} height={28} />
      ) : (
        <span className={styles.wordmark}>
          {name.slice(0, split)}
          <span className={styles.accent}>{name.slice(split)}</span>
        </span>
      )}
    </Link>
  );
}
