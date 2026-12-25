/** Admin portal API, mounted at /admin/api. Staff sign in with email + password (not OTP). */
import crypto from "node:crypto";
import { Router, type NextFunction, type Request, type Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { addDays } from "../../src/lib/dates";
import { config } from "./config";
import { HttpError } from "./errors";
import { loginLimits } from "./limits";
import { rawBody, saveUpload } from "./files";
import { Admin, Alert, Attendance, AuditLog, Circular, Doc, Event, Notification, Resource, Otp, Parent, Staff, Student, StudentData } from "./models";
import { sortFaculty } from "../../src/lib/faculty";
import { applyStructureTo, mountOffice } from "./office";
import { mountAdminPlan } from "./plan";
import { mountAdminRequests } from "./requests";

const NO_ID = { _id: 0 } as const;
const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);
const parse = <T extends z.ZodTypeAny>(schema: T, body: unknown): z.infer<T> => {
  const r = schema.safeParse(body);
  if (!r.success) throw new HttpError(400, r.error.issues[0]?.message ?? "Invalid request.");
  return r.data;
};
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
type Row = Record<string, unknown>;
const rows = <T = Row>(x: unknown) => x as T[];

export const hashPassword = (password: string, salt = crypto.randomBytes(16).toString("hex")) => ({ salt, hash: crypto.scryptSync(password, salt, 64).toString("hex") });
const sameHash = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const tempPassword = () => Array.from({ length: 12 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join("");

const Name = z.string().trim().min(2, "Enter the full name").max(60).regex(/^[\p{L}][\p{L} .'-]*$/u, "Names can only contain letters");
const Phone = z.string().transform((s) => s.replace(/\D/g, "").slice(-10)).refine((s) => s.length === 10, "Enter the 10-digit mobile number");
const Adm = z.string().trim().toUpperCase().regex(/^\d{4}[A-Z]?$/, "Admission number: 4 digits, optionally one letter (7089 or 7089P)");
const FileUrl = z.string().regex(/^(\/files\/[a-f0-9]{32}\/[^/]+|https?:\/\/\S+)$/, "That attachment link is not valid");
const Date_ = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date");
const GRADES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] as const;
const StudentBody = z.object({
  admissionNo: Adm, name: Name, grade: z.enum(GRADES), section: z.enum(["A", "B", "C", "D", "E", "F"]), rollNo: z.coerce.number().int().min(1).max(100),
  house: z.enum(["Blue", "Red", "Green", "Yellow"]), dob: Date_,
  parentName: Name, relation: z.enum(["Father", "Mother", "Guardian"]), parentPhone: Phone,
});
type StudentIn = z.infer<typeof StudentBody>;

async function createStudent(b: StudentIn) {
  if (await Student.exists({ admissionNo: b.admissionNo })) throw new HttpError(409, `Admission number ${b.admissionNo} already exists.`);
  const id = "st-" + b.admissionNo.toLowerCase();
  const ct = (await Staff.findOne({ classTeacherOf: `${b.grade}-${b.section}` }).lean()) as { name?: string } | null;
  const s = { id, admissionNo: b.admissionNo, name: b.name, grade: b.grade, section: b.section, rollNo: b.rollNo, house: b.house, dob: b.dob, classTeacher: ct?.name };
  await Student.create(s);
  if (!(await Parent.exists({ phone: b.parentPhone }))) await Parent.create({ id: (await Parent.exists({ id: "p-" + b.parentPhone })) ? "p-" + crypto.randomBytes(8).toString("hex") : "p-" + b.parentPhone, name: b.parentName, relation: b.relation, phone: b.parentPhone, studentIds: [id], linked: [id] });
  else await Parent.updateOne({ phone: b.parentPhone }, { $addToSet: { studentIds: id, linked: id } });
  await applyStructureTo(id, b.grade); // fees appear once the office has set the class fee structure
  return s;
}

export function adminRouter() {
  const r = Router();
  const audit = (res: Response, action: string, target: string, detail?: unknown) =>
    AuditLog.create({ at: new Date(), admin: res.locals.admin.email, action, target, detail });
  const publicAccount = (a: Row) => ({ email: a.email, name: a.name, role: a.role, mustChange: !!a.mustChange });

  r.post("/login", ...loginLimits(),
    wrap(async (req, res) => {
      const { email, password } = parse(z.object({ email: z.string().email().toLowerCase(), password: z.string().min(1).max(200) }), req.body);
      const a = (await Admin.findOne({ email }).lean()) as Row | null;
      const h = hashPassword(password, (a?.salt as string) ?? "0".repeat(32)).hash; // same work whether or not the account exists
      if (!a || !sameHash(h, a.hash as string)) throw new HttpError(401, "Wrong email or password.");
      if (a.disabled) throw new HttpError(403, "This account has been turned off. Ask the school office.");
      if (a.role !== "admin") throw new HttpError(403, "This portal is for school administrators. Teacher sign-in is coming soon.");
      await Admin.updateOne({ email }, { lastLogin: new Date() });
      res.json({ token: jwt.sign({ sub: a.email, aud: "admin", v: Number(a.v ?? 0) }, config.jwtSecret, { expiresIn: "8h" }), admin: publicAccount(a) });
    }));

  r.use(async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { sub, v } = jwt.verify((req.headers.authorization ?? "").replace(/^Bearer /, ""), config.jwtSecret, { audience: "admin" }) as { sub: string; v?: number };
      const a = (await Admin.findOne({ email: sub }, NO_ID).lean()) as Row | null;
      if (!a || a.disabled || (v ?? 0) !== Number(a.v ?? 0) || a.role !== "admin") throw new Error("gone");
      res.locals.admin = a;
      if (a.mustChange && !["/me", "/password"].includes(req.path)) throw new HttpError(403, "Choose a new password first.");
      next();
    } catch (e) { next(e instanceof HttpError ? e : new HttpError(401, "Please sign in again.")); }
  });

  r.get("/me", (_req, res) => { res.json(publicAccount(res.locals.admin)); });

  r.post("/password", wrap(async (req, res) => {
    const b = parse(z.object({ current: z.string().min(1), next: z.string().min(10, "Use at least 10 characters").max(200) }), req.body);
    const a = res.locals.admin as Row;
    if (!sameHash(hashPassword(b.current, a.salt as string).hash, a.hash as string)) throw new HttpError(400, "Your current password is not right.");
    if (b.next === b.current) throw new HttpError(400, "Choose a different password.");
    await Admin.updateOne({ email: a.email }, { ...hashPassword(b.next), mustChange: false, $inc: { v: 1 } });
    await audit(res, "password.change", String(a.email));
    res.json({ ok: true, token: jwt.sign({ sub: a.email, aud: "admin", v: Number(a.v ?? 0) + 1 }, config.jwtSecret, { expiresIn: "8h" }) });
  }));

  r.get("/dashboard", wrap(async (_req, res) => {
    const [students, parents, staff, circulars, events, perClass, recent, accounts] = await Promise.all([
      Student.countDocuments(), Parent.countDocuments(), Staff.countDocuments(), Circular.countDocuments(), Event.countDocuments(),
      Student.aggregate([{ $group: { _id: "$grade", n: { $sum: 1 } } }]),
      AuditLog.find({}, NO_ID).sort({ at: -1 }).limit(6).lean(), Admin.countDocuments({ disabled: false }),
    ]);
    const upcoming = await Event.find({ date: { $gte: addDays(0) } }, NO_ID).sort({ date: 1 }).limit(4).lean();
    res.json({ students, parents, staff, circulars, events, accounts, perClass: rows<{ _id: string; n: number }>(perClass).map((c) => ({ grade: c._id, n: c.n })), recent, upcoming });
  }));

  /* ---------- students ---------- */
  r.get("/students", wrap(async (req, res) => {
    const q = String(req.query.q ?? "").trim().slice(0, 40);
    const grade = String(req.query.grade ?? "");
    const filter: Record<string, unknown> = {};
    if (grade) filter.grade = grade;
    if (q) filter.$or = [{ name: { $regex: esc(q), $options: "i" } }, { admissionNo: { $regex: "^" + esc(q), $options: "i" } }];
    const page = Math.max(1, Number(req.query.page) || 1);
    const [found, total] = await Promise.all([Student.find(filter, NO_ID).sort({ grade: 1, section: 1, rollNo: 1 }).skip((page - 1) * 50).limit(50).lean(), Student.countDocuments(filter)]);
    const list = rows<{ id: string }>(found);
    const parents = rows<{ studentIds: string[] }>(await Parent.find({ studentIds: { $in: list.map((s) => s.id) } }, { _id: 0, name: 1, relation: 1, phone: 1, studentIds: 1 }).lean());
    res.json({ total, page, rows: list.map((s) => ({ ...s, parent: parents.find((p) => p.studentIds.includes(s.id)) ?? null })) });
  }));

  r.post("/students", wrap(async (req, res) => {
    const s = await createStudent(parse(StudentBody, req.body));
    await audit(res, "student.create", s.id, { admissionNo: s.admissionNo });
    res.status(201).json(s);
  }));

  r.post("/students/import", wrap(async (req, res) => {
    const input = parse(z.object({ rows: z.array(z.record(z.string(), z.unknown())).min(1, "No rows found").max(500, "Import up to 500 students at a time") }), req.body);
    const errors: { row: number; message: string }[] = [];
    let created = 0;
    for (const [i, raw] of input.rows.entries()) {
      try { await createStudent(parse(StudentBody, raw)); created++; } catch (e) { errors.push({ row: i + 1, message: e instanceof Error ? e.message : "Invalid row" }); }
    }
    await audit(res, "student.import", "bulk", { created, failed: errors.length });
    res.json({ created, errors });
  }));

  r.patch("/students/:id", wrap(async (req, res) => {
    const b = parse(StudentBody.omit({ admissionNo: true, parentName: true, relation: true, parentPhone: true }).partial(), req.body);
    const cur = (await Student.findOne({ id: req.params.id }).lean()) as Row | null;
    if (!cur) throw new HttpError(404, "Student not found.");
    const ct = (await Staff.findOne({ classTeacherOf: `${b.grade ?? cur.grade}-${b.section ?? cur.section}` }).lean()) as { name?: string } | null;
    await Student.updateOne({ id: req.params.id }, { ...b, classTeacher: ct?.name });
    await audit(res, "student.update", String(req.params.id), b);
    res.json(await Student.findOne({ id: req.params.id }, NO_ID).lean());
  }));

  r.delete("/students/:id", wrap(async (req, res) => {
    const id = String(req.params.id);
    if (!(await Student.exists({ id }))) throw new HttpError(404, "Student not found.");
    await Student.deleteOne({ id });
    await Parent.updateMany({ studentIds: id }, { $pull: { studentIds: id, linked: id } });
    await StudentData.deleteMany({ studentId: id });
    await audit(res, "student.delete", id);
    res.status(204).end();
  }));

  /* ---------- parents ---------- */
  r.get("/parents", wrap(async (req, res) => {
    const q = String(req.query.q ?? "").trim().slice(0, 40);
    const digits = q.replace(/\D/g, "");
    const filter = q ? { $or: [{ name: { $regex: esc(q), $options: "i" } }, ...(digits ? [{ phone: { $regex: "^" + digits } }] : [])] } : {};
    const list = rows<{ studentIds: string[] }>(await Parent.find(filter, { _id: 0, linked: 0 }).sort({ name: 1 }).limit(100).lean());
    const kids = rows<{ id: string }>(await Student.find({ id: { $in: list.flatMap((p) => p.studentIds) } }, { _id: 0, id: 1, name: 1, admissionNo: 1, grade: 1, section: 1 }).lean());
    res.json(list.map((p) => ({ ...p, children: kids.filter((k) => p.studentIds.includes(k.id)) })));
  }));

  r.patch("/parents/:id", wrap(async (req, res) => {
    const b = parse(z.object({ name: Name, relation: z.enum(["Father", "Mother", "Guardian"]), phone: Phone }), req.body);
    const cur = (await Parent.findOne({ id: req.params.id }).lean()) as Row | null;
    if (!cur) throw new HttpError(404, "Parent not found.");
    if (b.phone !== cur.phone && (await Parent.exists({ phone: b.phone }))) throw new HttpError(409, "Another parent already uses this mobile number.");
    const moved = b.phone !== cur.phone;
    await Parent.updateOne({ id: req.params.id }, moved ? { ...b, $inc: { v: 1 } } : b); // a new number signs the old phone out
    if (moved) await Otp.deleteMany({ phone: cur.phone });
    await audit(res, "parent.update", String(req.params.id), { from: cur.phone, to: b.phone });
    res.json({ ok: true });
  }));

  r.post("/parents/:id/signout", wrap(async (req, res) => {
    const out = await Parent.updateOne({ id: req.params.id }, { $inc: { v: 1 } });
    if (!out.matchedCount) throw new HttpError(404, "Parent not found.");
    await audit(res, "parent.signout", String(req.params.id));
    res.json({ ok: true });
  }));

  /* ---------- uploads ---------- */
  r.post("/files", rawBody, wrap(async (req, res) => { const f = await saveUpload(req, res.locals.admin.email); await audit(res, "file.upload", f.id, { name: f.name, size: f.size }); res.status(201).json(f); }));

  /* ---------- circulars (with audience) ---------- */
  const CircularBody = z.object({
    title: z.string().trim().min(3, "Add a title").max(120), summary: z.string().trim().min(3, "Add a short summary").max(240), body: z.string().trim().min(3, "Write the circular text").max(5000),
    category: z.enum(["General", "Academics", "Event", "Transport", "Fees", "Holiday"]), important: z.boolean().default(false), pinned: z.boolean().default(false),
    grades: z.array(z.enum(GRADES)).default([]), // empty = whole school
    attachment: z.object({ name: z.string().max(100), url: FileUrl, size: z.string().max(20) }).nullable().optional(),
  });
  const paragraphs = (t: string) => t.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  r.get("/circulars", wrap(async (_req, res) => { res.json(await Circular.find({}, NO_ID).sort({ date: -1 }).lean()); }));
  r.post("/circulars", wrap(async (req, res) => {
    const b = parse(CircularBody, req.body);
    const id = "c-" + crypto.randomBytes(5).toString("hex");
    const c = { id, title: b.title, summary: b.summary, body: paragraphs(b.body), category: b.category, important: b.important, pinned: b.pinned, grades: b.grades, ...(b.attachment ? { attachment: b.attachment } : {}), date: addDays(0), postedBy: res.locals.admin.name || "Office" };
    await Circular.create(c);
    await Notification.create({ id: "n-" + id, kind: "circular", title: "New circular", body: b.title, at: new Date().toISOString(), href: `/circulars/${id}`, read: false, grades: b.grades });
    await audit(res, "circular.create", id, { title: b.title, grades: b.grades });
    res.status(201).json(c);
  }));
  r.put("/circulars/:id", wrap(async (req, res) => {
    const b = parse(CircularBody, req.body);
    const out = await Circular.updateOne({ id: req.params.id }, { $set: { title: b.title, summary: b.summary, body: paragraphs(b.body), category: b.category, important: b.important, pinned: b.pinned, grades: b.grades, ...(b.attachment ? { attachment: b.attachment } : {}) }, ...(b.attachment ? {} : { $unset: { attachment: 1 } }) });
    if (!out.matchedCount) throw new HttpError(404, "Circular not found.");
    await Notification.updateOne({ id: "n-" + req.params.id }, { body: b.title, grades: b.grades });
    await audit(res, "circular.update", String(req.params.id), { title: b.title });
    res.json({ ok: true });
  }));
  r.patch("/circulars/:id", wrap(async (req, res) => {
    const b = parse(z.object({ pinned: z.boolean() }), req.body);
    const out = await Circular.updateOne({ id: req.params.id }, { pinned: b.pinned });
    if (!out.matchedCount) throw new HttpError(404, "Circular not found.");
    await audit(res, b.pinned ? "circular.pin" : "circular.unpin", String(req.params.id));
    res.json({ ok: true });
  }));
  r.delete("/circulars/:id", wrap(async (req, res) => {
    const out = await Circular.deleteOne({ id: req.params.id });
    if (!out.deletedCount) throw new HttpError(404, "Circular not found.");
    await Notification.deleteMany({ id: "n-" + req.params.id });
    await audit(res, "circular.delete", String(req.params.id));
    res.status(204).end();
  }));

  /* ---------- emergency alerts ---------- */
  const AlertBody = z.object({ title: z.string().trim().min(3).max(80), body: z.string().trim().min(3).max(300), level: z.enum(["urgent", "info"]).default("urgent"), hours: z.coerce.number().int().min(1).max(72).default(12) });
  r.get("/alerts", wrap(async (_req, res) => {
    const now = new Date().toISOString();
    const list = (await Alert.find({}, NO_ID).sort({ at: -1 }).limit(30).lean()) as { until: string }[];
    res.json(list.map((a) => ({ ...a, live: a.until > now })));
  }));
  r.post("/alerts", wrap(async (req, res) => {
    const b = parse(AlertBody, req.body), now = new Date();
    const a = { id: "al-" + crypto.randomBytes(5).toString("hex"), title: b.title, body: b.body, level: b.level, at: now.toISOString(), until: new Date(now.getTime() + b.hours * 3600e3).toISOString(), by: res.locals.admin?.email ?? "admin" };
    await Alert.create(a);
    await audit(res, "alert.create", a.id, { title: b.title, level: b.level });
    res.status(201).json(a);
  }));
  r.delete("/alerts/:id", wrap(async (req, res) => {
    const out = await Alert.updateOne({ id: req.params.id }, { $set: { until: new Date().toISOString() } });
    if (!out.matchedCount) throw new HttpError(404, "Alert not found.");
    await audit(res, "alert.end", String(req.params.id));
    res.status(204).end();
  }));

  /* ---------- calendar ---------- */
  const EventBody = z.object({ title: z.string().trim().min(3).max(100), date: Date_, endDate: Date_.optional(), type: z.enum(["holiday", "exam", "event", "ptm"]), note: z.string().trim().max(200).optional() });
  r.get("/events", wrap(async (_req, res) => { res.json(await Event.find({}, NO_ID).sort({ date: 1 }).lean()); }));
  r.post("/events", wrap(async (req, res) => {
    const b = parse(EventBody, req.body);
    if (b.endDate && b.endDate < b.date) throw new HttpError(400, "The end date can’t be before the start date.");
    const e = { id: "e-" + crypto.randomBytes(5).toString("hex"), ...b };
    await Event.create(e);
    await audit(res, "event.create", e.id, { title: b.title });
    res.status(201).json(e);
  }));
  r.delete("/events/:id", wrap(async (req, res) => {
    const out = await Event.deleteOne({ id: req.params.id });
    if (!out.deletedCount) throw new HttpError(404, "Event not found.");
    await audit(res, "event.delete", String(req.params.id));
    res.status(204).end();
  }));

  /* ---------- attendance override (office only, after the teacher's 48 hours) ---------- */
  r.patch("/attendance", wrap(async (req, res) => {
    const b = parse(z.object({ studentId: z.string(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), status: z.enum(["present", "absent", "half_day"]), reason: z.string().trim().min(5, "Write a short reason (at least 5 characters)").max(200) }), req.body);
    if (!(await Student.exists({ id: b.studentId }))) throw new HttpError(404, "Student not found.");
    const before = (await Attendance.findOne({ studentId: b.studentId, date: b.date }).lean()) as Row | null;
    const now = new Date();
    await Attendance.updateOne({ studentId: b.studentId, date: b.date }, { $set: { status: b.status, editedAt: now, editedBy: res.locals.admin.email, reason: b.reason }, $setOnInsert: { createdAt: now, markedBy: res.locals.admin.email } }, { upsert: true });
    await audit(res, "attendance.override", b.studentId, { date: b.date, from: before?.status ?? null, to: b.status, reason: b.reason });
    res.json({ ok: true });
  }));

  /** One row per class: who the class teacher is, and how attendance stands for a day. */
  r.get("/attendance", wrap(async (req, res) => {
    const date = String(req.query.date ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, "Choose a valid date.");
    const [students, recs, staff] = await Promise.all([
      Student.find({}, { _id: 0, id: 1, grade: 1, section: 1 }).lean() as Promise<Row[]>,
      Attendance.find({ date }, { _id: 0, studentId: 1, status: 1 }).lean() as Promise<Row[]>,
      Staff.find({ classTeacherOf: { $exists: true, $ne: null } }, { _id: 0, name: 1, classTeacherOf: 1 }).lean() as Promise<Row[]>,
    ]);
    const status = new Map(recs.map((x) => [x.studentId as string, x.status as string]));
    type ClassRow = { class: string; grade: number; classTeacher: string | null; students: number; marked: number; present: number; absent: number; halfDay: number };
    const by = new Map<string, ClassRow>();
    for (const st of students) {
      const key = `${st.grade}-${st.section}`;
      const row: ClassRow = by.get(key) ?? { class: key, grade: Number(st.grade), classTeacher: (staff.find((t) => t.classTeacherOf === key)?.name as string | undefined) ?? null, students: 0, marked: 0, present: 0, absent: 0, halfDay: 0 };
      row.students++;
      const v = status.get(st.id as string);
      if (v) { row.marked++; if (v === "present") row.present++; else if (v === "absent") row.absent++; else row.halfDay++; }
      by.set(key, row);
    }
    res.json([...by.values()].sort((a, b) => a.grade - b.grade || a.class.localeCompare(b.class)));
  }));

  /* ---------- library (resources shown in the parent app) ---------- */
  const ResourceBody = z.object({ title: z.string().trim().min(3, "Add a title").max(100), subject: z.string().trim().min(2).max(40), kind: z.enum(["pdf", "link", "doc", "video"]), url: FileUrl, size: z.string().max(20).optional(), grades: z.array(z.enum(GRADES)).max(12).optional() });
  r.get("/resources", wrap(async (_req, res) => { res.json(await Resource.find({}, NO_ID).sort({ subject: 1, title: 1 }).lean()); }));
  r.post("/resources", wrap(async (req, res) => {
    const b = parse(ResourceBody, req.body);
    const id = "rs-" + crypto.randomBytes(5).toString("hex");
    await Resource.create({ id, ...b });
    await audit(res, "resource.create", id, { title: b.title });
    res.status(201).json({ id, ...b });
  }));
  r.delete("/resources/:id", wrap(async (req, res) => {
    const out = await Resource.deleteOne({ id: req.params.id });
    if (!out.deletedCount) throw new HttpError(404, "Resource not found.");
    await audit(res, "resource.delete", String(req.params.id));
    res.status(204).end();
  }));

  /* ---------- school profile (shown in the parent app's School screen) ---------- */
  const SchoolBody = z.object({
    name: z.string().trim().min(3).max(80), tagline: z.string().trim().max(80), address: z.string().trim().max(200), phone: z.string().trim().max(30), email: z.string().trim().email().max(80),
    website: z.string().trim().url().max(120), timings: z.string().trim().max(80), mapsUrl: z.string().trim().url().max(300),
    leaders: z.array(z.object({ name: z.string().trim().min(2).max(60), role: z.string().trim().min(2).max(60) })).max(8),
    facts: z.array(z.object({ label: z.string().trim().min(1).max(30), value: z.string().trim().min(1).max(60) })).max(10),
  });
  r.get("/school", wrap(async (_req, res) => { res.json((await Doc.findOne({ key: "school" }).lean())?.data ?? {}); }));
  r.put("/school", wrap(async (req, res) => {
    const b = parse(SchoolBody, req.body);
    await Doc.updateOne({ key: "school" }, { $set: { data: b } }, { upsert: true });
    await audit(res, "school.update", "school");
    res.json({ ok: true });
  }));

  /* ---------- staff and their logins ---------- */
  r.get("/staff", wrap(async (_req, res) => {
    const list = sortFaculty(rows<{ id: string; name: string; department: string; titles: string[]; leadership?: boolean }>(await Staff.find({}, NO_ID).lean()));
    const accts = rows<{ staffId?: string; email: string; role: string; disabled: boolean }>(await Admin.find({}, NO_ID).lean());
    res.json(list.map((s) => { const a = accts.find((x) => x.staffId === s.id); return { ...s, account: a ? { email: a.email, role: a.role, disabled: a.disabled } : null }; }));
  }));

  r.get("/accounts", wrap(async (_req, res) => { res.json(await Admin.find({}, { _id: 0, salt: 0, hash: 0 }).sort({ name: 1 }).lean()); }));
  r.post("/accounts", wrap(async (req, res) => {
    const b = parse(z.object({ name: Name, email: z.string().email().toLowerCase(), role: z.enum(["admin", "teacher"]), staffId: z.string().max(20).optional(), password: z.string().min(10, "Use at least 10 characters").max(200).optional() }), req.body);
    if (await Admin.exists({ email: b.email })) throw new HttpError(409, "That email already has an account.");
    if (b.staffId) {
      if (!(await Staff.exists({ id: b.staffId }))) throw new HttpError(400, "That staff member does not exist.");
      if (await Admin.exists({ staffId: b.staffId })) throw new HttpError(409, "This staff member already has a login.");
    }
    const { password: chosen, ...rest } = b;
    const password = chosen ?? tempPassword();
    await Admin.create({ ...rest, ...hashPassword(password), mustChange: true });
    await audit(res, "account.create", b.email, { role: b.role });
    res.status(201).json({ email: b.email, tempPassword: password });
  }));
  r.post("/accounts/:email/reset", wrap(async (req, res) => {
    const email = String(req.params.email).toLowerCase();
    if (!(await Admin.exists({ email }))) throw new HttpError(404, "Account not found.");
    const password = tempPassword();
    await Admin.updateOne({ email }, { ...hashPassword(password), mustChange: true, $inc: { v: 1 } });
    await audit(res, "account.reset", email);
    res.json({ email, tempPassword: password });
  }));
  r.patch("/accounts/:email", wrap(async (req, res) => {
    const email = String(req.params.email).toLowerCase();
    const b = parse(z.object({ disabled: z.boolean() }), req.body);
    if (email === res.locals.admin.email) throw new HttpError(400, "You can’t turn off your own account.");
    const out = await Admin.updateOne({ email }, b.disabled ? { disabled: true, $inc: { v: 1 } } : { disabled: false });
    if (!out.matchedCount) throw new HttpError(404, "Account not found.");
    await audit(res, b.disabled ? "account.disable" : "account.enable", email);
    res.json({ ok: true });
  }));

  r.get("/audit", wrap(async (_req, res) => { res.json(await AuditLog.find({}, NO_ID).sort({ at: -1 }).limit(100).lean()); }));
  mountOffice(r, { wrap, parse, audit, esc });
  mountAdminPlan(r, { wrap, parse, audit, esc });
  mountAdminRequests(r, { wrap, parse, audit });
  return r;
}
