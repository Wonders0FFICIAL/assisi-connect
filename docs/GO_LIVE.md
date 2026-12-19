# Go live: everything you need to set up

## The pieces

| Piece | What it does | Cost | Status |
|---|---|---|---|
| MongoDB Atlas | the database | free (M0) | done |
| Render | runs the server: API, `/admin`, `/teacher` | free to test | to do |
| Cloudflare DNS | points `assisi.jrofficial.org` at Render | free | to do |
| GitHub | holds the code; Render deploys from `main` | free | done |
| SMS provider | sends the OTP to parents | paid per SMS | needed before real parents |
| Expo (EAS) | builds the app for phones | free tier, limited | later |
| File storage | gallery photos, attachments | free tiers exist | later |
| Uptime monitor | wakes Render and warns you if it is down | free | optional |

## 1. Render (the server)

1. Go to render.com and sign up with GitHub.
2. **New**, then **Web Service**, then choose the repo `assisi-connect`.
3. Settings: Name `assisi-connect`, Region closest to India (Singapore), Branch `main`, Root Directory `server`, Runtime Node, Build Command `npm install`, Start Command `npm start`, Instance type **Free**.
4. **Environment variables** (Add each one):
   - `MONGODB_URI` : same value as in your local `server/.env`
   - `JWT_SECRET` : the same long random value as local, or a new one
   - `OTP_MODE` : `console`
   - `SEED_PARENT_PHONE` : 7356699826
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD` : your admin login (12 or more characters, a passphrase works)
   - `CORS_ORIGIN` : `*`
5. Press **Create Web Service**. The first build takes a few minutes.
6. Open `https://YOUR-NAME.onrender.com/health`. It must show OK. Then open `/admin`.
7. In Atlas, **Network Access** must contain `0.0.0.0/0` (Render has no fixed address), or the server cannot reach the database.

From now on every merge to `main` deploys by itself, a few minutes later.

## 2. The domain

See `docs/DOMAIN.md`. In short: add `assisi.jrofficial.org` under Render, Settings, Custom Domains, then in Cloudflare add a CNAME `assisi` to `YOUR-NAME.onrender.com` (grey cloud), then press Verify in Render.

## 3. Point the app at the live server (or build an installable APK: see `docs/APK.md`)

In the project root `.env`:

```
EXPO_PUBLIC_API_URL=https://assisi.jrofficial.org
```

Restart Expo with `npx expo start -c`. The app now shows what the database holds, the same data the portals edit.

- Data changes (circulars, attendance, homework, leave decisions) appear when the screen loads or the parent pulls down to refresh.
- Changes to the app's own screens and code are different: they need `npx expo start` on your computer for Expo Go, or a new build for installed copies.
- The free Render server sleeps after 15 minutes. The first request after that can take about a minute, so the app may load slowly once.

## 4. What you still do on your computer

Almost nothing day to day. You do **not** need `npm run dev` to use the portals: they are online.

- Run `npm run seed -- --reset` once (in `server/`) whenever you want to reload the sample school. It uses the same Atlas database that Render uses, so no deploy is needed.
- `npm test` before bigger changes (only against a database named `assisi_test`).
- `npx expo start` when you work on or demo the app itself.

## 5. Before real parents use it

1. **Real SMS for the OTP.** In console mode the code only appears in Render's Logs. Pick a provider (MSG91, Twilio or Firebase Phone Auth). In India, SMS needs DLT registration, which takes days, so start early.
2. **An always-on server.** Free Render sleeps. Either pay for the cheapest Render instance, or use a free uptime monitor (for example UptimeRobot) pinging `/health` every 5 minutes. A free instance has 750 hours a month, which is enough for one service running all month.
3. **Backups.** Atlas M0 does not include automatic backups, as far as I know. Export the data now and then with `mongodump`, or upgrade the cluster.
4. **Real data.** Replace the sample students with the real ones: admin portal, Students, Import (CSV). Then run no more `--reset` seeds.
5. **Change passwords** that have appeared in chat or screenshots.
6. **Installable app.** Expo Go is only for testing. Parents need a store build: Google Play (one-time fee) and Apple App Store (yearly fee). EAS Build has a limited free tier.
