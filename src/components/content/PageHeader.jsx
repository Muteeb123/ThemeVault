import Breadcrumbs from '@/components/common/Breadcrumbs';
import styles from './PageHeader.module.css';

export default function PageHeader({ title, lead, breadcrumbs, align, children }) {
  const centered = align === 'center';
  return (
    <header className={`${styles.header} ${centered ? styles.center : ''}`}>
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} align={align} />}
      <h1 className={styles.title}>{title}</h1>
      {lead && <p className={styles.lead}>{lead}</p>}
      {children && <div className={styles.meta}>{children}</div>}
    </header>
  );
}
