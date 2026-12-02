'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileArchive, LoaderCircle } from 'lucide-react';
import styles from './Admin.module.css';

/**
 * Uploads a ZIP with progress. Local storage: PUT /api/admin/themes/:id/archive (streamed to disk).
 * Cloud storage (Supabase or R2): signed direct upload to the private bucket, then …/archive/direct verifies
 * size, ZIP signature and SHA-256 server-side. Either way the file is stored privately.
 */
export default function ArchiveUploader({ themeId, maxMb, hasFile }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const [status, setStatus] = useState({ state: 'idle', message: '', progress: 0 });

  function send(method, url, headers, file) {
    return new Promise((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open(method, url);
      Object.entries(headers).forEach(([key, value]) => xhr.setRequestHeader(key, value));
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
        resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, data });
      };
      xhr.onerror = () => resolve({ ok: false, status: 0, data: { message: 'Upload failed. Check your connection and try again.' } });
      xhr.send(file);
    });
  }

  async function postJson(body) {
    try {
      const response = await fetch(`/api/admin/themes/${themeId}/archive/direct`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      return { ok: response.ok, status: response.status, data: await response.json().catch(() => ({})) };
    } catch {
      return { ok: false, status: 0, data: { message: 'Upload failed. Check your connection and try again.' } };
    }
  }

  async function upload(event) {
    event.preventDefault();
    const file = inputRef.current?.files?.[0];
    if (!file) return setStatus({ state: 'error', message: 'Choose a ZIP file first.', progress: 0 });
    if (!file.name.toLowerCase().endsWith('.zip')) return setStatus({ state: 'error', message: 'Only .zip archives are accepted.', progress: 0 });
    if (file.size > maxMb * 1048576) return setStatus({ state: 'error', message: `Archives must be ${maxMb} MB or smaller.`, progress: 0 });
    setStatus({ state: 'uploading', message: 'Uploading…', progress: 0 });

    // Cloud storage: upload straight to the private bucket, then let the server verify it.
    // Local storage answers 409 { mode: "server" } and the file streams through our own API.
    const start = await postJson({ action: 'start' });
    let result;
    if (start.ok && start.data.mode === 'direct') {
      const headers = start.data.headers && typeof start.data.headers === 'object'
        ? start.data.headers
        : { 'Content-Type': 'application/zip', 'x-upsert': 'false' };
      const sent = await send('PUT', start.data.signedUrl, headers, file);
      if (!sent.ok) return setStatus({ state: 'error', message: sent.data.message || 'Upload to storage failed.', progress: 0 });
      setStatus({ state: 'uploading', message: 'Verifying…', progress: 100 });
      result = await postJson({ action: 'complete', path: start.data.path, fileName: file.name });
    } else if (start.status === 409 && start.data.mode === 'server') {
      result = await send('PUT', `/api/admin/themes/${themeId}/archive`, { 'Content-Type': 'application/zip', 'X-File-Name': encodeURIComponent(file.name) }, file);
    } else {
      result = start;
    }

    if (result.ok) {
      inputRef.current.value = '';
      setStatus({ state: 'done', message: 'Archive uploaded and stored privately.', progress: 100 });
      router.refresh();
    } else {
      setStatus({ state: 'error', message: result.data.message || 'Upload failed.', progress: 0 });
    }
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
