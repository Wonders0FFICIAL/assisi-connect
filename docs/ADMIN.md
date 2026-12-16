# Admin portal

A website for the school office. It runs inside the same server as the API, so there is nothing extra to deploy.

- Address: `http://localhost:3000/admin` on your computer, or `https://YOUR-RENDER-URL/admin` once deployed.
- Code: `server/admin/` (plain HTML, CSS and JavaScript, no build step) and `server/src/admin.ts` (its API).

## First time

1. Make sure the server is set up (see `docs/BACKEND_SETUP.md`) and `npm run seed` has been run.
2. In `server/`, run:
   ```bash
   npm run create-admin
   ```
   It asks for a name (shown in the portal), an email and a password of at least 12 characters. Typing the password is hidden. Run it again with the same email to reset that admin's password. Make one account per person who needs access.
3. Start the server (`npm run dev`), open `/admin` and sign in.

## What it does

| Page | What you can do |
|---|---|
| Overview | Counts of students, parents, staff, circulars and events |
| Students | Search by name or admission number, filter by class, add, edit, delete. Adding a student also saves the **parent's name and mobile number**, which is what the parent signs in with (admission number + this mobile). A parent with several children keeps one mobile number; add the second child with the same number and it appears in their app. |
| Parents | Search, and edit a parent's name, relation or mobile number. Changing the number changes who can sign in. |
| Circulars | Publish a circular (title, short summary, full text, category, important, pinned), pin or unpin, delete. A notification is created for parents automatically. |
| Calendar | Add or delete holidays, exams, events and PTMs. |
| Activity log | Who changed what and when (the last 100 actions). |

## Things to know

- **Sample marks.** A new student gets placeholder marks, exams and fees so the parent app has something to show. Real marks and fees come with the teacher portal and the fee module. Do not rely on these numbers.
- **Deleting a student** removes the student and their data, and the parent loses access to that child. It cannot be undone (add them again to restore the link).
- **Security:** staff sign in with email and password, limited to 10 tries per 15 minutes, and a session lasts 8 hours. Only use the portal over **https** once it is online (Render does this for you). Never share one account between people, because the activity log records who did what.
- Parent sign-in tokens do not work in the admin portal and the other way around.

## Not built yet

Staff management, class and timetable setup, fee entry, gallery uploads, bulk import from a spreadsheet, and the teacher portal (see `docs/PORTALS.md`).

## Status

The page was tested in a headless browser with fake data (layout at phone and desktop width, text from the server is always shown as plain text, no script errors). The server side is written and type-checked, and `npm test` now includes 20 admin checks, but they need a real database, so run them on your computer (step 5 of the setup guide).
