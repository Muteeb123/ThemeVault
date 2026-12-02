import { redirect } from 'next/navigation';
import SiteLogo from '@/components/layout/SiteLogo';
import LoginForm from '@/components/admin/LoginForm';
import { getCurrentAdmin } from '@/lib/auth/session';
import styles from '@/components/admin/Admin.module.css';

export const metadata = { title: 'Sign in' };

export default async function AdminLoginPage({ searchParams }) {
  if (await getCurrentAdmin()) redirect('/admin/themes');
  const { next } = await searchParams;
  return (
    <main className={styles.loginWrap} id="main-content">
      <div className={`${styles.panel} ${styles.loginCard}`}>
        <div className={styles.loginLogo}>
          <SiteLogo />
        </div>
        <h1 className={styles.loginTitle}>Admin sign in</h1>
        <p className={styles.loginLead}>Manage themes, categories and technologies.</p>
        <LoginForm next={typeof next === 'string' ? next : ''} />
      </div>
    </main>
  );
}
