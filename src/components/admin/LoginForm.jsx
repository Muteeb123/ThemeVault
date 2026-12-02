'use client';

import { useActionState } from 'react';
import { LoaderCircle, LogIn } from 'lucide-react';
import Button from '@/components/common/Button';
import { loginAction } from '@/app/admin/actions';
import styles from './Admin.module.css';

export default function LoginForm({ next }) {
  const [state, formAction, pending] = useActionState(loginAction, {});
  return (
    <form action={formAction} className={styles.form} noValidate>
      {state?.error && (
        <p className={`${styles.notice} ${styles.noticeError}`} role="alert" style={{ marginBottom: 0 }}>
          {state.error}
        </p>
      )}
      <input type="hidden" name="next" value={next} />
      <div className={styles.field}>
        <label className={styles.label} htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className={styles.input} defaultValue={state?.email ?? ''} maxLength={190} />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="password">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={styles.input} maxLength={1024} />
      </div>
      <Button type="submit" block disabled={pending} aria-busy={pending}>
        {pending ? <LoaderCircle size={18} aria-hidden="true" /> : <LogIn size={18} aria-hidden="true" />}
        {pending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}
