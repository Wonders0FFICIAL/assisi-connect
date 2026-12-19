<p align="center"><img src="assets/logo-mark.png" width="88" alt="Assisi emblem"></p>
<h1 align="center">Assisi Connect</h1>
<p align="center"><b>The parent app for Assisi Vidyaniketan Public School, Kakkanad.</b><br>
Circulars, attendance, exams, fees, transport and school life, in one fast app.<br>
A cleaner replacement for Entab CampusCare.</p>

<p align="center">
<img src="docs/screenshots/07-home.jpg" width="190">
<img src="docs/screenshots/12-circulars.jpg" width="190">
<img src="docs/screenshots/15-performance.jpg" width="190">
<img src="docs/screenshots/18-fees.jpg" width="190">
</p>

## What it is
Assisi Connect gives every parent a single place to follow their child’s school life. Sign in with your child’s admission number and your mobile number, and everything (notices, marks, attendance, homework, fees, bus route) is a tap away. It runs on **Android, iOS and the web from one codebase**.

It is three connected parts that share one database:

| Part | For | Where |
|---|---|---|
| **Parent app** | Parents | Phone (Android APK, Expo Go) and web |
| **Teacher portal** | Teachers | `https://assisi.jrofficial.org/teacher` |
| **Admin portal** | School office | `https://assisi.jrofficial.org/admin` |

What a teacher or the office enters in a portal is what parents see in the app: attendance, marks, homework with worksheets, circulars with PDFs, the resource library and the school profile.

## Features at a glance
| | |
|---|---|
| 📢 **Circulars** | Notices with filters (All / Important / Unread / Saved), search, bookmarks, PDF attachments uploaded from the admin portal, share |
| 🗓 **Calendar** | Month view with dots for exams, holidays, events and PTMs |
| 📊 **Performance** | Attendance from the class teacher's register, class rank, subject-wise marks vs class average (entered by each subject teacher), term switcher |
| 📝 **Exams** | Upcoming schedule with syllabus and room, plus past results |
| 🚌 **Transport** | Live-style route timeline, “your stop”, one-tap call to driver/attendant |
| 💳 **Fees** | Next payment, instalments, progress for the year, and **PDF receipts** you can save or share |
| 📚 **Homework** | Diary by due date (overdue / today / tomorrow…), tick tasks off, teacher notes and attached worksheets, progress meter |
| 🗓️ **Leave** | Apply for absence with a day picker and reason; track pending / approved requests |
| 🧑‍🏫 **Teachers** | Staff with subject, qualification and titles (Head of Department, Section Head, Class teacher); tags show who teaches your child |
| 🖼 **Gallery** | School event albums |
| 🎂 **Birthdays** | Today’s and upcoming birthdays in class |
| 📚 **Resources** | Syllabus, worksheets and links, filtered by subject |
| 🏫 **School Info** | Phone, email, website, map link, timings |
| 👨‍👩‍👧 **Multi-child** | Switch between children everywhere; add/remove anytime |
| 🔔 **Notifications** | In-app inbox with unread badges |
| 🔎 **Search** | One box across circulars, events, resources and sections |
| ✨ **Smart banners** | Home carousel that adapts: important circulars, birthdays, exam countdown, next event and fees due, with a smooth parallax swipe |

➡ **Full walkthrough with screenshots: [docs/GUIDE.md](docs/GUIDE.md)**
➡ **How it’s built (for developers & AI tools): [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**
➡ **Using VS Code: [docs/VSCODE.md](docs/VSCODE.md)** · **Backend contract: [docs/API.md](docs/API.md)**
➡ **Portals: [Admin](docs/ADMIN.md) · [Teacher](docs/TEACHER.md)** · **Going live: [docs/GO_LIVE.md](docs/GO_LIVE.md)** · **Domain: [docs/DOMAIN.md](docs/DOMAIN.md)** · **Android APK: [docs/APK.md](docs/APK.md)**

## Try the app in 3 minutes
Requires [Node.js 20+](https://nodejs.org).
```bash
git clone https://github.com/Wonders0FFICIAL/assisi-connect.git
cd assisi-connect
npm install
npx expo start -c
```
| View it on | How |
|---|---|
| **Your phone** | Install **Expo Go**, scan the QR code (same Wi-Fi). If it won’t connect: `npx expo start --tunnel -c` |
| **Browser** | `npm run web` → http://localhost:8081 (press F12 → phone icon for a phone-sized view) |
| **Emulator** | `npm run android` / `npm run ios` |

**Built-in sample data:** with no server address set, the app runs on sample data. Enter any admission number (like `1234`) and any 10-digit mobile number, then any 6-digit code. It opens the sample family **Ryan Eapen** with children **April** (9-B, admission `7089`) and **Hazel** (6-A, admission `6140P`).

**Real school data:** put `EXPO_PUBLIC_API_URL=https://assisi.jrofficial.org` in a `.env` file in the project root and restart with `npx expo start -c`. Sign-in then uses the school's records and a code sent by the server.

## Install it like a real app (Android APK)
Build a standalone Android app with its own icon that you can hand to anyone: **[docs/APK.md](docs/APK.md)** (about 10 minutes of setup, then one command: `eas build -p android --profile preview`).

## The backend and portals
Everything lives in [`server/`](server): Node, Express, TypeScript and MongoDB Atlas (free). It serves the parent API, the admin portal (`/admin`), the teacher portal (`/teacher`) and uploaded files (`/files`) from one process, hosted free on Render.
```bash
cd server
npm install
cp .env.example .env      # fill in the database address and passwords
npm run seed              # loads the sample school (130 staff, 72 classes, 35 students each)
npm run dev               # http://localhost:3000
npm test                  # about 150 checks, run against a database named with "test"
```
Full steps: [docs/BACKEND_SETUP.md](docs/BACKEND_SETUP.md). Once it is deployed you do not need to run it on your computer at all: merge to `main` and Render updates the website.

## Docs
| | |
|---|---|
| [docs/GUIDE.md](docs/GUIDE.md) | App walkthrough with screenshots |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the app is built |
| [docs/BACKEND_SETUP.md](docs/BACKEND_SETUP.md) | Database, server, tests, Render |
| [docs/GO_LIVE.md](docs/GO_LIVE.md) | Everything to set up before real parents use it |
| [docs/DOMAIN.md](docs/DOMAIN.md) | Putting it on your own web address |
| [docs/APK.md](docs/APK.md) | Installable Android app |
| [docs/ADMIN.md](docs/ADMIN.md) | School office portal |
| [docs/TEACHER.md](docs/TEACHER.md) | Teacher portal |
| [docs/PORTALS.md](docs/PORTALS.md) | Roles, permissions, plan and build status |
| [docs/API.md](docs/API.md) | The API the app uses |

## Tech
Expo (React Native) · TypeScript · expo-router · TanStack Query · Zustand · react-native-svg. Server: Express 5 · Mongoose · zod · MongoDB Atlas. One typed API layer, swappable between built-in sample data and the real school backend (`EXPO_PUBLIC_API_URL`).

## Status
Working end to end: parent app, admin portal and teacher portal on one database (attendance, leave approval, homework, marks, circulars with PDFs, library, school profile). Still to build, in rough order: substitutions and teacher leave (needs a timetable), fee entry, SMS sign-in codes, push notifications. The full list with status is in [docs/PORTALS.md](docs/PORTALS.md).

*Built for the families of Assisi Vidyaniketan, Kakkanad.*
