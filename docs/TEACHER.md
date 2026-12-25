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
- **Homework**: post homework, a project or a note for any class they teach, with an **optional worksheet** (PDF, image, Word, Excel or PowerPoint, up to 8 MB). They can delete their own posts. Parents see it in the app. The subject is the teacher's own subject.
- **Marks**: pick a class, name the exam (PA-1, Half Yearly and so on), enter the maximum, type each student's marks and save. Teachers only enter marks for their own subject and their own classes. No approval is needed: parents see the marks straight away, with the class average and rank worked out automatically. An empty box means absent or not taken.
- **My classes**: students and the parent's name and mobile number.

- **Timetable**: their own week, with period times and breaks, from the grid the office enters. Today shows today's periods.
- **Leave**: ask for leave. It goes to the **Head of Department** of their department. HoDs, and departments with no HoD (Robotics, Library and similar), send it to the **Vice Principal's office**, which decides in the admin portal under **Staff leave**. HoDs see **Waiting for your decision** on the same page. When leave is approved, every **section head** whose grades the teacher teaches gets a notice.
- **Cover** (section heads only): pick a date and see that day's periods of teachers on approved leave in your grades, with the teachers who are **free** in each period. Choose one per period. The substitute and the class teacher get a notice, and the substitute sees it as **Cover duty** on Today. Robotics and Library periods are not covered, and the Principal and Vice Principal are never offered.
- **Notices**: cover duty, leave decisions and colleagues on leave appear on Today.

## What the office can do

In the admin portal, **Students**, then **Attendance** on a student's row: change any day at any time. A reason is required and the change is saved in the **Activity log**.

## What the office sees

Admin portal, **Attendance**: every class for a chosen day, its class teacher, and whether attendance is marked. **Activity log**: every attendance save, leave decision and homework post by a teacher, with the teacher's email.

## Connection to the parent app

Parents' attendance numbers come from these records as soon as a class has any. Before that, the app says attendance has not been marked yet.

## Not built yet

Substitutions when a teacher is on leave, teacher leave requests (HoD approval), timetable, fees and gallery uploads. See the status table in `docs/PORTALS.md`.

## Parent meetings and gate passes (class teachers)

- **Parent meetings:** pick a school day, a start and end time and the length of each meeting. Parents of your class book one each. Removing a booked time does not message the family, so tell them yourself.
- **Gate passes:** approve or decline early pickup requests. Approving gives the parent a code to show at the gate.
