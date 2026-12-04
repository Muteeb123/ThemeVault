'use client';

import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Megaphone } from 'lucide-react';
import Button, { classes as buttonClasses } from '@/components/common/Button';
import styles from './AdCountdown.module.css';

/**
 * Rewarded ad shown before a download.
 *   kind 'timer'       (test provider): a labelled placeholder + countdown that starts at once.
 *   kind 'direct-link' (Monetag): the visitor opens the sponsor page in a new tab with a normal
 *                      link click (not blocked as a popup); the countdown starts on that click.
 * The countdown is only a display: the server decides whether enough time has passed.
 * Screen readers hear the start, 10 s, 5 s and "finished" (not every second).
 */
export default function AdCountdown({ ad, minSeconds, testMode, optional, busy, onContinue, onSkip, onCancel }) {
  const isDirectLink = ad?.kind === 'direct-link' && typeof ad.url === 'string';
  const [started, setStarted] = useState(!isDirectLink);
  const startedAt = useRef(0);
  const [remaining, setRemaining] = useState(minSeconds);
  const [announcement, setAnnouncement] = useState('');
  const continueRef = useRef(null);
  const announced = useRef(new Set());

  useEffect(() => {
    if (!started) return undefined;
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
  }, [started, minSeconds, testMode]);

  const done = started && remaining === 0;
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
        {isDirectLink && (
          <a
            href={ad.url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={buttonClasses({ variant: started ? 'secondary' : 'primary' })}
            onClick={() => setStarted(true)}
            data-autofocus
          >
            <ExternalLink size={18} aria-hidden="true" />
            {started ? 'Open the sponsor page again' : 'Open sponsor page'}
          </a>
        )}
      </div>

      <div className={styles.timer}>
        <p className={styles.count} aria-hidden="true">
          {!started ? 'Open the sponsor page to start the countdown' : done ? 'Ad finished — your download is ready' : `Your download unlocks in ${remaining} s`}
        </p>
        <progress className={styles.progress} max={minSeconds} value={started ? elapsed : 0} aria-label="Ad progress" />
      </div>
      <p className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </p>

      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel} {...(isDirectLink ? {} : { 'data-autofocus': true })}>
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
