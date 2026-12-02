import Link from 'next/link';
import ContentPage from '@/components/content/ContentPage';
import LegalContact, { LEGAL_UPDATED } from '@/components/content/LegalContact';
import { siteConfig } from '@/config/site';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Privacy Policy',
  description: `How ${siteConfig.name} collects, uses and protects information when you browse and download free themes, including cookies and Google AdSense advertising.`,
  path: '/privacy-policy',
});

export default function PrivacyPolicyPage() {
  const { name } = siteConfig;
  return (
    <ContentPage title="Privacy policy" lead={`How ${name} handles information when you use the site.`}>
      <p>
        <em>Last updated: {LEGAL_UPDATED}</em>
      </p>

      <h2>Who we are</h2>
      <p>
        {name} (“we”, “us”) runs the website at {siteConfig.url.replace(/^https?:\/\//, '')}, a free library of website themes and templates. This policy explains what
        information we collect, why, how long we keep it and the choices you have. Questions can be sent through <LegalContact subject="Privacy question" />.
      </p>

      <h2>Information we collect</h2>
      <h3>You do not need an account</h3>
      <p>You can browse and download every theme without signing up. We do not ask for your name, email address or payment details.</p>

      <h3>Server and security logs</h3>
      <p>
        Like most websites, our hosting providers automatically record technical data when pages are requested: IP address, browser type, the page requested, the referring
        page and the time. We use this only to keep the site secure, prevent abuse and fix errors.
      </p>

      <h3>Downloads</h3>
      <ul>
        <li>
          When you click Download, we create a short-lived, single-use download link. To prevent automated abuse we store it with a keyed one-way hash of your IP address and
          browser string — not the IP address itself.
        </li>
        <li>Expired download records are deleted periodically.</li>
        <li>We count completed downloads per theme using only the theme, file version and time. These counts contain no personal data.</li>
      </ul>

      <h3>Messages you send us</h3>
      <p>If you contact us, we use your email address and message only to reply and to handle your request (for example a copyright notice).</p>

      <h2>Cookies</h2>
      <ul>
        <li>
          <strong>Download ad step</strong> — when an ad is shown before a download, a cookie named <code>tv_ad</code> (httpOnly, valid for up to ten minutes) links that
          short ad session to your browser so the download can continue. Ad session records hold the theme, start and finish times and keyed hashes of your IP address and
          browser string, and are deleted after about eight days.
        </li>
        <li>
          <strong>Administrators only</strong> — the <code>tv_admin_session</code> cookie keeps site administrators signed in. Visitors never receive it.
        </li>
        <li>
          <strong>Advertising cookies</strong> — set by Google and its partners, as described below.
        </li>
      </ul>
      <p>You can block or delete cookies in your browser settings. Blocking cookies does not stop you from browsing or downloading themes.</p>

      <h2>Advertising (Google AdSense)</h2>
      <p>{name} is free because it shows advertisements served by Google AdSense. Ads are labelled “Advertisement”.</p>
      <ul>
        <li>Third-party vendors, including Google, use cookies to serve ads based on your previous visits to this website and other websites.</li>
        <li>Google’s use of advertising cookies enables it and its partners to serve ads based on your visits to this site and/or other sites on the internet.</li>
        <li>
          You can opt out of personalised advertising in Google’s{' '}
          <a href="https://adssettings.google.com" rel="noopener noreferrer" target="_blank">
            Ads Settings
          </a>
          , and out of some third-party vendors’ use of cookies for personalised advertising at{' '}
          <a href="https://www.aboutads.info/choices/" rel="noopener noreferrer" target="_blank">
            aboutads.info
          </a>
          .
        </li>
        <li>
          Learn more in{' '}
          <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer" target="_blank">
            How Google uses information from sites or apps that use its services
          </a>
          .
        </li>
        <li>Where the law requires it (for example in the European Economic Area, the UK and Switzerland), you are asked for consent before personalised ads are shown.</li>
      </ul>

      <h2>How we use information</h2>
      <ul>
        <li>To deliver pages and theme downloads.</li>
        <li>To protect the site against abuse, such as automated bulk downloading.</li>
        <li>To show the advertising that keeps the site free.</li>
        <li>To see which themes are downloaded, using counts that contain no personal data.</li>
        <li>To answer messages you send us.</li>
      </ul>
      <p>We do not sell your personal information, and we do not use it to build profiles of you.</p>

      <h2>Service providers</h2>
      <p>
        We use trusted providers to run the site: hosting (Vercel), database (Supabase), file storage (Cloudflare) and advertising (Google). They process data only to provide
        their services, under their own privacy terms.
      </p>

      <h2>How long we keep information</h2>
      <ul>
        <li>Download link records: deleted periodically after the link expires.</li>
        <li>Download ad sessions: about eight days.</li>
        <li>Messages: only as long as needed to handle your request.</li>
        <li>Hosting logs: according to our hosting providers’ retention periods.</li>
      </ul>

      <h2>Your rights</h2>
      <p>
        Depending on where you live (for example under the GDPR in Europe or California privacy law), you may have the right to ask what personal information we hold about you,
        to have it corrected or deleted, to object to or restrict its use, and to complain to your local data protection authority. Because the site does not ask for names or
        emails, we usually hold very little that can identify you. To make a request, contact us through <LegalContact subject="Privacy request" />.
      </p>

      <h2>Children</h2>
      <p>{name} is not directed at children under 13 (or the minimum age in your country), and we do not knowingly collect their personal information.</p>

      <h2>Security</h2>
      <p>
        Pages are served over HTTPS, IP addresses used for abuse protection are stored only as keyed hashes, theme files are delivered through private single-use links, and the
        admin area requires authentication. No method of transmission or storage is completely secure, but we work to protect the information we hold.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        We may update this policy when the site or the law changes; the date at the top shows the current version. See also our <Link href="/terms">Terms and conditions</Link>{' '}
        and <Link href="/dmca">Copyright &amp; DMCA policy</Link>.
      </p>
    </ContentPage>
  );
}
