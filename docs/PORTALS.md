# Teacher and Admin portals: plan

Status: planning only. Nothing here is built yet. The parent app (this repo) is the first piece; the portals come after the real backend exists, because they are where the school enters the data the parent app shows.

Both portals are **websites** (teachers can use them on a phone browser; a teacher mobile app can come later if needed). They talk to the same API as the parent app.

## 1. People and titles at Assisi

Staff are not simply "teachers". One person can hold several of these at once.

| Title | How many | What it means |
|---|---|---|
| **Teacher (subject teacher)** | everyone | Teaches a subject to one or more classes. |
| **Class teacher** | only some teachers | In charge of one class (for example 9-B). Needs no other title. |
| **HoD (Head of Department)** | one per department | Leads a department such as Science, Social Science, Languages. Has power over the teachers in that department. May also be a class teacher, but does not have to be. |
| **Section head** | one per grade band | In charge of a band of grades: 1 to 4, 5 to 8, 9 to 10, 11 to 12. Needs no class teacher role. **A title, not a power** (see section 3). |
| **Principal / Vice principal** | few | Whole-school oversight. |
| **Office admin** | few | Admissions, student records, parent mobile numbers. |
| **Accountant** | few | Fees and receipts. |
| **Transport in-charge** | one or two | Routes, stops, bus attendants. |
| **IT admin** | one | User accounts, roles, system settings. |

Examples: Mrs. A teaches Chemistry (subject teacher) and is class teacher of 9-B. Mr. B is HoD Mathematics and also section head 9 to 10, and is not a class teacher. A person is never "only" a role; they hold a set of **assignments**.

## 2. How permissions work: scopes, not just roles

Instead of one big role per person, every permission is attached to a **scope** (what the person is responsible for):

- `teaches(class, subject)`: created when a teacher is assigned a subject in a class.
- `classTeacherOf(class)`: at most one teacher per class.
- `hodOf(department)`: at most one per department.
- `sectionHeadOf(band)`: title for a grade band.
- School-wide roles: principal, office admin, accountant, transport in-charge, IT admin.

A teacher's access is the union of their scopes. This keeps rules simple: "can this person do X **for this class / subject / department**?"

## 3. Who can do what

Legend: **Full** = create, edit, delete. **Own** = only for their own scope. **View** = read only. **Approve** = reviews and approves what others submit. "-" = no access.

| Action | Subject teacher | Class teacher (own class) | HoD (own department) | Section head | Principal | Office admin |
|---|---|---|---|---|---|---|
| See class list and student profiles | Own classes (basic details) | Own class (full profile, parent contacts) | Their department's classes (basic) | View (band) | View | Full |
| Mark daily attendance | - | Own class | - | - | View | Edit with reason |
| Mark period attendance (optional) | Own periods | - | - | - | View | - |
| Post homework / diary | Own subject | Class diary notes, all subjects view | View, can edit within department | View | View | - |
| Enter marks | Own subject | View all subjects of own class | Approve before publish | View | View, final approve | - |
| Publish results to parents | - | - | Approve | - | Final approve | - |
| Leave requests from parents | - | Approve or decline (short leave) | - | - | Approve long leave | - |
| Remarks and behaviour notes | Own subject notes | Class remarks, report card remark | View | View | View | - |
| Draft a circular | For own classes | For own class | For department | For band (draft) | Publish anywhere | Publish |
| Publish a circular | - | - | After principal rule | - | Yes | Yes (if allowed) |
| Parent-teacher meeting slots | Own slots | Organise for class | View | View | Approve | - |
| Teacher directory and workload | View | View | **Edit assignments inside department** | View | Full | Full |
| Substitution / cover for absent teacher | Request | Request | **Approve** within department | Informed (title) | Approve any | Record |
| Fees and receipts | - | View status of own class (no amounts, optional) | - | - | View | Accountant: Full |
| Student and parent records, mobile numbers | - | Request a change | - | - | View | Full |
| Users, roles and system settings | - | - | - | - | - | IT admin: Full |

Notes:
- **HoD power is real:** it covers the teachers in their own department (assignments, approvals of marks and circulars, substitutions, workload). It does not reach other departments.
- **Section head is a title:** it shows on their profile and in the parent app, and gives a read-only overview of the grade band (attendance, results, circular history). It gives no approval power. (If the school later wants more, it becomes one extra permission set, not a redesign.)
- **Class teacher vs subject teacher:** a class teacher sees everything about their class's students (all subjects, attendance, parents' contacts). A subject teacher only sees what they need for their subject in the classes they teach.
- Every change in a portal is written to an **audit log** (who, what, when, old and new value).

## 4. Approval flows

Matches how the school already works, so nothing feels new to staff:

1. **Marks:** subject teacher enters, then HoD reviews, then principal gives final approval, then published to parents.
2. **Circulars:** teacher drafts, then HoD (or class teacher for class circulars) approves, then principal or office publishes. Urgent circulars can skip a step with a reason.
3. **Parent leave request:** goes to the class teacher. Over a set number of days it also needs the principal.
4. **Substitution:** teacher requests, HoD approves, and the substitute and affected class are notified.
5. **Student record change** (name, mobile number, class): class teacher requests, office admin applies. Changing a parent mobile number is sensitive because it controls who can see a child, so it always needs office admin plus an audit entry.

