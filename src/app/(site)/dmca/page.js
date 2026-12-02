import Link from 'next/link';
import ContentPage from '@/components/content/ContentPage';
import LegalContact, { LEGAL_UPDATED } from '@/components/content/LegalContact';
import { siteConfig } from '@/config/site';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Copyright & DMCA Policy',
  description: `How to report copyright infringement on ${siteConfig.name}, what a valid DMCA takedown notice must include, and how counter-notices work.`,
  path: '/dmca',
});

export default function DmcaPage() {
  const { name } = siteConfig;
  return (
    <ContentPage title="Copyright & DMCA policy" lead="How to report a copyright concern and how we respond.">
      <p>
        <em>Last updated: {LEGAL_UPDATED}</em>
      </p>

      <h2>Our commitment</h2>
      <p>
        {name} respects the rights of theme authors and other creators. We only intend to list themes that are original, open source or otherwise licensed for free
        redistribution, and we respond promptly to notices of claimed infringement under the U.S. Digital Millennium Copyright Act (DMCA) and similar laws.
      </p>

      <h2>Reporting infringement</h2>
      <p>
        If you believe a theme, image or other material on {name} infringes your copyright, send a written notice through <LegalContact subject="DMCA notice" />. A valid notice
        must include:
      </p>
      <ol>
        <li>Your physical or electronic signature (typing your full name is enough).</li>
        <li>Identification of the copyrighted work you believe is infringed.</li>
        <li>The URL of each page on {name} where the material appears (for example a theme page).</li>
        <li>Your name, postal address, telephone number and email address.</li>
        <li>A statement that you have a good-faith belief that the use is not authorised by the copyright owner, its agent or the law.</li>
        <li>
          A statement that the information in the notice is accurate and, under penalty of perjury, that you are the copyright owner or authorised to act on the owner’s
          behalf.
        </li>
      </ol>

      <h2>What happens next</h2>
      <ul>
        <li>We review each complete notice and, where it is valid, remove or disable access to the material — usually by unpublishing the theme and its download file.</li>
        <li>We may contact you if the notice is incomplete or unclear.</li>
        <li>Where possible, we tell the person who supplied the material that it was removed.</li>
      </ul>

      <h2>Counter-notices</h2>
      <p>
        If you believe material was removed by mistake or misidentification, you may send a counter-notice through <LegalContact subject="DMCA counter-notice" />. It must
        include:
      </p>
      <ol>
        <li>Your physical or electronic signature.</li>
        <li>Identification of the material that was removed and the URL where it appeared.</li>
        <li>A statement, under penalty of perjury, that you have a good-faith belief the material was removed by mistake or misidentification.</li>
        <li>
          Your name, address and telephone number, and a statement that you consent to the jurisdiction of the appropriate court and will accept service of process from the
          person who sent the original notice.
        </li>
      </ol>
      <p>
        After a valid counter-notice we may restore the material in 10 to 14 business days, unless the original complainant tells us they have started a court action.
      </p>

      <h2>Repeat infringement</h2>
      <p>We remove material from sources that repeatedly infringe copyright.</p>

      <h2>False claims</h2>
      <p>
        Knowingly making false statements in a notice or counter-notice may make you liable for damages. If you are unsure whether material infringes your rights, consider
        seeking legal advice first.
      </p>

      <p>
        See also our <Link href="/terms">Terms and conditions</Link> and <Link href="/privacy-policy">Privacy policy</Link>.
      </p>
    </ContentPage>
  );
}
