# Trying the local app on a real phone

The camera features (Match, the barcode scanner, calibration) need a phone, and a phone browser only opens the camera on **https**. The local app is `http://localhost:3000`, which a phone cannot reach and which is not https. This is how to get a phone in front of it, with the real sign-in.

> **Current setup:** Microsoft **Dev Tunnels** (`devtunnel`). It gives a stable https address for each port, which can be registered in Entra. It was verified on 2026-12-19 with an iPhone. Cloudflare quick tunnels or ngrok also expose a port, but their addresses change on every start, so they cannot be registered as Entra redirect URIs.

## What has to be reachable from the phone

Two things, both over https:

1. **The web app** (`localhost:3000`).
2. **The API** (`localhost:15180`). The page is https, so the browser refuses to call an `http` API (mixed content), and `localhost` on the phone is the phone itself.

The tunnel's https address is public on the internet while it runs, so it is open only while you test (see [Remember to undo it](#remember-to-undo-it)).

## One-time setup

1. Install the CLI: `brew install --cask devtunnel`.
2. Log in once with your GitHub or Microsoft account (`devtunnel user login -g -d` prints a code for https://github.com/login/device; use `-d` without a browser on the machine).
3. Create a named tunnel that anyone can connect to. The phone cannot log in, so access must be anonymous:
   ```bash
   devtunnel create colorly-phone --allow-anonymous
   devtunnel port create colorly-phone -p 3000 --protocol http
   devtunnel port create colorly-phone -p 15180 --protocol http
   ```
   Use `--protocol http` for both ports. That is the protocol of the **local** server; the tunnel gives each one an https address by itself. Creating port 3000 as `https` makes every request answer `502`. If a port was created wrong, delete it (`devtunnel port delete colorly-phone -p 3000`) and create it again.
4. Note the addresses. They have this form, with the port in the name, and the name is fixed while the tunnel exists:
   - web: `https://<tunnel-id>-3000.<region>.devtunnels.ms`
   - API: `https://<tunnel-id>-15180.<region>.devtunnels.ms`

   `devtunnel show colorly-phone` prints them.
5. **Register the web address in Entra** (a tenant change, so the owner does it): in the Entra admin center, go to **App registrations**, open the web app registration (`colorly-web-dev` in the dev tenant), then **Authentication**. In the **Web** platform, add this redirect URI, with no trailing slash:
   ```
   https://<tunnel-id>-3000.<region>.devtunnels.ms/api/auth/callback/microsoft-entra-id
   ```
   Keep the `localhost` redirect URI there too, so the desktop still works. This is **not** under *Enterprise applications*: that page shows the service principal and does not hold redirect URIs.

## Every time you test

1. Start the API as usual (`dotnet run --project Colorly.AppHost` in colorly-api).
2. Host the tunnel: `devtunnel host colorly-phone`. Leave it running; it prints the addresses.
3. Let the API accept the web tunnel's origin. In colorly-api, with .NET User Secrets (never in a committed file):
   ```bash
   dotnet user-secrets set "Cors:AllowedOrigins:0" "https://<tunnel-id>-3000.<region>.devtunnels.ms" --project Colorly.Api
   ```
   An origin has no trailing slash and no path. Development already allows `http://localhost:3000`, so `localhost` needs no secret. Restart the AppHost so the secret is read. See [rate-limiting-and-cors](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/architecture/rate-limiting-and-cors.md#cors).
4. In `.env.local` here, point the app at the tunnels, then restart `npm run dev`:
   ```bash
   NEXT_PUBLIC_API_URL=https://<tunnel-id>-15180.<region>.devtunnels.ms
   NEXT_PUBLIC_APP_URL=https://<tunnel-id>-3000.<region>.devtunnels.ms
   AUTH_URL=https://<tunnel-id>-3000.<region>.devtunnels.ms
   ```
   `NEXT_PUBLIC_API_URL` is baked into the page when Next builds it, so a change needs the dev server restarted. Only the `.env.local` file changes; it is the one file kept out of git.
5. Open the **web address** on the phone (or on the desktop too: after sign-in Entra redirects to the tunnel, so use the tunnel address on the desktop as well). Sign in with the real account. Go to Match and try the camera; the QR code uses `NEXT_PUBLIC_APP_URL`, so it opens the tunnel.

If the page loads but calls fail, check the API address in `.env.local` and the `Cors:AllowedOrigins:0` secret. A `502` from the tunnel means the port behind it is not answering (the local server is down, or the port was created with the wrong protocol).

## Things that only show on an iPhone

- **Hydration error in the dev overlay** ("a tree hydrated but some attributes of the server rendered HTML didn't match"): iOS Safari turns number-like text (a paint code such as `70.951`, "728 paints") into phone links before React hydrates. The root layout sets `formatDetection: { telephone: false }` so Safari leaves the text alone. If the overlay still shows up, open its "Issue 1" details and check which element differs.
- **Photos are several MB**: "Read code" shrinks the photo in the browser before it is sent (the API takes at most 1 MB).

## Test sign-in instead of Entra

Without the Entra redirect URI, use the test sign-in (`E2E_SIGNING_KEY`, see [e2e-testing.md](e2e-testing.md)). It needs no tenant change, but **it is dangerous over a public tunnel**: anyone who has the address and the key can sign in as any role, Admin included. Use it only for a short session, and never with a key that is used elsewhere.

## Remember to undo it

Put back what was there before:

1. Restore `.env.local`: `NEXT_PUBLIC_API_URL=http://localhost:15180`, `NEXT_PUBLIC_APP_URL` and `AUTH_URL` back to `http://localhost:3000`. Remove the tunnel lines if you added them.
2. Remove the CORS secret: `dotnet user-secrets remove "Cors:AllowedOrigins:0" --project Colorly.Api`.
3. Stop the tunnel host (Ctrl+C in its terminal, or `devtunnel host` stopped), and restart the AppHost and `npm run dev`.
4. Optionally delete the tunnel: `devtunnel delete colorly-phone`. The tunnel expires by itself after 30 days.
5. Leave the Entra redirect URI in place only if you still test on the tunnel; otherwise remove it.

Anyone with the web address can reach the local app while the tunnel is hosted.

The deployed `dev` environment is already https and needs none of this.
