# Backend setup, step by step (all free)

The API lives in `server/`. It uses MongoDB Atlas (free M0) and can run free on Render. Nothing here needs a credit card, except possibly signing up to Render (check at signup).

**Status:** the server is written and type-checks, but it has **not been run against a real MongoDB yet** (the build sandbox could not download one). Do step 5 and 6 first, and tell me anything that fails.

## 1. Atlas: a database just for this app

1. Sign in at cloud.mongodb.com with the account you already have. Use your existing free cluster (the free plan allows one) and **do not** use the Discord bot's database.
2. **Database Access** > Add New Database User. Pick a name like `assisi_api`, generate a strong password, role **Read and write to any database** is the default; better: *Specific privilege* > `readWrite` on database `assisi_connect` (and `assisi_test` if you will run tests). Copy the password somewhere safe.
3. **Network Access** > Add IP Address. For your own computer choose *Add Current IP Address*. For Render you will need `0.0.0.0/0` (Render's free tier has no fixed IP). That is acceptable only because the database user has a strong password and access to this one database.
4. **Database** > Connect > Drivers > copy the connection string. It looks like `mongodb+srv://assisi_api:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`. Put the password in and add the database name after `.net/`, like `...mongodb.net/assisi_connect?retryWrites=true&w=majority`.

Keep this string private. Never paste it in a chat, a commit or the app.

## 2. Run the server on your computer

In VS Code's terminal (Git Bash):

```bash
cd server
npm install
cp .env.example .env
```

Open `server/.env` and fill in:
- `MONGODB_URI` with the string from step 1.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the first admin account of the admin portal.
- `JWT_SECRET` with a random value. Make one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
- `SEED_PARENT_PHONE` with **your own 10-digit mobile number** (this becomes the sample parent's number).

## 3. Load the sample school

```bash
npm run seed
```

It creates the students, Ryan Eapen as parent (with April 7089 and Hazel 6140P), staff, circulars, marks, homework and so on. It refuses to run twice; `npm run seed -- --reset` empties the Assisi collections and starts over.

## 4. Start it

```bash
npm run dev
```

Open http://localhost:3000/health in a browser. You should see `{"ok":true}`.

## 4b. Admin portal

Put `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters) in `server/.env` before starting the server. The first admin account is created automatically on start, with no console prompts. Then open http://localhost:3000/admin and sign in. Staff logins are created inside the portal. Details are in `docs/ADMIN.md`.

## 5. Run the tests (optional but recommended)

Change `MONGODB_URI` temporarily to use the database name `assisi_test` (the test refuses to run on any other name), then `npm test`. Every line should say PASS.

## 6. Point the app at the server

The app reads `EXPO_PUBLIC_API_URL`. In the project root, create `.env`:

```
EXPO_PUBLIC_API_URL=http://YOUR-PC-IP:3000
```

Your phone cannot reach `localhost`. Use your PC's local IP (run `ipconfig`, look for IPv4, for example `192.168.1.8`), and keep the phone on the same Wi-Fi. Restart Expo with `npx expo start -c`.

Sign in with admission number `7089` and your mobile number. The OTP code is **printed in the server terminal** (`[OTP] ...`). Type it in the app.

## 7. Put it online (Render, free)

1. Push the repo to GitHub (it already is). Never commit `.env`.
2. render.com > New > **Web Service** > connect the GitHub repo.
3. Settings: Root Directory `server`, Build Command `npm install`, Start Command `npm start`, Instance type **Free**.
4. Environment variables: `MONGODB_URI`, `JWT_SECRET`, `OTP_MODE=console`, `SEED_PARENT_PHONE`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CORS_ORIGIN=*`.
5. After it deploys you get a URL like `https://assisi-connect-api.onrender.com`. Check `/health`. Set `EXPO_PUBLIC_API_URL` to that URL.

Free-tier facts (from Render's docs): the service **sleeps after 15 minutes without requests** and takes about a minute to wake, there are 750 free hours a month, and Render says not to use free instances for production. So it is fine for testing with a few parents, but before the real launch move to an always-on plan (Render's cheapest paid instance, or a small VPS). With OTP in console mode the codes appear in the Render log, which is only for testing: real parents need real SMS first.

**Railway instead?** It works the same way (Root Directory `server`, same variables). I could not confirm Railway's current free allowance, so check its pricing page; a new account's trial credit would be used up at some point.

## What is not built yet

- Real SMS (OTP prints to the log). A provider such as MSG91 plugs in at `server/src/app.ts` in `/auth/otp`.
- Push notifications and payments.
- Uploaded files (circular PDFs, worksheets, library items) are stored in MongoDB, 8 MB each. That is fine for a school's documents on the free 512 MB cluster; if it fills up, move them to file storage such as Cloudflare R2 (only `server/src/files.ts` changes).
- Substitutions, teacher leave approval, timetable, fee entry and gallery uploads (see `docs/PORTALS.md`). The admin portal exists (`docs/ADMIN.md`) and so does teacher portal v1 (`docs/TEACHER.md`).
- The sample homework, marks and dates are copied once when you seed. Re-run the seed with `--reset` to refresh the dates.
