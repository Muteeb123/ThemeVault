import Link from 'next/link';
import { siteConfig } from '@/config/site';

/** "Contact us at …" for legal pages: the email from siteConfig when set, otherwise the contact page. */
export default function LegalContact({ subject }) {
  const { contactEmail } = siteConfig;
  if (contactEmail) {
    const href = `mailto:${contactEmail}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
    return <a href={href}>{contactEmail}</a>;
  }
  return <Link href="/contact">our contact page</Link>;
}

export const LEGAL_UPDATED = 'December 3, 2026';
