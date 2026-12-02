'use client';

import { useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Trash2, TriangleAlert } from 'lucide-react';
import Button from '@/components/common/Button';
import Modal from '@/components/common/Modal';
import styles from './Admin.module.css';

function SubmitDelete({ label }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className={styles.dangerButton} variant="outline" disabled={pending} aria-busy={pending} data-autofocus>
      <Trash2 size={16} aria-hidden="true" />
      {pending ? 'Deleting…' : label}
    </Button>
  );
}

/** Delete button that asks for confirmation in a dialog, then posts to a Server Action. */
export default function ConfirmDelete({ action, fields, title, description, triggerLabel = 'Delete', confirmLabel = 'Delete', compact = false }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };
  return (
    <>
      <button ref={triggerRef} type="button" className={`${styles.textButton} ${styles.dangerButton}`} onClick={() => setOpen(true)} aria-label={compact ? `${triggerLabel}: ${title}` : undefined}>
        <Trash2 size={15} aria-hidden="true" />
        {compact ? null : triggerLabel}
      </button>
      <Modal open={open} onClose={close} title={title} icon={<TriangleAlert size={20} aria-hidden="true" />}>
        <p className={styles.panelLead}>{description}</p>
        <form action={action} className={styles.formActions}>
          {Object.entries(fields).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <SubmitDelete label={confirmLabel} />
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
        </form>
      </Modal>
    </>
  );
}
