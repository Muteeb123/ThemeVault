import { ChevronDown } from 'lucide-react';
import styles from './FaqList.module.css';

/** Native <details> accordion: keyboard accessible with zero client JavaScript. */
export default function FaqList({ faqs, plain = false }) {
  return (
    <div className={`${styles.list} ${plain ? styles.plain : ''}`}>
      {faqs.map((faq) => (
        <details key={faq.id} className={styles.item} id={faq.id}>
          <summary className={styles.question}>
            {faq.question}
            <ChevronDown size={20} className={styles.chevron} aria-hidden="true" />
          </summary>
          <p className={styles.answer}>{faq.answer}</p>
        </details>
      ))}
    </div>
  );
}
