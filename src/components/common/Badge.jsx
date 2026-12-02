import Link from 'next/link';
import styles from './Badge.module.css';

export default function Badge({ children, tone = 'neutral', variant = 'default', href, className, ...props }) {
  const classNames = [styles.badge, variant !== 'default' && styles[variant], tone !== 'neutral' && styles[tone], className].filter(Boolean).join(' ');
  if (href) {
    return (
      <Link href={href} className={classNames} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <span className={classNames} {...props}>
      {children}
    </span>
  );
}
