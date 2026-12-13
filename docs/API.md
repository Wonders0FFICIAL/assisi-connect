# Assisi Connect REST contract

Shared by the mobile app and the website. JSON over HTTPS. All endpoints except `/auth/*` require `Authorization: Bearer <token>`.
Types: `src/api/types.ts`. Dates are `YYYY-MM-DD` (timestamps ISO-8601).

| Method | Path | Returns |
|---|---|---|
| POST | `/auth/otp` `{phone}` | 204 — sends OTP by SMS |
| POST | `/auth/verify` `{phone, code}` | `{token, parent}` |
| GET | `/students` | `Student[]` (the parent's children) |
| GET | `/circulars` · `/circulars/:id` | `Circular[]` · `Circular` |
| GET | `/events` | `CalendarEvent[]` |
| GET | `/students/:id/performance` | `Performance` |
| GET | `/students/:id/exams` | `Exams` |
| GET | `/students/:id/transport` | `Transport` |
| GET | `/students/:id/fees` | `Fees` |
| GET | `/gallery/albums` | `Album[]` |
| GET | `/birthdays` | `Birthday[]` |
| GET | `/resources` | `Resource[]` |
| GET | `/school` | `SchoolInfo` |
| GET | `/notifications` | `AppNotification[]` |
| POST | `/feedback` `{category, rating, message}` | 204 |

Errors: non-2xx with `{ "message": "human readable" }`.

## Suggested backend
Firebase (Auth phone OTP + Firestore + Storage) behind Cloud Functions that expose the routes above, or any Node/Postgres service. Authorisation rule: a parent may only read students listed in their own `parents/{uid}.studentIds`.
Payments (Fees → Pay): connect Razorpay/PayU and add `POST /students/:id/fees/checkout`.
Push: Expo Notifications → store device tokens per parent, send on new circular.


## Homework & leave

| Method | Path | Notes |
|---|---|---|
| GET | `/students/:id/homework` | `[{ id, subject, title, details?, assigned, due, kind: "homework"\|"project"\|"note" }]` |
| GET | `/students/:id/leaves` | `[{ id, from, to, reason, note?, status: "pending"\|"approved"\|"declined", createdAt, reviewedBy? }]` |
| POST | `/students/:id/leaves` | body `{ from, to, reason, note? }` → created leave (status `pending`) |

The ticked-off state of homework is stored on the device for now.
