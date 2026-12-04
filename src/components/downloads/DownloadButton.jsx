'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { CircleAlert, CircleCheck, Download, LoaderCircle, Megaphone } from 'lucide-react';
import Button from '@/components/common/Button';
import Modal from '@/components/common/Modal';
import { downloadConfig } from '@/config/downloads';
import AdCountdown from './AdCountdown';
import styles from './DownloadButton.module.css';

const { messages } = downloadConfig;
const post = (url, body) =>
  fetch(url, {
    method: 'POST',
    cache: 'no-store',
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }).then(async (response) => ({ response, data: await response.json().catch(() => ({})) }));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Download action. Asks the server for a single-use link (valid 5 minutes) and starts the
 * download by navigating to it; the server streams the file as an attachment, so the page stays.
 *
 * adMode (from the server-side ad settings):
 *   'off'      → Phase 3 direct flow.
 *   'optional' → a sponsored step is shown first, with "Skip ad".
 *   'required' → the server only issues a link after it has verified the ad session.
 * Every check happens on the server; this component never decides that an ad was "watched".
 */
export default function DownloadButton({ slug, themeTitle, adMode = 'off' }) {
  const [state, setState] = useState({ status: 'idle', message: '' });
  const [adSession, setAdSession] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const buttonRef = useRef(null);
  const attempt = useRef(0);
  // Set when the ad dialog closes because the flow moved on (not a user cancel), so its native
  // `close` event does not reset the state.
  const advancing = useRef(false);

  function showFailure(data) {
    if (data.reason === 'rate_limited') return setState({ status: 'rate_limited', message: data.message || messages.rateLimited });
    if (data.reason === 'file_not_found' || data.reason === 'not_found') return setState({ status: 'unavailable', message: data.message || messages.unavailable });
    if (data.reason === 'ad_required') return setState({ status: 'error', message: messages.adRequired });
    if (data.reason === 'expired') return setState({ status: 'error', message: messages.adExpired });
    setState({ status: 'error', message: data.message || messages.error });
  }

  async function requestToken() {
    setState({ status: 'preparing', message: messages.preparing });
    const { response, data } = await post(`/api/downloads/${encodeURIComponent(slug)}/token`);
    if (response.ok && data.ok && typeof data.url === 'string' && data.url.startsWith('/api/downloads/redeem/')) {
      window.location.assign(data.url);
      setState({ status: 'started', message: messages.started });
      return;
    }
    showFailure(data);
  }

  async function startAd() {
    setState({ status: 'preparing', message: messages.preparingAd });
    const { response, data } = await post('/api/ads/sessions', { slug });
    if (response.status === 409 && data.reason === 'ads_off') return requestToken(); // settings changed since the page was built
    if (data.reason === 'no_ad_available' || response.status >= 500) return setState({ status: 'no_ad', message: messages.noAd });
    if (!response.ok || !data.ok) return showFailure(data);
    attempt.current += 1;
    advancing.current = false;
    setAdSession({ ...data, key: attempt.current });
    setState({ status: 'ad', message: '' });
  }

  async function handleClick() {
    if (state.status === 'preparing' || state.status === 'ad') return;
    try {
      if (adMode === 'off') await requestToken();
      else await startAd();
    } catch {
      // Network failure while loading the ad: offer the download instead of a dead end.
      if (adMode === 'off') setState({ status: 'error', message: messages.error });
      else setState({ status: 'no_ad', message: messages.noAd });
    }
  }

  async function continueWithoutAd() {
    try {
      await requestToken();
    } catch {
      setState({ status: 'error', message: messages.error });
    }
  }

  async function completeAd() {
    if (!adSession || verifying) return;
    advancing.current = true;
    setVerifying(true);
    try {
      const url = `/api/ads/sessions/${adSession.sessionId}/complete`;
      let { response, data } = await post(url, { slug });
      // The server clock is authoritative; if this device's clock ran ahead, wait and ask once more.
      if (response.status === 425 && data.retryAfterMs && data.retryAfterMs < 5000) {
        await wait(data.retryAfterMs + 150);
        ({ response, data } = await post(url, { slug }));
      }
      setAdSession(null);
      if (!response.ok || !data.ok) return showFailure(data);
      await requestToken();
    } catch {
      setAdSession(null);
      setState({ status: 'error', message: messages.error });
    } finally {
      setVerifying(false);
    }
  }

  async function skipAd() {
    advancing.current = true;
    setAdSession(null);
    try {
      await requestToken();
    } catch {
      setState({ status: 'error', message: messages.error });
    }
  }

  const reset = () => {
    setAdSession(null);
    setState({ status: 'idle', message: '' });
    buttonRef.current?.focus();
  };

  const onAdDialogClose = () => {
    if (advancing.current) {
      advancing.current = false;
      return;
    }
    reset();
  };

  const isPreparing = state.status === 'preparing';
  const isAd = state.status === 'ad' && adSession;
  const isOpen = ['unavailable', 'rate_limited', 'error'].includes(state.status);
  const title = state.status === 'error' ? 'Something went wrong' : state.status === 'rate_limited' ? messages.rateLimitedTitle : messages.unavailableTitle;

  return (
    <>
      <Button ref={buttonRef} size="large" block onClick={handleClick} aria-disabled={isPreparing} aria-busy={isPreparing}>
        {isPreparing ? <LoaderCircle size={20} className={styles.spin} aria-hidden="true" /> : <Download size={20} aria-hidden="true" />}
        {isPreparing ? 'Preparing download…' : 'Download for free'}
      </Button>
      <p className={styles.status} role="status" aria-live="polite">
        {state.status === 'started' && <CircleCheck size={16} className={styles.statusIcon} aria-hidden="true" />}
        {state.status === 'started' || isPreparing ? state.message : ''}
      </p>

      <Modal open={Boolean(isAd)} onClose={onAdDialogClose} title={adSession?.required ? 'One short ad, then your download' : 'A short sponsored step'}>
        {isAd && (
          <AdCountdown
            key={adSession.key}
            ad={adSession.ad}
            minSeconds={adSession.minSeconds}
            testMode={adSession.testMode}
            optional={!adSession.required}
            busy={verifying}
            onContinue={completeAd}
            onSkip={skipAd}
            onCancel={reset}
          />
        )}
        <p className={styles.hint}>
          Ads keep {themeTitle} and every other theme free. <Link href="/how-downloads-work">How downloads work</Link>
        </p>
      </Modal>

      <Modal open={state.status === 'no_ad'} onClose={reset} title={messages.noAdTitle} icon={<Megaphone size={20} aria-hidden="true" />}>
        <div className={styles.message} role="status">
          <p>{state.message}</p>
        </div>
        <div className={styles.actions}>
          <Button variant="secondary" onClick={reset}>
            Cancel
          </Button>
          <Button onClick={continueWithoutAd} data-autofocus>
            Continue to download
          </Button>
        </div>
      </Modal>

      <Modal open={isOpen} onClose={reset} title={title} icon={<CircleAlert size={20} aria-hidden="true" />}>
        <div className={styles.message} role="alert">
          <CircleAlert size={20} className={styles.messageIcon} aria-hidden="true" />
          <p>{state.message}</p>
        </div>
        <p className={styles.hint}>
          {state.status === 'unavailable' ? `${themeTitle} does not have a downloadable file yet. ` : ''}
          Learn more on <Link href="/how-downloads-work">how downloads work</Link>.
        </p>
        <div className={styles.actions}>
          <Button variant="secondary" onClick={reset}>
            Close
          </Button>
        </div>
      </Modal>
    </>
  );
}
