# Working on Assisi Connect in VS Code

## One-time setup (Windows)
1. Install **[VS Code](https://code.visualstudio.com)**, **[Node.js LTS](https://nodejs.org)** (20+) and **[Git](https://git-scm.com/download/win)**.
2. Install **Expo Go** on your Android phone (Play Store).
3. Clone & open:
   ```
   git clone -b rewrite/expo-app https://github.com/Wonders0FFICIAL/assisi-connect.git
   ```
   VS Code → **File → Open Folder…** → pick the `assisi-connect` folder → *Yes, I trust the authors*.
4. VS Code shows **"Install recommended extensions"** → click **Install** (Expo Tools, ESLint, Prettier, Error Lens).
5. Open the terminal: **Terminal → New Terminal** (`` Ctrl+` ``). Run `npm install` (first time only).

## Run it
In the VS Code terminal:

| Goal | Command | Or: `Ctrl+Shift+P` → *Tasks: Run Task* |
|---|---|---|
| Phone (Expo Go) | `npx expo start -c` | Start (phone via Expo Go) |
| Phone, QR won't connect | `npx expo start --tunnel -c` | Start (phone, tunnel…) |
| Browser | `npx expo start --web -c` | Start (browser) |

Scan the QR code with Expo Go (Android) or the Camera app (iPhone, needs Expo Go installed). Phone and PC must be on the same Wi-Fi unless you use `--tunnel`.

Stop the server with `Ctrl+C`.

## Edit → see it instantly
Save any file (`Ctrl+S`) and the app on your phone refreshes by itself (Fast Refresh). Good first edits:
- `src/theme.ts` — colours (try changing `gold`)
- `app/(app)/(tabs)/index.tsx` — Home screen and banners
- `src/api/mock.ts` — the sample data (circulars, events, fees…)

## Preview phone-size in VS Code itself
Run the browser version (`npx expo start --web`), then **Ctrl+Shift+P → "Simple Browser: Show"** → `http://localhost:8081`. Or open it in Chrome and press `F12` → device toolbar icon → pick *iPhone 14 / Pixel 7*.

## Handy
- **Type check:** `npx tsc --noEmit` (or Task *Check types*). Errors also show inline via Error Lens.
- **Reset the app's saved data** (login, children): in Expo Go shake the phone → *Reload*; to wipe storage, clear Expo Go's data, or in the browser use DevTools → Application → *Clear site data*.
- **Stuck / old version showing:** stop the server, run `npx expo start -c` (the `-c` clears the cache).
- **Get my latest changes:** `git pull`, then `npm install` if `package.json` changed.
- **Open the source for a screen:** screens live in `app/`, e.g. `app/(app)/fees.tsx` = the Fees page.
