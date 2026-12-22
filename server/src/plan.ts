/** Timetable, teacher leave and substitute cover. Mounted on both the admin and the teacher routers. */
import crypto from "node:crypto";
import type { NextFunction, Request, Response, Router } from "express";
import { z } from "zod";
import { DAY_NAMES, PERIOD_TIMES, REGULAR_PERIODS, SCHOOL_DAYS, periodsFor } from "../../src/lib/schedule";
import { HttpError } from "./errors";
import { Admin, Cover, Doc, Period, Staff, StaffLeave, StaffNotice } from "./models";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Wrap = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => void;
type Parse = <T extends z.ZodTypeAny>(schema: T, body: unknown) => z.infer<T>;
type Audit = (res: Response, action: string, target: string, detail?: unknown) => unknown;
const NO_ID = { _id: 0 } as const;
const rid = (p: string) => p + crypto.randomBytes(5).toString("hex");
const DateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date");
const ClassKey = z.string().regex(/^(1[0-2]|[1-9])-[A-F]$/, "Use a class like 9-B");
export { DAY_NAMES };
const NO_COVER_DEPTS = ["Robotics", "Library"]; // these periods are not substituted
const LEADERS = ["Principal", "Vice Principal"];

export const weekday = (date: string) => new Date(date + "T00:00:00Z").getUTCDay(); // 0 = Sunday
export const gradeOf = (classKey: string) => Number(classKey.split("-")[0]);
const isLeader = (s: Row) => (s.titles ?? []).some((t: string) => LEADERS.includes(t));
/** The school runs Monday to Friday, 9 periods, plus the Special class (period 10) for Class 9 and above. */
export const config = async () => ({ days: SCHOOL_DAYS, periods: REGULAR_PERIODS, special: REGULAR_PERIODS + 1, times: PERIOD_TIMES });

/** Grades a staff member is section head for, read from their titles ("Classes 3 to 5", "Classes 1 and 2"). */
export function sectionGrades(s: Row): number[] {
  const out = new Set<number>();
  for (const t of (s.titles ?? []) as string[]) {
    if (/^Primary Head Teacher/i.test(t)) for (let g = 1; g <= 5; g++) out.add(g);
    if (!/Section Head/i.test(t)) continue;
    const m = /Classes (\d+) (?:and|to) (\d+)/i.exec(t);
    if (m) for (let g = Number(m[1]); g <= Number(m[2]); g++) out.add(g);
  }
  return [...out];
}
/** The HoD who approves this teacher's leave, or null when the vice principal's office does it. */
export async function approverFor(st: Row): Promise<string> {
  const heads = (await Staff.find({ titles: { $regex: "^Head of ", $options: "i" } }, NO_ID).lean()) as Row[];
  const dept = String(st.department ?? "").toLowerCase();
  const hod = heads.find((h) => h.id !== st.id && (h.titles as string[]).some((t) => { const x = t.replace(/^Head of /i, "").split(";")[0].trim().toLowerCase(); return x === dept || (dept && x.includes(dept)); }));
  if (!hod) return "admin";
  return (await Admin.exists({ staffId: hod.id, disabled: { $ne: true } })) ? hod.id : "admin";
}
export const notify = (staffId: string, title: string, body: string) => StaffNotice.create({ id: rid("sn-"), staffId, title, body, at: new Date(), read: false });
const fmt = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

