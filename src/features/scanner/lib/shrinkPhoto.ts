/**
 * The API reads a photo of at most 1 MB (a JPEG or PNG up to 10,000 pixels a side), and a phone photo is several MB,
 * often a HEIC. The photo is redrawn smaller as a JPEG before it is sent. A label's text stays readable at 1,600 pixels.
 */
export const MAX_UPLOAD_BYTES = 900_000; // under the API's 1 MB, with room for the form's own bytes
export const MAX_SIDE_PIXELS = 1600;
const QUALITIES = [0.85, 0.7, 0.55];

/** The size that fits `width` x `height` inside `max` pixels on its longer side, keeping its shape and never growing it. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const scale = max / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

const toBlob = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));

/**
 * The photo as a JPEG the API accepts. A small JPEG or PNG is sent as it is. Throws when the browser cannot read the
 * picture (an unsupported format) or no quality brings it under the limit.
 */
export async function shrinkPhoto(file: File): Promise<File> {
  const sendable = file.type === 'image/jpeg' || file.type === 'image/png';
  if (sendable && file.size <= MAX_UPLOAD_BYTES) return file;

  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_SIDE_PIXELS);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, width, height);
    for (const quality of QUALITIES) {
      const blob = await toBlob(canvas, quality);
      if (blob && blob.size <= MAX_UPLOAD_BYTES) return new File([blob], 'label.jpg', { type: 'image/jpeg' });
    }
    throw new Error('The photo is too big even after shrinking it.');
  } finally {
    bitmap.close();
  }
}
