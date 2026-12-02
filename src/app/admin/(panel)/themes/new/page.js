import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import ThemeForm from '@/components/admin/ThemeForm';
import { listTaxonomyOptions } from '@/services/admin/themeAdmin';
import styles from '@/components/admin/Admin.module.css';

export const metadata = { title: 'New theme' };

export default async function NewThemePage() {
  const { technologies, categories } = await listTaxonomyOptions();
  return (
    <>
      <Link href="/admin/themes" className={styles.backLink}>
        <ArrowLeft size={15} aria-hidden="true" /> All themes
      </Link>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>New theme</h1>
          <p className={styles.pageLead}>New themes start as drafts. Add images and the ZIP file on the next screen.</p>
        </div>
      </div>
      <ThemeForm technologies={technologies} categories={categories} />
    </>
  );
}