/** Everything a section head needs for one date: slots without a teacher, and who is free in each period. */
export async function coverBoard(date: string, grades?: number[]) {
  const wd = weekday(date), cfg = await config();
  if (wd < 1 || wd > cfg.days) return { date, closed: true, slots: [], free: {} as Record<number, Row[]> };
  const leaves = (await StaffLeave.find({ status: "approved", from: { $lte: date }, to: { $gte: date } }, NO_ID).lean()) as Row[];
  const absent = new Set(leaves.map((l) => l.staffId));
  const staff = (await Staff.find({}, NO_ID).lean()) as Row[], byId = new Map(staff.map((s) => [s.id, s]));
  const cells = (await Period.find({ day: wd }, NO_ID).lean()) as Row[];
  const covers = (await Cover.find({ date }, NO_ID).lean()) as Row[];
  const slots = cells.filter((c) => absent.has(c.staffId) && !NO_COVER_DEPTS.includes(byId.get(c.staffId)?.department) && (!grades || grades.includes(gradeOf(c.classKey))))
    .sort((a, b) => a.period - b.period || a.classKey.localeCompare(b.classKey)).map((c) => {
      const cv = covers.find((x) => x.period === c.period && x.classKey === c.classKey && x.absentStaffId === c.staffId);
      return { period: c.period, classKey: c.classKey, subject: c.subject, absent: { id: c.staffId, name: byId.get(c.staffId)?.name }, cover: cv ? { id: cv.id, staffId: cv.subStaffId, name: byId.get(cv.subStaffId)?.name } : null };
    });
  const free: Record<number, Row[]> = {};
  for (const p of new Set(slots.filter((s) => !s.cover).map((s) => s.period))) {
    const busy = new Set([...cells.filter((c) => c.period === p).map((c) => c.staffId), ...covers.filter((c) => c.period === p).map((c) => c.subStaffId)]);
    free[p] = staff.filter((s) => !isLeader(s) && !absent.has(s.id) && !busy.has(s.id))
      .map((s) => ({ id: s.id, name: s.name, department: s.department }));
  }
  return { date, closed: false, slots, free };
}

async function assignCover(date: string, period: number, classKey: string, absentStaffId: string, subStaffId: string, byName: string, allowedGrades?: number[]) {
  const board = await coverBoard(date, allowedGrades);
  const slot = board.slots.find((s) => s.period === period && s.classKey === classKey && s.absent.id === absentStaffId);
  if (!slot) throw new HttpError(400, "That period does not need cover, or it is not in your section.");
  if (slot.cover) throw new HttpError(409, `${slot.cover.name} is already covering this period.`);
  if (!board.free[period]?.some((f) => f.id === subStaffId)) throw new HttpError(409, "That teacher is not free in this period.");
  const id = rid("cv-");
  try { await Cover.create({ id, date, period, classKey, absentStaffId: slot.absent.id, subStaffId, by: byName, at: new Date() }); }
  catch { throw new HttpError(409, "Someone just assigned cover for this period. Refresh and check."); }
  await notify(subStaffId, "Cover duty", `${fmt(date)}, period ${period}, class ${classKey}: please cover for ${slot.absent.name} (${slot.subject}).`);
  const ct = (await Staff.findOne({ classTeacherOf: classKey }, NO_ID).lean()) as Row | null;
  if (ct && ct.id !== subStaffId) await notify(ct.id, "Cover arranged", `${fmt(date)}, period ${period}: ${(await Staff.findOne({ id: subStaffId }).lean() as Row).name} covers ${classKey} for ${slot.absent.name}.`);
  return id;
}

/** Tell every section head whose grades the teacher teaches that the teacher is on leave. */
async function tellSectionHeads(l: Row) {
  const st = (await Staff.findOne({ id: l.staffId }, NO_ID).lean()) as Row | null; if (!st) return;
  const grades = new Set<number>((await Period.find({ staffId: st.id }, { classKey: 1 }).lean() as Row[]).map((p) => gradeOf(p.classKey)));
  if (!grades.size) for (const c of (st.classes ?? []) as string[]) grades.add(gradeOf(c));
  const heads = ((await Staff.find({ titles: { $regex: "Section Head|Primary Head", $options: "i" } }, NO_ID).lean()) as Row[]).filter((h) => sectionGrades(h).some((g) => grades.has(g)) && h.id !== st.id);
  const range = l.from === l.to ? fmt(l.from) : `${fmt(l.from)} to ${fmt(l.to)}`;
  for (const h of heads) await notify(h.id, "Teacher on leave", `${st.name} is on leave ${range}. Open Cover to arrange substitutes.`);
}

const LeaveBody = z.object({ from: DateStr, to: DateStr, reason: z.string().trim().min(3, "Say why you need leave").max(200) });

