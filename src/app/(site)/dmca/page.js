import ContentPage from '@/components/content/ContentPage';
import { siteConfig } from '@/config/site';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Copyright & DMCA Policy',
  description: `How to report copyright concerns about content on ${siteConfig.name} (draft).`,
  path: '/dmca',
});

export default function DmcaPage() {
  return (
    <ContentPage title="Copyright & DMCA policy" draft updated="December 2026">
      <h2>Respecting creators</h2>
      <p>{siteConfig.name} respects intellectual property rights and expects contributors to do the same. Themes must be original or properly licensed for redistribution.</p>
      <h2>Submitting a notice</h2>
      <p>A valid notice should include:</p>
      <ul>
        <li>Identification of the copyrighted work and the page where the allegedly infringing material appears.</li>
        <li>Your contact information.</li>
        <li>A statement of good-faith belief that the use is not authorized.</li>
        <li>A statement that the information is accurate and that you are authorized to act for the rights holder.</li>
        <li>Your physical or electronic signature.</li>
      </ul>
      <p>
        <strong>The designated contact for notices will be published here before launch.</strong>
      </p>
      <h2>Counter-notices</h2>
      <p>If content you provided was removed in error, you will be able to submit a counter-notice. The procedure will be described in the final version of this policy.</p>
    </ContentPage>
  );
}
