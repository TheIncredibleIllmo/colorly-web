import {
  CAPTURE_FRAME_GAP_MS, CAPTURE_FRAMES, COLOR_BUCKET_SHIFT, GUIDE_BOX_RATIO, HOLD_STILL_MAX_SPREAD,
} from '../constants';

export type Rgb = { r: number; g: number; b: number };

/** The camera or the subject moved during the capture: the frames are of different things. */
export class HoldStillError extends Error {
  constructor() {
    super('The frames disagree: hold still and try again.');
    this.name = 'HoldStillError';
  }
}

const PIXEL_BYTES = 4; // RGBA

function spread(means: Rgb[]): number {
  const range = (channel: keyof Rgb) => Math.max(...means.map((m) => m[channel])) - Math.min(...means.map((m) => m[channel]));
  return Math.max(range('r'), range('g'), range('b'));
}

/**
 * The paint's color from the pixels of the guide box in several frames (RGBA bytes each): the mean of the pixels in the
 * most common color group, so glare and shadow pixels, which fall in other groups, cannot drag the result off. Throws
 * HoldStillError when the frames' average colors disagree.
 */
export function dominantColor(frames: ArrayLike<number>[]): Rgb {
  const buckets = new Map<number, { count: number; r: number; g: number; b: number }>();
  const means: Rgb[] = [];

  for (const pixels of frames) {
    let sumR = 0, sumG = 0, sumB = 0;
    const count = Math.floor(pixels.length / PIXEL_BYTES);
    for (let i = 0; i < count * PIXEL_BYTES; i += PIXEL_BYTES) {
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      sumR += r; sumG += g; sumB += b;
      const key = ((r >> COLOR_BUCKET_SHIFT) << 16) | ((g >> COLOR_BUCKET_SHIFT) << 8) | (b >> COLOR_BUCKET_SHIFT);
      const bucket = buckets.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
      bucket.count++; bucket.r += r; bucket.g += g; bucket.b += b;
      buckets.set(key, bucket);
    }
    means.push({ r: sumR / count, g: sumG / count, b: sumB / count });
  }

  if (means.length === 0 || buckets.size === 0) throw new Error('No pixels to read.');
  if (spread(means) > HOLD_STILL_MAX_SPREAD) throw new HoldStillError();
  const best = [...buckets.values()].reduce((top, bucket) => (bucket.count > top.count ? bucket : top));
  return { r: Math.round(best.r / best.count), g: Math.round(best.g / best.count), b: Math.round(best.b / best.count) };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The RGBA pixels of the guide box in `count` frames of the live video, `CAPTURE_FRAME_GAP_MS` apart. */
export async function guideBoxFrames(video: HTMLVideoElement, count: number): Promise<Uint8ClampedArray[]> {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('This browser cannot read the camera picture.');
  const side = Math.max(1, Math.floor(Math.min(canvas.width, canvas.height) * GUIDE_BOX_RATIO));
  const x = Math.floor((canvas.width - side) / 2);
  const y = Math.floor((canvas.height - side) / 2);

  const frames: Uint8ClampedArray[] = [];
  for (let frame = 0; frame < count; frame++) {
    if (frame > 0) await wait(CAPTURE_FRAME_GAP_MS);
    context.drawImage(video, 0, 0);
    frames.push(context.getImageData(x, y, side, side).data);
  }
  return frames;
}

/** Reads the guide box of the live video over about half a second and returns its color. */
export async function captureColor(video: HTMLVideoElement): Promise<Rgb> {
  return dominantColor(await guideBoxFrames(video, CAPTURE_FRAMES));
}
