import { DatabaseZap } from 'lucide-react';
import { isDbConfigured } from '@/lib/db';
import styles from '@/components/admin/Admin.module.css';

export const metadata = {
  title: { default: 'Admin', template: '%s · ThemeVault admin' },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export const dynamic = 'force-dynamic';

export default function AdminRootLayout({ children }) {
  if (!isDbConfigured()) {
    return (
      <div className={styles.shell}>
        <main className={styles.loginWrap}>
          <div className={`${styles.panel} ${styles.loginCard}`}>
            <DatabaseZap size={24} aria-hidden="true" />
            <h1 className={styles.loginTitle} style={{ marginTop: 'var(--space-4)' }}>
              Database not configured
            </h1>
            <p className={styles.loginLead}>
              The admin panel needs MySQL. Add DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME to <code>.env.local</code>, run{' '}
              <code>npm run db:migrate</code>, <code>npm run db:seed</code> and <code>npm run admin:create</code>, then restart the server. See README › Phase 2 setup.
            </p>
          </div>
        </main>
      </div>
    );
  }
  return <div className={styles.shell}>{children}</div>;
}
