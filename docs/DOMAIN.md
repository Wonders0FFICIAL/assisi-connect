# Putting Assisi Connect on assisi.jrofficial.org

One server runs everything: the parent app's API, `/admin`, `/teacher` and a small home page at `/`. So you need **one** place that runs the server (Render, free) and **one** DNS record. Vercel is not needed for this server, because Vercel is built for websites and short functions, not for an always-on Express server.

Result:

- `https://assisi.jrofficial.org/` home page with two sign-in buttons
- `https://assisi.jrofficial.org/admin` school office
- `https://assisi.jrofficial.org/teacher` teachers
- `https://assisi.jrofficial.org` is also the API address for the parent app

## Steps

1. Finish `docs/BACKEND_SETUP.md` section "Deploy on Render" so the server works at its `onrender.com` address. Open `https://YOUR-NAME.onrender.com/health` and check it says OK.
2. In Render, open your service, then **Settings**, then **Custom Domains**, then **Add Custom Domain**, and type `assisi.jrofficial.org`. Render shows the DNS record to create. It is a CNAME pointing to `YOUR-NAME.onrender.com`.
3. In Cloudflare, open `jrofficial.org`, then **DNS**, then **Add record**:
   - Type: `CNAME`
   - Name: `assisi`
   - Target: `YOUR-NAME.onrender.com`
   - Proxy status: **DNS only** (grey cloud) to start. This is the simplest and Render makes the HTTPS certificate itself.
4. Back in Render, press **Verify**. It can take a few minutes. When it says the domain is verified and the certificate is issued, open `https://assisi.jrofficial.org`.
5. Nothing to change in Render's settings. `CORS_ORIGIN=*` is fine: the portals are on the same address as the API, and the mobile app is not a browser so CORS does not apply to it.
6. In the parent app's `.env`, set `EXPO_PUBLIC_API_URL=https://assisi.jrofficial.org`.

If you later want Cloudflare's orange cloud on, set Cloudflare **SSL/TLS** mode to **Full (strict)** first, or you will get redirect loops.

Check Render's own page for the current rules on custom domains for free services, because plans change.

## Free plan reminder

Render's free service sleeps after 15 minutes without visitors, so the first visit after a quiet spell takes about a minute. That is fine for testing. For real use with parents, plan a paid always-on service or another host before launch.
