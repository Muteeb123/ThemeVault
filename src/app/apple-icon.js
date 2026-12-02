import { ImageResponse } from 'next/og';
import { siteConfig } from '@/config/site';
import { brandColors } from '@/config/brandColors';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** Apple touch icon matching the wordmark: first letter on the dark header colour, with a teal rule. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: brandColors.heroBg, borderRadius: 0, color: brandColors.onPrimary, fontSize: 104, fontWeight: 600 }}>
        <div style={{ display: 'flex', lineHeight: 1 }}>{siteConfig.name.charAt(0)}</div>
        <div style={{ width: 60, height: 10, marginTop: 14, borderRadius: 5, background: brandColors.accentOnDark }} />
      </div>
    ),
    size,
  );
}
