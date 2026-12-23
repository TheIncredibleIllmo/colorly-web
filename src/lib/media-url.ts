// The two storage hosts: Azure's, which is private, and the local emulator's (127.0.0.1 and a port that changes every start).
const STORED_PICTURE =
  /^(?:https:\/\/[a-z0-9]+\.blob\.core\.windows\.net|https?:\/\/(?:127\.0\.0\.1|localhost):\d+\/devstoreaccount1)\/((?:avatars|brand-logos)\/.+)$/;

/**
 * The address to load a stored picture (a brand logo, a profile photo) from. A browser cannot read the storage account, so
 * its pictures come through the API (`GET /media/...`). Any other address, such as a logo hosted elsewhere, is used as it is.
 */
export function mediaUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const path = STORED_PICTURE.exec(url)?.[1];
  return path ? `${process.env.NEXT_PUBLIC_API_URL ?? ''}/api/v1/media/${path}` : url;
}
