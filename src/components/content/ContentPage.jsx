import { FileWarning } from 'lucide-react';
import AdSlot from '@/components/advertisements/AdSlot';
import PageHeader from './PageHeader';
import styles from './ContentPage.module.css';

/** Shared layout for informational and legal pages. */
export default function ContentPage({ title, lead, breadcrumbs, draft = false, updated, showAd = true, children }) {
  return (
    <div className={`container ${styles.page}`}>
      <PageHeader
        align="center"
        title={title}
        lead={lead}
        breadcrumbs={breadcrumbs ?? [{ label: 'Home', href: '/' }, { label: title }]}
      />
      {draft && (
        <div className={styles.draft} role="note">
          <FileWarning size={18} className={styles.draftIcon} aria-hidden="true" />
          <p>
            <strong>Draft — pending legal review.</strong> This document is a placeholder and is not yet a binding policy.
            {updated && <> Last edited {updated}.</>}
          </p>
        </div>
      )}
      <div className={styles.prose}>{children}</div>
      {showAd && <AdSlot placement="content-bottom" />}
    </div>
  );
}
