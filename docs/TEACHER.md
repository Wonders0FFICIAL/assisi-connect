# Teacher portal

A website for teachers. It runs inside the same server as the API and the admin portal.

- Address: `http://localhost:3000/teacher` on your computer, or `https://YOUR-RENDER-URL/teacher` once deployed.
- Code: `server/teacher/` (plain HTML, CSS and JavaScript) and `server/src/teacher.ts` (its API).

## Signing in

The school office creates each teacher's login in the admin portal: **Staff**, then **Create login** next to the teacher's name. Leave the password empty and the portal makes a temporary one, or paste a passphrase of your own (10 or more characters, spaces are fine). It is shown once. The teacher signs in at `/teacher` and must choose their own password the first time.

Teacher accounts cannot sign in to the admin portal, and the reverse.

## What teachers can do

- **Today**: what is waiting (attendance, leave requests) and their classes.
- **Attendance** (class teachers only): one sheet per day with **Present**, **Absent** or **Half day**. Everyone starts as present. The class teacher can change a day for **48 hours**. After that the rows lock.
- **Leave requests** (class teachers only): approve or decline requests from parents of their own class. The parent sees the decision in the app.
- **Homework**: post homework, a project or a note for any class they teach, and delete their own posts. Parents see it in the app. The subject is the teacher's own subject.
- **My classes**: students and the parent's name and mobile number.

## What the office can do

In the admin portal, **Students**, then **Attendance** on a student's row: change any day at any time. A reason is required and the change is saved in the **Activity log**.

## What the office sees

Admin portal, **Attendance**: every class for a chosen day, its class teacher, and whether attendance is marked. **Activity log**: every attendance save, leave decision and homework post by a teacher, with the teacher's email.

## Connection to the parent app

Parents' attendance numbers come from these records as soon as a class has any. Before that, the app keeps showing its sample figures.

## Not built yet

Substitutions when a teacher is on leave, marks entry, teacher leave requests (HoD approval). See `docs/PORTALS.md`.
