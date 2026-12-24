# Admin portal

A website for the school office. It runs inside the same server as the API, so there is nothing extra to deploy.

- Address: `http://localhost:3000/admin` on your computer, or `https://YOUR-RENDER-URL/admin` once deployed.
- Code: `server/admin/` (plain HTML, CSS and JavaScript, no build step) and `server/src/admin.ts` (its API).

## Is it connected to the mobile app?

Yes. The portal and the app use the **same database through the same server**. Whatever you publish or change here is what parents get from the server. The app shows it the next time that screen loads or the parent pulls down to refresh. It does not update live while the screen is open yet (push notifications will do that later).

## Getting in (no console needed)

1. In `server/.env` set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12 or more characters). On Render, add them as environment variables. **Never put them in a file that is committed to GitHub.**
2. Start the server. At **every start** it makes sure that account exists with exactly that password, and prints `Admin account ready: ...`. So if sign-in fails, check `.env`, save, and restart the server.
3. Open `/admin` and sign in.

The portal's **Password** button changes the password only until the next server start, because the settings win. When you want to manage the password inside the portal, delete the `ADMIN_PASSWORD` line from `.env`; the account then keeps whatever password it has.

If sign-in fails: the page now says why ("Wrong email or password"). Make sure the server restarted after you edited `.env`, and that the terminal shows `Admin account ready`.

## Logins for teachers and other staff

- **Staff** page: every teacher and leader at Assisi with their titles. Click **Create login** next to a name, enter their email, and the portal makes a **temporary password** and shows it once. Give it to them. The first time they sign in they must choose their own password.
- **Logins** page: all accounts, when they last signed in, and buttons to **Reset password** (a new temporary one) and **Turn off / Turn on**. Passwords are never visible to anyone, including you.
- Access is either `admin` (this portal) or `teacher` (the teacher portal at `/teacher`, see `docs/TEACHER.md`). Teacher accounts cannot sign in here.
- When you create a login you can leave the password empty (the portal makes a temporary one) or paste your own passphrase of 10 or more characters. Either way the person chooses their own password at first sign-in.
- The server knows the accounts by itself; there is nothing to set up per person.

Parents work the same way: the office adds a student with the parent's mobile number, and that is the parent's login (admission number + mobile + OTP). Nothing else to hand out.

## Pages

| Page | What you can do |
|---|---|
| Dashboard | Counts, students per class, upcoming events, recent activity, quick actions |
| Students | Search, filter by class, add, edit, delete, and **import many from a CSV** (Excel: Save As, CSV). Rows that fail are listed with the reason. |
| Parents | Search, edit name, relation or mobile number |
| Circulars | Write a circular with a **live preview of the parent's view**, choose **who gets it** (whole school or chosen classes), mark important, pin, edit, delete, and **attach a PDF** (or image, Word, Excel, PowerPoint). A notification is created too. Parents only see circulars meant for their children's classes. |
| Calendar | Add or delete holidays, exams, events and PTMs |
| Staff | See all staff and create logins |
| Attendance | Every class for a chosen day: class teacher, marked or not, present, absent, half day. To change a student's day (after the teacher's 48 hours) use **Students**, then **Attendance** on the row. A reason is required and it is logged. |
| Library | Study material parents see under Resources in the app: upload a file (PDF, image, Word, Excel, PowerPoint, up to 8 MB) or add a web or video link. Choose **who it is for** (whole school or chosen classes); a Class 9 parent never sees Class 8 material |
| Timetable | Choose a class and click a period to add a subject and teacher; a period can hold several subjects (language groups) and can be repeated into the next period for double periods. The grid shows the real period times and breaks. School runs Monday to Friday, nine periods, with a tenth Special class for Class 9 and above (until 3:30 pm). **Copy a day** repeats one day across the week, **Import CSV** loads many at once (columns `class,day,period,subject,teacher`, teacher by full name), **View a teacher instead** shows one teacher's week. A teacher cannot be put in two classes in the same period. |
| Staff leave | Teacher leave that is waiting for the Vice Principal's office (HoDs' own leave and departments without an HoD), or everything. Approving tells the section heads. |
| Cover | Pick a date, see every period of teachers on approved leave and choose a free teacher for each. Section heads can do the same from the teacher portal for their grades. |
| Fees | **Class fee structure**: pick the classes that pay the same fees and enter the instalments (name, amount, due date). **Open** a student to record a payment (amount, mode, reference), remove a mistaken receipt or change that one student's schedule. Paid, due and overdue are worked out automatically from the receipts and due dates. |
| Transport | Add routes with stops and morning times, **Riders** to put students on a route and stop, **Update status** (On time, Delayed, Not running) with a note. Changing the status notifies only the parents whose child rides that route. |
| Gallery | Create an album, add many photos at once (JPG or PNG; each is shrunk to 1600 px before upload so the free database lasts), remove photos, rename or delete the album |
| School profile | Name, address, phone, email, website, hours, map link, leadership and quick facts shown on the app's School screen |
| Logins | Manage accounts, reset passwords, turn accounts off |
| Activity log | Who changed what and when (last 100 actions) |

## Things to know

- **Sample marks.** A new student gets placeholder exams so the parent app has something to show. Marks come from teachers. **Fees start empty**: set the class fee structure first and every student in that class gets it, including students added later.
- **Storage.** Photos and files live in the free MongoDB Atlas database (512 MB). Photos are shrunk to roughly 300 KB each, so a few thousand fit. Delete old albums at year end.
- **Bus times** are the morning pick-up times. The app marks stops as done or next by the current time in India.
- **Deleting a student** removes their data and the parent loses access to that child.
- **Security:** sign-in is limited to 10 tries per 15 minutes, sessions last 8 hours, a turned-off account is locked out immediately, and all text from the server is shown as plain text. Use the portal only over **https** once online (Render does this). Give each person their own login, because the activity log records who did what.
- If you ever lose every admin login, set `ADMIN_EMAIL` / `ADMIN_PASSWORD` again and run `npm run create-admin` once (it asks in the console and can reset a password).

## Not built yet

Online fee payment, class and timetable setup, editing staff titles, scheduled circulars, and the teacher portal (see `docs/PORTALS.md`).

## Status

The page was tested in a headless browser with fake data (sign in, forced password change, dashboard, composer with audience, CSV import, login reset, at desktop and phone width and in dark mode). The server side is written and type-checked, and `npm test` has about 50 admin checks, but they need a real database, so run them on your computer (step 5 of `docs/BACKEND_SETUP.md`).

## Emergency alerts

**Alerts** (under Communication) sends a short banner to every parent's app: closures, early dismissal, urgent notices. Choose Urgent (red) or Notice (blue), write a headline and message, and set how many hours it shows (1 to 72). It disappears by itself, or use **End now**. The app checks for new alerts every minute while it is open. It is an in-app banner, not a phone push notification.

## Gate passes

**Gate passes** (under Operations) lists the day's early pickups. A request reaches the office after the parent sends it, and the class teacher approves it. At the gate, press **Check code** and type the 6 digit code from the parent's app. The child is released only if it matches. A code works once, on its own day.

## Consent slips

**Consent slips** (under Communication) asks parents for a yes or no. Write a title and details, set the reply date, tick the classes and send. **Replies** shows each student's answer and who has not replied. Deleting a slip also deletes its replies.
