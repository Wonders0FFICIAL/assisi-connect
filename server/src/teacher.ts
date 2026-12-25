/** Teacher portal API, mounted at /teacher/api. Teachers sign in with the email + password the office gave them. */
import crypto from "node:crypto";
import { Router, type NextFunction, type Request, type Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { hashPassword } from "./admin";
import { config } from "./config";
import { HttpError } from "./errors";
import { loginLimits } from "./limits";
import { rawBody, saveUpload } from "./files";
import { mountTeacherPlan, sectionGrades } from "./plan";
import { mountTeacherRequests } from "./requests";
import { Admin, Attendance, AuditLog, Homework, Leave, Mark, Parent, Staff, Student } from "./models";

const NO_ID = { _id: 0 } as const;
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);
const parse = <T extends z.ZodTypeAny>(schema: T, body: unknown): z.infer<T> => {
  const r = schema.safeParse(body);
  if (!r.success) throw new HttpError(400, r.error.issues[0]?.message ?? "Invalid request.");
  return r.data;
};
const sameHash = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
/** Today's date in India, as YYYY-MM-DD. */
export const todayIST = (offsetDays = 0) => new Date(Date.now() + offsetDays * 86400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const HOURS48 = 48 * 3600_000;
const classKey = (s: Record<string, any>) => `${s.grade}-${s.section}`;

export function teacherRouter() {
  const r = Router();
  const me = (res: Response) => res.locals.staff as Row;
  const mine = (res: Response): string[] => [...new Set([...(me(res).classes ?? []), ...(me(res).classTeacherOf ? [me(res).classTeacherOf] : [])])];
  const needClass = (res: Response, cls: string) => { if (!mine(res).includes(cls)) throw new HttpError(403, "You don’t teach that class."); };
  const needClassTeacher = (res: Response, cls: string) => { if (me(res).classTeacherOf !== cls) throw new HttpError(403, "Only the class teacher can do this for " + cls + "."); };
  const audit = (res: Response, action: string, target: string, detail?: unknown) => AuditLog.create({ at: new Date(), admin: (res.locals.account as Row).email, action, target, detail });
  const publicMe = (a: Row, st: Row | null) => ({ email: a.email, name: a.name, mustChange: !!a.mustChange, subject: st?.subject, titles: st?.titles ?? [], classTeacherOf: st?.classTeacherOf ?? null, classes: st?.classes ?? [], sectionHead: !!st && sectionGrades(st).length > 0, hod: !!st && (st.titles ?? []).some((t: string) => /^Head of /i.test(t)) });

  r.post("/login", ...loginLimits(),
    wrap(async (req, res) => {
      const { email, password } = parse(z.object({ email: z.string().email().toLowerCase(), password: z.string().min(1).max(200) }), req.body);
      const a = (await Admin.findOne({ email }).lean()) as Row | null;
      const h = hashPassword(password, a?.salt ?? "0".repeat(32)).hash;
      if (!a || !sameHash(h, a.hash)) throw new HttpError(401, "Wrong email or password.");
      if (a.disabled) throw new HttpError(403, "This account has been turned off. Ask the school office.");
      if (a.role !== "teacher" || !a.staffId) throw new HttpError(403, "This sign-in is for teachers. Administrators use /admin.");
      await Admin.updateOne({ email }, { lastLogin: new Date() });
      const st = (await Staff.findOne({ id: a.staffId }, NO_ID).lean()) as Row | null;
      res.json({ token: jwt.sign({ sub: a.email, aud: "teacher", v: Number(a.v ?? 0) }, config.jwtSecret, { expiresIn: "10h" }), teacher: publicMe(a, st) });
    }));

  r.use(async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { sub, v } = jwt.verify((req.headers.authorization ?? "").replace(/^Bearer /, ""), config.jwtSecret, { audience: "teacher" }) as { sub: string; v?: number };
      const a = (await Admin.findOne({ email: sub }, NO_ID).lean()) as Row | null;
      if (!a || a.disabled || (v ?? 0) !== Number(a.v ?? 0) || a.role !== "teacher" || !a.staffId) throw new Error("gone");
      const st = (await Staff.findOne({ id: a.staffId }, NO_ID).lean()) as Row | null;
      if (!st) throw new Error("no staff");
      res.locals.account = a; res.locals.staff = st;
      if (a.mustChange && !["/me", "/password"].includes(req.path)) throw new HttpError(403, "Choose a new password first.");
      next();
    } catch (e) { next(e instanceof HttpError ? e : new HttpError(401, "Please sign in again.")); }
  });

  r.get("/me", (_req, res) => { res.json(publicMe(res.locals.account, me(res))); });
  r.post("/password", wrap(async (req, res) => {
    const b = parse(z.object({ current: z.string().min(1), next: z.string().min(10, "Use at least 10 characters").max(200) }), req.body);
    const a = res.locals.account as Row;
    if (!sameHash(hashPassword(b.current, a.salt).hash, a.hash)) throw new HttpError(400, "Your current password is not right.");
    if (b.next === b.current) throw new HttpError(400, "Choose a different password.");
    await Admin.updateOne({ email: a.email }, { ...hashPassword(b.next), mustChange: false, $inc: { v: 1 } });
    res.json({ ok: true, token: jwt.sign({ sub: a.email, aud: "teacher", v: Number(a.v ?? 0) + 1 }, config.jwtSecret, { expiresIn: "10h" }) });
  }));

  /* ---------- classes ---------- */
  r.get("/classes", wrap(async (_req, res) => {
    const list = mine(res);
    const counts = await Promise.all(list.map(async (c) => { const [g, s] = c.split("-"); return { class: c, students: await Student.countDocuments({ grade: g, section: s }), classTeacher: c === me(res).classTeacherOf }; }));
    res.json(counts.sort((a, b) => Number(b.classTeacher) - Number(a.classTeacher) || a.class.localeCompare(b.class, undefined, { numeric: true })));
  }));
  r.get("/classes/:cls/students", wrap(async (req, res) => {
    const cls = String(req.params.cls); needClass(res, cls);
    const [g, s] = cls.split("-");
    const students = (await Student.find({ grade: g, section: s }, NO_ID).sort({ rollNo: 1 }).lean()) as Row[];
    const parents = (await Parent.find({ studentIds: { $in: students.map((x) => x.id) } }, { _id: 0, name: 1, relation: 1, phone: 1, studentIds: 1 }).lean()) as Row[];
    res.json(students.map((x) => ({ id: x.id, name: x.name, admissionNo: x.admissionNo, rollNo: x.rollNo, house: x.house, parent: parents.find((p) => p.studentIds.includes(x.id)) ? (({ name, relation, phone }) => ({ name, relation, phone }))(parents.find((p) => p.studentIds.includes(x.id)) as Row) : null })));
  }));

  /* ---------- attendance (class teacher, once a day) ---------- */
  r.get("/attendance", wrap(async (req, res) => {
    const cls = String(req.query.class ?? ""); const date = String(req.query.date ?? todayIST());
    needClassTeacher(res, cls);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, "Use a valid date.");
    const [g, s] = cls.split("-");
    const students = (await Student.find({ grade: g, section: s }, NO_ID).sort({ rollNo: 1 }).lean()) as Row[];
    const recs = (await Attendance.find({ date, studentId: { $in: students.map((x) => x.id) } }, NO_ID).lean()) as Row[];
    const now = Date.now();
    res.json({ date, class: cls, marked: recs.length > 0, rows: students.map((x) => { const rec = recs.find((y) => y.studentId === x.id); return { id: x.id, name: x.name, rollNo: x.rollNo, status: rec?.status ?? null, locked: !!rec && now - new Date(rec.createdAt).getTime() > HOURS48 }; }) });
  }));

  r.post("/attendance", wrap(async (req, res) => {
    const b = parse(z.object({ class: z.string(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), records: z.array(z.object({ studentId: z.string(), status: z.enum(["present", "absent", "half_day"]) })).min(1).max(100) }), req.body);
    needClassTeacher(res, b.class);
    if (b.date > todayIST()) throw new HttpError(400, "You can’t mark attendance for a future date.");
    if (b.date < todayIST(-2)) throw new HttpError(403, "Attendance for that date can only be changed by the school office.");
    const [g, s] = b.class.split("-");
    const ids = new Set(((await Student.find({ grade: g, section: s }, { id: 1 }).lean()) as Row[]).map((x) => x.id));
    if (b.records.some((x) => !ids.has(x.studentId))) throw new HttpError(400, "Some students are not in " + b.class + ".");
    const existing = (await Attendance.find({ date: b.date, studentId: { $in: [...ids] } }).lean()) as Row[];
    const locked = existing.filter((e) => Date.now() - new Date(e.createdAt).getTime() > HOURS48 && b.records.find((x) => x.studentId === e.studentId)?.status !== e.status);
    if (locked.length) throw new HttpError(403, "More than 48 hours have passed. The school office can change attendance after that.");
    const now = new Date();
    await Attendance.bulkWrite(b.records.map((x) => {
      const had = existing.find((e) => e.studentId === x.studentId);
      return { updateOne: { filter: { studentId: x.studentId, date: b.date }, update: had
        ? { $set: { status: x.status, ...(had.status !== x.status ? { editedAt: now, editedBy: me(res).id } : {}) } }
        : { $set: { status: x.status, markedBy: me(res).id }, $setOnInsert: { createdAt: now } }, upsert: true } };
    }));
    await audit(res, "attendance.save", b.class, { date: b.date, absent: b.records.filter((x) => x.status === "absent").length, halfDay: b.records.filter((x) => x.status === "half_day").length, students: b.records.length });
    res.json({ saved: b.records.length });
  }));

  /* ---------- parent leave requests (class teacher decides) ---------- */
  r.get("/leaves", wrap(async (req, res) => {
    const cls = me(res).classTeacherOf as string | undefined;
    if (!cls) return res.json([]);
    const [g, s] = cls.split("-");
    const students = (await Student.find({ grade: g, section: s }, NO_ID).lean()) as Row[];
    const status = String(req.query.status ?? "pending");
    const list = (await Leave.find({ studentId: { $in: students.map((x) => x.id) }, ...(status === "all" ? {} : { status }) }, NO_ID).sort({ createdAt: -1 }).limit(100).lean()) as Row[];
    res.json(list.map((l) => { const st = students.find((x) => x.id === l.studentId) as Row; return { ...l, student: { name: st.name, admissionNo: st.admissionNo, class: classKey(st) } }; }));
  }));
  r.patch("/leaves/:id", wrap(async (req, res) => {
    const b = parse(z.object({ status: z.enum(["approved", "declined"]) }), req.body);
    const lv = (await Leave.findOne({ id: req.params.id }).lean()) as Row | null;
    const st = lv && ((await Student.findOne({ id: lv.studentId }).lean()) as Row | null);
    if (!lv || !st) throw new HttpError(404, "Leave request not found.");
    needClassTeacher(res, classKey(st));
    if (lv.status !== "pending") throw new HttpError(409, "This request was already " + lv.status + ".");
    await Leave.updateOne({ id: lv.id }, { status: b.status, reviewedBy: me(res).name + " (class teacher)" });
    await audit(res, "leave." + b.status, lv.id, { student: st.name });
    res.json({ ok: true });
  }));

  /* ---------- uploads ---------- */
  r.post("/files", rawBody, wrap(async (req, res) => { const f = await saveUpload(req, (res.locals.account as Row).email); await audit(res, "file.upload", f.id, { name: f.name, size: f.size }); res.status(201).json(f); }));

  /* ---------- homework ---------- */
  const HomeworkBody = z.object({ class: z.string(), title: z.string().trim().min(3, "Add a title").max(100), details: z.string().trim().max(500).optional(), due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a due date"), kind: z.enum(["homework", "project", "note"]).default("homework"),
    attachment: z.object({ name: z.string().max(100), url: z.string().regex(/^(\/files\/[a-f0-9]{32}\/[^/]+|https?:\/\/\S+)$/, "That attachment link is not valid"), size: z.string().max(20) }).nullable().optional() });
  r.get("/homework", wrap(async (_req, res) => { res.json(await Homework.find({ postedBy: me(res).id }, NO_ID).sort({ due: -1 }).limit(100).lean()); }));
  r.post("/homework", wrap(async (req, res) => {
    const b = parse(HomeworkBody, req.body);
    needClass(res, b.class);
    if (b.due < todayIST()) throw new HttpError(400, "The due date can’t be in the past.");
    const h = { id: "hw-" + crypto.randomBytes(5).toString("hex"), class: b.class, subject: me(res).subject, title: b.title, details: b.details || undefined, assigned: todayIST(), due: b.due, kind: b.kind, ...(b.attachment ? { attachment: b.attachment } : {}), postedBy: me(res).id, postedByName: me(res).name };
    await Homework.create(h);
    await audit(res, "homework.post", h.id, { class: h.class, title: h.title });
    res.status(201).json(h);
  }));
  r.delete("/homework/:id", wrap(async (req, res) => {
    const out = await Homework.deleteOne({ id: req.params.id, postedBy: me(res).id });
    if (!out.deletedCount) throw new HttpError(404, "Homework not found.");
    await audit(res, "homework.delete", String(req.params.id));
    res.status(204).end();
  }));

  /* ---------- marks (a teacher enters marks for their own subject; no approval step) ---------- */
  const classStudents = async (cls: string) => {
    const [grade, section] = cls.split("-");
    return (await Student.find({ grade, section }, NO_ID).sort({ rollNo: 1 }).lean()) as Row[];
  };
  r.get("/marks", wrap(async (req, res) => {
    const cls = String(req.query.class ?? ""), term = String(req.query.term ?? "").trim();
    needClass(res, cls);
    const students = await classStudents(cls);
    const ids = students.map((x) => x.id as string);
    const [existing, terms] = await Promise.all([
      term ? (Mark.find({ studentId: { $in: ids }, term, subject: me(res).subject }, NO_ID).lean() as Promise<Row[]>) : Promise.resolve([] as Row[]),
      Mark.distinct("term", { studentId: { $in: ids } }) as Promise<string[]>,
    ]);
    res.json({ class: cls, term, subject: me(res).subject, max: existing[0]?.max ?? null, terms: terms.sort(), rows: students.map((x) => ({ id: x.id, name: x.name, rollNo: x.rollNo, marks: existing.find((m) => m.studentId === x.id)?.marks ?? null })) });
  }));
  const MarksBody = z.object({
    class: z.string(), term: z.string().trim().min(2, "Name the exam, for example PA-1").max(30).regex(/^[\p{L}\p{N} ./-]+$/u, "Use letters, numbers and spaces only"),
    max: z.coerce.number().int().min(1, "Enter the maximum marks").max(1000),
    records: z.array(z.object({ studentId: z.string(), marks: z.number().min(0).nullable() })).min(1).max(100),
  });
  r.post("/marks", wrap(async (req, res) => {
    const b = parse(MarksBody, req.body);
    needClass(res, b.class);
    const students = await classStudents(b.class);
    const byId = new Map(students.map((x) => [x.id as string, x]));
    for (const rec of b.records) {
      const st = byId.get(rec.studentId);
      if (!st) throw new HttpError(400, "A student in the list is not in this class.");
      if (rec.marks !== null && rec.marks > b.max) throw new HttpError(400, `${st.name}: marks can’t be more than ${b.max}.`);
    }
    const subject = me(res).subject as string, now = new Date();
    const ops = b.records.map((rec) => rec.marks === null
      ? { deleteOne: { filter: { studentId: rec.studentId, term: b.term, subject } } }
      : { updateOne: { filter: { studentId: rec.studentId, term: b.term, subject }, update: { $set: { marks: rec.marks, max: b.max, by: me(res).id, at: now } }, upsert: true } });
    await Mark.bulkWrite(ops);
    const saved = b.records.filter((x) => x.marks !== null).length;
    await audit(res, "marks.save", b.class, { term: b.term, subject, max: b.max, saved });
    res.json({ saved, blank: b.records.length - saved });
  }));

  mountTeacherPlan(r, { me, wrap, parse, audit });
  mountTeacherRequests(r, { me, wrap, parse, audit });
  return r;
}
