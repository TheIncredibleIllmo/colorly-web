const EMULATOR_BLOB = /^https?:\/\/(?:127\.0\.0\.1|localhost):\d+\/devstoreaccount1\/(.+)$/;

/**
 * The address to load a stored picture (a brand logo, a profile photo) from. In production these are public storage
 * addresses and pass through. The local storage emulator's address (127.0.0.1 and a port that changes every start) only
 * exists on the developer's computer, so a phone cannot load it: those are read through the API instead.
 */
export function mediaUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const path = EMULATOR_BLOB.exec(url)?.[1];
  return path ? `${process.env.NEXT_PUBLIC_API_URL ?? ''}/api/v1/media/${path}` : url;
}
