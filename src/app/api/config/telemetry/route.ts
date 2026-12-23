import { connection, NextResponse } from 'next/server';

/**
 * Exposes the non-secret Application Insights browser ingestion connection string at runtime so the same
 * standalone Next.js build reports to whichever environment (dev or prod) it runs in, while staying off
 * locally and in Playwright E2E where APPLICATIONINSIGHTS_CONNECTION_STRING is unset.
 */
export async function GET() {
  // Opt out of static prerendering so APPLICATIONINSIGHTS_CONNECTION_STRING is read from App Service at runtime.
  await connection();
  const connectionString = process.env.APPLICATIONINSIGHTS_CONNECTION_STRING?.trim() || null;
  const version = process.env.NEXT_PUBLIC_APP_VERSION?.trim() || '0.1.0';
  return NextResponse.json(
    { connectionString, version },
    { headers: { 'Cache-Control': 'public, max-age=300' } },
  );
}
