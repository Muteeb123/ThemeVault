import Image from 'next/image';

/**
 * Theme preview image. Remote R2 (or other http) sources are unoptimized so
 * they are requested directly and do not consume Vercel Image Optimization quota
 * or fail when /media/themes 302s to r2.dev.
 */
export default function ThemeImage({ src, alt = '', unoptimized, ...props }) {
  const remote = typeof src === 'string' && /^https?:\/\//i.test(src);
  return <Image src={src} alt={alt} {...props} unoptimized={Boolean(unoptimized || remote)} />;
}
