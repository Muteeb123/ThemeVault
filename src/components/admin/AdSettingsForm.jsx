'use client';

import { startTransition, useActionState } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import Button from '@/components/common/Button';
import { saveAdSettingsAction } from '@/app/admin/actions';
import FormField from './FormField';
import styles from './Admin.module.css';

function Toggle({ name, label, hint, defaultChecked, error }) {
  const hintId = `${name}-hint`;
  return (
    <div className={styles.field}>
      <label className={styles.check}>
        <input type="checkbox" name={name} defaultChecked={defaultChecked} aria-describedby={hint || error ? hintId : undefined} aria-invalid={error ? 'true' : undefined} /> {label}
      </label>
      {(hint || error) && (
        <p id={hintId} className={error ? styles.error : styles.hint}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

/** /admin/ads settings form (validated by saveAdSettingsAction). */
export default function AdSettingsForm({ initialValues, providers, bounds }) {
  const [state, formAction, pending] = useActionState(saveAdSettingsAction, { values: initialValues });
  const values = state?.values ?? initialValues;
  const errors = state?.errors ?? {};

  function submitWithoutReset(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  // key forces the uncontrolled inputs to pick up server-normalised values after each save.
  const key = JSON.stringify(values);

  return (
    <form action={formAction} onSubmit={submitWithoutReset} className={styles.form} noValidate key={key}>
      {state?.message && (
        <p className={`${styles.notice} ${state.saved ? styles.noticeSuccess : styles.noticeError}`} role={state.saved ? 'status' : 'alert'} style={{ marginBottom: 0 }}>
          {state.message}
        </p>
      )}
      <section className={styles.panel} aria-labelledby="ads-switch-title">
        <div className={`${styles.panelBody} ${styles.stack}`}>
          <div>
            <h2 id="ads-switch-title" className={styles.panelTitle}>
              Ads
            </h2>
            <p className={styles.panelLead}>When the master switch is off the site shows no ad slots and downloads work directly.</p>
          </div>
          <Toggle name="adsEnabled" label="Enable ads (master switch)" defaultChecked={values.adsEnabled} />
          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>Placements</legend>
            <Toggle name="placementListing" label="Listing & site pages (home, /themes, categories, technologies, info pages)" defaultChecked={values.placementListing} />
            <Toggle name="placementDetail" label="Theme pages (sidebar, after the description, above related themes)" defaultChecked={values.placementDetail} />
            <Toggle name="placementDownload" label="Download step (short ad before the file, can be skipped)" defaultChecked={values.placementDownload} />
            <Toggle
              name="requireAdForDownload"
              label="Require a verified ad before every download"
              hint="The server refuses download links until the ad session is verified. Turning this on also turns on the download step."
              defaultChecked={values.requireAdForDownload}
            />
          </fieldset>
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="ads-provider-title">
        <div className={`${styles.panelBody} ${styles.stack}`}>
          <h2 id="ads-provider-title" className={styles.panelTitle}>
            Provider
          </h2>
          <div className={styles.grid2}>
            <FormField as="select" name="provider" label="Active provider" defaultValue={values.provider} error={errors.provider} hint="Only configured providers can be saved.">
              {providers.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.name}
                  {provider.configured ? '' : ' — not configured'}
                </option>
              ))}
            </FormField>
            <FormField
              name="minWatchSeconds"
              label="Minimum ad time (seconds)"
              type="number"
              inputMode="numeric"
              min={bounds.min}
              max={bounds.max}
              defaultValue={values.minWatchSeconds}
              hint={`Between ${bounds.min} and ${bounds.max}. Measured by the server clock.`}
              error={errors.minWatchSeconds}
            />
          </div>
          <Toggle name="testMode" label="Test mode (label every ad “Test advertisement”)" defaultChecked={values.testMode} error={errors.testMode} />
        </div>
      </section>

      <div className={styles.formActions}>
        <Button type="submit" disabled={pending} aria-busy={pending}>
          {pending ? <LoaderCircle size={18} aria-hidden="true" /> : <Save size={18} aria-hidden="true" />}
          {pending ? 'Saving…' : 'Save ad settings'}
        </Button>
      </div>
    </form>
  );
}
