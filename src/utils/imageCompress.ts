export interface CompressedImage {
  base64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}

const MAX_DIMENSION = 1400;
const JPEG_QUALITY = 0.78;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      const idx = raw.indexOf(',');
      resolve(idx !== -1 ? raw.slice(idx + 1) : raw);
    };
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

/**
 * Downscales large smartphone photos to max 1400px on the longest edge
 * and re-encodes as compact JPEG (~100-220 KB) so upload and OCR are much faster
 * while keeping handwritten text sharp and readable.
 */
export async function compressPhotoForOcr(file: File): Promise<CompressedImage> {
  const allowedFallback = (
    file.type === 'image/png' || file.type === 'image/webp'
      ? file.type
      : 'image/jpeg'
  ) as 'image/jpeg' | 'image/png' | 'image/webp';

  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return { base64: await fileToBase64(file), mimeType: allowedFallback };
    }

    // White background ensures transparent PNGs remain legible when saved as JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();

    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) {
      return { base64: await fileToBase64(file), mimeType: allowedFallback };
    }

    return {
      base64: dataUrl.slice(commaIdx + 1),
      mimeType: 'image/jpeg',
    };
  } catch {
    return {
      base64: await fileToBase64(file),
      mimeType: allowedFallback,
    };
  }
}
