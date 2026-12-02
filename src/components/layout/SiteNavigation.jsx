'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Form from 'next/form';
import { usePathname } from 'next/navigation';
import { Menu, Search, X } from 'lucide-react';
import Modal from '@/components/common/Modal';
import { ButtonLink } from '@/components/common/Button';
import formStyles from '@/components/filters/SearchForm.module.css';
import styles from './SiteNavigation.module.css';

// Phones keep the search dialog; wider screens open the search inline in the header bar.
const PHONE_QUERY = '(max-width: 640px)';

function isActive(pathname, href) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

export default function SiteNavigation({ links, siteName }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [inlineOpen, setInlineOpen] = useState(false);
  const searchButtonRef = useRef(null);
  const inlineRef = useRef(null);
  const inputRef = useRef(null);

  function openSearch() {
    if (window.matchMedia(PHONE_QUERY).matches) setSearchOpen(true);
    else setInlineOpen(true);
  }

  function closeInline({ restoreFocus = true } = {}) {
    setInlineOpen(false);
    if (restoreFocus) requestAnimationFrame(() => searchButtonRef.current?.focus());
  }

  useEffect(() => {
    if (!inlineOpen) return undefined;
    inputRef.current?.focus();
    function onPointerDown(event) {
      if (!inlineRef.current?.contains(event.target) && !inputRef.current?.value) closeInline({ restoreFocus: false });
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [inlineOpen]);

  return (
    <nav className={`${styles.nav} ${inlineOpen ? styles.searching : ''}`} aria-label="Main">
      {inlineOpen && (
        <div ref={inlineRef} className={styles.inlineSearch}>
          <Form
            id="header-search"
            action="/themes"
            role="search"
            className={styles.inlineForm}
            onSubmit={() => setInlineOpen(false)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                closeInline();
              }
            }}
          >
            <label htmlFor="header-search-input" className="visually-hidden">
              Search themes
            </label>
            <Search className={styles.inlineIcon} size={17} aria-hidden="true" />
            <input
              ref={inputRef}
              id="header-search-input"
              name="q"
              type="search"
              className={styles.inlineInput}
              placeholder="Search themes by name, technology or feature"
              autoComplete="off"
              required
            />
            <button type="button" className={styles.inlineClose} onClick={() => closeInline()} aria-label="Close search">
              <X size={17} aria-hidden="true" />
            </button>
          </Form>
        </div>
      )}

      <ul className={styles.links}>
        {links.map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <li key={link.href}>
              <Link href={link.href} className={`${styles.link} ${active ? styles.active : ''}`} aria-current={active ? 'page' : undefined}>
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className={styles.actions}>
        <button
          ref={searchButtonRef}
          type="button"
          className={`${styles.iconButton} ${styles.searchToggle}`}
          onClick={() => (inlineOpen ? closeInline() : openSearch())}
          aria-expanded={inlineOpen || searchOpen}
          aria-controls={inlineOpen ? 'header-search' : undefined}
          aria-label="Search themes"
        >
          <Search size={19} aria-hidden="true" />
        </button>
        <ButtonLink href="/themes" className={styles.cta}>
          Explore themes
        </ButtonLink>
        <button
          type="button"
          className={`${styles.iconButton} ${styles.menuButton}`}
          onClick={() => setMenuOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          aria-label="Open menu"
        >
          <Menu size={21} aria-hidden="true" />
        </button>
      </div>

      <Modal open={searchOpen} onClose={() => setSearchOpen(false)} title={`Search ${siteName}`}>
        <Form action="/themes" className={formStyles.form} onSubmit={() => setSearchOpen(false)} role="search">
          <label htmlFor="global-search" className="visually-hidden">
            Search themes
          </label>
          <Search className={formStyles.icon} size={18} aria-hidden="true" />
          <input
            id="global-search"
            name="q"
            type="search"
            className={formStyles.input}
            placeholder="Search by name, technology or feature"
            autoComplete="off"
            data-autofocus
            required
          />
          <button type="submit" className={formStyles.submit}>
            Search
          </button>
        </Form>
      </Modal>

      <Modal open={menuOpen} onClose={() => setMenuOpen(false)} title="Menu" variant="drawer" tone="dark">
        <ul className={styles.mobileList}>
          {links.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={`${styles.mobileLink} ${active ? styles.active : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <p className={styles.mobileSection}>Help</p>
        <ul className={styles.mobileList}>
          {[
            { href: '/how-downloads-work', label: 'How downloads work' },
            { href: '/faq', label: 'FAQ' },
            { href: '/contact', label: 'Contact' },
          ].map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={styles.mobileLink} onClick={() => setMenuOpen(false)}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </Modal>
    </nav>
  );
}
