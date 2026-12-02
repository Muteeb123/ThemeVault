'use client';

import { useEffect, useRef, useState } from 'react';
import { Megaphone } from 'lucide-react';
import Button from '@/components/common/Button';
import styles from './AdCountdown.module.css';

/**
 * Rewarded ad shown before a download (test provider: a labelled placeholder + countdown).
 * The countdown is only a display: the server decides whether enough time has passed.
 * Screen readers hear the start, 10 s, 5 s and "finished" (not every second).
 */
export default function AdCountdown({ ad, minSeconds, testMode, optional, busy, onContinue, onSkip, onCancel }) {
  const startedAt = useRef(0);
  const [remaining, setRemaining] = useState(minSeconds);
  const [announcement, setAnnouncement] = useState('');
  const continueRef = useRef(null);
  const announced = useRef(new Set());

  useEffect(() => {
    startedAt.current = Date.now();
    // Announce after mount so screen readers notice the change in the (already rendered) live region.
    const intro = setTimeout(() => setAnnouncement(`${testMode ? 'Test advertisement' : 'Advertisement'} started. Your download unlocks in ${minSeconds} seconds.`), 150);
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil(minSeconds - (Date.now() - startedAt.current) / 1000));
      setRemaining(left);
      if ((left === 10 || left === 5) && left < minSeconds && !announced.current.has(left)) {
        announced.current.add(left);
        setAnnouncement(`${left} seconds remaining.`);
      }
      if (left === 0) {
        clearInterval(timer);
        setAnnouncement('The ad has finished. You can now continue to your download.');
      }
    }, 250);
    return () => {
      clearTimeout(intro);
      clearInterval(timer);
    };
  }, [minSeconds, testMode]);

  const done = remaining === 0;
  useEffect(() => {
    if (done) continueRef.current?.focus();
  }, [done]);

  const label = testMode ? 'Test advertisement' : 'Advertisement';
  const elapsed = minSeconds - remaining;

  return (
    <div className={styles.wrap}>
      <div className={styles.creative} data-ad-kind={ad?.kind}>
        <span className={styles.label}>{label}</span>
        <Megaphone size={28} className={styles.icon} aria-hidden="true" />
        <p className={styles.title}>{ad?.creative?.title ?? label}</p>
        {ad?.creative?.body && <p className={styles.body}>{ad.creative.body}</p>}
      </div>

      <div className={styles.timer}>
        <p className={styles.count} aria-hidden="true">
          {done ? 'Ad finished — your download is ready' : `Your download unlocks in ${remaining} s`}
        </p>
        <progress className={styles.progress} max={minSeconds} value={elapsed} aria-label="Ad progress" />
      </div>
      <p className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </p>

      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel} data-autofocus>
          Cancel
        </Button>
        {optional && !done && (
          <Button variant="secondary" onClick={onSkip} disabled={busy}>
            Skip ad
          </Button>
        )}
        <Button ref={continueRef} onClick={onContinue} disabled={!done || busy} aria-busy={busy}>
          {busy ? 'Checking…' : 'Continue to download'}
        </Button>
      </div>
    </div>
  );
}
