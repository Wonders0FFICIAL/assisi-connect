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
Assisi Connect gives every parent a single place to follow their child’s school life. Sign in with your child’s admission number and your mobile number, and everything (notices, timetable, marks, fees, bus route) is a tap away. It runs on **Android, iOS and the web from one codebase**.

## Features at a glance
| | |
|---|---|
| 📢 **Circulars** | Notices with filters (All / Important / Unread / Saved), search, bookmarks, PDF attachments, share |
| 🗓 **Calendar** | Month view with dots for exams, holidays, events and PTMs |
| 📊 **Performance** | Attendance, class rank, subject-wise marks vs class average, term switcher |
| 📝 **Exams** | Upcoming schedule with syllabus and room, plus past results |
| 🚌 **Transport** | Live-style route timeline, “your stop”, one-tap call to driver/attendant |
| 💳 **Fees** | Next payment, instalments, progress for the year, and **PDF receipts** you can save or share |
| 📚 **Homework** | Diary by due date (overdue / today / tomorrow…), tick tasks off, teacher notes, progress meter |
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

## Try it in 3 minutes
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

**Signing in (sample data):** enter any admission number (like `1234` or `1234P`) and any 10-digit mobile number, then any 6-digit code. Every sign-in opens the same sample family: **Ryan Eapen** with his children **April** (9-B, admission `7089`) and **Hazel** (6-A, admission `6140P`). The admission numbers `7089` and `6140P` are only needed to link a child back after removing them.

## Roadmap
Teacher and Admin portals (roles for subject teachers, class teachers, HoDs, section heads) are planned in [docs/PORTALS.md](docs/PORTALS.md). The backend plan (MongoDB Atlas) is in [docs/BACKEND.md](docs/BACKEND.md). Step-by-step setup: [docs/BACKEND_SETUP.md](docs/BACKEND_SETUP.md). Admin portal for the school office: [docs/ADMIN.md](docs/ADMIN.md). Teacher portal: [docs/TEACHER.md](docs/TEACHER.md). Custom domain: [docs/DOMAIN.md](docs/DOMAIN.md).

## Tech
Expo (React Native) · TypeScript · expo-router · TanStack Query · Zustand · react-native-svg. One typed API layer, swappable between built-in sample data and the real school backend (`EXPO_PUBLIC_API_URL`).

## Status
Mobile app is feature-complete on sample data (sign-in against school records, PDF receipts, homework, leave and teacher directory). Next: school backend (OTP, circulars, fees), payments, push notifications, and the web/admin site for staff.

*Built for the families of Assisi Vidyaniketan, Kakkanad.*
