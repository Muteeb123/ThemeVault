'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle, Upload } from 'lucide-react';
import styles from './Admin.module.css';

/** Uploads a thumbnail or screenshot to the admin images API, then refreshes the page. */
export default function ImageUploader({ themeId, kind, maxMb }) {
  const router = useRouter();
  const formRef = useRef(null);
  const [status, setStatus] = useState({ state: 'idle', message: '' });
  const id = `upload-${kind}`;

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(formRef.current);
    const file = form.get('file');
    if (!file || !file.size) return setStatus({ state: 'error', message: 'Choose an image first.' });
    if (file.size > maxMb * 1048576) return setStatus({ state: 'error', message: `Images must be ${maxMb} MB or smaller.` });
    form.set('kind', kind);
    setStatus({ state: 'uploading', message: 'Uploading…' });
    try {
      const response = await fetch(`/api/admin/themes/${themeId}/images`, { method: 'POST', body: form });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return setStatus({ state: 'error', message: data.message || 'Upload failed.' });
      formRef.current.reset();
      setStatus({ state: 'done', message: kind === 'thumbnail' ? 'Thumbnail updated.' : 'Screenshot added.' });
      router.refresh();
    } catch {
      setStatus({ state: 'error', message: 'Upload failed. Check your connection and try again.' });
    }
  }

  const busy = status.state === 'uploading';
  return (
    <form ref={formRef} onSubmit={handleSubmit} className={styles.uploadRow} noValidate>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={`${id}-file`}>
          {kind === 'thumbnail' ? 'Thumbnail image' : 'Screenshot image'}
        </label>
        <input id={`${id}-file`} name="file" type="file" accept="image/png,image/jpeg,image/webp" className={styles.fileInput} aria-describedby={`${id}-hint`} />
        <p id={`${id}-hint`} className={styles.hint}>
          PNG, JPEG or WebP · up to {maxMb} MB · at least 640×400 px{kind === 'thumbnail' ? ' · 16:10 (e.g. 960×600) looks best' : ' · 1440×900 recommended'}
        </p>
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={`${id}-alt`}>
          Alt text
        </label>
        <input id={`${id}-alt`} name="alt" type="text" maxLength={255} className={styles.input} placeholder="Describe what the image shows" />
      </div>
      <button type="submit" className={styles.textButton} disabled={busy} aria-busy={busy}>
        {busy ? <LoaderCircle size={15} aria-hidden="true" /> : <Upload size={15} aria-hidden="true" />}
        {kind === 'thumbnail' ? 'Upload thumbnail' : 'Add screenshot'}
      </button>
      <p className={status.state === 'error' ? styles.error : styles.hint} role="status" aria-live="polite" style={{ flexBasis: '100%' }}>
        {status.message}
      </p>
    </form>
  );
}
