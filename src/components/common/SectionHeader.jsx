import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import styles from './SectionHeader.module.css';

export default function SectionHeader({ id, title, description, action, as: Heading = 'h2' }) {
  return (
    <div className={styles.header}>
      <div>
        <Heading id={id} className={styles.title}>
          {title}
        </Heading>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {action && (
        <Link href={action.href} className={styles.action}>
          {action.label}
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
