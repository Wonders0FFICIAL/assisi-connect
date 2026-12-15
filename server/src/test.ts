/**
 * End-to-end API test. It EMPTIES the Assisi collections, so it only runs against a database whose name contains "test".
 * Use a separate .env value, e.g. MONGODB_URI=...mongodb.net/assisi_test?...   Run: npm test
 */
import mongoose from "mongoose";
import { createApp } from "./app";
import { config } from "./config";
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

console.log = log;
server.close(); await mongoose.disconnect();
console.log(fails ? `${fails} FAILED` : "All passed");
process.exit(fails ? 1 : 0);
