/** Parent-teacher meeting slots, gate passes (early pickup) and consent slips. */
import crypto from "node:crypto";
import type { Express, NextFunction, Request, RequestHandler, Response, Router } from "express";
import { z } from "zod";
import { HttpError } from "./errors";
import { Consent, ConsentReply, GatePass, Meeting, Staff, Student } from "./models";

const NO_ID = { _id: 0 } as const;
type Wrap = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => void;
type Parse = <T extends z.ZodTypeAny>(schema: T, body: unknown) => z.infer<T>;
type Audit = (res: Response, action: string, target: string, detail?: unknown) => unknown;
type Kid = { id: string; name: string; admissionNo: string; grade: string | number; section: string };
const classOf = (s: Kid) => `${s.grade}-${s.section}`;
const newId = (p: string) => p + "-" + crypto.randomBytes(5).toString("hex");
/** School time is India time, whatever the server clock says. */
export const istNow = () => { const d = new Date(Date.now() + 5.5 * 3600e3).toISOString(); return { date: d.slice(0, 10), time: d.slice(11, 16) }; };
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.");
const isWeekend = (d: string) => [0, 6].includes(new Date(d + "T00:00:00Z").getUTCDay());
const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time.");
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const upcoming = () => { const n = istNow(); return { $or: [{ date: { $gt: n.date } }, { date: n.date, end: { $gt: n.time } }] }; };
const duplicate = (e: unknown) => (e as { code?: number }).code === 11000;

async function studentsById(ids: string[]) {
  const list = (await Student.find({ id: { $in: ids } }, NO_ID).lean()) as unknown as Kid[];
  return new Map(list.map((s) => [s.id, { id: s.id, name: s.name, admissionNo: s.admissionNo, classKey: classOf(s) }]));
}

