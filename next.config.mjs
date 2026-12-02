function r2ImageRemotePatterns() {
  const patterns = [{ protocol: 'https', hostname: '*.r2.dev', pathname: '/**' }];
  const raw = String(process.env.R2_PUBLIC_MEDIA_URL || '').trim();
  if (raw) {
    try {
      const url = new URL(raw);
      if (url.hostname && url.hostname !== '*.r2.dev') {
        patterns.push({ protocol: url.protocol.replace(':', '') || 'https', hostname: url.hostname, pathname: '/**' });
      }
    } catch {
      /* ignore a malformed URL — the app still serves /media without a public host */
    }
  }
  return patterns;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Dev only: let tunnels (ngrok) load dev scripts; Next.js blocks other origins by default.
  allowedDevOrigins: ['*.ngrok-free.app', '*.ngrok.app', '*.ngrok.io'],
  images: {
    formats: ['image/webp'],
    // 82 matches stored preview quality; 75 remains the default for unspecified Images.
    qualities: [75, 82, 90],
    // Screenshots are local assets; widths tuned for the card grid and detail gallery.
    deviceSizes: [640, 828, 1080, 1280, 1440, 1920],
    imageSizes: [96, 160, 256, 384],
    // Public R2 media (r2.dev or a custom domain in R2_PUBLIC_MEDIA_URL). Needed at build time on Vercel.
    remotePatterns: r2ImageRemotePatterns(),
  },
  async headers() {
    return [
      {
        // API endpoints (downloads, admin uploads) must never be indexed or cached.
        source: '/api/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
      {
        // Admin panel: never indexed, never cached by shared caches.
        source: '/admin/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
      {
        source: '/admin',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
    ];
  },
};

export default nextConfig;
