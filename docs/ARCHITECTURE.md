# Architecture (for developers & AI assistants)

## One-line summary
Expo (React Native) + TypeScript app, file-based routing with **expo-router**, server state with **TanStack Query**, local state with **Zustand**, one **typed API interface** with a mock and a REST implementation. Targets Android, iOS and web from one codebase.

## Folder map
```
app/                       Screens = files (expo-router)
  _layout.tsx              Root: fonts, QueryClient, auth/onboarding route guards (Stack.Protected)
  login.tsx                Phone + OTP
  onboarding.tsx           Name -> add children -> notifications
  (app)/                   Everything behind login + onboarding
    (tabs)/                Home (index), Search, Profile + floating tab bar
    circulars/ index, [id] calendar, performance, exams, transport, fees,
    gallery, birthdays, resources, school, about, feedback, notifications,
    add-child, edit-profile
src/
  api/types.ts             THE contract (shared with backend/website)
  api/mock.ts              Sample backend (deterministic per child, dates relative to today)
  api/http.ts              REST client implementing the same interface
  api/index.ts             Picks http if EXPO_PUBLIC_API_URL is set, else mock
  api/hooks.ts             useQuery wrappers: useCirculars(), useFees() (per active child) …
  store/session.ts         Zustand (persisted): token, profile, children, selected child, read/saved ids
  theme.ts                 Colours, fonts, radii, shadows, tone pairs
  ui/primitives.tsx        Card, Pill, Chip, Button, Field, Screen, Skeleton, ErrorState, FadeIn …
  ui/Banners.tsx           Home banner carousel
  ui/CircularCard, ChildForm, StudentSwitcher
  art/                     Logo + SVG illustrations (HeroArt, BannerArt)
  modules.ts               The list of sections (drives Home grid + Search)
  lib/                     dates, open (links/share), refresh (pull-to-refresh)
docs/                      API.md, GUIDE.md, VSCODE.md, screenshots/
```

## Data flow
`Screen -> hook (src/api/hooks.ts) -> api (mock | http) -> types`. Per-child data (`usePerformance`, `useExams`, `useTransport`, `useFees`) read the **active child** from the session store and refetch when it changes.
Mutations (`addStudent`, `removeStudent`, `updateProfile`) call the API then `queryClient.invalidateQueries()`.

## Route guards
`app/_layout.tsx` uses `Stack.Protected`: not signed in -> `login`; signed in but not onboarded -> `onboarding`; otherwise `(app)`. **Every signed-in screen must live under `app/(app)/`** or it becomes public.

## Conventions
- Screens use `<Screen title state={query}>` — pass the main query as `state` to get skeleton / error+retry / “add a child” handling automatically.
- Colours and fonts only from `src/theme.ts`. Text via `<T v="…">` (caps font scaling at 1.25×).
- **Shadows:** never put `overflow: "hidden"` on a view that also has a shadow (iOS drops it). Use an outer view for the shadow and an inner view for clipping. Horizontal scrollers need vertical padding for shadow room.
- Don’t hard-code widths that break at 320px; use `flex`, `minWidth: 0`, `numberOfLines`.
- Dates are ISO strings; helpers in `src/lib/dates.ts`.

## Recipes
**Add a section:** create `app/(app)/<name>.tsx` using `<Screen>`, add an entry to `src/modules.ts` (Home grid + Search pick it up).
**Add an API call:** add the type + method to `src/api/types.ts` (`Api`), implement in `mock.ts` and `http.ts`, expose a hook in `hooks.ts`.
**Add a home banner:** add art in `src/art/BannerArt.tsx`, push a `Banner` in `app/(app)/(tabs)/index.tsx`.
**Go live:** set `EXPO_PUBLIC_API_URL` (see `docs/API.md`); no screen changes.

## Commands
`npm install` · `npx expo start -c` · `npm run web` · `npx tsc --noEmit` · `npx expo export --platform web`

## Known limitations / TODO
Mock auth (any 6-digit code) · Pay button is a placeholder · gallery shows placeholder tiles · push notifications not wired · no offline cache beyond React Query memory · web build is a phone-width column (a separate staff/parent website is planned).