export function mountParentRequests(app: Express, { guard, child, parse, parentName }: {
  guard: (fn: (req: Request, res: Response) => Promise<unknown>) => RequestHandler[];
  child: (req: Request, res: Response) => Promise<unknown>;
  parse: Parse;
  parentName: (res: Response) => string;
}) {
  const kid = async (req: Request, res: Response) => (await child(req, res)) as Kid;

  /* meetings with the class teacher */
  const meetingsFor = async (s: Kid) => {
    const rows = (await Meeting.find({ classKey: classOf(s), $and: [upcoming(), { $or: [{ studentId: null }, { studentId: s.id }] }] }, NO_ID).sort({ date: 1, start: 1 }).lean()) as { id: string; staffId: string; date: string; start: string; end: string; studentId: string | null; note?: string }[];
    const teacher = (await Staff.findOne({ classTeacherOf: classOf(s) }, NO_ID).lean()) as { name: string } | null;
    const view = (m: (typeof rows)[number]) => ({ id: m.id, date: m.date, start: m.start, end: m.end, note: m.studentId ? m.note || "" : "" });
    const mine = rows.find((m) => m.studentId === s.id);
    return { teacher: teacher?.name ?? "", booked: mine ? view(mine) : null, open: rows.filter((m) => !m.studentId).map(view) };
  };
  app.get("/students/:id/meetings", ...guard(async (req, res) => { res.json(await meetingsFor(await kid(req, res))); }));
  app.post("/students/:id/meetings/:slot", ...guard(async (req, res) => {
    const s = await kid(req, res);
    const b = parse(z.object({ note: z.string().trim().max(200).default("") }), req.body ?? {});
    if (await Meeting.findOne({ studentId: s.id, ...upcoming() }).lean()) throw new HttpError(400, "You already have a meeting booked. Cancel it first to pick another time.");
    // The filter makes this atomic: two parents cannot take the same slot.
    const got = await Meeting.findOneAndUpdate({ id: req.params.slot, classKey: classOf(s), studentId: null, ...upcoming() }, { $set: { studentId: s.id, note: b.note, bookedAt: new Date().toISOString() } });
    if (!got) throw new HttpError(409, "That time was just taken. Please choose another.");
    res.status(201).json(await meetingsFor(s));
  }));
  app.delete("/students/:id/meetings/:slot", ...guard(async (req, res) => {
    const s = await kid(req, res);
    const out = await Meeting.updateOne({ id: req.params.slot, studentId: s.id, ...upcoming() }, { $set: { studentId: null, note: "" }, $unset: { bookedAt: 1 } });
    if (!out.matchedCount) throw new HttpError(404, "Booking not found.");
    res.json(await meetingsFor(s));
  }));

  /* gate passes */
  const PassBody = z.object({ date: Day, time: Time, pickupBy: z.string().trim().min(3, "Enter who will collect your child.").max(60), relation: z.string().trim().min(2).max(30), reason: z.string().trim().min(3, "Give a short reason.").max(200) });
  const passView = { _id: 0, studentId: 0, classKey: 0 } as const;
  app.get("/students/:id/gatepasses", ...guard(async (req, res) => {
    const s = await kid(req, res);
    res.json(await GatePass.find({ studentId: s.id }, passView).sort({ date: -1, createdAt: -1 }).limit(20).lean());
  }));
  app.post("/students/:id/gatepasses", ...guard(async (req, res) => {
    const s = await kid(req, res), b = parse(PassBody, req.body), now = istNow();
    if (b.date < now.date) throw new HttpError(400, "Choose today or a later date.");
    if (isWeekend(b.date)) throw new HttpError(400, "There is no school on Saturday or Sunday.");
    if (await GatePass.findOne({ studentId: s.id, date: b.date, status: { $in: ["pending", "approved"] } }).lean()) throw new HttpError(400, "There is already a gate pass for that day.");
    const p = { id: newId("gp"), studentId: s.id, classKey: classOf(s), ...b, status: "pending", createdAt: new Date().toISOString() };
    await GatePass.create(p);
    const { studentId: _s, classKey: _c, ...out } = p;
    res.status(201).json(out);
  }));
  app.delete("/students/:id/gatepasses/:pass", ...guard(async (req, res) => {
    const s = await kid(req, res);
    const out = await GatePass.updateOne({ id: req.params.pass, studentId: s.id, status: { $in: ["pending", "approved"] } }, { $set: { status: "cancelled" }, $unset: { code: 1 } });
    if (!out.matchedCount) throw new HttpError(404, "Gate pass not found.");
    res.status(204).end();
  }));

  /* consent slips */
  app.get("/students/:id/consents", ...guard(async (req, res) => {
    const s = await kid(req, res), today = istNow().date;
    const list = (await Consent.find({ grades: String(s.grade) }, NO_ID).sort({ deadline: -1 }).limit(30).lean()) as unknown as { id: string; title: string; body: string; eventDate?: string; deadline: string }[];
    const replies = (await ConsentReply.find({ studentId: s.id, consentId: { $in: list.map((c) => c.id) } }, NO_ID).lean()) as unknown as { consentId: string; answer: string; by: string; at: string }[];
    res.json(list.map((c) => { const r = replies.find((x) => x.consentId === c.id); return { id: c.id, title: c.title, body: c.body, eventDate: c.eventDate, deadline: c.deadline, open: c.deadline >= today, answer: r?.answer ?? null, answeredBy: r?.by ?? "", answeredAt: r?.at ?? "" }; }));
  }));
  app.post("/students/:id/consents/:consent", ...guard(async (req, res) => {
    const s = await kid(req, res);
    const b = parse(z.object({ answer: z.enum(["yes", "no"]) }), req.body);
    const c = (await Consent.findOne({ id: req.params.consent, grades: String(s.grade) }, NO_ID).lean()) as { id: string; deadline: string } | null;
    if (!c) throw new HttpError(404, "Consent slip not found.");
    if (c.deadline < istNow().date) throw new HttpError(400, "The last day to reply has passed. Please contact the school office.");
    await ConsentReply.updateOne({ consentId: c.id, studentId: s.id }, { $set: { answer: b.answer, by: parentName(res), at: new Date().toISOString() } }, { upsert: true });
    res.json({ ok: true });
  }));
}

