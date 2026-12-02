import { ButtonLink } from '@/components/common/Button';
import SearchForm from '@/components/filters/SearchForm';
import styles from './NotFoundContent.module.css';

/** Body of the 404 page (used inside the site layout and by the root not-found page). */
export default function NotFoundContent() {
  return (
    <div className={`container ${styles.page}`}>
      <p className={styles.code}>ERROR 404</p>
      <h1 className={styles.title}>We couldn’t find that page</h1>
      <p className={styles.text}>The theme or page you are looking for may have moved or never existed. Try searching the catalog instead.</p>
      <div className={styles.search}>
        <SearchForm id="not-found-search" />
      </div>
      <div className={styles.actions}>
        <ButtonLink href="/themes">Explore themes</ButtonLink>
        <ButtonLink href="/" variant="secondary">
          Back to home
        </ButtonLink>
      </div>
    </div>
  );
}
