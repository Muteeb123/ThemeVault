import Link from 'next/link';
import styles from './Button.module.css';

export function classes({ variant = 'primary', size, block, iconOnly, className }) {
  return [styles.button, styles[variant], size === 'large' && styles.large, block && styles.block, iconOnly && styles.iconOnly, className]
    .filter(Boolean)
    .join(' ');
}

export function ButtonLink({ href, children, variant, size, block, className, ...props }) {
  return (
    <Link href={href} className={classes({ variant, size, block, className })} {...props}>
      {children}
    </Link>
  );
}

export default function Button({ children, variant, size, block, iconOnly, className, type = 'button', ...props }) {
  return (
    <button type={type} className={classes({ variant, size, block, iconOnly, className })} {...props}>
      {children}
    </button>
  );
}
