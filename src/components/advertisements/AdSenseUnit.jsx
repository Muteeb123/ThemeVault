'use client';

import { useEffect, useRef } from 'react';

/**
 * One responsive AdSense unit. The loader script is added once by the site layout;
 * this only asks AdSense to fill the <ins> after it mounts (also after client navigation).
 */
export default function AdSenseUnit({ client, slot, test = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    // Skip units AdSense already processed (React Strict Mode mounts effects twice in development).
    if (!element || element.getAttribute('data-adsbygoogle-status')) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Blocked by an ad blocker or not loaded yet — the reserved box simply stays empty.
    }
  }, []);

  return (
    <ins
      ref={ref}
      className="adsbygoogle"
      style={{ display: 'block', width: '100%' }}
      data-ad-client={client}
      data-ad-slot={slot}
      data-ad-format="auto"
      data-full-width-responsive="true"
      {...(test && { 'data-adtest': 'on' })}
    />
  );
}
