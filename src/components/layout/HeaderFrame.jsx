'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import styles from './Header.module.css';

const FLOAT_AFTER = 24; // px scrolled before the bar detaches and floats

/**
 * Header wrapper: full-width and attached at the top of the page, a floating inset bar
 * once the page is scrolled. Height never changes, so content does not move.
 */
export default function HeaderFrame({ children }) {
  const pathname = usePathname();
  const [floating, setFloating] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setFloating(window.scrollY > FLOAT_AFTER);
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
  }, []);

  return (
    <header className={styles.header} data-floating={floating ? 'true' : 'false'} data-over-hero={pathname === '/' ? 'true' : 'false'}>
      {children}
    </header>
  );
}
