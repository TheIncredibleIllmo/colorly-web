# Trying the local app on a real phone

The camera features (Match, the Existences scanner) need a phone, and a phone browser only opens the camera on **https**. The local app is `http://localhost:3000`, which a phone cannot reach and which is not https. This is how to get a phone in front of it.

## What has to be reachable from the phone

Two things, both over https:

1. **The web app** (`localhost:3000`).
2. **The API** (`localhost:15180`). The page is https, so the browser refuses to call an `http` API (mixed content), and `localhost` on the phone is the phone itself.

Use any https tunnel to your laptop. [Cloudflare quick tunnels](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/do-more-with-tunnels/trycloudflare/) need no account: run `cloudflared tunnel --url http://localhost:3000` and, in a second terminal, `cloudflared tunnel --url http://localhost:15180`. Each prints an `https://….trycloudflare.com` address. (ngrok or a Dev Tunnel work the same way.)

## Steps

1. Start the API as usual (`dotnet run --project Colorly.AppHost` in colorly-api) and open the two tunnels. Write down the two addresses.
2. Let the API accept the web tunnel's origin. In colorly-api, with .NET User Secrets (never in a committed file):
   ```bash
   dotnet user-secrets set "Cors:AllowedOrigins:0" "https://<web-tunnel-address>" --project Colorly.Api
   ```
   Restart the AppHost. See [rate-limiting-and-cors](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/architecture/rate-limiting-and-cors.md#cors): an origin has no trailing slash and no path.
3. In `.env.local` here, point the app at the tunnels and restart `npm run dev`:
   ```bash
   NEXT_PUBLIC_API_URL=https://<api-tunnel-address>
   NEXT_PUBLIC_APP_URL=https://<web-tunnel-address>
   AUTH_URL=https://<web-tunnel-address>
   ```
   `NEXT_PUBLIC_API_URL` is baked into the page when Next builds it, so a change needs the dev server restarted. If `npm run dev` logs a cross-origin warning for the tunnel host, add that host to `allowedDevOrigins` in `next.config.ts` (local only, do not commit it).
4. On the desktop, open the app **through the web tunnel address** (or on localhost: the QR code uses `NEXT_PUBLIC_APP_URL` either way), go to Match, and scan the QR code with the phone. It opens the same screen, in the same language, on the phone.

Sign-in on a tunnel needs the tunnel address registered as a redirect URI on the Entra app registration, which is a tenant change; the test sign-in (`E2E_SIGNING_KEY`, see [e2e-testing.md](e2e-testing.md)) works without it for a throwaway session.

## Remember to undo it

`NEXT_PUBLIC_API_URL` and `AUTH_URL` go back to `http://localhost:15180` and `http://localhost:3000` afterwards, and the `Cors:AllowedOrigins` secret is removed (`dotnet user-secrets remove "Cors:AllowedOrigins:0" --project Colorly.Api`). A quick tunnel address changes every time, and anyone with it can reach your local app while it runs.

The deployed `dev` environment is already https and needs none of this.
