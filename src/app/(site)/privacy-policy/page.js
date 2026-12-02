import ContentPage from '@/components/content/ContentPage';
import { siteConfig } from '@/config/site';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Privacy Policy',
  description: `How ${siteConfig.name} handles information when you browse and download themes (draft).`,
  path: '/privacy-policy',
});

export default function PrivacyPolicyPage() {
  return (
    <ContentPage title="Privacy policy" draft updated="December 2026">
      <h2>Overview</h2>
      <p>This draft describes how {siteConfig.name} intends to handle information. It will be finalized after legal review.</p>
      <h2>Information we collect</h2>
      <ul>
        <li>No account is required to browse or download themes.</li>
        <li>Standard server logs (such as IP address, browser type and pages visited) may be kept for security and reliability.</li>
        <li>Download requests store a short-lived, single-use token and a one-way (keyed) hash of your IP address and browser string to prevent abuse. These records are deleted about a day after the link expires.</li>
        <li>Completed downloads are counted per theme with only the theme, file version and time — no personal data.</li>
      </ul>
      <h2>Advertising</h2>
      <ul>
        <li>ThemeVault may show advertisements in the theme listing, on theme pages and as a short step before a download. They are always labelled “Advertisement” or “Test advertisement”.</li>
        <li>No advertising network is connected at the moment: the ads shown are our own placeholder messages. They load no third-party scripts and set no advertising cookies.</li>
        <li>For the ad step before a download we create a short-lived ad session: the theme, start and finish times, and keyed one-way hashes of your IP address and browser string. A cookie named <code>tv_ad</code> (httpOnly, sent only to our download service, valid for up to ten minutes) ties the session to your browser. Ad session records are deleted after about eight days; we use them only to stop abuse and to count how many ad steps were started and finished.</li>
        <li>If a third-party advertising partner is added later, this section will name it and explain its cookies and your choices before it is enabled.</li>
      </ul>
      <h2>Your choices</h2>
      <p>You can block or delete cookies in your browser settings. Further rights and contact details will be added once this policy is finalized.</p>
    </ContentPage>
  );
}
