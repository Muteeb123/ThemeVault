import HeaderFrame from './HeaderFrame';
import SiteLogo from './SiteLogo';
import SiteNavigation from './SiteNavigation';
import ThemesMenu from './ThemesMenu';
import { siteConfig } from '@/config/site';
import { getTechnologies } from '@/services/themeService';
import styles from './Header.module.css';

/** Dark header: attached full width at the top, floating inset bar after scrolling. */
export default async function Header() {
  const technologies = (await getTechnologies()).map(({ slug, name, themeCount }) => ({ slug, name, themeCount }));
  return (
    <HeaderFrame>
      <div className={styles.bar}>
        <SiteLogo />
        <div className={styles.menu}>
          <ThemesMenu technologies={technologies} />
        </div>
        <SiteNavigation links={siteConfig.navigation} siteName={siteConfig.name} />
      </div>
    </HeaderFrame>
  );
}
