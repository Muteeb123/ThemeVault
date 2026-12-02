'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileArchive, LoaderCircle } from 'lucide-react';
import styles from './Admin.module.css';

/**
 * Streams a ZIP to PUT /api/admin/themes/:id/archive with upload progress.
 * The server checks the size limit and ZIP signature again and stores it privately.
 */
export default function ArchiveUploader({ themeId, maxMb, hasFile }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const [status, setStatus] = useState({ state: 'idle', message: '', progress: 0 });

  function upload(event) {
    event.preventDefault();
    const file = inputRef.current?.files?.[0];
    if (!file) return setStatus({ state: 'error', message: 'Choose a ZIP file first.', progress: 0 });
    if (!file.name.toLowerCase().endsWith('.zip')) return setStatus({ state: 'error', message: 'Only .zip archives are accepted.', progress: 0 });
    if (file.size > maxMb * 1048576) return setStatus({ state: 'error', message: `Archives must be ${maxMb} MB or smaller.`, progress: 0 });

    const xhr = new XMLHttpRequest();
    xhr.open('PUT', `/api/admin/themes/${themeId}/archive`);
    xhr.setRequestHeader('Content-Type', 'application/zip');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
    xhr.upload.onprogress = (progressEvent) => {
      if (progressEvent.lengthComputable) setStatus({ state: 'uploading', message: 'Uploading…', progress: Math.round((progressEvent.loaded / progressEvent.total) * 100) });
    };
    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* ignore */
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        inputRef.current.value = '';
        setStatus({ state: 'done', message: 'Archive uploaded and stored privately.', progress: 100 });
        router.refresh();
      } else {
        setStatus({ state: 'error', message: data.message || 'Upload failed.', progress: 0 });
      }
    };
    xhr.onerror = () => setStatus({ state: 'error', message: 'Upload failed. Check your connection and try again.', progress: 0 });
    setStatus({ state: 'uploading', message: 'Uploading…', progress: 0 });
    xhr.send(file);
  }

  const busy = status.state === 'uploading';
  return (
    <form onSubmit={upload} className={styles.uploadRow} noValidate>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="archive-file">
          {hasFile ? 'Replace ZIP archive' : 'ZIP archive'}
        </label>
        <input ref={inputRef} id="archive-file" type="file" accept=".zip,application/zip" className={styles.fileInput} aria-describedby="archive-hint" />
        <p id="archive-hint" className={styles.hint}>
          .zip only · up to {maxMb} MB · stored outside the public folder under a random name
        </p>
      </div>
      <button type="submit" className={styles.textButton} disabled={busy} aria-busy={busy}>
        {busy ? <LoaderCircle size={15} aria-hidden="true" /> : <FileArchive size={15} aria-hidden="true" />}
        {busy ? `Uploading ${status.progress}%` : 'Upload archive'}
      </button>
      {busy && <progress className={styles.progress} max={100} value={status.progress} aria-label="Upload progress" />}
      <p className={status.state === 'error' ? styles.error : styles.hint} role="status" aria-live="polite" style={{ flexBasis: '100%' }}>
        {status.message}
      </p>
    </form>
  );
}
