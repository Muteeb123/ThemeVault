import ContentPage from '@/components/content/ContentPage';
import JsonLd from '@/components/common/JsonLd';
import FaqList from '@/components/home/FaqList';
import { faqs } from '@/data/faqs';
import { buildMetadata } from '@/lib/seo';
import { faqSchema } from '@/lib/structuredData';

export const metadata = buildMetadata({
  title: 'Frequently Asked Questions',
  description: 'Answers about free theme downloads, licensing, supported technologies and support.',
  path: '/faq',
});

export default function FaqPage() {
  return (
    <ContentPage title="Frequently asked questions" lead="Quick answers about downloads, licenses and the theme catalog.">
      <FaqList faqs={faqs} plain />
      <JsonLd data={faqSchema(faqs)} />
    </ContentPage>
  );
}
