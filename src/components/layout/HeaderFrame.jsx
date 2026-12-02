'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import styles from './Header.module.css';

const SCROLL_AFTER = 8; // px scrolled before the bar gains a solid/blurred background

/**
 * Full-width sticky header. Transparent and borderless at the top of the home hero;
 * a solid, blurred bar with a bottom border after scrolling (and on other pages).
 */
export default function HeaderFrame({ children }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > SCROLL_AFTER);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return (
    <header className={styles.header} data-scrolled={scrolled ? 'true' : 'false'} data-over-hero={pathname === '/' ? 'true' : 'false'}>
      {children}
    </header>
  );
}
