import ContentPage from '@/components/content/ContentPage';
import { siteConfig } from '@/config/site';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'Terms and Conditions',
  description: `Terms for using ${siteConfig.name} and downloading free themes (draft).`,
  path: '/terms',
});

export default function TermsPage() {
  return (
    <ContentPage title="Terms and conditions" draft updated="December 2026">
      <h2>Using the site</h2>
      <p>By using {siteConfig.name} you agree to use the site lawfully and not to interfere with its operation, including automated bulk downloading or attempts to bypass download checks.</p>
      <h2>Theme licenses</h2>
      <p>Each theme is provided under the license shown on its page. That license governs how you may use, modify and redistribute the theme.</p>
      <h2>No warranty</h2>
      <p>Themes are provided “as is”, without warranty of any kind. You are responsible for testing a theme before using it in production.</p>
      <h2>Changes</h2>
      <p>These terms may change as the platform evolves. The final version will be published after legal review.</p>
    </ContentPage>
  );
}
