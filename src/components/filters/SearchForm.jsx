import Form from 'next/form';
import { ArrowRight, Search } from 'lucide-react';
import styles from './SearchForm.module.css';

/**
 * GET search form that works without JavaScript; next/form adds client-side navigation.
 * `variant="compact"`: a single field that submits on Enter, with a small arrow submit button.
 * `preserve` keeps active filters (except page) when searching inside a catalog.
 */
export default function SearchForm({ action = '/themes', defaultValue = '', preserve = {}, size, variant = 'default', id = 'theme-search', placeholder = 'Search themes, e.g. “dashboard” or “Shopify”' }) {
  return (
    <Form action={action} className={[styles.form, size === 'large' && styles.large, variant === 'compact' && styles.compact].filter(Boolean).join(' ')} role="search">
      <label htmlFor={id} className="visually-hidden">
        Search themes
      </label>
      <Search className={styles.icon} size={variant === 'compact' ? 18 : 20} aria-hidden="true" />
      <input id={id} name="q" type="search" defaultValue={defaultValue} className={styles.input} placeholder={placeholder} autoComplete="off" maxLength={80} />
      {Object.entries(preserve)
        .filter(([, value]) => value)
        .map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
      {variant === 'compact' ? (
        <button type="submit" className={styles.iconSubmit} aria-label="Search">
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      ) : (
        <button type="submit" className={styles.submit}>
          Search
        </button>
      )}
    </Form>
  );
}