## 5. Teacher portal: features

Daily work
- Today's timetable, quick view of periods and classes.
- **One-tap attendance** for the class teacher (everyone present by default, tap the absentees). Late and half-day markers.
- Post **homework** to one or several sections at once, with due date and attachments.
- **Diary notes** to the class, and private notes about a student.
- **Marks entry** in a grid, with bulk import from an Excel sheet and checks (marks above maximum, missing rows).
- Remarks from templates, with free text.

Classroom and class management
- Class lists with photos, parents' contacts (class teacher only), house, roll number.
- Parent leave requests inbox with approve or decline and a reason.
- Substitution requests and cover timetable.
- Lesson plans and syllabus tracker (chapters done vs planned).
- **At-risk alerts:** low attendance, falling marks, repeated missing homework.

Communication
- Draft circulars for own class or subject, send into the approval flow.
- **Read receipts:** which parents have opened a circular, with a "remind unread" button.
- Parent-teacher meeting slots (see parent app features below).

HoD extras
- Department dashboard: teachers, classes, pending approvals.
- Review marks and circulars waiting for approval.
- Assign teachers to classes and subjects inside the department.
- Question paper submission and review.

Section head extras (read only)
- Band overview: attendance, results and circulars for their grades.

## 6. Admin portal: features

Records
- Students: admission, class and section, house, roll number, documents, transfer certificate.
- **Parents' mobile numbers:** the admission number plus mobile number pair is what parents use to sign in, so this list is the heart of the system. Bulk import from a spreadsheet, with duplicate checks.
- Staff: profile, subjects, degree, assignments and titles (class teacher, HoD, section head).
- Classes and sections, class teacher assignment, timetable builder.
- **Academic year rollover:** promote students, rebuild classes, carry over fees. This is the biggest yearly job and must be safe and reversible.

Communication
- Publish circulars to chosen audiences: whole school, a grade band, a grade, a class, or a custom list. Schedule for later. Pin important ones.
- Push notifications and a short **emergency broadcast** (weather closure, early dismissal).
- Event and holiday calendar, with exams and PTM dates.
- Gallery uploads with moderation (faces and consent rules).

Money
- Fee structure per grade, instalments, concessions and sibling discounts.
- Record payments, issue and re-issue receipts, dues and reminders.
- Collection reports and defaulters list for the accountant and principal.

Operations
- Transport: routes, stops, timings, bus and attendant details; delay notices.
- Resources library (circular attachments, syllabus, worksheets).
- Reports: attendance, results, fees, circular reach, teacher workload.
- **Audit log** and data export. User, role and permission management for the IT admin.

## 7. More features to consider

For the parent app
- **Parent-teacher meeting booking:** pick a slot with the class teacher.
- **Early pickup and gate pass** request, with an OTP shown at the gate.
- **Digital diary signature:** parents sign off the diary or a note (common in Indian schools).
- **Consent and permission slips** for trips and events, signed in the app.
- **Daily timetable** and syllabus progress per subject.
- **House points leaderboard** for the four houses (Blue, Red, Green, Yellow).
- Report card PDF, and certificates and achievements.
- Document requests: bonafide certificate, transfer certificate.
- Polls and surveys from the school.
- Library: books borrowed and due dates.
- Canteen menu.
- Health information card (allergies, emergency contact) that the parent keeps up to date.
- Live bus location (needs a GPS device on buses).
- Malayalam and English language switch.
- Teacher chat, **only** parent with class teacher, within set hours and moderated (decide carefully; it can create a lot of load).

For safety and trust
- Parent mobile number changes need a school-side check.
- Rate limits on OTP, and a lockout after repeated wrong tries.
- Staff sign in with email plus a second step, parents with OTP.
- Data privacy: children's photos only with consent, parents only ever see their own children, every staff access to sensitive data is logged.

## 8. Suggested order

1. **Backend and database** (students, parents, staff, classes, assignments, circulars, attendance, marks, fees). Replaces the sample data in the app.
2. **Admin portal v1:** records, parent mobile numbers, circulars, calendar. After this the parent app can run on real data.
3. **Teacher portal v1:** attendance, homework, marks entry, leave approvals.
4. Approval flows and HoD tools.
5. Fees module, transport, gallery.
6. Extra parent features from section 7, chosen by what parents and teachers ask for first.

## 9. Questions to settle with the school

1. Does every mark go through HoD and principal approval, or only final exams?
2. Leave requests: from how many days does the principal need to approve?
3. Should a subject teacher see parents' mobile numbers, or only the class teacher?
4. Does a section head get any approval power (for example for circulars about their band), or stay a pure title?
5. Can a class teacher change a student's attendance after it has been submitted, and for how long?
6. Do you want the parent app to show teachers' titles (HoD, Section head, Class teacher) on the Teachers screen? This is a small change we can make right now.
7. Is English one of the subjects the app should list, as English teachers and marks are missing from the current subject list?
