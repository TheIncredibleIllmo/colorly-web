# colorly-web

Colorly web app (Next.js 16). Design docs for the web app are in [docs/](docs/README.md); the API, database and infrastructure docs are in the [colorly-api docs](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/README.md).

## Run it

Needs Node 24 and the API running locally: start the AppHost in `../colorly-api` (`dotnet run --project Colorly.AppHost`). The API's CORS already allows `http://localhost:3000`.

```bash
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:15180
npm install
npm run dev                  # http://localhost:3000
```

Explore is empty until the catalog is imported: in `../colorly-api`, upload a CSV through the Admin import (Claude Code: `/seed-paints <file>`). `../colorly-extractor/output/vallejo_all.csv` has 728 Vallejo paints.

## Checks

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

When the API's routes or DTOs change, run `npm run api:types` with the AppHost running and commit `src/lib/api-types.ts`.

`azure-pipelines/ci.yml` runs the same checks on every pull request into `main`. It is the `colorly-web-ci` pipeline in Azure DevOps, separate from `colorly-api-ci`, and has no secrets or deploy steps.

## Contributing

Work on a feature branch and open a pull request; do not commit to `main`. After cloning, enable the hook that rejects pushes to `main`:

```bash
git config core.hooksPath .githooks
```
