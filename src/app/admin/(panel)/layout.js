import Link from 'next/link';
import { ExternalLink, LogOut } from 'lucide-react';
import SiteLogo from '@/components/layout/SiteLogo';
import AdminNav from '@/components/admin/AdminNav';
import { requireAdmin } from '@/lib/auth/session';
import { logoutAction } from '@/app/admin/actions';
import styles from '@/components/admin/Admin.module.css';

/** Every admin page is server-checked here (the proxy only checks that a cookie exists). */
export default async function AdminPanelLayout({ children }) {
  const admin = await requireAdmin();
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <header className={styles.topbar}>
        <div className={styles.brand}>
          <SiteLogo />
          <span className={styles.brandTag}>Admin</span>
        </div>
        <AdminNav />
        <div className={styles.account}>
          <span className={styles.accountName} title={admin.email}>
            {admin.name}
          </span>
          <Link href="/" className={styles.textButton} target="_blank" rel="noopener" aria-label="View site (opens in a new tab)">
            <ExternalLink size={15} aria-hidden="true" />
            <span className={styles.hideSm}>View site</span>
          </Link>
          <form action={logoutAction}>
            <button type="submit" className={styles.textButton}>
              <LogOut size={15} aria-hidden="true" />
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main id="main-content" className={styles.main} tabIndex={-1}>
        {children}
      </main>
    </>
  );
}
