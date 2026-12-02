import Link from 'next/link';
import ContentPage from '@/components/content/ContentPage';
import LegalContact, { LEGAL_UPDATED } from '@/components/content/LegalContact';
import { siteConfig } from '@/config/site';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Terms and Conditions',
  description: `The terms for using ${siteConfig.name} and downloading free website themes and templates: licenses, acceptable use, advertising and disclaimers.`,
  path: '/terms',
});

export default function TermsPage() {
  const { name } = siteConfig;
  return (
    <ContentPage title="Terms and conditions" lead={`The rules for using ${name} and downloading themes.`}>
      <p>
        <em>Last updated: {LEGAL_UPDATED}</em>
      </p>

      <h2>Agreement</h2>
      <p>
        By using {name} (the “site”) you agree to these terms and to our <Link href="/privacy-policy">Privacy policy</Link>. If you do not agree, please do not use the site.
      </p>

      <h2>The service</h2>
      <p>
        {name} is a free library of website themes and templates. Browsing and downloading are free and need no account. Downloads are delivered through short-lived,
        single-use links, and a short advertisement may be shown before a download. We may add, change or remove themes and features at any time.
      </p>

      <h2>Theme licenses</h2>
      <ul>
        <li>Each theme is provided under the license shown on its page (for example the MIT License or the {name} Free License). That license decides how you may use, modify and share the theme.</li>
        <li>Unless a theme’s license allows it, you may not resell, sublicense or redistribute the original or modified theme files as a standalone template.</li>
        <li>Theme names, logos and trademarks belong to their respective owners. Downloading a theme does not give you rights to any third-party trademark.</li>
        <li>Fonts, images, icons or libraries bundled with a theme may have their own licenses. Check them before using a theme in a commercial project.</li>
      </ul>

      <h2>Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>download in bulk with scripts, bots or scrapers, or try to bypass download links, rate limits or ad checks;</li>
        <li>interfere with the site’s security or operation, or try to access the admin area without permission;</li>
        <li>use the site or its themes for anything unlawful, or to infringe someone else’s rights;</li>
        <li>click ads artificially or encourage others to do so.</li>
      </ul>
      <p>We may block access for anyone who breaks these rules.</p>

      <h2>Advertising</h2>
      <p>
        The site is supported by advertising, including Google AdSense. Ads are provided by third parties; we do not endorse advertised products and are not responsible for
        third-party websites you visit from an ad.
      </p>

      <h2>No warranty</h2>
      <p>
        Themes and the site are provided “as is” and “as available”, without warranties of any kind, express or implied, including fitness for a particular purpose and
        non-infringement. Test a theme before using it in production and keep your own backups.
      </p>

      <h2>Limitation of liability</h2>
      <p>
        To the fullest extent permitted by law, {name} is not liable for any indirect, incidental or consequential loss — including lost data, revenue or profits — arising from
        your use of the site or any theme. Nothing in these terms limits liability that cannot be limited by law.
      </p>

      <h2>Copyright concerns</h2>
      <p>
        If you believe a theme on the site infringes your rights, follow our <Link href="/dmca">Copyright &amp; DMCA policy</Link>. We remove infringing material when we receive
        a valid notice.
      </p>

      <h2>Links to other websites</h2>
      <p>The site may link to third-party websites. We are not responsible for their content or practices.</p>

      <h2>Changes to these terms</h2>
      <p>We may update these terms from time to time; the date at the top shows the current version. Continuing to use the site after a change means you accept the updated terms.</p>

      <h2>Contact</h2>
      <p>
        Questions about these terms can be sent through <LegalContact subject="Terms question" />.
      </p>
    </ContentPage>
  );
}
