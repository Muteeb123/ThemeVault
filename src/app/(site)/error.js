'use client';

import Button from '@/components/common/Button';
import styles from '@/components/common/NotFoundContent.module.css';

export default function Error({ reset }) {
  return (
    <div className={`container ${styles.page}`} role="alert">
      <p className={styles.code}>SOMETHING WENT WRONG</p>
      <h1 className={styles.title}>This page failed to load</h1>
      <p className={styles.text}>Please try again. If the problem continues, come back a little later.</p>
      <div className={styles.actions}>
        <Button onClick={() => reset()}>Try again</Button>
      </div>
    </div>
  );
}
