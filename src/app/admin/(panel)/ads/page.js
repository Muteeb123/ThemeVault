import AdSettingsForm from '@/components/admin/AdSettingsForm';
import styles from '@/components/admin/Admin.module.css';
import { requireAdmin } from '@/lib/auth/session';
import { listProviders } from '@/services/ads/registry';
import { getAdSessionStats } from '@/services/ads/sessions';
import { MIN_WATCH_BOUNDS, getAdSettings } from '@/services/ads/settings';

export const metadata = { title: 'Ads' };

const STAT_LABELS = [
  ['started', 'Started'],
  ['completed', 'Completed'],
  ['verified', 'Verified'],
  ['consumed', 'Used for a download'],
  ['abandoned', 'Expired unfinished'],
];

function formatUtc(value) {
  if (!value) return null;
  return `${String(value).slice(0, 16).replace('T', ' ')} UTC`;
}

export default async function AdsPage() {
  await requireAdmin();
  const [settings, stats] = await Promise.all([getAdSettings({ fresh: true }), getAdSessionStats(7)]);
  const providers = listProviders();
  const { updatedAt, updatedBy, ...values } = settings;

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>Ads</h1>
          <p className={styles.pageLead}>
            {updatedAt ? `Last changed ${formatUtc(updatedAt)}${updatedBy ? ` by ${updatedBy}` : ''}.` : 'Never changed — every ad is off.'}
          </p>
        </div>
      </div>

      <div className={styles.stack}>
        <AdSettingsForm initialValues={values} providers={providers} bounds={MIN_WATCH_BOUNDS} />

        <section className={styles.panel} aria-labelledby="ad-stats-title">
          <div className={styles.panelBody}>
            <h2 id="ad-stats-title" className={styles.panelTitle}>
              Download ad sessions — last 7 days
            </h2>
            <p className={styles.panelLead}>Counted from the server’s ad session records. With the test provider, “verified” means the minimum time passed, not that someone watched.</p>
            {stats ? (
              <dl className={styles.fileFacts}>
                {STAT_LABELS.map(([key, label]) => (
                  <div key={key} style={{ display: 'contents' }}>
                    <dt>{label}</dt>
                    <dd>{stats[key].toLocaleString('en-US')}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className={styles.hint}>Stats are not available (run the database migrations).</p>
            )}
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="ad-providers-title">
          <div className={styles.panelBody}>
            <h2 id="ad-providers-title" className={styles.panelTitle}>
              Providers
            </h2>
            <dl className={styles.fileFacts}>
              {providers.map((provider) => (
                <div key={provider.id} style={{ display: 'contents' }}>
                  <dt>{provider.name}</dt>
                  <dd>
                    {provider.configured ? 'Ready' : 'Not configured'} — {provider.description}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </div>
    </>
  );
}
