/**
 * Pictures chosen on a phone are several MB (the API takes 5 MB for a profile photo and 1 MB for a logo). They are
 * redrawn smaller in the browser before they are sent, so a photo straight from the camera works.
 */
export const AVATAR_SIDE_PIXELS = 512;
export const LOGO_MAX_BYTES = 900_000; // under the API's 1 MB, with room for the form's own bytes
export const PROJECT_PHOTO_MAX_SIDE_PIXELS = 2048;
export const PROJECT_PHOTO_JPEG_QUALITY = 0.9;
const LOGO_SIDES = [1024, 768, 512];

/** The biggest centered square of a `width` x `height` picture. */
export function centeredSquare(width: number, height: number): { x: number; y: number; side: number } {
  const side = Math.min(width, height);
  return { x: Math.floor((width - side) / 2), y: Math.floor((height - side) / 2), side };
}

/** The size that fits `width` x `height` inside `max` pixels on its longer side, keeping its shape and never growing it. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const scale = max / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** A profile photo as a square JPEG cut from the middle of the picture, at most 512 pixels a side. Throws when the browser cannot read it. */
export async function prepareAvatar(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  try {
    const { x, y, side } = centeredSquare(bitmap.width, bitmap.height);
    const out = Math.min(side, AVATAR_SIDE_PIXELS);
    const canvas = document.createElement('canvas');
    canvas.width = out;
    canvas.height = out;
    canvas.getContext('2d')?.drawImage(bitmap, x, y, side, side, 0, 0, out, out);
    const blob = await toBlob(canvas, 'image/jpeg', 0.9);
    if (!blob) throw new Error('The photo could not be redrawn.');
    return new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
  } finally {
    bitmap.close();
  }
}

/**
 * A brand logo the API accepts: a small one is sent as it is; a bigger one is redrawn at most 1,024 pixels on its longer
 * side (PNG when it came as PNG or WebP, so transparency stays; JPEG otherwise), smaller still if it is not yet under the limit.
 */
export async function prepareLogo(file: File): Promise<File> {
  if (file.size <= LOGO_MAX_BYTES) return file;

  const bitmap = await createImageBitmap(file);
  try {
    const keepsTransparency = file.type === 'image/png' || file.type === 'image/webp';
    const [type, extension] = keepsTransparency ? ['image/png', 'png'] : ['image/jpeg', 'jpg'];
    for (const max of LOGO_SIDES) {
      const { width, height } = fitWithin(bitmap.width, bitmap.height, max);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d')?.drawImage(bitmap, 0, 0, width, height);
      const blob = await toBlob(canvas, type, 0.9);
      if (blob && blob.size <= LOGO_MAX_BYTES) return new File([blob], `logo.${extension}`, { type });
    }
    throw new Error('The logo is too big even after shrinking it.');
  } finally {
    bitmap.close();
  }
}

/**
 * A project photo redrawn in the browser as JPEG (at most 2,048 px on its longer side, quality 0.9). Always redrawn so
 * a large phone photo fits under the API limit and EXIF metadata (such as GPS location) never leaves the device.
 */
export async function preparePhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height, PROJECT_PHOTO_MAX_SIDE_PIXELS);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('The photo could not be redrawn.');
    // JPEG has no transparency: without this, the clear parts of a PNG turn black.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await toBlob(canvas, 'image/jpeg', PROJECT_PHOTO_JPEG_QUALITY);
    if (!blob) throw new Error('The photo could not be redrawn.');
    return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
  } finally {
    bitmap.close();
  }
}
