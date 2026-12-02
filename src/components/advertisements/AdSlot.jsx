import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AD_PLACEMENTS } from '@/config/advertisements';
import { getProvider } from '@/services/ads/registry';
import { adModes, getAdSettings } from '@/services/ads/settings';
import AdSenseUnit from './AdSenseUnit';
import styles from './AdSlot.module.css';

/**
 * Server-rendered display ad slot. Renders NOTHING (no wrapper, no gap) when ads or the
 * placement are off, or the provider has nothing for this slot. Otherwise a clearly labelled,
 * height-reserved box. The test provider renders a house creative that links to our own pages.
 */
export default async function AdSlot({ placement }) {
  const config = AD_PLACEMENTS[placement];
  if (!config) return null;
  const settings = await getAdSettings();
  if (!adModes(settings)[config.setting]) return null;
  const provider = getProvider(settings.provider);
  if (!provider?.isConfigured() || !provider.supports.display) return null;
  const descriptor = provider.renderPlacement(placement);
  if (!descriptor) return null;

  const label = settings.testMode || provider.id === 'test' ? 'Test advertisement' : 'Advertisement';
  const { creative } = descriptor;
  const isNetwork = descriptor.kind === 'adsense';

  return (
    <aside className={[styles.slot, styles[config.layout]].join(' ')} aria-label={label} data-ad-placement={placement} data-ad-provider={provider.id}>
      <span className={styles.label}>{label}</span>
      <div className={[styles.container, isNetwork ? styles.network : ''].join(' ')} style={{ minHeight: config.minHeight }}>
        {isNetwork && <AdSenseUnit client={descriptor.client} slot={descriptor.slot} test={settings.testMode} />}
        {descriptor.kind === 'house' && (
          <div className={styles.house}>
            <p className={styles.title}>{creative.title}</p>
            <p className={styles.body}>{creative.body}</p>
            <Link href={creative.href} className={styles.cta}>
              {creative.cta}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