export function mountAdminPlan(r: Router, { wrap, parse, audit, esc }: { wrap: Wrap; parse: Parse; audit: Audit; esc: (s: string) => string }) {
  r.get("/timetable/config", wrap(async (_q, res) => { res.json(await config()); }));
  r.get("/timetable/class/:key", wrap(async (req, res) => { res.json(await Period.find({ classKey: parse(ClassKey, req.params.key) }, NO_ID).lean()); }));
  r.get("/timetable/staff/:id", wrap(async (req, res) => { res.json(await Period.find({ staffId: req.params.id }, NO_ID).sort({ day: 1, period: 1 }).lean()); }));
  const setCell = async (classKey: string, day: number, period: number, subject: string, staffId: string) => {
    const cfg = await config();
    if (day < 1 || day > cfg.days || period < 1 || period > periodsFor(gradeOf(classKey))) throw new HttpError(400, period > REGULAR_PERIODS ? "Only Class 9 and above have a Special class period." : "That day or period is outside the school timetable.");
    if (!(await Staff.exists({ id: staffId }))) throw new HttpError(400, "That teacher does not exist.");
    const clash = (await Period.findOne({ staffId, day, period, $nor: [{ classKey, subject }] }).lean()) as Row | null;
    if (clash) throw new HttpError(409, `That teacher is already teaching ${clash.classKey} in period ${period} on ${DAY_NAMES[day]}.`);
    await Period.updateOne({ classKey, day, period, subject }, { $set: { staffId } }, { upsert: true });
  };
  r.put("/timetable/class/:key/:day/:period", wrap(async (req, res) => {
    const b = parse(z.object({ subject: z.string().trim().min(2).max(40), staffId: z.string().max(20) }), req.body);
    await setCell(parse(ClassKey, req.params.key), Number(req.params.day), Number(req.params.period), b.subject, b.staffId);
    res.json({ ok: true });
  }));
  r.delete("/timetable/class/:key/:day/:period", wrap(async (req, res) => {
    const subject = String(req.query.subject ?? "");
    await Period.deleteMany({ classKey: parse(ClassKey, req.params.key), day: Number(req.params.day), period: Number(req.params.period), ...(subject ? { subject } : {}) }); res.status(204).end();
  }));
  r.post("/timetable/class/:key/copy-day", wrap(async (req, res) => {
    const b = parse(z.object({ from: z.number().int().min(1).max(6), to: z.array(z.number().int().min(1).max(6)).min(1).max(5) }), req.body);
    const key = parse(ClassKey, req.params.key), src = (await Period.find({ classKey: key, day: b.from }, NO_ID).lean()) as Row[];
    let done = 0; const skipped: string[] = [];
    for (const d of b.to.filter((x) => x !== b.from)) for (const c of src) { try { await setCell(key, d, c.period, c.subject, c.staffId); done++; } catch (e) { skipped.push(`${DAY_NAMES[d]} period ${c.period}: ${(e as Error).message}`); } }
    await audit(res, "timetable.copy", key, { done, skipped: skipped.length }); res.json({ done, skipped });
  }));
  /** CSV rows: class, day (Mon..Sat or 1..6), period, subject, teacher (name or staff id). */
  r.post("/timetable/import", wrap(async (req, res) => {
    const b = parse(z.object({ rows: z.array(z.object({ class: z.string(), day: z.string(), period: z.string(), subject: z.string(), teacher: z.string() })).min(1).max(5000) }), req.body);
    const staff = (await Staff.find({}, NO_ID).lean()) as Row[];
    const days = ["", "mon", "tue", "wed", "thu", "fri", "sat"]; let done = 0; const errors: string[] = [];
    for (const [i, row] of b.rows.entries()) {
      try {
        const key = ClassKey.parse(row.class.trim().toUpperCase().replace(/\s+/g, ""));
        const d = /^\d$/.test(row.day.trim()) ? Number(row.day) : days.indexOf(row.day.trim().slice(0, 3).toLowerCase());
        const t = row.teacher.trim().toLowerCase(), st = staff.find((s) => s.id.toLowerCase() === t) ?? staff.find((s) => s.name.toLowerCase() === t);
        if (!st) throw new Error(`no teacher called "${row.teacher}"`);
        if (d < 1) throw new Error("day not understood");
        await setCell(key, d, Number(row.period), row.subject.trim(), st.id); done++;
      } catch (e) { errors.push(`Row ${i + 1}: ${e instanceof z.ZodError ? e.issues[0].message : (e as Error).message}`); }
    }
    await audit(res, "timetable.import", "csv", { done, errors: errors.length }); res.json({ done, errors: errors.slice(0, 30), moreErrors: Math.max(0, errors.length - 30) });
  }));

  // teacher leave routed to the vice principal's office, or any leave on request
  r.get("/staff-leaves", wrap(async (req, res) => {
    const status = String(req.query.status ?? "pending");
    const list = (await StaffLeave.find({ ...(status === "all" ? {} : { status }), ...(req.query.mine === "1" ? { approver: "admin" } : {}) }, NO_ID).sort({ createdAt: -1 }).limit(200).lean()) as Row[];
    const staff = new Map(((await Staff.find({ id: { $in: list.map((l) => l.staffId) } }, NO_ID).lean()) as Row[]).map((s) => [s.id, s]));
    res.json(list.map((l) => ({ ...l, staff: { name: staff.get(l.staffId)?.name, department: staff.get(l.staffId)?.department } })));
  }));
  r.patch("/staff-leaves/:id", wrap(async (req, res) => {
    const b = parse(z.object({ status: z.enum(["approved", "declined"]) }), req.body);
    const l = (await StaffLeave.findOne({ id: req.params.id }).lean()) as Row | null;
    if (!l) throw new HttpError(404, "Leave request not found.");
    if (l.status !== "pending") throw new HttpError(409, "This request was already " + l.status + ".");
    await StaffLeave.updateOne({ id: l.id }, { status: b.status, decidedBy: "Vice Principal's office", decidedAt: new Date() });
    await notify(l.staffId, "Leave " + b.status, `Your leave ${fmt(l.from)}${l.to !== l.from ? " to " + fmt(l.to) : ""} was ${b.status}.`);
    if (b.status === "approved") await tellSectionHeads(l);
    await audit(res, "staffleave." + b.status, l.id, { staffId: l.staffId }); res.json({ ok: true });
  }));
  r.get("/cover", wrap(async (req, res) => { res.json(await coverBoard(parse(DateStr, req.query.date))); }));
  r.post("/cover", wrap(async (req, res) => {
    const b = parse(z.object({ date: DateStr, period: z.number().int().min(1).max(10), classKey: ClassKey, absentStaffId: z.string().max(20), staffId: z.string().max(20) }), req.body);
    const id = await assignCover(b.date, b.period, b.classKey, b.absentStaffId, b.staffId, "Office");
    await audit(res, "cover.assign", id, b); res.status(201).json({ id });
  }));
  r.delete("/cover/:id", wrap(async (req, res) => { await Cover.deleteOne({ id: req.params.id }); await audit(res, "cover.remove", String(req.params.id)); res.status(204).end(); }));
  void esc;
}

