/**
 * Downscales and recompresses preview images for storage.
 * Never upscales. Output is always WebP at IMAGE_QUALITY.
 */
import sharp from 'sharp';

export const MAX_SCREENSHOT_WIDTH = 1600;
export const MAX_THUMB_WIDTH = 800;
export const IMAGE_QUALITY = 90;

/**
 * @param {Buffer} buffer
 * @param {{ maxWidth: number, quality?: number }} options
 * @returns {Promise<{ buffer: Buffer, width: number, height: number, ext: 'webp', mime: 'image/webp' }>}
 */
export async function processImage(buffer, { maxWidth, quality = IMAGE_QUALITY }) {
  if (!Number.isFinite(maxWidth) || maxWidth < 1) {
    throw new Error('processImage requires a positive maxWidth');
  }

  const image = sharp(buffer, { failOn: 'none', animated: false }).rotate();
  const meta = await image.metadata();
  if (!meta.width || !meta.height) {
    throw new Error('Could not read image dimensions');
  }

  // smartSubsample is off so UI text and edges stay sharper.
  const pipeline = image
    .resize({
      width: Math.round(maxWidth),
      withoutEnlargement: true,
    })
    .webp({ quality, effort: 4, alphaQuality: quality, smartSubsample: false });

  const out = await pipeline.toBuffer();
  const outMeta = await sharp(out).metadata();
  return {
    buffer: out,
    width: outMeta.width,
    height: outMeta.height,
    ext: 'webp',
    mime: 'image/webp',
  };
}
