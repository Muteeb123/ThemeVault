import styles from './ThemeGrid.module.css';

export default function ThemeGridSkeleton({ count = 10 }) {
  return (
    <ul className={styles.grid} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className={styles.skeletonCard}>
          <div className={styles.skeletonMedia} />
          <div className={styles.skeletonBody}>
            <div className={`${styles.skeletonLine} ${styles.short}`} />
            <div className={`${styles.skeletonLine} ${styles.medium}`} />
          </div>
        </li>
      ))}
    </ul>
  );
}
