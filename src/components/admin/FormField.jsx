import styles from './Admin.module.css';

/** Labelled input/textarea/select with hint and server error, wired with aria attributes. */
export default function FormField({ name, label, hint, error, as = 'input', children, className, ...props }) {
  const id = props.id ?? `field-${name}`;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  const Control = as;
  const controlClass = as === 'textarea' ? styles.textarea : as === 'select' ? styles.select : styles.input;
  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <Control id={id} name={name} className={controlClass} aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy} {...props}>
        {children}
      </Control>
      {hint && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
