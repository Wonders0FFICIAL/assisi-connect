# Teacher and Admin portals: plan

Status: the admin portal (`docs/ADMIN.md`) and teacher portal (`docs/TEACHER.md`) are built. What is left is listed below as Not built.

Both portals are **websites** (teachers can use them on a phone browser; a teacher mobile app can come later if needed). They talk to the same API as the parent app.

## Build status

| Feature | Status |
|---|---|
| Admin: students, parents, CSV import, staff, logins, calendar, circulars with audience, activity log | Done |
| Admin: attendance overview and override with reason | Done |
| Admin: file uploads on circulars, resource library, school profile | Done |
| Teacher: sign in, class lists with parent mobiles | Done |
| Teacher: daily attendance (48 hour edit window), leave approval by class teacher | Done |
| Teacher: homework with attachments, marks entry with class average and rank | Done |
| Parent app: real attendance, marks, homework files, circular PDFs from the server | Done |
| Timetable: real school day (Mon to Fri, 9 periods with times and breaks, Special class for 9+), several subjects per period, double periods, copy a day, CSV import, one teacher cannot be in two classes at once, teacher view | Done |
| Timetable in the parent app (per child, today highlighted) | Done |
| Timetables of 9A, 9B and 9C loaded from the printed copies on every server start if a class has none (live data is never overwritten, no reseed needed; teachers are placeholders) | Done |
| Teacher leave routed to the HoD (or the Vice Principal's office), approval, notices to section heads | Done |
| Cover: free teachers per period, substitute per period by section heads or the office, substitute and class teacher notified | Done |
| Fees: class fee structure, student schedules, payments and receipts entry, shown in the parent app | Done |
| Transport: routes, stops, riders per stop, delay notices that notify only that route's parents | Done |
| Gallery: albums with photo uploads (resized in the browser), remove, rename, delete | Done |
| Library material targeted to chosen classes; parent Resources screen shows only their child's classes | Done |
| Emergency alerts: admin sends an urgent or info banner with an expiry, shown at the top of every parent's Home until it expires or the office ends it | Done |
| Request limits counted per signed-in session, so a shared school WiFi is not locked out | Done |
| Sessions can be ended: parent number change or Sign out app, portal password change or reset | Done |
| Exam papers are written and returned on paper; the app has no exam schedule or results screen (school decision) | Decided |
| Push notifications to the phone (needs a native module, Firebase and a new APK) | Not built |
| Parent-teacher meetings: class teacher adds times, parents book or cancel in the app | Done |
| Gate pass: parent requests early pickup, class teacher approves, office releases the child only when the code matches | Done |
| Consent slips: office sends to chosen classes, parents answer in the app, office sees who replied | Done |
| Academic year rollover | Not built |
| Real SMS for parent sign-in | Not built (code prints to the server log) |

## 0. Decisions already made

| Question | Decision |
|---|---|
| Do marks need approval? | **No.** The student's subject teacher enters the marks. That is all. |
| Who approves parent leave requests? | The **class teacher**, always. The principal is not involved. |
| Can subject teachers see parents' mobile numbers? | **Yes.** |
| Does a section head get approval power? | **No.** It is only a title. |
| Can attendance be edited after it is submitted? | The class teacher can edit for **48 hours**. After that only **admin** can override. |
| Do section heads and coordinators have special powers? | **No, for now.** Section heads (and the academic and co-curricular coordinators and assistants) are normal teachers with a title. |
| Who is pure administration? | The **principal** and **vice principal**. The vice principal has the **same permissions as the principal**. The primary head teacher is only a title, like the section heads. |
| Are there LKG and UKG classes? | **No.** Classes run from 1 to 12. |
| How is attendance taken? | **Once a day**, by the class teacher. Statuses: **Present, Absent, Half day**. Class teacher can change it for 48 hours, admin at any time. |
| Do Robotics and Library have an HoD? | **No.** |
| Titles in the parent app? | **Yes.** The Teachers screen shows HoD, section head, class teacher and coordinator titles. |
| Is English a subject? | **Yes.** |

## 1. Faculty at Assisi

Staff are not simply "teachers". One person can hold several roles at once, and **only some teachers are class teachers**.

### Leadership (not tied to one subject)

| Role | Count |
|---|---|
| Principal | 1 |
| Vice principal (same permissions as the principal) | 1 |
| Primary head teacher (title only, a normal teacher) | 1 |
| Section head, middle stage (grades 6 to 8) | 1, plus 1 assistant section head |
| Section head, secondary stage (grades 9 to 10) | 1 |
| Section head, senior secondary stage (grades 11 to 12) | 1 |
| Co-curricular coordinator | 1, plus 1 assistant coordinator |

### Departments and teachers (123 teachers)

| Department | Teachers | Titles held inside the department |
|---|---|---|
| English | 19 | 1 HoD |
| Hindi | 11 | 1 HoD, 1 section head for classes 1 and 2, 1 section head for classes 3 to 5 |
| Mathematics | 14 | 1 HoD, 1 academic coordinator |
| Malayalam | 10 | 1 HoD |
| Social Science / Commerce | 13 | 1 HoD |
| Science | 23 | 1 HoD, and 1 science teacher who is the **HoD of General Knowledge (GK)** |
| Music / Dance | 5 | none stated |
| Art / Craft | 3 | none stated |
| Computer Science | 8 | 1 HoD |
| Robotics | 1 | none stated |
| Library | 2 | none stated |
| Health & Wellness and Special Education | 5 | 1 teacher is the **HoD of Life Skills** |
| Physical Education | 9 | 1 HoD |

Special cases:
- **GK and Life Skills** are usually taught by the **class teachers** of each class, but each has its own HoD (a science teacher for GK, a health and wellness teacher for Life Skills). So an HoD can lead a subject they do not teach themselves.
- **Class teachers are a subset.** A class teacher can be a teacher of any department, can also be an HoD, but does not have to be.
- **Section heads** exist at two levels: the stage heads above, and two Hindi teachers who are section heads for classes 1 and 2 and classes 3 to 5.
- **Special education** needs extra care for privacy (see section 7).

### How titles combine

Examples: a Chemistry teacher who is class teacher of 9-B. A Mathematics teacher who is HoD and also academic coordinator, and not a class teacher. A Hindi teacher who is HoD and also the section head for classes 3 to 5. A person is never "only" a role; they hold a set of **assignments**.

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
| See class list and student profiles | Own classes (details and **parents' mobile numbers**) | Own class (full profile) | Their department's classes (basic) | View (band) | View | Full |
| Mark daily attendance | - | Own class, can edit for 48 hours | - | - | View | **Override after 48 hours** |
| Mark period attendance (optional) | Own periods | - | - | - | View | - |
| Post homework / diary | Own subject | Class diary notes, all subjects view | View, can edit within department | View | View | - |
| Enter marks | Own subject (no approval needed) | View all subjects of own class | View their department | View | View | - |
| Publish results to parents | Own subject, immediately | - | - | - | View | - |
| Leave requests from parents | - | **Approve or decline (all leave)** | - | - | - | - |
| Remarks and behaviour notes | Own subject notes | Class remarks, report card remark | View | View | View | - |
| Draft a circular | For own classes | For own class | For department | For band (draft) | Publish anywhere | Publish |
| Publish a circular | - | - | After principal rule | - | Yes | Yes (if allowed) |
| Parent-teacher meeting slots | Own slots | Organise for class | View | View | Approve | - |
| Teacher directory and workload | View | View | **Edit assignments inside department** | View | Full | Full |
| Substitution / cover for absent teacher | Gets leave approved | - | - | **Arrange cover** for teachers of their grades (see section 4) | Same | Record |
| Fees and receipts | - | View status of own class (no amounts, optional) | - | - | View | Accountant: Full |
| Student and parent records, mobile numbers | - | Request a change | - | - | View | Full |
| Users, roles and system settings | - | - | - | - | - | IT admin: Full |

Notes:
- **HoD power is real:** it covers the teachers in their own department (assignments, approvals of circulars, workload). It does not reach other departments.
- **Section head is a title with one duty:** the person is a normal teacher with no approval power over marks or leave. Their one extra job is **arranging substitutions** for the teachers of their grades (section 4). Primary head teacher and the coordinators are titles only for now.
- **Class teacher vs subject teacher:** a class teacher sees everything about their class's students (all subjects, attendance, parents' contacts). A subject teacher only sees what they need for their subject in the classes they teach.
- Every change in a portal is written to an **audit log** (who, what, when, old and new value).

## 4. Approval flows

Kept as light as the school actually works:

1. **Marks:** no approval. The subject teacher enters them and they are visible to parents (with an optional "publish" switch per exam so half-entered marks are not shown).
2. **Parent leave request:** goes to the **class teacher**, who approves or declines. Nobody else is involved.
3. **Attendance corrections:** the class teacher can edit for **48 hours**. After that, only an admin can override, with a reason, and it is logged.
4. **Circulars:** a teacher drafts, the HoD (or the class teacher for class circulars) reviews, and the principal's office or admin publishes. Urgent circulars can skip a step with a reason.
5. **Substitution:** a teacher's leave is approved by their **HoD**. Then, when the teacher is on leave, the **section head of each grade that teacher teaches** gets a notification. They see that teacher's periods for the day, see which teachers are **free in each period**, and assign a substitute per period. The substitute and the class are notified. Robotics and Library have no substitution.
6. **Student record change** (name, mobile number, class): the class teacher requests, office admin applies. Changing a parent mobile number is sensitive because it controls who can see a child, so it always needs office admin plus an audit entry.

## 5. Teacher portal: features

Daily work
- Today's timetable, quick view of periods and classes.
- **One-tap attendance** for the class teacher (everyone present by default, tap the absentees). Statuses are Present, Absent and Half day only (one register per day).
- Post **homework** to one or several sections at once, with due date and attachments.
- **Diary notes** to the class, and private notes about a student.
- **Marks entry** in a grid, with bulk import from an Excel sheet and checks (marks above maximum, missing rows).
- Remarks from templates, with free text.

Classroom and class management
- Class lists with photos, parents' contacts (class teacher only), house, roll number.
- Parent leave requests inbox with approve or decline and a reason.
- Substitution duty (section heads): notification of a teacher on leave, that teacher's periods, free teachers per period, assign a substitute.
- Lesson plans and syllabus tracker (chapters done vs planned).
- **At-risk alerts:** low attendance, falling marks, repeated missing homework.

Communication
- Draft circulars for own class or subject, send into the approval flow.
- **Read receipts:** which parents have opened a circular, with a "remind unread" button.
- Parent-teacher meeting slots (see parent app features below).

HoD extras
- Department dashboard: teachers, classes, pending approvals.
- Review circulars waiting for approval.
- Assign teachers to classes and subjects inside the department.
- Question paper submission and review.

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
- **Special education and wellness notes** are restricted: only the special educators, the class teacher and the principal can read them. Subject teachers see only a general "needs support" flag if the school wants one.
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

## 9. Open questions

1. Teacher leave is approved by the **HoD** (decided). Who approves the HoD's own leave, and the leave of teachers with no HoD (Robotics, Library)?
2. Done: **every** section head whose grades the teacher teaches is notified (decided). Do two section heads assigning a substitute for the same period need a lock to avoid double booking? (the system will handle this)

## Real school facts (from the printed faculty list)

- Principal: Suma Paul. Vice Principal: Nimmy Augustine, who is also Section Head for the senior secondary stage. Both are administration only.
- 123 teachers in 13 departments, plus five people the list names by role only (Neethu Fathima, Mereena V. Xavier, Deepa Prasad, Sheeja K. S., Varsha Varghese). Their subjects are not printed.
- Classes 1 to 12, sections A to F (72 classes), about 35 students each.
- The sample records use the real names and degrees. Which classes each teacher teaches, and the Physics, Chemistry and Biology split, are placeholders until the timetable is entered.
