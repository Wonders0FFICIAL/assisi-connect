/** Admin portal API, mounted at /admin/api. Staff sign in with email + password (not OTP). */
import crypto from "node:crypto";
import { Router, type NextFunction, type Request, type Response } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { addDays } from "../../src/lib/dates";
import { config } from "./config";
import { Admin, AuditLog, Circular, Event, Notification, Parent, Staff, Student, StudentData } from "./models";
import { examsFor, feesFor, performanceFor } from "./studentContent";

const NO_ID = { _id: 0 } as const;
class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);
const parse = <T extends z.ZodTypeAny>(schema: T, body: unknown): z.infer<T> => {
  const r = schema.safeParse(body);
  if (!r.success) throw new HttpError(400, r.error.issues[0]?.message ?? "Invalid request.");
  return r.data;
};
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const hashPassword = (password: string, salt = crypto.randomBytes(16).toString("hex")) => ({ salt, hash: crypto.scryptSync(password, salt, 64).toString("hex") });
const sameHash = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

const Name = z.string().trim().min(2, "Enter the full name").max(60).regex(/^[\p{L}][\p{L} .'-]*$/u, "Names can only contain letters");
const Phone = z.string().transform((s) => s.replace(/\D/g, "").slice(-10)).refine((s) => s.length === 10, "Enter the 10-digit mobile number");
const Adm = z.string().trim().toUpperCase().regex(/^\d{4}[A-Z]?$/, "Admission number: 4 digits, optionally one letter (7089 or 7089P)");
const Date_ = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date");
const StudentBody = z.object({
  admissionNo: Adm, name: Name, grade: z.enum(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]),
  section: z.enum(["A", "B", "C", "D", "E", "F"]), rollNo: z.coerce.number().int().min(1).max(100),
  house: z.enum(["Blue", "Red", "Green", "Yellow"]), dob: Date_,
  parentName: Name, relation: z.enum(["Father", "Mother", "Guardian"]), parentPhone: Phone,
});

export function adminRouter() {
  const r = Router();
  const audit = (res: Response, action: string, target: string, detail?: unknown) =>
    AuditLog.create({ at: new Date(), admin: res.locals.admin.email, action, target, detail });

  r.post("/login", rateLimit({ windowMs: 15 * 60_000, limit: 10, keyGenerator: (req) => ipKeyGenerator(req.ip ?? "0.0.0.0"), message: { message: "Too many sign-in attempts. Try again in 15 minutes." } }),
    wrap(async (req, res) => {
      const { email, password } = parse(z.object({ email: z.string().email().toLowerCase(), password: z.string().min(1).max(200) }), req.body);
      const a = await Admin.findOne({ email }).lean();
      // same work and same message whether or not the account exists
      const h = hashPassword(password, a?.salt ?? "0".repeat(32)).hash;
      if (!a || !sameHash(h, a.hash)) throw new HttpError(401, "Wrong email or password.");
      res.json({ token: jwt.sign({ sub: a.email, aud: "admin" }, config.jwtSecret, { expiresIn: "8h" }), admin: { email: a.email, name: a.name } });
    }));

  r.use(async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { sub } = jwt.verify((req.headers.authorization ?? "").replace(/^Bearer /, ""), config.jwtSecret, { audience: "admin" }) as { sub: string };
      const a = await Admin.findOne({ email: sub }, NO_ID).lean();
      if (!a) throw new Error("gone");
      res.locals.admin = a;
      next();
    } catch { next(new HttpError(401, "Please sign in again.")); }
  });

  r.get("/me", (_req, res) => { res.json({ email: res.locals.admin.email, name: res.locals.admin.name }); });

  r.get("/stats", wrap(async (_req, res) => {
    const [students, parents, staff, circulars, events] = await Promise.all([Student.countDocuments(), Parent.countDocuments(), Staff.countDocuments(), Circular.countDocuments(), Event.countDocuments()]);
    res.json({ students, parents, staff, circulars, events });
  }));

  /* ---------- students ---------- */
  r.get("/students", wrap(async (req, res) => {
    const q = String(req.query.q ?? "").trim().slice(0, 40);
    const grade = String(req.query.grade ?? "");
    const filter: Record<string, unknown> = {};
    if (grade) filter.grade = grade;
    if (q) filter.$or = [{ name: { $regex: esc(q), $options: "i" } }, { admissionNo: { $regex: "^" + esc(q), $options: "i" } }];
    const page = Math.max(1, Number(req.query.page) || 1);
    const [found, total] = await Promise.all([
      Student.find(filter, NO_ID).sort({ grade: 1, section: 1, rollNo: 1 }).skip((page - 1) * 50).limit(50).lean(),
      Student.countDocuments(filter),
    ]);
    const rows = found as unknown as { id: string }[];
    const parents = (await Parent.find({ studentIds: { $in: rows.map((s) => s.id) } }, { _id: 0, name: 1, relation: 1, phone: 1, studentIds: 1 }).lean()) as unknown as { studentIds: string[] }[];
    res.json({ total, page, rows: rows.map((s) => ({ ...s, parent: parents.find((p) => p.studentIds.includes(s.id)) ?? null })) });
  }));

  async function attachParent(b: { parentName: string; relation: string; parentPhone: string }, studentId: string) {
    const id = "p-" + b.parentPhone;
    const existing = await Parent.findOne({ phone: b.parentPhone }).lean();
    if (!existing) await Parent.create({ id, name: b.parentName, relation: b.relation, phone: b.parentPhone, studentIds: [studentId], linked: [studentId] });
    else await Parent.updateOne({ phone: b.parentPhone }, { $addToSet: { studentIds: studentId, linked: studentId } });
  }
  const classTeacherOf = async (grade: string, section: string) => (await Staff.findOne({ classTeacherOf: `${grade}-${section}` }).lean())?.name as string | undefined;

  r.post("/students", wrap(async (req, res) => {
    const b = parse(StudentBody, req.body);
    if (await Student.exists({ admissionNo: b.admissionNo })) throw new HttpError(409, `Admission number ${b.admissionNo} already exists.`);
    const id = "st-" + b.admissionNo.toLowerCase();
    const s = { id, admissionNo: b.admissionNo, name: b.name, grade: b.grade, section: b.section, rollNo: b.rollNo, house: b.house, dob: b.dob, classTeacher: await classTeacherOf(b.grade, b.section) };
    await Student.create(s);
    await attachParent(b, id);
    // Placeholder marks, exams and fees so every app screen has something to show until the teacher and fee portals exist.
    await StudentData.insertMany([
      { studentId: id, kind: "performance", data: performanceFor(id) },
      { studentId: id, kind: "exams", data: examsFor(id, b.grade, b.section) },
      { studentId: id, kind: "fees", data: feesFor(b.grade) },
    ]);
    await audit(res, "student.create", id, { admissionNo: b.admissionNo, parentPhone: b.parentPhone });
    res.status(201).json(s);
  }));

  r.patch("/students/:id", wrap(async (req, res) => {
    const b = parse(StudentBody.omit({ admissionNo: true, parentName: true, relation: true, parentPhone: true }).partial(), req.body);
    const cur = await Student.findOne({ id: req.params.id }).lean();
    if (!cur) throw new HttpError(404, "Student not found.");
    const grade = b.grade ?? cur.grade, section = b.section ?? cur.section;
    await Student.updateOne({ id: req.params.id }, { ...b, classTeacher: await classTeacherOf(grade, section) });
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

  /* ---------- parents (their mobile number is their sign-in) ---------- */
  r.get("/parents", wrap(async (req, res) => {
    const q = String(req.query.q ?? "").trim().slice(0, 40);
    const filter = q ? { $or: [{ name: { $regex: esc(q), $options: "i" } }, { phone: { $regex: "^" + esc(q.replace(/\D/g, "") || "x") }}] } : {};
    const rows = (await Parent.find(filter, { _id: 0, linked: 0 }).sort({ name: 1 }).limit(100).lean()) as unknown as { studentIds: string[] }[];
    const kids = (await Student.find({ id: { $in: rows.flatMap((p) => p.studentIds) } }, { _id: 0, id: 1, name: 1, admissionNo: 1, grade: 1, section: 1 }).lean()) as unknown as { id: string }[];
    res.json(rows.map((p) => ({ ...p, children: kids.filter((k) => p.studentIds.includes(k.id)) })));
  }));

  r.patch("/parents/:id", wrap(async (req, res) => {
    const b = parse(z.object({ name: Name, relation: z.enum(["Father", "Mother", "Guardian"]), phone: Phone }), req.body);
    const cur = await Parent.findOne({ id: req.params.id }).lean();
    if (!cur) throw new HttpError(404, "Parent not found.");
    if (b.phone !== cur.phone && (await Parent.exists({ phone: b.phone }))) throw new HttpError(409, "Another parent already uses this mobile number.");
    await Parent.updateOne({ id: req.params.id }, b);
    await audit(res, "parent.update", String(req.params.id), { from: cur.phone, to: b.phone });
    res.json({ ok: true });
  }));

  /* ---------- circulars ---------- */
  const CircularBody = z.object({
    title: z.string().trim().min(3).max(120), summary: z.string().trim().min(3).max(240), body: z.string().trim().min(3).max(5000),
    category: z.enum(["General", "Academics", "Event", "Transport", "Fees", "Holiday"]), important: z.boolean().default(false), pinned: z.boolean().default(false),
  });
  r.get("/circulars", wrap(async (_req, res) => { res.json(await Circular.find({}, NO_ID).sort({ date: -1 }).lean()); }));
  r.post("/circulars", wrap(async (req, res) => {
    const b = parse(CircularBody, req.body);
    const id = "c-" + crypto.randomBytes(5).toString("hex");
    const c = { id, title: b.title, summary: b.summary, body: b.body.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean), category: b.category, important: b.important, pinned: b.pinned, date: addDays(0), postedBy: res.locals.admin.name || "Office" };
    await Circular.create(c);
    await Notification.create({ id: "n-" + id, kind: "circular", title: "New circular", body: b.title, at: new Date().toISOString(), href: `/circulars/${id}`, read: false });
    await audit(res, "circular.create", id, { title: b.title });
    res.status(201).json(c);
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

  /* ---------- calendar events ---------- */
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

  r.get("/audit", wrap(async (_req, res) => { res.json(await AuditLog.find({}, NO_ID).sort({ at: -1 }).limit(100).lean()); }));

  return r;
}
