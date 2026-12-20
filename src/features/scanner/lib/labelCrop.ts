/**
 * The guide box on the label camera, as fractions of the picture the person sees. It is wide and short: a brand code is a
 * short line of text, and everything outside the box (other labels, colors, the table) is noise the reader should not see.
 */
export const LABEL_BOX = { left: 0.08, top: 0.36, width: 0.84, height: 0.28 } as const;
/** The picture on screen is this shape (width / height); the video fills it and is cut at the edges (object-cover). */
export const LABEL_VIEW_ASPECT = 4 / 3;
/** Extra around the box, as a fraction of its size, so a code that touches the edge is not cut in half. */
const MARGIN = 0.06;

export interface Crop { x: number; y: number; width: number; height: number }

/** The pixels of a `videoWidth` x `videoHeight` frame that sit under the guide box, plus a small margin. */
export function labelCrop(videoWidth: number, videoHeight: number, box = LABEL_BOX): Crop {
  // The part of the frame that is on screen: the video is scaled to cover the view and the overflow is cut, centered.
  const visible = videoWidth / videoHeight > LABEL_VIEW_ASPECT
    ? { width: videoHeight * LABEL_VIEW_ASPECT, height: videoHeight }
    : { width: videoWidth, height: videoWidth / LABEL_VIEW_ASPECT };
  const originX = (videoWidth - visible.width) / 2;
  const originY = (videoHeight - visible.height) / 2;

  const marginX = box.width * MARGIN;
  const marginY = box.height * MARGIN;
  const left = Math.max(0, box.left - marginX);
  const top = Math.max(0, box.top - marginY);
  const right = Math.min(1, box.left + box.width + marginX);
  const bottom = Math.min(1, box.top + box.height + marginY);

  return {
    x: Math.round(originX + left * visible.width),
    y: Math.round(originY + top * visible.height),
    width: Math.round((right - left) * visible.width),
    height: Math.round((bottom - top) * visible.height),
  };
}

/** The guide box's area of the current video frame as a JPEG file, ready for the identify call. */
export async function captureLabel(video: HTMLVideoElement): Promise<File> {
  if (!video.videoWidth || !video.videoHeight) throw new Error('The camera has no picture yet.');
  const crop = labelCrop(video.videoWidth, video.videoHeight);
  const canvas = document.createElement('canvas');
  canvas.width = crop.width;
  canvas.height = crop.height;
  canvas.getContext('2d')?.drawImage(video, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (!blob) throw new Error('The picture could not be saved.');
  return new File([blob], 'label.jpg', { type: 'image/jpeg' });
}
