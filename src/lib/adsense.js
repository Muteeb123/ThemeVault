import { siteConfig } from '@/config/site';

/**
 * AdSense publisher id ("ca-pub-" + digits): ADSENSE_CLIENT_ID if set, else siteConfig.adsenseClient.
 * Returns null when neither is a valid id.
 */
export function adsenseClientId() {
  const raw = (process.env.ADSENSE_CLIENT_ID || siteConfig.adsenseClient || '').trim();
  const id = raw.startsWith('pub-') ? `ca-${raw}` : raw;
  return /^ca-pub-\d{10,20}$/.test(id) ? id : null;
}

/** "pub-XXXX" form used in ads.txt. */
export function adsensePublisherId() {
  const client = adsenseClientId();
  return client ? client.slice(3) : null;
}
