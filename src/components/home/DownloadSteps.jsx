import { Download, MousePointerClick, Search, ShieldCheck } from 'lucide-react';
import styles from './DownloadSteps.module.css';

const STEPS = [
  { icon: Search, title: 'Find a theme', text: 'Search or filter the catalog by technology and category.' },
  { icon: MousePointerClick, title: 'Review the details', text: 'Check screenshots, features, license and installation steps.' },
  { icon: ShieldCheck, title: 'Unlock the download', text: 'Sometimes a short, labelled ad comes first — no account or payment, ever.' },
  { icon: Download, title: 'Get a secure link', text: 'A single-use link that expires after five minutes delivers the file.' },
];

export default function DownloadSteps({ headingLevel: Heading = 'h3', plain = false }) {
  return (
    <ol className={`${styles.steps} ${plain ? styles.plain : ''}`}>
      {STEPS.map(({ icon: StepIcon, title, text }, index) => (
        <li key={title} className={styles.step}>
          <span className={styles.number}>Step {String(index + 1).padStart(2, '0')}</span>
          <span className={styles.icon}>
            <StepIcon size={20} aria-hidden="true" />
          </span>
          <Heading className={styles.title}>{title}</Heading>
          <p className={styles.text}>{text}</p>
        </li>
      ))}
    </ol>
  );
}
