# Backend plan (MongoDB Atlas)

Status: plan only. The app still runs on sample data. The backend must implement the same endpoints the app already calls (see `docs/API.md` and `src/api/http.ts`), so switching is one setting: `EXPO_PUBLIC_API_URL`.

## Stack

- **Node.js + TypeScript + Express** (small, easy for Ryan and Johaan to read).
- **MongoDB Atlas** (the free M0 cluster is enough for one school: about 512 MB, and a school with a few thousand students stays far below that for years, apart from gallery photos, which go to separate file storage).
- **Mongoose** for schemas and validation, **zod** for request validation.
- Parents sign in with admission number + mobile + **OTP**. Staff sign in with email/password plus a second step (later).
- Secrets live only in a `.env` file on the server (never in the repo, never in the app). The Atlas connection string is one of them.

## Collections

| Collection | Key fields |
|---|---|
| `students` | admissionNo (unique), name, grade 1-12, section, rollNo, house, dob, parentIds |
| `parents` | name, relation, phone (unique), studentIds |
| `staff` | name, email, phone, subject, department, degree, titles[], isLeadership, classTeacherOf, roles[] |
| `assignments` | staffId, class ("9-B"), subject (who teaches what, where) |
| `classes` | grade, section, classTeacherId |
| `timetable` | class, day, period, subject, staffId |
| `attendance` | studentId, date, status (present / absent / half_day), markedBy, editedAt, editedBy, reason |
| `marks` | studentId, exam, subject, marks, max, enteredBy |
| `homework` | class, subject, title, details, due, postedBy |
| `leaves` | studentId, from, to, reason, note, status, reviewedBy (class teacher) |
| `staffLeaves` | staffId, from, to, status, approvedBy (HoD) |
| `substitutions` | date, period, class, absentStaffId, substituteId, assignedBy (section head) |
| `circulars`, `events`, `albums`, `resources`, `notifications`, `feedback` | as in the app types |
| `fees`, `payments`, `transport` | later |
| `otps` | phone, codeHash, expiresAt, tries (auto-deleted by a TTL index) |
| `auditLog` | who, what, when, old and new value |

Indexes: `students.admissionNo`, `parents.phone`, `attendance (studentId, date)`, `timetable (staffId, day, period)` (to find free teachers per period quickly), TTL on `otps`.

## Rules the server enforces

Every rule from `docs/PORTALS.md` is checked on the server, never trusted from the app:
- A parent can only read their own children (looked up from the token, never from a URL id alone).
- Attendance: class teacher edits within 48 hours of the original entry; later only admin, with a reason.
- Marks: only the student's subject teacher; no approval step.
- Parent leave: only that class's class teacher can approve. Teacher leave: only the HoD.
- Substitution: only a section head of a grade the absent teacher teaches; a substitute must be free in that period (checked against `timetable` and existing `substitutions`).
- Every staff write goes to `auditLog`.

## OTP and SMS

Real OTP needs an SMS provider that works for India (DLT registration is required for transactional SMS, which takes a few days). Options: MSG91, Twilio Verify, or Firebase Phone Auth. Until then, development mode prints the code in the server console.
Limits: 5 OTP requests per phone per hour, 5 wrong tries then a lockout, code valid 5 minutes, stored hashed.

## Hosting

The server must run somewhere always on: Render, Railway or Fly.io (free or cheap tiers), or a small VPS. On Atlas, allow only the server's IP (or 0.0.0.0/0 with a strong password if the host has changing IPs), use a database user with access to this one database only, and use a **new database** (for example `assisi_connect`), not the one the Discord bot and list website use.

## Build order

1. Server skeleton, `.env`, Atlas connection, health check.
2. Seed script: loads the current sample school (students, parents, staff, classes) so the app works end to end.
3. Auth (OTP), students, circulars, events, teachers, notifications. App switches from sample data to the server.
4. Homework, leave, performance, exams, fees receipts.
5. Admin portal (data entry), then teacher portal (see `PORTALS.md`).

## What I need from you

- Create a database user in Atlas for this project and keep the connection string private. **Do not paste it in chat.** Put it in the server's `.env` yourself (`MONGODB_URI=...`); I will write the code and tell you where it goes.
- Decide the SMS provider (or stay on console OTP while testing).
- Decide where to host the server.
