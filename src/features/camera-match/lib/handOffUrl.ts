/**
 * The address the "continue on your phone" QR code opens: this screen, in this language. A phone cannot reach
 * `localhost`, so when `NEXT_PUBLIC_APP_URL` is set (an https tunnel to this app, docs/testing-on-a-phone.md) it is used instead of the
 * address of the tab the QR code is shown on. An empty or invalid value is ignored.
 */
export function handOffUrl({ origin, appUrl, locale, route }: { origin: string; appUrl?: string; locale: string; route: string }): string {
  return `${baseOf(appUrl) ?? origin}/${locale}${route}`;
}

function baseOf(appUrl: string | undefined): string | undefined {
  if (!appUrl?.trim()) return undefined;
  try {
    const url = new URL(appUrl.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.origin : undefined;
  } catch {
    return undefined;
  }
}
