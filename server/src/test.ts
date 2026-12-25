/**
 * End-to-end API test. It EMPTIES the Assisi collections, so it only runs against a database whose name contains "test".
 * Use a separate .env value, e.g. MONGODB_URI=...mongodb.net/assisi_test?...   Run: npm test
 */
import mongoose from "mongoose";
import { createApp } from "./app";
import { config } from "./config";
import { Admin, Attendance, FileDoc, Homework, Leave, Cover, Mark, Notification, Period, Resource, Staff, StaffLeave, StaffNotice, Student } from "./models";
import { hashPassword } from "./admin";
import { seed } from "./seed";
import { todayIST } from "./teacher";

await mongoose.connect(config.mongoUri);
if (!mongoose.connection.name.includes("test")) {
  console.error(`Refusing to run: database "${mongoose.connection.name}" is not a test database. Use a database name containing "test" (for example assisi_test).`);
  process.exit(1);
}
process.argv.push("--reset");
await seed();
const server = createApp({ requestsPerMinute: 100_000 }).listen(0);
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
let fails = 0;
const ok = (n: string, c: boolean) => { console.log(c ? "PASS" : "FAIL", n); if (!c) fails++; };
const call = async (m: string, p: string, body?: unknown, token?: string) => {
  const r = await fetch(base + p, { method: m, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  return { status: r.status, json: t ? JSON.parse(t) : null };
};
const phone = config.seedPhone;
let lastOtp = "";
const log = console.log;
console.log = (...a: unknown[]) => { const m = /\[OTP\] \d+: (\d{6})/.exec(String(a[0])); if (m) lastOtp = m[1]; else log(...a); };

ok("health", (await call("GET", "/health")).status === 200);
ok("no token -> 401", (await call("GET", "/students")).status === 401);
ok("wrong phone rejected", (await call("POST", "/auth/otp", { admissionNo: "7089", phone: "9111111111" })).status === 400);
ok("unknown admission rejected", (await call("POST", "/auth/otp", { admissionNo: "1", phone })).status === 400);
ok("otp sent", (await call("POST", "/auth/otp", { admissionNo: "7089", phone })).status === 204);
ok("wrong code rejected", (await call("POST", "/auth/verify", { admissionNo: "7089", phone, code: lastOtp === "000000" ? "111111" : "000000" })).status === 400);
const v = await call("POST", "/auth/verify", { admissionNo: "7089", phone, code: lastOtp });
ok("verify gives token, parent, 2 kids", v.status === 200 && !!v.json.token && v.json.parent.name === "Ryan Eapen" && v.json.students.length === 2);
const T = v.json.token as string;
ok("code is single use", (await call("POST", "/auth/verify", { admissionNo: "7089", phone, code: lastOtp })).status === 400);
ok("lowercase admission works", (await call("POST", "/auth/otp", { admissionNo: "6140p", phone })).status === 204);

const april = "st-7089";
ok("students", (await call("GET", "/students", undefined, T)).json.length === 2);
for (const p of ["performance", "fees", "transport", "homework", "leaves", "birthdays"]) {
  const r = await call("GET", `/students/${april}/${p}`, undefined, T);
  ok(`GET ${p}`, r.status === 200 && r.json != null);
}
ok("birthdays: same grade, not self", (await call("GET", `/students/${april}/birthdays`, undefined, T)).json.every((b: { grade: string; id: string }) => b.grade === "9" && b.id !== april));
ok("someone else's student hidden", (await call("GET", "/students/st-9999/fees", undefined, T)).status === 404);
for (const p of ["circulars", "events", "teachers", "resources", "notifications", "gallery/albums", "school", "circulars/pa1-timetable"]) ok(`GET ${p}`, (await call("GET", `/${p}`, undefined, T)).status === 200);
ok("teachers have titles", (await call("GET", "/teachers", undefined, T)).json.some((t: { titles: string[] }) => t.titles.includes("Head of Science")));

const lv = await call("POST", `/students/${april}/leaves`, { from: "2030-01-10", to: "2030-01-11", reason: "Travel", note: "Trip" }, T);
ok("leave created pending", lv.status === 201 && lv.json.status === "pending");
ok("overlap rejected", (await call("POST", `/students/${april}/leaves`, { from: "2030-01-11", to: "2030-01-12", reason: "Travel" }, T)).status === 400);
ok("reversed dates rejected", (await call("POST", `/students/${april}/leaves`, { from: "2030-02-10", to: "2030-02-01", reason: "Travel" }, T)).status === 400);
ok("bad reason rejected", (await call("POST", `/students/${april}/leaves`, { from: "2030-03-01", to: "2030-03-02", reason: "Bored" }, T)).status === 400);
ok("leave listed", (await call("GET", `/students/${april}/leaves`, undefined, T)).json.some((l: { id: string }) => l.id === lv.json.id));

const hazel = (await call("GET", "/students", undefined, T)).json.find((s: { id: string }) => s.id !== april).id as string;
ok("remove child", (await call("DELETE", `/students/${hazel}`, undefined, T)).status === 204);
ok("1 child left", (await call("GET", "/students", undefined, T)).json.length === 1);
ok("removed child hidden", (await call("GET", `/students/${hazel}/fees`, undefined, T)).status === 404);
ok("link a stranger's child rejected", (await call("POST", "/students/link", { admissionNo: "1001" }, T)).status === 400);
ok("re-link child", (await call("POST", "/students/link", { admissionNo: "6140p" }, T)).status === 200);
ok("duplicate link rejected", (await call("POST", "/students/link", { admissionNo: "6140P" }, T)).status === 400);
ok("feedback", (await call("POST", "/feedback", { category: "Idea", rating: 5, message: "Nice" }, T)).status === 204);
ok("feedback validates", (await call("POST", "/feedback", { category: "Idea", rating: 9, message: "x" }, T)).status === 400);
ok("tampered token rejected", (await call("GET", "/students", undefined, T.slice(0, -3) + "abc")).status === 401);

/* ---------- admin portal ---------- */
await Admin.deleteMany({ email: { $in: ["test-admin@example.com", "test-teacher@example.com", "test-ct@example.com", "test-other@example.com", "test-phrase@example.com"] } });
await Admin.create({ email: "test-admin@example.com", name: "Test Admin", role: "admin", ...hashPassword("correct horse battery") });
ok("admin api needs a token", (await call("GET", "/admin/api/dashboard")).status === 401);
ok("parent token is not an admin token", (await call("GET", "/admin/api/dashboard", undefined, T)).status === 401);
ok("admin wrong password", (await call("POST", "/admin/api/login", { email: "test-admin@example.com", password: "nope" })).status === 401);
const al = await call("POST", "/admin/api/login", { email: "test-admin@example.com", password: "correct horse battery" });
ok("admin login", al.status === 200 && !!al.json.token);
const A = al.json.token as string;
ok("admin token is not a parent token", (await call("GET", "/students", undefined, A)).status === 401);
const dash = (await call("GET", "/admin/api/dashboard", undefined, A)).json;
ok("dashboard", dash.students === 2520 && dash.staff === 130 && dash.perClass.length > 0);

const newStudent = { admissionNo: "9001x", name: "Test Pupil", grade: "7", section: "B", rollNo: 5, house: "Red", dob: "2013-05-04", parentName: "Test Parent", relation: "Mother", parentPhone: "98765 00001" };
ok("create student", (await call("POST", "/admin/api/students", newStudent, A)).status === 201);
ok("duplicate admission rejected", (await call("POST", "/admin/api/students", newStudent, A)).status === 409);
ok("bad name rejected", (await call("POST", "/admin/api/students", { ...newStudent, admissionNo: "9002", name: "R2D2" }, A)).status === 400);
ok("bad phone rejected", (await call("POST", "/admin/api/students", { ...newStudent, admissionNo: "9002", parentPhone: "123" }, A)).status === 400);
ok("search finds student", (await call("GET", "/admin/api/students?q=9001", undefined, A)).json.rows.some((s: { admissionNo: string }) => s.admissionNo === "9001X"));
await call("POST", "/auth/otp", { admissionNo: "9001X", phone: "9876500001" });
const nv = await call("POST", "/auth/verify", { admissionNo: "9001X", phone: "9876500001", code: lastOtp });
ok("new parent can sign in", nv.status === 200 && nv.json.students.length === 1);
const NT = nv.json.token as string;
const np = (await call("GET", "/students/st-9001x/performance", undefined, NT)).json;
ok("a new student has no invented marks or attendance", np.terms.length === 0 && np.daysTotal === 0);
ok("edit student", (await call("PATCH", "/admin/api/students/st-9001x", { house: "Blue" }, A)).json.house === "Blue");

const imp = await call("POST", "/admin/api/students/import", { rows: [
  { ...newStudent, admissionNo: "9003", name: "Import One", parentPhone: "9876500003" },
  { ...newStudent, admissionNo: "9001X", name: "Duplicate Row" },
  { ...newStudent, admissionNo: "9004", name: "Bad1" }] }, A);
ok("import: 1 created, 2 rejected with row numbers", imp.json.created === 1 && imp.json.errors.length === 2 && imp.json.errors[0].row === 2);

// circular audience: class 7 only
const cc = await call("POST", "/admin/api/circulars", { title: "Class 7 only", summary: "A test", body: "Para one\n\nPara two", category: "General", grades: ["7"] }, A);
ok("create circular", cc.status === 201 && cc.json.body.length === 2);
ok("class 7 parent sees it", (await call("GET", `/circulars/${cc.json.id}`, undefined, NT)).status === 200);
ok("class 9 parent does not see it", (await call("GET", `/circulars/${cc.json.id}`, undefined, T)).status === 404);
ok("not in class 9 list", !(await call("GET", "/circulars", undefined, T)).json.some((c: { id: string }) => c.id === cc.json.id));
ok("whole-school circulars still visible", (await call("GET", "/circulars", undefined, T)).json.length >= 6);
ok("edit circular to whole school", (await call("PUT", `/admin/api/circulars/${cc.json.id}`, { title: "Everyone", summary: "A test", body: "Hi all", category: "General", grades: [] }, A)).status === 200);
ok("class 9 parent now sees it", (await call("GET", `/circulars/${cc.json.id}`, undefined, T)).status === 200);
ok("delete circular", (await call("DELETE", `/admin/api/circulars/${cc.json.id}`, undefined, A)).status === 204);
const ev = await call("POST", "/admin/api/events", { title: "Test event", date: "2030-05-01", type: "event" }, A);
ok("create and delete event", ev.status === 201 && (await call("DELETE", `/admin/api/events/${ev.json.id}`, undefined, A)).status === 204);
const alrt = await call("POST", "/admin/api/alerts", { title: "School closed tomorrow", body: "Heavy rain warning. School stays closed on Thursday.", level: "urgent", hours: 6 }, A);
ok("alert created", alrt.status === 201 && alrt.json.level === "urgent");
ok("alert needs a headline", (await call("POST", "/admin/api/alerts", { title: "x", body: "short body here" }, A)).status === 400);
ok("alert cannot run longer than 72 hours", (await call("POST", "/admin/api/alerts", { title: "Long one", body: "Too long a run", hours: 100 }, A)).status === 400);
ok("parents see the live alert", (await call("GET", "/alerts", undefined, T)).json.some((a: { id: string }) => a.id === alrt.json.id));
ok("alert endpoint needs a parent sign-in", (await call("GET", "/alerts")).status === 401);
ok("end alert", (await call("DELETE", `/admin/api/alerts/${alrt.json.id}`, undefined, A)).status === 204);
ok("ended alert disappears for parents", !(await call("GET", "/alerts", undefined, T)).json.some((a: { id: string }) => a.id === alrt.json.id));

// accounts
const staffList = (await call("GET", "/admin/api/staff", undefined, A)).json;
const someone = staffList.find((x: { account: unknown; leadership?: boolean }) => !x.account && !x.leadership);
const acc = await call("POST", "/admin/api/accounts", { name: someone.name, email: "test-teacher@example.com", role: "teacher", staffId: someone.id }, A);
ok("create teacher login with temp password", acc.status === 201 && acc.json.tempPassword.length === 12);
ok("same staff member can't get a second login", (await call("POST", "/admin/api/accounts", { name: someone.name, email: "other@example.com", role: "teacher", staffId: someone.id }, A)).status === 409);
ok("teacher can't use the admin portal", (await call("POST", "/admin/api/login", { email: "test-teacher@example.com", password: acc.json.tempPassword })).status === 403);
const tmp = acc.json.tempPassword as string;
await Admin.updateOne({ email: "test-teacher@example.com" }, { role: "admin" }); // pretend they were made an admin, to test the first-password rule
const tl = await call("POST", "/admin/api/login", { email: "test-teacher@example.com", password: tmp });
const TT = tl.json.token as string;
ok("temp password signs in", tl.status === 200 && tl.json.admin.mustChange === true);
ok("blocked until password is changed", (await call("GET", "/admin/api/dashboard", undefined, TT)).status === 403);
ok("short new password rejected", (await call("POST", "/admin/api/password", { current: tmp, next: "short" }, TT)).status === 400);
ok("wrong current password rejected", (await call("POST", "/admin/api/password", { current: "wrong", next: "a-new-long-password" }, TT)).status === 400);
const pw = await call("POST", "/admin/api/password", { current: tmp, next: "a-new-long-password" }, TT);
ok("password changed", pw.status === 200);
ok("works after change", (await call("GET", "/admin/api/dashboard", undefined, pw.json.token)).status === 200);
ok("old temp password no longer works", (await call("POST", "/admin/api/login", { email: "test-teacher@example.com", password: tmp })).status === 401);
ok("admin can reset a password", (await call("POST", "/admin/api/accounts/test-teacher%40example.com/reset", undefined, A)).json.tempPassword?.length === 12);
ok("admin can turn an account off", (await call("PATCH", "/admin/api/accounts/test-teacher%40example.com", { disabled: true }, A)).status === 200);
ok("turned-off account is locked out at once", (await call("GET", "/admin/api/dashboard", undefined, TT)).status === 401);
ok("can't turn off your own account", (await call("PATCH", "/admin/api/accounts/test-admin%40example.com", { disabled: true }, A)).status === 400);

// teacher portal
const kid = (await Student.findOne({ id: april }).lean()) as { grade: string; section: string };
const cls = `${kid.grade}-${kid.section}`;
const ct = (await Staff.findOne({ classTeacherOf: cls }).lean()) as { id: string; name: string; subject: string } | null;
ok("seeded a class teacher for the child's class", !!ct);
const other = (await Staff.findOne({ classTeacherOf: { $ne: cls }, id: { $ne: ct?.id } }).lean()) as { id: string; name: string } | null;
const ctAcc = await call("POST", "/admin/api/accounts", { name: ct!.name, email: "test-ct@example.com", role: "teacher", staffId: ct!.id }, A);
const otAcc = await call("POST", "/admin/api/accounts", { name: other!.name, email: "test-other@example.com", role: "teacher", staffId: other!.id }, A);
const TL = "/teacher/api";
ok("admin login can't be used at teacher sign-in", (await call("POST", `${TL}/login`, { email: "test-admin@example.com", password: "whatever-it-is" })).status === 401);
const tl1 = await call("POST", `${TL}/login`, { email: "test-ct@example.com", password: ctAcc.json.tempPassword });
ok("teacher signs in with temp password", tl1.status === 200 && tl1.json.teacher.mustChange === true && tl1.json.teacher.classTeacherOf === cls);
ok("blocked until password changed", (await call("GET", `${TL}/classes`, undefined, tl1.json.token)).status === 403);
ok("teacher password changed", (await call("POST", `${TL}/password`, { current: ctAcc.json.tempPassword, next: "teacher-new-password" }, tl1.json.token)).status === 200);
const CT = (await call("POST", `${TL}/login`, { email: "test-ct@example.com", password: "teacher-new-password" })).json.token as string;
const OT0 = await call("POST", `${TL}/login`, { email: "test-other@example.com", password: otAcc.json.tempPassword });
await call("POST", `${TL}/password`, { current: otAcc.json.tempPassword, next: "teacher-new-password" }, OT0.json.token);
const OT = (await call("POST", `${TL}/login`, { email: "test-other@example.com", password: "teacher-new-password" })).json.token as string;
ok("teacher token is not an admin token", (await call("GET", "/admin/api/dashboard", undefined, CT)).status === 401);
ok("teacher token is not a parent token", (await call("GET", "/students", undefined, CT)).status === 401);
ok("parent token is not a teacher token", (await call("GET", `${TL}/classes`, undefined, T)).status === 401);
const roster = await call("GET", `${TL}/classes/${cls}/students`, undefined, CT);
ok("class teacher sees roster with parent phone", roster.status === 200 && roster.json.length > 0 && roster.json.some((x: { parent: { phone: string } | null }) => x.parent?.phone === phone));
ok("teacher can't open a class they don't teach", (await call("GET", `${TL}/classes/${cls}/students`, undefined, OT)).status === 403);

const today = todayIST();
const att = await call("GET", `${TL}/attendance?class=${cls}&date=${today}`, undefined, CT);
ok("attendance sheet loads, not marked yet", att.status === 200 && att.json.marked === false && att.json.rows.length === roster.json.length);
ok("other teacher can't take attendance", (await call("GET", `${TL}/attendance?class=${cls}&date=${today}`, undefined, OT)).status === 403);
const recs = (st: string) => att.json.rows.map((x: { id: string }) => ({ studentId: x.id, status: x.id === april ? st : "present" }));
ok("future date rejected", (await call("POST", `${TL}/attendance`, { class: cls, date: todayIST(1), records: recs("absent") }, CT)).status === 400);
ok("other teacher can't save attendance", (await call("POST", `${TL}/attendance`, { class: cls, date: today, records: recs("absent") }, OT)).status === 403);
ok("bad status rejected", (await call("POST", `${TL}/attendance`, { class: cls, date: today, records: [{ studentId: april, status: "late" }] }, CT)).status === 400);
ok("save attendance", (await call("POST", `${TL}/attendance`, { class: cls, date: today, records: recs("absent") }, CT)).status === 200);
ok("attendance now marked", (await call("GET", `${TL}/attendance?class=${cls}&date=${today}`, undefined, CT)).json.rows.find((x: { id: string }) => x.id === april).status === "absent");
ok("class teacher can change within 48 hours", (await call("POST", `${TL}/attendance`, { class: cls, date: today, records: recs("half_day") }, CT)).status === 200);
const perf = await call("GET", `/students/${april}/performance`, undefined, T);
ok("parent app attendance comes from real records", perf.status === 200 && perf.json.daysTotal === 1 && perf.json.daysPresent === 0.5);
await Attendance.updateOne({ studentId: april, date: today }, { createdAt: new Date(Date.now() - 49 * 3600_000) });
const locked = await call("GET", `${TL}/attendance?class=${cls}&date=${today}`, undefined, CT);
ok("row locks after 48 hours", locked.json.rows.find((x: { id: string }) => x.id === april).locked === true);
ok("teacher can't change a locked row", (await call("POST", `${TL}/attendance`, { class: cls, date: today, records: recs("present") }, CT)).status === 403);
ok("old date outside window rejected", (await call("POST", `${TL}/attendance`, { class: cls, date: todayIST(-5), records: recs("present") }, CT)).status === 403);
ok("admin override needs a reason", (await call("PATCH", "/admin/api/attendance", { studentId: april, date: today, status: "present", reason: "" }, A)).status === 400);
ok("admin can override", (await call("PATCH", "/admin/api/attendance", { studentId: april, date: today, status: "present", reason: "Parent showed a medical slip" }, A)).status === 200);
ok("override is saved and audited", ((await Attendance.findOne({ studentId: april, date: today }).lean()) as { status: string }).status === "present" && (await call("GET", "/admin/api/audit", undefined, A)).json.some((x: { action: string }) => x.action === "attendance.override"));

await Leave.create({ id: "lv-test-1", studentId: april, from: today, to: today, reason: "Family function", note: "", status: "pending", createdAt: today });
const tlv = await call("GET", `${TL}/leaves`, undefined, CT);
ok("class teacher sees pending leave", tlv.status === 200 && tlv.json.some((x: { id: string }) => x.id === "lv-test-1"));
ok("other teacher sees no leave requests", (await call("GET", `${TL}/leaves`, undefined, OT)).json.length === 0);
ok("other teacher can't decide", (await call("PATCH", `${TL}/leaves/lv-test-1`, { status: "approved" }, OT)).status === 403);
ok("bad decision rejected", (await call("PATCH", `${TL}/leaves/lv-test-1`, { status: "maybe" }, CT)).status === 400);
ok("class teacher approves", (await call("PATCH", `${TL}/leaves/lv-test-1`, { status: "approved" }, CT)).status === 200);
ok("parent sees the decision", (await call("GET", `/students/${april}/leaves`, undefined, T)).json.some((x: { id: string; status: string; reviewedBy: string }) => x.id === "lv-test-1" && x.status === "approved" && x.reviewedBy.includes("class teacher")));
ok("can't decide twice", (await call("PATCH", `${TL}/leaves/lv-test-1`, { status: "declined" }, CT)).status === 409);

const due = todayIST(3);
ok("homework needs a class the teacher teaches", (await call("POST", `${TL}/homework`, { class: cls, title: "Chapter 4 questions", due }, OT)).status === 403);
ok("past due date rejected", (await call("POST", `${TL}/homework`, { class: cls, title: "Chapter 4 questions", due: todayIST(-1) }, CT)).status === 400);
const hw = await call("POST", `${TL}/homework`, { class: cls, title: "Chapter 4 questions", details: "Exercise 4.2", due }, CT);
ok("teacher posts homework", hw.status === 201 && hw.json.subject === ct!.subject);
ok("parent sees the homework", (await call("GET", `/students/${april}/homework`, undefined, T)).json.some((x: { id: string }) => x.id === hw.json.id));
ok("other teacher can't delete it", (await call("DELETE", `${TL}/homework/${hw.json.id}`, undefined, OT)).status === 404);
ok("teacher deletes homework", (await call("DELETE", `${TL}/homework/${hw.json.id}`, undefined, CT)).status === 204);

// uploads, library, school profile
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
const up = (path: string, tok: string, type: string, name: string, body: Buffer) => fetch(base + path, { method: "POST", headers: { "Content-Type": type, "x-file-name": encodeURIComponent(name), Authorization: "Bearer " + tok }, body: new Uint8Array(body) });
const f1 = await up("/admin/api/files", A, "application/pdf", "Timetable PA1", PDF);
const f1j = (await f1.json()) as { id: string; name: string; url: string; size: string };
ok("admin uploads a PDF", f1.status === 201 && f1j.name === "Timetable PA1.pdf" && /^\/files\/[a-f0-9]{32}\//.test(f1j.url) && /KB|MB/.test(f1j.size));
ok("upload needs a sign-in", (await up("/admin/api/files", "bad", "application/pdf", "x.pdf", PDF)).status === 401);
ok("wrong file type refused", (await up("/admin/api/files", A, "text/html", "x.html", Buffer.from("<html>"))).status === 400);
ok("fake PDF refused", (await up("/admin/api/files", A, "application/pdf", "x.pdf", Buffer.from("<html><script>alert(1)</script>"))).status === 400);
ok("file over 8 MB refused", (await up("/admin/api/files", A, "application/pdf", "big.pdf", Buffer.concat([PDF, Buffer.alloc(9 * 1024 * 1024)]))).status === 413);
const dl = await fetch(base + f1j.url);
ok("file opens with the right headers", dl.status === 200 && dl.headers.get("content-type") === "application/pdf" && dl.headers.get("x-content-type-options") === "nosniff" && String(dl.headers.get("content-disposition")).startsWith("inline") && Buffer.from(await dl.arrayBuffer()).equals(PDF));
ok("unknown file is 404", (await fetch(base + "/files/" + "0".repeat(32) + "/x.pdf")).status === 404);

const attFile = { name: f1j.name, url: f1j.url, size: f1j.size };
const circ = await call("POST", "/admin/api/circulars", { title: "PA-1 timetable", summary: "Dates for the first unit test", body: "See the attached timetable.", category: "Academics", important: false, pinned: false, grades: [], attachment: attFile }, A);
ok("circular with an attachment", circ.status === 201 && circ.json.attachment.url === f1j.url);
const seen = await call("GET", `/circulars/${circ.json.id}`, undefined, T);
ok("parent gets a full link to the PDF", seen.json.attachment.url === base + f1j.url || /^https?:\/\/[^/]+\/files\//.test(seen.json.attachment.url));
ok("link also in the list", (await call("GET", "/circulars", undefined, T)).json.find((x: { id: string }) => x.id === circ.json.id)?.attachment?.url?.startsWith("http"));
ok("bad attachment link refused", (await call("POST", "/admin/api/circulars", { title: "Bad one", summary: "Bad one here", body: "text here", category: "General", attachment: { name: "x", url: "javascript:alert(1)", size: "1 KB" } }, A)).status === 400);
ok("editing without a file removes it", (await call("PUT", `/admin/api/circulars/${circ.json.id}`, { title: "PA-1 timetable", summary: "Dates for the first unit test", body: "No attachment now.", category: "Academics", important: false, pinned: false, grades: [] }, A)).status === 200 && !(await call("GET", `/circulars/${circ.json.id}`, undefined, T)).json.attachment);
await call("DELETE", `/admin/api/circulars/${circ.json.id}`, undefined, A);

const rs = await call("POST", "/admin/api/resources", { title: "Class 9 Science worksheet", subject: "Science", kind: "pdf", url: f1j.url, size: f1j.size }, A);
ok("add a library resource", rs.status === 201);
ok("link resource needs https", (await call("POST", "/admin/api/resources", { title: "Bad link", subject: "Science", kind: "link", url: "ftp://x" }, A)).status === 400);
ok("parent sees the resource with a full link", (await call("GET", "/resources", undefined, T)).json.some((x: { id: string; url: string }) => x.id === rs.json.id && x.url.startsWith("http")));
ok("remove a resource", (await call("DELETE", `/admin/api/resources/${rs.json.id}`, undefined, A)).status === 204 && !(await call("GET", "/resources", undefined, T)).json.some((x: { id: string }) => x.id === rs.json.id));
const sch = (await call("GET", "/admin/api/school", undefined, A)).json;
ok("school profile loads", sch.name && Array.isArray(sch.leaders));
ok("school profile rejects a bad email", (await call("PUT", "/admin/api/school", { ...sch, email: "nope" }, A)).status === 400);
ok("school profile saves", (await call("PUT", "/admin/api/school", { ...sch, tagline: "Test tagline", leaders: [{ name: "Suma Paul", role: "Principal" }] }, A)).status === 200 && (await call("GET", "/school", undefined, T)).json.tagline === "Test tagline");
await call("PUT", "/admin/api/school", sch, A);

// teacher uploads and marks
const tf = await up(`${TL}/files`, CT, "application/pdf", "Worksheet 4.pdf", PDF);
const tfj = (await tf.json()) as { name: string; url: string; size: string };
ok("teacher uploads a worksheet", tf.status === 201);
ok("parent token can't upload", (await up(`${TL}/files`, T, "application/pdf", "x.pdf", PDF)).status === 401);
const hwa = await call("POST", `${TL}/homework`, { class: cls, title: "Worksheet 4", due: todayIST(2), attachment: tfj }, CT);
ok("homework with a worksheet", hwa.status === 201 && (await call("GET", `/students/${april}/homework`, undefined, T)).json.find((x: { id: string }) => x.id === hwa.json.id)?.attachment?.url?.startsWith("http"));
await call("DELETE", `${TL}/homework/${hwa.json.id}`, undefined, CT);

const mk0 = await call("GET", `${TL}/marks?class=${cls}&term=PA-1`, undefined, CT);
ok("marks sheet loads empty", mk0.status === 200 && mk0.json.subject === ct!.subject && mk0.json.max === null && mk0.json.rows.length === roster.json.length);
ok("other teacher can't see marks sheet", (await call("GET", `${TL}/marks?class=${cls}&term=PA-1`, undefined, OT)).status === 403);
const mate = roster.json.find((x: { id: string }) => x.id !== april).id as string;
const mrec = (a: number | null, b: number | null) => [{ studentId: april, marks: a }, { studentId: mate, marks: b }];
ok("marks over the maximum refused", (await call("POST", `${TL}/marks`, { class: cls, term: "PA-1", max: 50, records: mrec(51, null) }, CT)).status === 400);
ok("marks for a stranger refused", (await call("POST", `${TL}/marks`, { class: cls, term: "PA-1", max: 50, records: [{ studentId: "st-nobody", marks: 5 }] }, CT)).status === 400);
ok("other teacher can't enter marks", (await call("POST", `${TL}/marks`, { class: cls, term: "PA-1", max: 50, records: mrec(40, 30) }, OT)).status === 403);
ok("teacher enters marks", (await call("POST", `${TL}/marks`, { class: cls, term: "PA-1", max: 50, records: mrec(42, 30) }, CT)).json.saved === 2);
const pf = (await call("GET", `/students/${april}/performance`, undefined, T)).json;
const pa1 = pf.terms.find((x: { term: string }) => x.term === "PA-1");
const sub = pa1?.subjects.find((x: { subject: string }) => x.subject === ct!.subject);
ok("parent sees the real marks with class average and rank", pf.terms.length === 1 && sub.marks === 42 && sub.max === 50 && sub.classAvg === 36 && pa1.rank === 1 && pa1.classSize === 2);
ok("marks sheet remembers the maximum", (await call("GET", `${TL}/marks?class=${cls}&term=PA-1`, undefined, CT)).json.max === 50);
ok("blank clears a mark", (await call("POST", `${TL}/marks`, { class: cls, term: "PA-1", max: 50, records: mrec(null, 30) }, CT)).json.blank === 1 && (await call("GET", `/students/${april}/performance`, undefined, T)).json.terms.length === 0);
const aud2 = (await call("GET", "/admin/api/audit", undefined, A)).json as { action: string }[];
ok("marks entry is in the activity log", aud2.some((x) => x.action === "marks.save") && aud2.some((x) => x.action === "file.upload"));
await Mark.deleteMany({}); await FileDoc.deleteMany({}); await Resource.deleteMany({ id: rs.json.id });
ok("teacher page served", (await fetch(base + "/teacher/")).status === 200);
ok("home page links to both portals", await (await fetch(base + "/")).text().then((t) => t.includes("/teacher/") && t.includes("/admin/")));
ok("portal files are always revalidated", (await fetch(base + "/admin/app.js")).headers.get("cache-control") === "no-cache");
const ov = await call("GET", `/admin/api/attendance?date=${today}`, undefined, A);
const ovRow = ov.json.find((x: { class: string }) => x.class === cls);
ok("admin sees attendance per class", ov.status === 200 && ov.json.length === 72 && ovRow.classTeacher === ct!.name && ovRow.marked === roster.json.length && ovRow.present + ovRow.absent + ovRow.halfDay === ovRow.marked);
ok("admin sees classes not yet marked", ov.json.filter((x: { marked: number }) => x.marked === 0).length === 71);
const aud = (await call("GET", "/admin/api/audit", undefined, A)).json as { action: string; admin: string }[];
ok("teacher actions are in the activity log", ["attendance.save", "leave.approved", "homework.post", "homework.delete"].every((a) => aud.some((x) => x.action === a && x.admin === "test-ct@example.com")));
const third = (await call("GET", "/admin/api/staff", undefined, A)).json.find((x: { account: unknown; leadership?: boolean; classes: string[] }) => !x.account && !x.leadership && x.classes.length) as { id: string; name: string };
const phrase = "correct horse battery staple 42";
ok("password under 10 characters rejected", (await call("POST", "/admin/api/accounts", { name: third.name, email: "test-phrase@example.com", role: "teacher", staffId: third.id, password: "short" }, A)).status === 400);
const ph = await call("POST", "/admin/api/accounts", { name: third.name, email: "test-phrase@example.com", role: "teacher", staffId: third.id, password: phrase }, A);
ok("office can set a passphrase for a new login", ph.status === 201 && ph.json.tempPassword === phrase);
ok("passphrase with spaces signs in", (await call("POST", `${TL}/login`, { email: "test-phrase@example.com", password: phrase })).status === 200);
await Homework.deleteMany({ id: hw.json.id }); await Leave.deleteMany({ id: "lv-test-1" }); await Attendance.deleteMany({});

ok("delete student", (await call("DELETE", "/admin/api/students/st-9001x", undefined, A)).status === 204);
await call("DELETE", "/admin/api/students/st-9003", undefined, A);

/* ---- fees, bus routes, albums, class-targeted library ---- */
const fDue = new Date(); fDue.setDate(fDue.getDate() - 10); const later = new Date(); later.setDate(later.getDate() + 90);
const dstr = (d: Date) => d.toISOString().slice(0, 10);
const plan = [{ title: "Term 1", amount: 10000, dueDate: dstr(fDue) }, { title: "Term 2", amount: 10000, dueDate: dstr(later) }];
ok("fee plan needs an instalment", (await call("PUT", "/admin/api/fees/structure", { grades: ["9"], plan: [] }, A)).status === 400);
const fs = await call("PUT", "/admin/api/fees/structure", { grades: ["9"], plan }, A);
ok("class fee structure applies to its students", fs.status === 200 && fs.json.students >= 1);
// The starter data already has receipts for April, so clear them to test payments from zero.
for (const rc of (await call("GET", `/admin/api/fees/${april}`, undefined, A)).json.receipts) await call("DELETE", `/admin/api/fees/${april}/payments/${rc.id}`, undefined, A);
const fp = (await call("GET", `/students/${april}/fees`, undefined, T)).json;
ok("parent sees the new fees", fp.totalAnnual === 20000 && fp.installments[0].status === "overdue" && fp.installments[1].status === "upcoming");
ok("payment above the balance is refused", (await call("POST", `/admin/api/fees/${april}/payments`, { amount: 25000, mode: "Cash" }, A)).status === 400);
ok("unknown payment mode is refused", (await call("POST", `/admin/api/fees/${april}/payments`, { amount: 100, mode: "Gold" }, A)).status === 400);
const pay = await call("POST", `/admin/api/fees/${april}/payments`, { amount: 10000, mode: "UPI", ref: "TEST-REF-1" }, A);
ok("office records a payment", pay.status === 201 && pay.json.summary.paid === 10000 && pay.json.receipt.ref === "TEST-REF-1");
const fp2 = (await call("GET", `/students/${april}/fees`, undefined, T)).json;
ok("parent sees it as paid with a receipt", fp2.installments[0].status === "paid" && fp2.receipts.length === 1 && fp2.paid === 10000);
const fl = await call("GET", "/admin/api/fees?grade=9", undefined, A);
ok("admin fee list shows balance", fl.status === 200 && fl.json.rows.some((x: { id: string; balance: number; state: string }) => x.id === april && x.balance === 10000 && x.state === "pending"));
ok("remove a mistaken payment", (await call("DELETE", `/admin/api/fees/${april}/payments/${pay.json.receipt.id}`, undefined, A)).status === 200 && (await call("GET", `/students/${april}/fees`, undefined, T)).json.paid === 0);
const nofee = await call("GET", "/students/st-9002/fees", undefined, T);
ok("someone else's fees stay hidden", nofee.status === 404);

const rt = await call("POST", "/admin/api/routes", { name: "Route 99 Test", busNo: "KL-01 TEST 1", attendant: { name: "Test Attendant", phone: "9999999999" }, stops: [{ name: "Stop A", time: "06:30" }, { name: "Stop B", time: "07:00" }] }, A);
ok("create a bus route", rt.status === 201);
ok("route needs two stops", (await call("POST", "/admin/api/routes", { name: "Route 98", busNo: "KL-01 X", attendant: { name: "", phone: "" }, stops: [{ name: "Only", time: "06:30" }] }, A)).status === 400);
ok("cannot board at a stop that is not on the route", (await call("PUT", `/admin/api/students/${april}/transport`, { routeId: rt.json.id, stop: "Nowhere" }, A)).status === 400);
ok("assign a student to a stop", (await call("PUT", `/admin/api/students/${april}/transport`, { routeId: rt.json.id, stop: "Stop B" }, A)).status === 200);
const tp = (await call("GET", `/students/${april}/transport`, undefined, T)).json;
ok("parent sees their route with their stop marked", tp.busNo === "KL-01 TEST 1" && tp.stops.find((x: { name: string; mine?: boolean }) => x.name === "Stop B").mine === true);
ok("delay notice reaches the parent", (await call("PATCH", `/admin/api/routes/${rt.json.id}/status`, { status: "Delayed", notice: "Running 15 minutes late" }, A)).status === 200 && (await call("GET", `/students/${april}/transport`, undefined, T)).json.status === "Delayed" && (await call("GET", "/notifications", undefined, T)).json.some((n: { body: string }) => n.body === "Running 15 minutes late"));
ok("route list counts riders", (await call("GET", "/admin/api/routes", undefined, A)).json.find((x: { id: string; riders: number }) => x.id === rt.json.id).riders === 1);
ok("deleting a route frees its students", (await call("DELETE", `/admin/api/routes/${rt.json.id}`, undefined, A)).status === 204 && (await call("GET", `/students/${april}/transport`, undefined, T)).json === null);
await Notification.deleteMany({ routeId: rt.json.id });

const alb = await call("POST", "/admin/api/albums", { title: "Test album", date: dstr(new Date()) }, A);
ok("create an album", alb.status === 201);
ok("album photo link is checked", (await call("POST", `/admin/api/albums/${alb.json.id}/photos`, { photos: [{ url: "https://evil.example/x.jpg" }] }, A)).status === 400);
ok("add a photo", (await call("POST", `/admin/api/albums/${alb.json.id}/photos`, { photos: [{ url: f1j.url.replace(/^https?:\/\/[^/]+/, "") }] }, A)).status === 201);
const ga = (await call("GET", "/gallery/albums", undefined, T)).json.find((x: { id: string }) => x.id === alb.json.id);
ok("parent sees the album with a full photo link", ga.count === 1 && ga.photos[0].url.startsWith("http"));
ok("remove a photo", (await call("POST", `/admin/api/albums/${alb.json.id}/photos/remove`, { url: f1j.url.replace(/^https?:\/\/[^/]+/, "") }, A)).json.count === 0);
ok("delete an album", (await call("DELETE", `/admin/api/albums/${alb.json.id}`, undefined, A)).status === 204);

const rc8 = await call("POST", "/admin/api/resources", { title: "Class 8 only sheet", subject: "Hindi", kind: "link", url: "https://example.com/8", grades: ["8"] }, A);
const rc9 = await call("POST", "/admin/api/resources", { title: "Class 9 only sheet", subject: "Hindi", kind: "link", url: "https://example.com/9", grades: ["9"] }, A);
const seenRes = (await call("GET", "/resources", undefined, T)).json as { id: string }[];
ok("a class 9 parent does not see class 8 material", !seenRes.some((x) => x.id === rc8.json.id) && seenRes.some((x) => x.id === rc9.json.id));
await call("DELETE", `/admin/api/resources/${rc8.json.id}`, undefined, A); await call("DELETE", `/admin/api/resources/${rc9.json.id}`, undefined, A);

/* ---- timetable, teacher leave, substitute cover ---- */
const otStaff = (await Admin.findOne({ email: "test-other@example.com" }).lean() as { staffId: string }).staffId;
const nd = new Date(); do { nd.setDate(nd.getDate() + 1); } while (nd.getDay() !== 1); // next Monday
const monday = nd.toISOString().slice(0, 10);
const cfgT = await call("GET", "/admin/api/timetable/config", undefined, A);
ok("timetable is five days, nine periods and a special class", cfgT.json.days === 5 && cfgT.json.periods === 9 && cfgT.json.special === 10 && cfgT.json.times.length === 10);
ok("special class period is only for classes 9 and above", (await call("PUT", `/admin/api/timetable/class/5-A/1/10`, { subject: "Maths", staffId: otStaff }, A)).status === 400);
ok("Saturday is not a school day", (await call("PUT", `/admin/api/timetable/class/${cls}/6/2`, { subject: "Maths", staffId: otStaff }, A)).status === 400);
ok("period outside the timetable is refused", (await call("PUT", `/admin/api/timetable/class/${cls}/1/99`, { subject: "Maths", staffId: otStaff }, A)).status === 400);
ok("set a timetable cell", (await call("PUT", `/admin/api/timetable/class/${cls}/1/2`, { subject: "Test Subject", staffId: otStaff }, A)).status === 200);
const otherCls = cls === "5-A" ? "5-B" : "5-A";
ok("a teacher cannot be in two classes at once", (await call("PUT", `/admin/api/timetable/class/${otherCls}/1/2`, { subject: "Test Subject", staffId: otStaff }, A)).status === 409);
ok("bad class is refused", (await call("PUT", "/admin/api/timetable/class/13-Z/1/2", { subject: "Maths", staffId: otStaff }, A)).status === 400);
ok("teacher sees their own timetable", (await call("GET", `${TL}/timetable`, undefined, OT)).json.cells.some((c: { classKey: string; day: number; period: number }) => c.classKey === cls && c.day === 1 && c.period === 2));
const ttImport = await call("POST", "/admin/api/timetable/import", { rows: [{ class: otherCls, day: "Mon", period: "3", subject: "Test Subject", teacher: otStaff }, { class: "nope", day: "Mon", period: "1", subject: "X", teacher: "nobody" }] }, A);
ok("csv import saves good rows and reports bad ones", ttImport.json.done === 1 && ttImport.json.errors.length === 1);
ok("past leave is refused", (await call("POST", `${TL}/my-leaves`, { from: "2020-01-01", to: "2020-01-02", reason: "Test" }, OT)).status === 400);
const sLeave = await call("POST", `${TL}/my-leaves`, { from: monday, to: monday, reason: "Family function" }, OT);
ok("teacher applies for leave", sLeave.status === 201 && typeof sLeave.json.approver === "string");
ok("overlapping leave is refused", (await call("POST", `${TL}/my-leaves`, { from: monday, to: monday, reason: "Again" }, OT)).status === 409);
const dec = await call("PATCH", `/admin/api/staff-leaves/${sLeave.json.id}`, { status: "approved" }, A);
ok("office can decide a leave", dec.status === 200 && (await call("PATCH", `/admin/api/staff-leaves/${sLeave.json.id}`, { status: "declined" }, A)).status === 409);
ok("teacher is told the decision", (await call("GET", `${TL}/notices`, undefined, OT)).json.some((n: { title: string }) => n.title === "Leave approved"));
const board = (await call("GET", `/admin/api/cover?date=${monday}`, undefined, A)).json;
const slot = board.slots.find((x: { classKey: string; period: number }) => x.classKey === cls && x.period === 2);
ok("cover board lists the absent teacher's period with free teachers", !!slot && slot.cover === null && board.free[2].length > 10 && !board.free[2].some((f: { id: string }) => f.id === otStaff));
const sub1 = board.free[2][0].id as string;
const cv1 = await call("POST", "/admin/api/cover", { date: monday, period: 2, classKey: cls, absentStaffId: otStaff, staffId: sub1 }, A);
ok("assign a substitute", cv1.status === 201);
ok("period cannot be covered twice", (await call("POST", "/admin/api/cover", { date: monday, period: 2, classKey: cls, absentStaffId: otStaff, staffId: board.free[2][1].id }, A)).status === 409);
ok("a teacher on leave cannot be the substitute", (await call("POST", "/admin/api/cover", { date: monday, period: 3, classKey: otherCls, absentStaffId: otStaff, staffId: otStaff }, A)).status === 409);
const board2 = (await call("GET", `/admin/api/cover?date=${monday}`, undefined, A)).json;
ok("board shows the substitute and no longer offers them", board2.slots.find((x: { classKey: string; period: number }) => x.classKey === cls && x.period === 2).cover?.staffId === sub1);
const meOT = (await call("GET", `${TL}/me`, undefined, OT)).json;
if (!meOT.sectionHead) ok("only section heads can open cover", (await call("GET", `${TL}/cover?date=${monday}`, undefined, OT)).status === 403);
ok("remove a substitute", (await call("DELETE", `/admin/api/cover/${cv1.json.id}`, undefined, A)).status === 204);
const grp = board.free[2][2].id as string;
const cell = async () => (await call("GET", `/admin/api/timetable/class/${cls}`, undefined, A)).json.filter((c: { day: number; period: number }) => c.day === 1 && c.period === 2).length as number;
const before = await cell();
ok("a class can have two subjects in one period", (await call("PUT", `/admin/api/timetable/class/${cls}/1/2`, { subject: "Group Subject", staffId: grp }, A)).status === 200 && (await cell()) === before + 1);
ok("remove one subject from a period", (await call("DELETE", `/admin/api/timetable/class/${cls}/1/2?subject=Group%20Subject`, undefined, A)).status === 204 && (await cell()) === before);
const lv2 = await call("POST", `${TL}/my-leaves`, { from: dstr(new Date(Date.now() + 40 * 86400000)), to: dstr(new Date(Date.now() + 41 * 86400000)), reason: "Withdraw me" }, OT);
ok("withdraw a waiting request", lv2.status === 201 && (await call("DELETE", `${TL}/my-leaves/${lv2.json.id}`, undefined, OT)).status === 204);
await Period.deleteMany({ staffId: otStaff }); await StaffLeave.deleteMany({ staffId: otStaff }); await Cover.deleteMany({ date: monday }); await StaffNotice.deleteMany({});
ok("audit log has entries", (await call("GET", "/admin/api/audit", undefined, A)).json.length >= 8);
ok("admin page served", (await fetch(base + "/admin/")).status === 200);
// meetings, gate passes and consent slips
const P = `/students/${april}`;
const made = await call("POST", `${TL}/meetings`, { date: "2030-06-03", from: "14:00", to: "15:00", minutes: 20 }, CT);
ok("class teacher adds three meeting slots", made.status === 201 && made.json.added === 3);
ok("overlapping slots are not added twice", (await call("POST", `${TL}/meetings`, { date: "2030-06-03", from: "14:00", to: "15:00", minutes: 20 }, CT)).status === 400);
ok("a teacher without a class cannot add slots", (await call("POST", `${TL}/meetings`, { date: "2030-06-03", from: "10:00", to: "11:00", minutes: 20 }, OT)).status === 403);
let mt = (await call("GET", `${P}/meetings`, undefined, T)).json;
ok("parent sees open slots", mt.open.length === 3 && mt.booked === null);
const mslot = mt.open[0].id as string;
ok("parent books a slot", (await call("POST", `${P}/meetings/${mslot}`, { note: "Maths progress" }, T)).json.booked.id === mslot);
ok("only one upcoming meeting per child", (await call("POST", `${P}/meetings/${mt.open[1].id}`, {}, T)).status === 400);
ok("teacher sees who booked", (await call("GET", `${TL}/meetings`, undefined, CT)).json.some((m: { student: { id: string } | null }) => m.student?.id === april));
mt = (await call("DELETE", `${P}/meetings/${mslot}`, undefined, T)).json;
ok("parent cancels and the slot reopens", mt.booked === null && mt.open.length === 3);
for (const m of (await call("GET", `${TL}/meetings`, undefined, CT)).json) await call("DELETE", `${TL}/meetings/${m.id}`, undefined, CT);

const istNowDay = new Date(Date.now() + 5.5 * 3600e3), weekend = [0, 6].includes(istNowDay.getUTCDay());
const istDay = new Date(istNowDay.getTime() + (istNowDay.getUTCDay() === 6 ? 2 : istNowDay.getUTCDay() === 0 ? 1 : 0) * 86400e3).toISOString().slice(0, 10);
const gp = await call("POST", `${P}/gatepasses`, { date: istDay, time: "12:00", pickupBy: "Grandmother Mary", relation: "Grandmother", reason: "Doctor visit" }, T);
ok("parent requests a gate pass", gp.status === 201 && gp.json.status === "pending");
ok("one gate pass a day", (await call("POST", `${P}/gatepasses`, { date: istDay, time: "13:00", pickupBy: "Someone Else", relation: "Uncle", reason: "Again" }, T)).status === 400);
ok("another teacher cannot approve", (await call("PATCH", `${TL}/gatepasses/${gp.json.id}`, { status: "approved" }, OT)).status === 403);
ok("class teacher approves", (await call("PATCH", `${TL}/gatepasses/${gp.json.id}`, { status: "approved" }, CT)).status === 200);
const code = (await call("GET", `${P}/gatepasses`, undefined, T)).json[0].code as string;
ok("parent gets a code, the office list does not", /^\d{6}$/.test(code) && (await call("GET", `/admin/api/gatepasses?date=${istDay}`, undefined, A)).json.every((x: { code?: string }) => !x.code));
ok("wrong code is refused", (await call("POST", `/admin/api/gatepasses/${gp.json.id}/collect`, { code: code === "000000" ? "111111" : "000000" }, A)).status === 400);
// On a weekend the pass is for Monday, so it cannot be collected today.
ok("right code marks collected", (await call("POST", `/admin/api/gatepasses/${gp.json.id}/collect`, { code }, A)).status === (weekend ? 400 : 200));
ok("a pass cannot be used twice", (await call("POST", `/admin/api/gatepasses/${gp.json.id}/collect`, { code }, A)).status === (weekend ? 400 : 404));
ok("no gate pass on a Sunday", (await call("POST", `${P}/gatepasses`, { date: "2030-06-02", time: "12:00", pickupBy: "Someone", relation: "Uncle", reason: "Visit" }, T)).status === 400);

const cs = await call("POST", "/admin/api/consents", { title: "Field trip", body: "Trip to the science centre on a school bus.", deadline: "2030-01-01", grades: [String(kid.grade)] }, A);
ok("office sends a consent slip", cs.status === 201);
ok("parent sees and signs it", (await call("GET", `${P}/consents`, undefined, T)).json.some((c: { id: string; open: boolean }) => c.id === cs.json.id && c.open) && (await call("POST", `${P}/consents/${cs.json.id}`, { answer: "yes" }, T)).status === 200);
ok("office sees the reply count", (await call("GET", "/admin/api/consents", undefined, A)).json.find((c: { id: string }) => c.id === cs.json.id).yes === 1);
ok("delete consent slip", (await call("DELETE", `/admin/api/consents/${cs.json.id}`, undefined, A)).status === 204);

await Admin.deleteMany({ email: { $in: ["test-admin@example.com", "test-teacher@example.com", "test-ct@example.com", "test-other@example.com", "test-phrase@example.com"] } });

console.log = log;
{
  // ended sessions: the office can sign phones out, and a password change closes other sessions
  const app2 = createApp({ requestsPerMinute: 500 }).listen(0); // its own code limit counter
  const c = async (method: string, path: string, body?: unknown, token?: string) => {
    const r = await fetch(`http://127.0.0.1:${(app2.address() as { port: number }).port}${path}`, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await r.text();
    return { status: r.status, json: text ? JSON.parse(text) : null };
  };
  const adminPass = "correct horse battery";
  console.log = (...a: unknown[]) => { const m = /\[OTP\] \d+: (\d{6})/.exec(String(a[0])); if (m) lastOtp = m[1]; else log(...a); };
  await Admin.updateOne({ email: "test-admin@example.com" }, { ...hashPassword(adminPass), disabled: false, role: "admin", mustChange: false }, { upsert: true });
  const fresh = async () => { await c("POST", "/auth/otp", { admissionNo: "7089", phone }); return (await c("POST", "/auth/verify", { admissionNo: "7089", phone, code: lastOtp })).json.token as string; };
  const login = async () => (await c("POST", "/admin/api/login", { email: "test-admin@example.com", password: adminPass })).json.token as string;
  const AA = await login(), PT = await fresh();
  const pid = (await c("GET", "/admin/api/parents?q=" + phone, undefined, AA)).json[0].id;
  ok("office can sign a parent's phones out", (await c("POST", `/admin/api/parents/${pid}/signout`, {}, AA)).status === 200 && (await c("GET", "/students", undefined, PT)).status === 401);
  ok("that parent can sign in again", (await c("GET", "/students", undefined, await fresh())).status === 200);
  const other = await login(), next = adminPass + "-next";
  const changed = await c("POST", "/admin/api/password", { current: adminPass, next }, AA);
  ok("password change ends other sessions", (await c("GET", "/admin/api/me", undefined, other)).status === 401 && (await c("GET", "/admin/api/me", undefined, AA)).status === 401);
  ok("and keeps the person who changed it signed in", (await c("GET", "/admin/api/me", undefined, changed.json.token)).status === 200);
  await c("POST", "/admin/api/password", { current: next, next: adminPass }, changed.json.token);
  await c("POST", "/auth/otp", { admissionNo: "7089", phone });
  const wrong = lastOtp === "000000" ? "111111" : "000000";
  const burst = await Promise.all(Array.from({ length: 12 }, () => c("POST", "/auth/verify", { admissionNo: "7089", phone, code: wrong })));
  ok("guesses sent all at once are still capped at five", burst.filter((r) => r.json.message === "That code is not right. Check and try again.").length === 5);
  console.log = log;
  app2.close();
}
{
  const lim = createApp({ requestsPerMinute: 3 }).listen(0);
  const L = `http://127.0.0.1:${(lim.address() as { port: number }).port}`;
  const hit = async (path: string, token: string) => (await fetch(L + path, { headers: { Authorization: "Bearer " + token } })).status;
  const one = [await hit("/health", "a"), await hit("/health", "a"), await hit("/health", "a"), await hit("/health", "a")];
  ok("a busy session is slowed down", one.join() === "200,200,200,429");
  ok("another session on the same address is not affected", (await hit("/health", "b")) === 200);
  const login = async (email: string) => (await fetch(L + "/admin/api/login", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + crypto.randomUUID() }, body: JSON.stringify({ email, password: "wrong-password" }) })).status;
  let last = 0;
  for (let i = 0; i < 11; i++) last = await login("guess@example.com");
  ok("repeated wrong passwords are blocked", last === 429);
  ok("other accounts can still sign in from that address", (await login("someone@example.com")) === 401);
  lim.close();
}
server.close(); await mongoose.disconnect();
console.log(fails ? `${fails} FAILED` : "All passed");
process.exit(fails ? 1 : 0);