export function mountTeacherRequests(r: Router, { me, wrap, parse, audit }: { me: (res: Response) => Record<string, unknown>; wrap: Wrap; parse: Parse; audit: Audit }) {
  const myClass = (res: Response) => {
    const c = me(res).classTeacherOf as string | undefined;
    if (!c) throw new HttpError(403, "Only class teachers can do this.");
    return c;
  };

  r.get("/meetings", wrap(async (_req, res) => {
    const rows = (await Meeting.find({ staffId: me(res).id, ...upcoming() }, NO_ID).sort({ date: 1, start: 1 }).lean()) as { studentId: string | null }[];
    const kids = await studentsById(rows.map((m) => m.studentId).filter(Boolean) as string[]);
    res.json(rows.map((m) => ({ ...(m as object), student: m.studentId ? kids.get(m.studentId) ?? null : null })));
  }));
  r.post("/meetings", wrap(async (req, res) => {
    const cls = myClass(res);
    const b = parse(z.object({ date: Day, from: Time, to: Time, minutes: z.coerce.number().int().min(5).max(60) }), req.body), now = istNow();
    if (b.date < now.date) throw new HttpError(400, "Choose today or a later date.");
    if (isWeekend(b.date)) throw new HttpError(400, "There is no school on Saturday or Sunday.");
    if (mins(b.to) - mins(b.from) < b.minutes) throw new HttpError(400, "The end time must leave room for at least one meeting.");
    const slots = [];
    for (let t = mins(b.from); t + b.minutes <= mins(b.to); t += b.minutes) slots.push({ id: newId("mt"), staffId: me(res).id, classKey: cls, date: b.date, start: hhmm(t), end: hhmm(t + b.minutes), studentId: null });
    if (slots.length > 40) throw new HttpError(400, "That is more than 40 meetings. Shorten the time range.");
    const taken = (await Meeting.find({ staffId: me(res).id, date: b.date }, NO_ID).lean()) as unknown as { start: string; end: string }[];
    const free = slots.filter((s) => !taken.some((x) => s.start < x.end && x.start < s.end));
    if (!free.length) throw new HttpError(400, "You already have slots at those times.");
    try { await Meeting.insertMany(free, { ordered: false }); } catch (e) { if (!duplicate(e)) throw e; }
    await audit(res, "meeting.create", cls, { date: b.date, slots: free.length });
    res.status(201).json({ added: free.length, skipped: slots.length - free.length });
  }));
  r.delete("/meetings/:id", wrap(async (req, res) => {
    const out = await Meeting.deleteOne({ id: req.params.id, staffId: me(res).id });
    if (!out.deletedCount) throw new HttpError(404, "Meeting slot not found.");
    await audit(res, "meeting.delete", String(req.params.id));
    res.status(204).end();
  }));

  r.get("/gatepasses", wrap(async (req, res) => {
    const cls = myClass(res);
    const filter = req.query.status === "all" ? {} : { status: "pending", date: { $gte: istNow().date } };
    const rows = (await GatePass.find({ classKey: cls, ...filter }, { _id: 0, code: 0 }).sort({ date: -1, createdAt: -1 }).limit(100).lean()) as unknown as { studentId: string }[];
    const kids = await studentsById(rows.map((p) => p.studentId));
    res.json(rows.map((p) => ({ ...(p as object), student: kids.get(p.studentId) ?? null })));
  }));
  r.patch("/gatepasses/:id", wrap(async (req, res) => {
    const cls = myClass(res);
    const { status } = parse(z.object({ status: z.enum(["approved", "declined"]) }), req.body);
    const out = await GatePass.updateOne({ id: req.params.id, classKey: cls, status: "pending" },
      { $set: { status, decidedBy: me(res).name, decidedAt: new Date().toISOString(), ...(status === "approved" ? { code: String(crypto.randomInt(100000, 1000000)) } : {}) } });
    if (!out.matchedCount) throw new HttpError(404, "This request was already handled or cancelled.");
    await audit(res, "gatepass." + (status === "approved" ? "approve" : "decline"), String(req.params.id));
    res.json({ ok: true });
  }));
}

