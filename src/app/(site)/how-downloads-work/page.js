import Link from 'next/link';
import ContentPage from '@/components/content/ContentPage';
import DownloadSteps from '@/components/home/DownloadSteps';
import { buildMetadata } from '@/lib/seo';

export const metadata = buildMetadata({
  title: 'How Downloads Work',
  description: 'How free theme downloads work: an optional short ad, server-side checks and secure single-use links that expire after five minutes.',
  path: '/how-downloads-work',
});

export default function HowDownloadsWorkPage() {
  return (
    <ContentPage title="How downloads work" lead="Every theme is free. Here is what happens when you click Download.">
      <DownloadSteps headingLevel="h2" plain />
      <h2>Secure, single-use links</h2>
      <ul>
        <li>Theme files are stored privately and are never reachable through a public URL.</li>
        <li>When you click <strong>Download</strong>, the server checks the theme and creates a random, single-use link.</li>
        <li>Each link expires after five minutes and stops working once used — get a fresh one from the theme page any time.</li>
        <li>All checks happen on the server — your browser tools keep working as normal.</li>
        <li>Some catalog entries do not have a file yet; for those you will see “File not found”.</li>
      </ul>
      <h2>The short ad step</h2>
      <p>To keep every theme free, ThemeVault may show a short advertisement before the download link is created. You will never be asked to pay or create an account.</p>
      <ul>
        <li>The ad opens in a small window with a visible countdown (usually 15 seconds). You can cancel at any time; your download simply does not start.</li>
        <li>When the countdown ends, choose <strong>Continue to download</strong>. The server checks with its own clock that the time really passed, then creates your single-use link.</li>
        <li>One finished ad unlocks one download of that theme, in the same browser, within ten minutes.</li>
        <li>The check only confirms that the time passed — it does not watch you, use your camera or track whether you looked at the screen.</li>
        <li>A small cookie (<code>tv_ad</code>) links the ad to your browser for up to ten minutes. It is only sent to our download service and contains no personal data.</li>
        <li>Right now ads are placeholders labelled “Test advertisement”. No advertising network is connected, and the step may be switched off entirely.</li>
      </ul>
      <p>
        Have a question? Visit the <Link href="/faq">FAQ</Link>.
      </p>
    </ContentPage>
  );
}
