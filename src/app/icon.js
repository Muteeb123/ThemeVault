import { ImageResponse } from 'next/og';
import { siteConfig } from '@/config/site';
import { brandColors } from '@/config/brandColors';

export const size = { width: 64, height: 64 };
export const contentType = 'image/png';

/** Favicon matching the wordmark: first letter on the dark header colour, with a teal rule. */
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: brandColors.heroBg, borderRadius: 12, color: brandColors.onPrimary, fontSize: 38, fontWeight: 600 }}>
        <div style={{ display: 'flex', lineHeight: 1 }}>{siteConfig.name.charAt(0)}</div>
        <div style={{ width: 22, height: 4, marginTop: 5, borderRadius: 2, background: brandColors.accentOnDark }} />
      </div>
    ),
    size,
  );
}
