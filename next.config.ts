import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? '';

// Production only: the dev server needs eval for Fast Refresh. See docs/frontend/nextjs-framework.md.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  `connect-src 'self' ${apiUrl}`,
  `img-src 'self' data: blob: ${apiUrl} https:`,
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "frame-ancestors 'none'",
].join('; ');

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  output: 'standalone', // Azure App Service, see docs/devops/hosting-and-domain.md
  async headers() {
    if (process.env.NODE_ENV !== 'production') return [];
    return [{ source: '/(.*)', headers: [{ key: 'Content-Security-Policy', value: contentSecurityPolicy }] }];
  },
};

export default withNextIntl(nextConfig);
