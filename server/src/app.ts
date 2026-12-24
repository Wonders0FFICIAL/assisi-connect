import cors from "cors";
import path from "node:path";
import crypto from "node:crypto";
import express, { type NextFunction, type Request, type Response } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { adminRouter } from "./admin";
import { teacherRouter } from "./teacher";
import { config } from "./config";
import { HttpError } from "./errors";
import { absolutize, originOf, serveFile } from "./files";
import { buildFees, fromStored } from "./fees";
import { transportFor } from "./office";
import { mountParentRequests } from "./requests";
import { Album, Alert, Attendance, Circular, Doc, Event, Feedback, Homework, Leave, Mark, Notification, Otp, Parent, Period, Resource, Route, Staff, Student, StudentData } from "./models";
import { periodsFor, PERIOD_TIMES, BREAKS } from "../../src/lib/schedule";

const NO_ID = { _id: 0 } as const;
const normAdm = (s: string) => s.trim().toUpperCase();
const phone10 = (s: string) => s.replace(/\D/g, "").slice(-10);
const hash = (phone: string, code: string) => crypto.createHmac("sha256", config.jwtSecret).update(`${phone}:${code}`).digest("hex");
const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);
const parse = <T extends z.ZodTypeAny>(schema: T, body: unknown): z.infer<T> => {
  const r = schema.safeParse(body);
  if (!r.success) throw new HttpError(400, r.error.issues[0]?.message ?? "Invalid request.");
  return r.data;
};
const MISMATCH = "These details don’t match the school’s records. Check the admission number and the mobile number registered with the school.";

type ParentDoc = { id: string; name: string; relation: string; phone: string; studentIds: string[]; linked: string[] };


type TermOut = { term: string; rank: number; classSize: number; subjects: { subject: string; marks: number; max: number; classAvg: number }[] };
/** Builds the report-card terms for one student from the marks teachers entered, with class average and rank. */
async function realTerms(studentId: string, grade: string, section: string): Promise<TermOut[]> {
  const mine = (await Mark.find({ studentId }, { _id: 0 }).lean()) as { term: string; subject: string; marks: number; max: number; at: Date }[];
  if (!mine.length) return [];
  const mates = ((await Student.find({ grade, section }, { id: 1 }).lean()) as { id: string }[]).map((x) => x.id);
  const terms = [...new Set(mine.map((m) => m.term))];
  const all = (await Mark.find({ studentId: { $in: mates }, term: { $in: terms } }, { _id: 0 }).lean()) as { studentId: string; term: string; subject: string; marks: number; max: number }[];
  return terms.map((term) => {
    const inTerm = all.filter((m) => m.term === term);
    const pct = new Map<string, number>();
    for (const id of new Set(inTerm.map((m) => m.studentId))) {
      const ms = inTerm.filter((m) => m.studentId === id);
      pct.set(id, ms.reduce((a, m) => a + m.marks, 0) / ms.reduce((a, m) => a + m.max, 0));
    }
    const mineP = pct.get(studentId) ?? 0;
    const subjects = mine.filter((m) => m.term === term).sort((a, b) => a.subject.localeCompare(b.subject)).map((m) => {
      const same = inTerm.filter((x) => x.subject === m.subject);
      const avg = same.reduce((a, x) => a + x.marks / x.max, 0) / same.length;
      return { subject: m.subject, marks: m.marks, max: m.max, classAvg: Math.round(avg * m.max * 10) / 10 };
    });
    return { term, rank: 1 + [...pct.values()].filter((p) => p > mineP).length, classSize: pct.size, subjects };
  });
}

