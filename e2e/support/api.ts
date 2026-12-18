import type { APIRequestContext } from '@playwright/test';
import { SignJWT } from 'jose';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:15180';
const SIGNING_KEY = process.env.E2E_SIGNING_KEY ?? '';

/** A token the API's Development build accepts (colorly-api: E2E:SigningKey). The same claims as an Entra token. */
export async function mintToken(userId: string, role?: 'Admin'): Promise<string> {
  const claims: Record<string, unknown> = { oid: userId, scp: 'access_as_user', name: userId };
  if (role) claims.roles = [role];
  return new SignJWT(claims).setProtectedHeader({ alg: 'HS256' }).setIssuer('colorly-e2e').setExpirationTime('1h').sign(new TextEncoder().encode(SIGNING_KEY));
}

export type SeededPaint = { id: number; name: string; brandCode: string; brand: string; brandId: number; category: string; hex: string };

/** The Explore list of exactly the paints a run seeded: its own brand category, so no search is needed. */
export const listUrl = (paint: SeededPaint) => `/en/explore/paints?brandId=${paint.brandId}&category=${encodeURIComponent(paint.category)}`;

/** Paints with names no other run uses, so tests can look them up by name and never collide. */
export async function seedPaints(request: APIRequestContext, runId: string): Promise<SeededPaint[]> {
  const headers = { Authorization: `Bearer ${await mintToken('e2e-seeder', 'Admin')}` };
  const brands = (await (await request.get(`${API_URL}/api/v1/brands`)).json()) as { id: number; name: string }[];
  const vallejo = brands.find((brand) => brand.name === 'Vallejo');
  if (!vallejo) throw new Error('The API has no Vallejo brand: is it migrated?');

  const wanted = [
    { name: `Shiny Skin ${runId}`, hex: '#E0B49A', finish: 'Matte' },
    { name: `Off-White ${runId}`, hex: '#EFEBDD', finish: 'Matte' },
    { name: `Khaki ${runId}`, hex: '#8A7F4B', finish: 'Satin' },
  ];
  const category = `E2E ${runId}`;
  const seeded: SeededPaint[] = [];
  for (const [index, paint] of wanted.entries()) {
    const brandCode = `E2E-${runId}-${index}`;
    const response = await request.post(`${API_URL}/api/v1/paints`, {
      headers,
      data: { brandId: vallejo.id, name: paint.name, hexCode: paint.hex, brandCode, category, finish: paint.finish },
    });
    if (!response.ok()) throw new Error(`Seeding "${paint.name}" failed: ${response.status()} ${await response.text()}`);
    const created = (await response.json()) as { id: number };
    seeded.push({ id: created.id, name: paint.name, brandCode, brand: 'Vallejo', brandId: vallejo.id, category, hex: paint.hex });
  }
  return seeded;
}
