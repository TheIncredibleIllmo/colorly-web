import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? '';

// Production only: the dev server needs eval for Fast Refresh. See docs/nextjs-framework.md.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  `connect-src 'self' ${apiUrl} https://*.in.applicationinsights.azure.com https://*.monitor.azure.com`,
  `img-src 'self' data: blob: ${apiUrl} https:`,
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "worker-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

// The camera is for color match and the scanner; nothing uses the rest.
const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(), payment=(), usb=()' },
];

const nextConfig: NextConfig = {
  poweredByHeader: false, // do not name the server software
  cacheComponents: true,
  partialPrefetching: true,
  // The dev tools badge sits over the header's right end and takes the clicks meant for Sign in and the account menu. The browser
  // tests (colorly-e2e sets E2E_SIGNING_KEY) turn it off; a person's dev server keeps it.
  devIndicators: process.env.E2E_SIGNING_KEY ? false : { position: 'bottom-left' },
  output: 'standalone', // Azure App Service, see docs/devops/hosting-and-domain.md
  async headers() {
    const swHeaders = {
      source: '/sw.js',
      headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }],
    };
    if (process.env.NODE_ENV !== 'production') return [swHeaders];
    return [
      { source: '/(.*)', headers: securityHeaders },
      swHeaders,
    ];
  },
};

export default withNextIntl(nextConfig);
