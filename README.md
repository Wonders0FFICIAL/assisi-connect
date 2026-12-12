<p align="center"><img src="assets/logo-mark.png" width="96" alt="Assisi"></p>
<h1 align="center">Assisi Connect</h1>
<p align="center">The parent portal for Assisi Vidyaniketan Public School, Kakkanad — a cleaner, faster replacement for Entab CampusCare.</p>

One codebase → **Android, iOS and Web**. Built with Expo (React Native) + TypeScript + expo-router.

## Run it (≈3 minutes)

Requires [Node 20+](https://nodejs.org).

```bash
git clone https://github.com/Wonders0FFICIAL/assisi-connect.git
cd assisi-connect
git checkout rewrite/expo-app
npm install
```

| I want to view it on… | Do this |
|---|---|
| **My Android/iPhone** | `npx expo start`, install **Expo Go** from the store, scan the QR code (phone and PC on the same Wi-Fi) |
| **Browser** | `npm run web` → opens http://localhost:8081 |
| **Android emulator / iOS simulator** | `npm run android` / `npm run ios` (needs Android Studio / Xcode) |

**Sign in:** enter any 10-digit mobile number and any 6-digit code (real SMS OTP arrives with the backend). First launch walks you through onboarding: your name → add your children → notifications. New to VS Code? See [`docs/VSCODE.md`](docs/VSCODE.md).

## Connecting to the school backend / website
Until a backend exists the app runs on built-in sample data (children and profile are saved on the device). Point it at the API when ready:

```bash
EXPO_PUBLIC_API_URL=https://api.assisi.ac.in/v1 npx expo start
```

The app and the website use the **same REST contract** — see [`docs/API.md`](docs/API.md) and `src/api/types.ts`. Nothing in the UI changes; only `src/api/index.ts` picks `mock.ts` or `http.ts`.

## Ship it
```bash
npx expo export --platform web      # static site in dist/ (any static host, Vercel, Netlify, Firebase Hosting)
npm i -g eas-cli && eas build -p android   # .aab/.apk;  eas build -p ios  for the App Store
```

## Modules
Circulars · Calendar · Performance · Exams · Transport · Fees · Gallery · Birthdays · Resources · School Info · About · Feedback · Notifications · Search · Profile — plus OTP login and multi-child switching.

## Home banners
The Home carousel builds itself from live data — latest circular, birthdays today, exam countdown, next event and fees due — each with its own illustration (`src/art/BannerArt.tsx`) and palette (`app/(app)/(tabs)/index.tsx`). Add a design by adding an art component and one entry.

## Structure
```
app/            screens (file-based routing)   (app)/ = signed-in area, login.tsx = public
src/api/        types, mock backend, REST client, react-query hooks
src/ui/         design primitives (Card, Pill, Screen, …)
src/theme.ts    colours, fonts, spacing — change the look here
src/art/        logo + illustrations (react-native-svg)
```
