import { ImageResponse } from 'next/og';
import { siteConfig } from '@/config/site';
import { brandColors } from '@/config/brandColors';

export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Default social sharing image generated from the central branding config. */
export default function OpengraphImage() {
  const split = typeof siteConfig.logo.accentFrom === 'number' ? siteConfig.logo.accentFrom : siteConfig.name.length;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 80, background: brandColors.background, color: brandColors.text }}>
        <div style={{ display: 'flex', fontSize: 44, fontWeight: 600 }}>
          {siteConfig.name.slice(0, split)}
          <span style={{ color: brandColors.primary }}>{siteConfig.name.slice(split)}</span>
        </div>
        <div style={{ marginTop: 40, fontSize: 64, fontWeight: 600, lineHeight: 1.1, maxWidth: 900 }}>{siteConfig.tagline}</div>
        <div style={{ marginTop: 24, fontSize: 28, color: brandColors.textSecondary, maxWidth: 900 }}>Shopify · WordPress · React · Next.js · Laravel · HTML/CSS · Bootstrap</div>
      </div>
    ),
    size,
  );
}