export function createApp(opts: { requestsPerMinute?: number } = {}) {
  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin === "*" ? true : config.corsOrigin.split(",") }));
  app.use(express.json({ limit: "50kb" }));
  app.use(rateLimit({ windowMs: 60_000, limit: opts.requestsPerMinute ?? 120, standardHeaders: true, legacyHeaders: false }));

  app.get("/health", (_req, res) => { res.json({ ok: true }); });
  app.get("/files/:id/:name", wrap(serveFile));

  /* ---------- auth ---------- */
  const otpLimit = rateLimit({ windowMs: 3600_000, limit: 5, keyGenerator: (req) => phone10(String(req.body?.phone ?? "")) || ipKeyGenerator(req.ip ?? "0.0.0.0"), message: { message: "Too many codes requested. Try again in an hour." } });
  const credentials = z.object({ admissionNo: z.string().min(1).max(10), phone: z.string().min(10).max(20) });

  /** Finds the parent only when the admission number really belongs to this mobile number. */
  async function matchParent(admissionNo: string, phone: string) {
    const student = await Student.findOne({ admissionNo: normAdm(admissionNo) }, NO_ID).lean();
    const parent = student && (await Parent.findOne({ phone: phone10(phone), studentIds: student.id }, NO_ID).lean());
    return parent as ParentDoc | null;
  }

  app.post("/auth/otp", otpLimit, wrap(async (req, res) => {
    const { admissionNo, phone } = parse(credentials, req.body);
    const parent = await matchParent(admissionNo, phone);
    if (!parent) throw new HttpError(400, MISMATCH);
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    await Otp.deleteMany({ phone: parent.phone });
    await Otp.create({ phone: parent.phone, codeHash: hash(parent.phone, code), expiresAt: new Date(Date.now() + 5 * 60_000) });
    if (config.otpMode === "console") console.log(`[OTP] ${parent.phone}: ${code} (valid 5 minutes)`);
    res.status(204).end();
  }));

  app.post("/auth/verify", wrap(async (req, res) => {
    const { admissionNo, phone, code } = parse(credentials.extend({ code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code we sent you.") }), req.body);
    const parent = await matchParent(admissionNo, phone);
    if (!parent) throw new HttpError(400, MISMATCH);
    const otp = await Otp.findOne({ phone: parent.phone });
    if (!otp || otp.expiresAt.getTime() < Date.now()) throw new HttpError(400, "That code has expired. Request a new one.");
    if (otp.tries >= 5) { await otp.deleteOne(); throw new HttpError(429, "Too many wrong attempts. Request a new code."); }
    const ok = crypto.timingSafeEqual(Buffer.from(otp.codeHash), Buffer.from(hash(parent.phone, code)));
    if (!ok) { otp.tries += 1; await otp.save(); throw new HttpError(400, "That code is not right. Check and try again."); }
    await otp.deleteOne();
    await Parent.updateOne({ id: parent.id }, { linked: parent.studentIds });
    const students = await Student.find({ id: { $in: parent.studentIds } }, NO_ID).lean();
    const token = jwt.sign({ sub: parent.id }, config.jwtSecret, { expiresIn: "30d" });
    res.json({ token, parent: { id: parent.id, name: parent.name, relation: parent.relation, phone: parent.phone }, students });
  }));

  /* ---------- everything below needs a signed-in parent ---------- */
  const authed = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { sub } = jwt.verify((req.headers.authorization ?? "").replace(/^Bearer /, ""), config.jwtSecret) as { sub: string };
      const parent = await Parent.findOne({ id: sub }, NO_ID).lean();
      if (!parent) throw new Error("gone");
      res.locals.parent = parent;
      next();
    } catch { next(new HttpError(401, "Please sign in again.")); }
  };
  const guard = (fn: (req: Request, res: Response) => Promise<unknown>) => [authed, wrap(fn)];
  const me = (res: Response) => res.locals.parent as ParentDoc;
  /** The child must be one of this parent's children, otherwise it looks like it does not exist. */
  const child = async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!me(res).linked.includes(id)) throw new HttpError(404, "Student not found.");
    const s = await Student.findOne({ id }, NO_ID).lean();
    if (!s) throw new HttpError(404, "Student not found.");
    return s;
  };

  app.get("/students", ...guard(async (_req, res) => res.json(await Student.find({ id: { $in: me(res).linked } }, NO_ID).lean())));

  app.post("/students/link", ...guard(async (req, res) => {
    const { admissionNo } = parse(z.object({ admissionNo: z.string().min(1).max(10) }), req.body);
    const s = await Student.findOne({ admissionNo: normAdm(admissionNo) }, NO_ID).lean();
    if (!s || !me(res).studentIds.includes(s.id)) throw new HttpError(400, "No child with this admission number is linked to your mobile number.");
    if (me(res).linked.includes(s.id)) throw new HttpError(400, "This child is already added.");
    await Parent.updateOne({ id: me(res).id }, { $addToSet: { linked: s.id } });
    res.json(s);
  }));

  app.delete("/students/:id", ...guard(async (req, res) => {
    await child(req, res);
    await Parent.updateOne({ id: me(res).id }, { $pull: { linked: req.params.id } });
    res.status(204).end();
  }));

  const kind = (name: string) => guard(async (req, res) => {
    const s = await child(req, res);
    const row = await StudentData.findOne({ studentId: s.id, kind: name }, NO_ID).lean();
    if (!row) throw new HttpError(404, "Not available yet.");
    res.json(row.data);
  });
  app.get("/students/:id/performance", ...guard(async (req, res) => {
    const s = await child(req, res);
    const row = await StudentData.findOne({ studentId: s.id, kind: "performance" }, NO_ID).lean();
    if (!row) throw new HttpError(404, "Not available yet.");
    // once the class teacher has marked attendance, the real register replaces the placeholder numbers
    const recs = (await Attendance.find({ studentId: s.id }, { status: 1 }).lean()) as { status: string }[];
    let out = row.data as Record<string, unknown>;
    if (recs.length) {
      const present = recs.reduce((n, x) => n + (x.status === "present" ? 1 : x.status === "half_day" ? 0.5 : 0), 0);
      out = { ...out, attendance: present / recs.length, daysPresent: present, daysTotal: recs.length };
    }
    // once teachers have entered marks for this child, those replace the placeholder terms
    const terms = await realTerms(s.id as string, s.grade as string, s.section as string);
    res.json(terms.length ? { ...out, terms } : out);
  }));
  app.get("/students/:id/exams", ...kind("exams"));
  app.get("/students/:id/fees", ...guard(async (req, res) => {
    const s = await child(req, res);
    res.json(buildFees(fromStored((await StudentData.findOne({ studentId: s.id, kind: "fees" }).lean())?.data)));
  }));
  app.get("/students/:id/transport", ...guard(async (req, res) => {
    const s = (await child(req, res)) as { routeId?: string; stop?: string };
    const route = s.routeId ? await Route.findOne({ id: s.routeId }, NO_ID).lean() : null;
    res.json(route ? transportFor(route, s.stop) : null); // null: this child does not use school transport
  }));

  app.get("/students/:id/timetable", ...guard(async (req, res) => {
    const s = await child(req, res);
    const key = `${s.grade}-${s.section}`, rows = (await Period.find({ classKey: key }, NO_ID).sort({ day: 1, period: 1 }).lean()) as { day: number; period: number; subject: string; staffId: string }[];
    const names = new Map(((await Staff.find({ id: { $in: rows.map((r) => r.staffId) } }, NO_ID).lean()) as { id: string; name: string }[]).map((x) => [x.id, x.name]));
    const last = periodsFor(Number(s.grade));
    const days = [1, 2, 3, 4, 5].map((day) => ({ day, periods: Array.from({ length: last }, (_, i) => i + 1).map((period) => ({
      period, start: PERIOD_TIMES[period - 1][0], end: PERIOD_TIMES[period - 1][1],
      entries: rows.filter((r) => r.day === day && r.period === period).map((r) => ({ subject: r.subject, teacher: names.get(r.staffId) || "" })),
    })) }));
    res.json({ classKey: key, ends: PERIOD_TIMES[last - 1][1], breaks: BREAKS, days, entered: rows.length > 0 });
  }));

  app.get("/students/:id/homework", ...guard(async (req, res) => {
    const s = await child(req, res);
    res.json(absolutize(await Homework.find({ class: `${s.grade}-${s.section}` }, NO_ID).sort({ due: 1 }).lean(), originOf(req)));
  }));

  app.get("/students/:id/birthdays", ...guard(async (req, res) => {
    const s = await child(req, res);
    const now = new Date(); const t0 = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const mates = await Student.find({ grade: s.grade, id: { $ne: s.id }, dob: { $exists: true } }, NO_ID).lean();
    const list = mates.map((m) => {
      const [, mm, dd] = (m.dob as string).split("-").map(Number);
      let y = now.getFullYear();
      if (Date.UTC(y, mm - 1, dd) < t0) y += 1;
      return { id: m.id, name: m.name, grade: m.grade, section: m.section, date: `${y}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}` };
    });
    res.json(list.sort((a, b) => a.date.localeCompare(b.date)));
  }));

  const LeaveBody = z.object({
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    reason: z.enum(["Fever / illness", "Medical appointment", "Family function", "Travel", "Other"]),
    note: z.string().max(300).optional(),
  });
  app.get("/students/:id/leaves", ...guard(async (req, res) => {
    const s = await child(req, res);
    res.json(await Leave.find({ studentId: s.id }, { _id: 0, studentId: 0 }).sort({ createdAt: -1 }).lean());
  }));
  app.post("/students/:id/leaves", ...guard(async (req, res) => {
    const s = await child(req, res);
    const b = parse(LeaveBody, req.body);
    if (b.to < b.from) throw new HttpError(400, "The last day can’t be before the first day.");
    const overlap = await Leave.findOne({ studentId: s.id, status: { $ne: "declined" }, from: { $lte: b.to }, to: { $gte: b.from } }).lean();
    if (overlap) throw new HttpError(400, "There is already a leave request for these dates.");
    const lv = { id: "lv-" + crypto.randomBytes(5).toString("hex"), studentId: s.id, from: b.from, to: b.to, reason: b.reason, note: b.note?.trim() || undefined, status: "pending", createdAt: new Date().toISOString().slice(0, 10) };
    await Leave.create(lv);
    const { studentId: _s, ...out } = lv;
    res.status(201).json(out);
  }));

  mountParentRequests(app, { guard, child, parse, parentName: (res) => me(res).name || "Parent" });

  type Finder = { find: (f: object, p: object) => { sort: (s: object) => { lean: () => Promise<unknown> } } };
  const list = (path: string, model: unknown, sort: Record<string, 1 | -1> = {}, filterFor?: (grades: string[], routes: string[]) => object) =>
    app.get(path, ...guard(async (req, res) => {
      const kids = filterFor ? ((await Student.find({ id: { $in: me(res).linked } }, { grade: 1, routeId: 1 }).lean()) as { grade: string; routeId?: string }[]) : [];
      const grades = kids.map((s) => s.grade), routes = kids.flatMap((s) => (s.routeId ? [s.routeId] : []));
      res.json(absolutize(await (model as Finder).find(filterFor ? filterFor(grades, routes) : {}, NO_ID).sort(sort).lean(), originOf(req)));
    }));
  /** A circular with no grades goes to the whole school; otherwise only parents with a child in one of those grades see it. */
  const audience = (grades: string[]) => ({ $or: [{ grades: { $exists: false } }, { grades: { $size: 0 } }, { grades: { $in: grades } }] });
  list("/circulars", Circular, { pinned: -1, date: -1 }, audience);
  list("/events", Event, { date: 1 });
  app.get("/alerts", ...guard(async (_req, res) => {
    res.json(await Alert.find({ until: { $gt: new Date().toISOString() } }, { _id: 0, id: 1, title: 1, body: 1, level: 1, at: 1, until: 1 }).sort({ at: -1 }).limit(3).lean());
  }));
  list("/gallery/albums", Album, { date: -1 });
  list("/resources", Resource, { subject: 1, title: 1 }, audience);
  // A bus notice (route delayed) only goes to parents whose child rides that route.
  list("/notifications", Notification, { at: -1 }, (grades, routes) => ({ $and: [audience(grades), { $or: [{ routeId: { $exists: false } }, { routeId: { $in: routes } }] }] }));
  list("/teachers", Staff, { leadership: -1, name: 1 });
  app.get("/circulars/:id", ...guard(async (req, res) => {
    const grades = (await Student.find({ id: { $in: me(res).linked } }, { grade: 1 }).lean()).map((s: { grade: string }) => s.grade);
    const c = await Circular.findOne({ id: req.params.id, ...audience(grades) }, NO_ID).lean();
    if (!c) throw new HttpError(404, "Circular not found.");
    res.json(absolutize(c, originOf(req)));
  }));
  app.get("/school", ...guard(async (_req, res) => res.json((await Doc.findOne({ key: "school" }).lean())?.data)));

  app.post("/feedback", ...guard(async (req, res) => {
    const b = parse(z.object({ category: z.string().max(40), rating: z.number().int().min(1).max(5), message: z.string().max(1000) }), req.body);
    await Feedback.create({ ...b, parentId: me(res).id, at: new Date() });
    res.status(204).end();
  }));

  app.use("/admin/api", adminRouter());
  app.use("/teacher/api", teacherRouter());
  // no-cache = the browser always checks for a newer file, so portal updates show up on a normal refresh
  const fresh = { setHeaders: (res: express.Response) => { res.setHeader("Cache-Control", "no-cache"); } };
  app.use("/teacher", express.static(path.join(import.meta.dirname, "../teacher"), fresh));
  app.use("/admin", express.static(path.join(import.meta.dirname, "../admin"), fresh));
  app.use("/", express.static(path.join(import.meta.dirname, "../site"), { ...fresh, index: "index.html" }));

  app.use((_req, res) => { res.status(404).json({ message: "Not found." }); });
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
    const type = (err as { type?: string }).type;
    if (type === "entity.too.large") return res.status(413).json({ message: "That file is too large. The limit is 8 MB." });
    if (type === "entity.parse.failed") return res.status(400).json({ message: "That request could not be read." });
    console.error(err);
    res.status(500).json({ message: "Something went wrong on our side. Try again." });
  });
  return app;
}
