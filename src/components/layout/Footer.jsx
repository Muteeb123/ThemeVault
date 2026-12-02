import Link from 'next/link';
import SiteLogo from './SiteLogo';
import { getCopyrightText, siteConfig } from '@/config/site';
import styles from './Footer.module.css';

export default function Footer() {
  const socialLinks = siteConfig.socialLinks.filter((link) => link.href);

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.about}>
          <SiteLogo />
          <p>{siteConfig.description}</p>
          {socialLinks.length > 0 && (
            <ul className={`${styles.links} ${styles.social}`} aria-label="Social media">
              {socialLinks.map((link) => (
                <li key={link.label}>
                  <a href={link.href} rel="noopener noreferrer" target="_blank">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        {siteConfig.footerNavigation.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <p className={styles.title}>{group.title}</p>
            <ul className={styles.links}>
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className={`container ${styles.bottom}`}>
        <p>{getCopyrightText()}</p>
        <p>{siteConfig.copyright.notice}</p>
      </div>
    </footer>
  );
}
