// Regenerates src/lib/api-types.ts from the API's OpenAPI document (docs/api/openapi-tooling.md in colorlyb-api).
// The API serves it in Development: start the AppHost, then `npm run api:types`.
// Another source: `npm run api:types -- <url or file>`, or OPENAPI_URL.
import { execFileSync } from 'node:child_process';

const source = process.argv[2] ?? process.env.OPENAPI_URL ?? 'http://localhost:15180/openapi/v1.json';
execFileSync('npx', ['openapi-typescript', source, '--output', 'src/lib/api-types.ts'], { stdio: 'inherit' });