export function mountTeacherPlan(r: Router, { me, wrap, parse, audit }: { me: (res: Response) => Row; wrap: Wrap; parse: Parse; audit: Audit }) {
  r.get("/timetable", wrap(async (_q, res) => { res.json({ config: await config(), cells: await Period.find({ staffId: me(res).id }, NO_ID).lean() }); }));
  r.get("/my-leaves", wrap(async (_q, res) => { res.json(await StaffLeave.find({ staffId: me(res).id }, NO_ID).sort({ createdAt: -1 }).limit(50).lean()); }));
  r.post("/my-leaves", wrap(async (req, res) => {
    const b = parse(LeaveBody, req.body), st = me(res);
    if (b.to < b.from) throw new HttpError(400, "The last day cannot be before the first day.");
    if (b.from < new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })) throw new HttpError(400, "Leave must start today or later. Ask the office for earlier dates.");
    if ((new Date(b.to).getTime() - new Date(b.from).getTime()) / 86400000 > 60) throw new HttpError(400, "That is longer than 60 days. Speak to the office.");
    if (await StaffLeave.exists({ staffId: st.id, status: { $in: ["pending", "approved"] }, from: { $lte: b.to }, to: { $gte: b.from } })) throw new HttpError(409, "You already have leave on some of those dates.");
    const approver = await approverFor(st), id = rid("sl-");
    await StaffLeave.create({ id, staffId: st.id, ...b, status: "pending", approver, createdAt: new Date() });
    if (approver !== "admin") await notify(approver, "Leave request", `${st.name} has asked for leave ${fmt(b.from)}${b.to !== b.from ? " to " + fmt(b.to) : ""}.`);
    await audit(res, "staffleave.apply", id, { approver }); res.status(201).json({ id, approver });
  }));
  r.delete("/my-leaves/:id", wrap(async (req, res) => {
    const out = await StaffLeave.deleteOne({ id: req.params.id, staffId: me(res).id, status: "pending" });
    if (!out.deletedCount) throw new HttpError(404, "Only a request that is still waiting can be withdrawn."); res.status(204).end();
  }));
  r.get("/staff-leaves", wrap(async (req, res) => {
    const status = String(req.query.status ?? "pending");
    const list = (await StaffLeave.find({ approver: me(res).id, ...(status === "all" ? {} : { status }) }, NO_ID).sort({ createdAt: -1 }).limit(100).lean()) as Row[];
    const staff = new Map(((await Staff.find({ id: { $in: list.map((l) => l.staffId) } }, NO_ID).lean()) as Row[]).map((s) => [s.id, s]));
    res.json(list.map((l) => ({ ...l, staff: { name: staff.get(l.staffId)?.name, department: staff.get(l.staffId)?.department } })));
  }));
  r.patch("/staff-leaves/:id", wrap(async (req, res) => {
    const b = parse(z.object({ status: z.enum(["approved", "declined"]) }), req.body);
    const l = (await StaffLeave.findOne({ id: req.params.id }).lean()) as Row | null;
    if (!l || l.approver !== me(res).id) throw new HttpError(404, "Leave request not found.");
    if (l.status !== "pending") throw new HttpError(409, "This request was already " + l.status + ".");
    await StaffLeave.updateOne({ id: l.id }, { status: b.status, decidedBy: me(res).name + " (HoD)", decidedAt: new Date() });
    await notify(l.staffId, "Leave " + b.status, `Your leave ${fmt(l.from)}${l.to !== l.from ? " to " + fmt(l.to) : ""} was ${b.status} by ${me(res).name}.`);
    if (b.status === "approved") await tellSectionHeads(l);
    await audit(res, "staffleave." + b.status, l.id, { staffId: l.staffId }); res.json({ ok: true });
  }));
  const heads = (res: Response) => { const g = sectionGrades(me(res)); if (!g.length) throw new HttpError(403, "Only section heads arrange cover."); return g; };
  r.get("/cover", wrap(async (req, res) => { res.json(await coverBoard(parse(DateStr, req.query.date), heads(res))); }));
  r.post("/cover", wrap(async (req, res) => {
    const g = heads(res), b = parse(z.object({ date: DateStr, period: z.number().int().min(1).max(10), classKey: ClassKey, absentStaffId: z.string().max(20), staffId: z.string().max(20) }), req.body);
    const id = await assignCover(b.date, b.period, b.classKey, b.absentStaffId, b.staffId, me(res).name, g); await audit(res, "cover.assign", id, b); res.status(201).json({ id });
  }));
  r.delete("/cover/:id", wrap(async (req, res) => {
    const g = heads(res), cv = (await Cover.findOne({ id: req.params.id }).lean()) as Row | null;
    if (!cv || !g.includes(gradeOf(cv.classKey))) throw new HttpError(404, "Cover not found.");
    await Cover.deleteOne({ id: cv.id }); await audit(res, "cover.remove", cv.id); res.status(204).end();
  }));
  r.get("/duties", wrap(async (_q, res) => {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const list = (await Cover.find({ subStaffId: me(res).id, date: { $gte: today } }, NO_ID).sort({ date: 1, period: 1 }).limit(30).lean()) as Row[];
    const names = new Map(((await Staff.find({ id: { $in: list.map((c) => c.absentStaffId) } }, NO_ID).lean()) as Row[]).map((s) => [s.id, s.name]));
    res.json(list.map((c) => ({ ...c, absentName: names.get(c.absentStaffId) })));
  }));
  r.get("/notices", wrap(async (_q, res) => { res.json(await StaffNotice.find({ staffId: me(res).id }, NO_ID).sort({ at: -1 }).limit(30).lean()); }));
  r.post("/notices/read", wrap(async (_q, res) => { await StaffNotice.updateMany({ staffId: me(res).id, read: false }, { read: true }); res.json({ ok: true }); }));
}
