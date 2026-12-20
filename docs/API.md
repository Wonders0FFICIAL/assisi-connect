# Assisi Connect REST contract

Shared by the mobile app and the website. JSON over HTTPS. All endpoints except `/auth/*` require `Authorization: Bearer <token>`.
Types: `src/api/types.ts`. Dates are `YYYY-MM-DD` (timestamps ISO-8601).

| Method | Path | Returns |
|---|---|---|
| POST | `/auth/otp` `{admissionNo, phone}` | 204, sends an OTP by SMS **only if** that mobile number is linked to the admission number; otherwise `4xx` with a message |
| POST | `/auth/verify` `{admissionNo, phone, code}` | `{token, parent, students}`, `students` = all children linked to that mobile number |
| POST | `/students/link` `{admissionNo}` | `Student`, link a child (must belong to the signed-in mobile number) |
| DELETE | `/students/:id` | 204, unlink a child |
| GET | `/teachers` | `Teacher[]`, `{id, name, subject, degree, classes: ["8-B"…], classTeacherOf?}` |
| GET | `/students` | `Student[]` (the parent's children) |
| GET | `/circulars` · `/circulars/:id` | `Circular[]` · `Circular` |
| GET | `/events` | `CalendarEvent[]` |
| GET | `/students/:id/performance` | `Performance` |
| GET | `/students/:id/exams` | `Exams` |
| GET | `/students/:id/transport` | `Transport` or `null` when the child is not on a bus route |
| GET | `/students/:id/fees` | `Fees` (empty until the office sets the class fee structure) |
| GET | `/gallery/albums` | `Album[]` |
| GET | `/students/:id/birthdays` | `Birthday[]`, everyone in the same **grade** (all sections) |
| GET | `/resources` | `Resource[]` (only material for the classes of the parent's children, plus whole-school items) |
| GET | `/school` | `SchoolInfo` |
| GET | `/notifications` | `AppNotification[]` |
| POST | `/feedback` `{category, rating, message}` | 204 |

Errors: non-2xx with `{ "message": "human readable" }`.

## Suggested backend
Firebase (Auth phone OTP + Firestore + Storage) behind Cloud Functions that expose the routes above, or any Node/Postgres service. Authorisation rule: a parent may only read students linked to their own mobile number. The signed-in app deletes all cached data on sign-out.
Payments (Fees → Pay): connect Razorpay/PayU and add `POST /students/:id/fees/checkout`.
Push: Expo Notifications → store device tokens per parent, send on new circular.


## Homework & leave

| Method | Path | Notes |
|---|---|---|
| GET | `/students/:id/homework` | `[{ id, subject, title, details?, assigned, due, kind: "homework"\|"project"\|"note" }]` |
| GET | `/students/:id/leaves` | `[{ id, from, to, reason, note?, status: "pending"\|"approved"\|"declined", createdAt, reviewedBy? }]` |
| POST | `/students/:id/leaves` | body `{ from, to, reason, note? }` → created leave (status `pending`) |

The ticked-off state of homework is stored on the device for now.

## Files

Uploaded files are served at `GET /files/<id>/<name>` (no sign-in; the 32 character id is the secret). The server turns `/files/...` paths into full web addresses in every response, so the app can open them directly. Circulars have `attachment`, homework items have `attachment` and resources have `url`.