export function mountAdminRequests(r: Router, { wrap, parse, audit }: { wrap: Wrap; parse: Parse; audit: Audit }) {
  r.get("/gatepasses", wrap(async (req, res) => {
    const date = req.query.date ? parse(Day, req.query.date) : istNow().date;
    const rows = (await GatePass.find({ date, status: { $ne: "cancelled" } }, { _id: 0, code: 0 }).sort({ time: 1 }).lean()) as unknown as { studentId: string }[];
    const kids = await studentsById(rows.map((p) => p.studentId));
    res.json(rows.map((p) => ({ ...(p as object), student: kids.get(p.studentId) ?? null })));
  }));
  /* The gate never sees the code in the list: the person collecting has to show it. */
  r.post("/gatepasses/:id/collect", wrap(async (req, res) => {
    const { code } = parse(z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter the 6 digit code.") }), req.body);
    const p = (await GatePass.findOne({ id: req.params.id }, NO_ID).lean()) as { status: string; code?: string; date: string } | null;
    if (!p || p.status !== "approved") throw new HttpError(404, "There is no approved pass to collect.");
    if (p.date !== istNow().date) throw new HttpError(400, "This pass is for a different day.");
    if (p.code !== code) throw new HttpError(400, "That code does not match. Do not release the child.");
    await GatePass.updateOne({ id: req.params.id }, { $set: { status: "collected", collectedAt: new Date().toISOString() } });
    await audit(res, "gatepass.collect", String(req.params.id));
    res.json({ ok: true });
  }));

  const ConsentBody = z.object({ title: z.string().trim().min(3).max(100), body: z.string().trim().min(10).max(1500), eventDate: Day.optional(), deadline: Day, grades: z.array(z.string().regex(/^([1-9]|1[0-2])$/)).min(1, "Choose at least one class.") });
  r.get("/consents", wrap(async (_req, res) => {
    const list = (await Consent.find({}, NO_ID).sort({ createdAt: -1 }).limit(50).lean()) as unknown as { id: string; grades: string[] }[];
    res.json(await Promise.all(list.map(async (c) => ({ ...(c as object),
      yes: await ConsentReply.countDocuments({ consentId: c.id, answer: "yes" }), no: await ConsentReply.countDocuments({ consentId: c.id, answer: "no" }),
      total: await Student.countDocuments({ grade: { $in: c.grades } }) }))));
  }));
  r.get("/consents/:id/replies", wrap(async (req, res) => {
    const c = (await Consent.findOne({ id: req.params.id }, NO_ID).lean()) as { id: string; grades: string[] } | null;
    if (!c) throw new HttpError(404, "Consent slip not found.");
    const kids = (await Student.find({ grade: { $in: c.grades } }, NO_ID).lean()) as unknown as Kid[];
    const replies = new Map(((await ConsentReply.find({ consentId: c.id }, NO_ID).lean()) as unknown as { studentId: string; answer: string; by: string }[]).map((x) => [x.studentId, x]));
    res.json(kids.map((s) => ({ name: s.name, admissionNo: s.admissionNo, classKey: classOf(s), answer: replies.get(s.id)?.answer ?? null, by: replies.get(s.id)?.by ?? "" }))
      .sort((a, b) => a.classKey.localeCompare(b.classKey, "en", { numeric: true }) || a.name.localeCompare(b.name)));
  }));
  r.post("/consents", wrap(async (req, res) => {
    const b = parse(ConsentBody, req.body);
    if (b.deadline < istNow().date) throw new HttpError(400, "The reply date has already passed.");
    const c = { id: newId("cs"), ...b, createdAt: new Date().toISOString() };
    await Consent.create(c);
    await audit(res, "consent.create", c.id, { title: b.title });
    res.status(201).json(c);
  }));
  r.delete("/consents/:id", wrap(async (req, res) => {
    const out = await Consent.deleteOne({ id: req.params.id });
    if (!out.deletedCount) throw new HttpError(404, "Consent slip not found.");
    await ConsentReply.deleteMany({ consentId: req.params.id });
    await audit(res, "consent.delete", String(req.params.id));
    res.status(204).end();
  }));
}
