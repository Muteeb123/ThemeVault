import HeaderFrame from './HeaderFrame';
import SiteLogo from './SiteLogo';
import SiteNavigation from './SiteNavigation';
import { siteConfig } from '@/config/site';
import styles from './Header.module.css';

/** Full-width sticky header used on every public page. */
export default function Header() {
  return (
    <HeaderFrame>
      <div className={styles.bar}>
        <SiteLogo />
        <SiteNavigation links={siteConfig.navigation} siteName={siteConfig.name} />
      </div>
    </HeaderFrame>
  );
}
