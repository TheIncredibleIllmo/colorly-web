/** The part of a picture the person keeps, as fractions of the picture: `left` and `top` from its top-left corner. */
export interface CropBox { left: number; top: number; width: number; height: number }

/** The smallest the box may get, as a fraction of the picture: a code is a short line, and a sliver of it cannot be read. */
export const MIN_CROP_SIDE = 0.1;
const CROP_JPEG_QUALITY = 0.92;
const CROPPED_FILE_NAME = 'label.jpg';

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Moves the box by a fraction of the picture, keeping all of it inside the picture. */
export function moveCrop(box: CropBox, dx: number, dy: number): CropBox {
  return { ...box, left: clamp(box.left + dx, 0, 1 - box.width), top: clamp(box.top + dy, 0, 1 - box.height) };
}

/** Resizes the box from its bottom-right corner, keeping it inside the picture and at least `MIN_CROP_SIDE` on each side. */
export function resizeCrop(box: CropBox, dx: number, dy: number): CropBox {
  return {
    ...box,
    width: clamp(box.width + dx, MIN_CROP_SIDE, 1 - box.left),
    height: clamp(box.height + dy, MIN_CROP_SIDE, 1 - box.top),
  };
}

/** The pixels of the picture under the box, as a JPEG file ready for the identify call. */
export async function cropPhoto(file: File, box: CropBox): Promise<File> {
  const picture = await createImageBitmap(file);
  try {
    const x = Math.round(box.left * picture.width);
    const y = Math.round(box.top * picture.height);
    const width = Math.max(1, Math.round(box.width * picture.width));
    const height = Math.max(1, Math.round(box.height * picture.height));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('The picture could not be drawn.');
    context.drawImage(picture, x, y, width, height, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', CROP_JPEG_QUALITY));
    if (!blob) throw new Error('The picture could not be saved.');
    return new File([blob], CROPPED_FILE_NAME, { type: 'image/jpeg' });
  } finally {
    picture.close();
  }
}
