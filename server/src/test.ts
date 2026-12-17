/**
 * End-to-end API test. It EMPTIES the Assisi collections, so it only runs against a database whose name contains "test".
 * Use a separate .env value, e.g. MONGODB_URI=...mongodb.net/assisi_test?...   Run: npm test
 */
import mongoose from "mongoose";
import { createApp } from "./app";
import { config } from "./config";
import { Admin } from "./models";
import { hashPassword } from "./admin";
import { seed } from "./seed";

await mongoose.connect(config.mongoUri);
if (!mongoose.connection.name.includes("test")) {
  console.error(`Refusing to run: database "${mongoose.connection.name}" is not a test database. Use a database name containing "test" (for example assisi_test).`);
  process.exit(1);
}
process.argv.push("--reset");
await seed();
const server = createApp().listen(0);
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
for (const p of ["performance", "exams", "fees", "transport", "homework", "leaves", "birthdays"]) {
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
await Admin.deleteMany({ email: { $in: ["test-admin@example.com", "test-teacher@example.com"] } });
await Admin.create({ email: "test-admin@example.com", name: "Test Admin", role: "admin", ...hashPassword("correct horse battery") });
ok("admin api needs a token", (await call("GET", "/admin/api/dashboard")).status === 401);
ok("parent token is not an admin token", (await call("GET", "/admin/api/dashboard", undefined, T)).status === 401);
ok("admin wrong password", (await call("POST", "/admin/api/login", { email: "test-admin@example.com", password: "nope" })).status === 401);
const al = await call("POST", "/admin/api/login", { email: "test-admin@example.com", password: "correct horse battery" });
ok("admin login", al.status === 200 && !!al.json.token);
const A = al.json.token as string;
ok("admin token is not a parent token", (await call("GET", "/students", undefined, A)).status === 401);
const dash = (await call("GET", "/admin/api/dashboard", undefined, A)).json;
ok("dashboard", dash.students === 170 && dash.perClass.length > 0);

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
ok("password changed", (await call("POST", "/admin/api/password", { current: tmp, next: "a-new-long-password" }, TT)).status === 200);
ok("works after change", (await call("GET", "/admin/api/dashboard", undefined, TT)).status === 200);
ok("old temp password no longer works", (await call("POST", "/admin/api/login", { email: "test-teacher@example.com", password: tmp })).status === 401);
ok("admin can reset a password", (await call("POST", "/admin/api/accounts/test-teacher%40example.com/reset", undefined, A)).json.tempPassword?.length === 12);
ok("admin can turn an account off", (await call("PATCH", "/admin/api/accounts/test-teacher%40example.com", { disabled: true }, A)).status === 200);
ok("turned-off account is locked out at once", (await call("GET", "/admin/api/dashboard", undefined, TT)).status === 401);
ok("can't turn off your own account", (await call("PATCH", "/admin/api/accounts/test-admin%40example.com", { disabled: true }, A)).status === 400);

ok("delete student", (await call("DELETE", "/admin/api/students/st-9001x", undefined, A)).status === 204);
await call("DELETE", "/admin/api/students/st-9003", undefined, A);
ok("audit log has entries", (await call("GET", "/admin/api/audit", undefined, A)).json.length >= 8);
ok("admin page served", (await fetch(base + "/admin/")).status === 200);
await Admin.deleteMany({ email: { $in: ["test-admin@example.com", "test-teacher@example.com"] } });

console.log = log;
server.close(); await mongoose.disconnect();
console.log(fails ? `${fails} FAILED` : "All passed");
process.exit(fails ? 1 : 0);
