'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Cpu, FolderTree, LayoutGrid, Megaphone } from 'lucide-react';
import styles from './Admin.module.css';

const LINKS = [
  { href: '/admin/themes', label: 'Themes', icon: LayoutGrid },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/technologies', label: 'Technologies', icon: Cpu },
  { href: '/admin/ads', label: 'Ads', icon: Megaphone },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className={styles.nav} aria-label="Admin">
      {LINKS.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} className={styles.navLink} aria-current={pathname.startsWith(href) ? 'page' : undefined}>
          <Icon size={16} aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
