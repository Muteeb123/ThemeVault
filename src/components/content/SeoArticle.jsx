import JsonLd from '@/components/common/JsonLd';
import FaqList from '@/components/home/FaqList';
import { faqSchema } from '@/lib/structuredData';
import styles from './SeoArticle.module.css';

/**
 * Long-form, crawlable copy for a listing (generated in lib/seoContent.js) plus an FAQ
 * accordion with matching FAQPage structured data.
 * sections: [{ heading, paragraphs: string[], list?: string[] }]
 */
export default function SeoArticle({ id = 'about', title, sections = [], faqs = [], faqTitle = 'Frequently asked questions' }) {
  if (!sections.length && !faqs.length) return null;
  return (
    <section className={styles.article} aria-labelledby={`${id}-heading`}>
      {title && (
        <h2 id={`${id}-heading`} className={styles.title}>
          {title}
        </h2>
      )}
      {sections.map((section, index) => {
        const Heading = !title && index === 0 ? 'h2' : 'h3';
        return (
          <div key={section.heading} className={styles.block}>
            <Heading id={!title && index === 0 ? `${id}-heading` : undefined} className={styles.heading}>
              {section.heading}
            </Heading>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 40)} className={styles.paragraph}>
                {paragraph}
              </p>
            ))}
            {section.list?.length > 0 && (
              <ul className={styles.list}>
                {section.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
      {faqs.length > 0 && (
        <div className={styles.faq}>
          <h2 className={styles.faqTitle}>{faqTitle}</h2>
          <FaqList faqs={faqs} />
          <JsonLd data={faqSchema(faqs)} />
        </div>
      )}
    </section>
  );
}
