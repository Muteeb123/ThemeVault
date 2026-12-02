import { SearchX } from 'lucide-react';
import styles from './EmptyState.module.css';

export default function EmptyState({ title, text, icon: IconComponent = SearchX, children, headingLevel: Heading = 'h2' }) {
  return (
    <div className={styles.empty} role="status">
      <span className={styles.icon}>
        <IconComponent size={26} aria-hidden="true" />
      </span>
      <Heading className={styles.title}>{title}</Heading>
      {text && <p className={styles.text}>{text}</p>}
      {children && <div className={styles.actions}>{children}</div>}
    </div>
  );
}
