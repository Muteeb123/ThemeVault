import Link from 'next/link';
import ContentPage from '@/components/content/ContentPage';
import { siteConfig } from '@/config/site';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Contact Us',
  description: `How to get in touch with the ${siteConfig.name} team.`,
  path: '/contact',
});

export default function ContactPage() {
  const { contactEmail } = siteConfig;
  return (
    <ContentPage title="Contact us" lead="Questions about a theme, a license or a copyright concern? Here is how to reach us.">
      <h2>Email</h2>
      {contactEmail ? (
        <p>
          Write to us at <a href={`mailto:${contactEmail}`}>{contactEmail}</a>. We aim to reply within a few working days.
        </p>
      ) : (
        <p>
          <strong>Contact channels are coming soon.</strong> A monitored email address will be published here before the public launch.
        </p>
      )}
      <h2>Before you write</h2>
      <ul>
        <li>
          Many questions are answered in the <Link href="/faq">FAQ</Link>.
        </li>
        <li>
          For download questions, see <Link href="/how-downloads-work">How downloads work</Link>.
        </li>
        <li>
          For copyright notices, follow the steps in our <Link href="/dmca">Copyright &amp; DMCA policy</Link>.
        </li>
      </ul>
    </ContentPage>
  );
}
