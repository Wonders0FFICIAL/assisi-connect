/** School office modules: fees, bus routes and photo albums. Mounted on the admin router. */
import crypto from "node:crypto";
import type { NextFunction, Request, Response, Router } from "express";
import { z } from "zod";
import { today } from "../../src/lib/dates";
import { HttpError } from "./errors";
import { Album, Doc, Notification, Route, Student, StudentData } from "./models";
import { buildFees, emptyRecord, fromStored, toStored, type FeeRecord } from "./fees";

type Ctx = {
  wrap: (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => void;
  parse: <T extends z.ZodTypeAny>(schema: T, body: unknown) => z.infer<T>;
  audit: (res: Response, action: string, target: string, detail?: unknown) => unknown;
  esc: (s: string) => string;
};
const NO_ID = { _id: 0 } as const;
const GRADES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] as const;
const Date_ = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date");
const PhotoUrl = z.string().regex(/^\/files\/[a-f0-9]{32}\/[^/]+$/, "That photo link is not valid");
const rid = (p: string) => p + crypto.randomBytes(5).toString("hex");
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const PlanBody = z.array(z.object({
  title: z.string().trim().min(2, "Name each instalment").max(40),
  amount: z.coerce.number().int("Enter whole rupees").min(1, "Enter an amount").max(1_000_000),
  dueDate: Date_,
})).min(1, "Add at least one instalment").max(12);

export const saveFee = async (studentId: string, rec: FeeRecord) => { await StudentData.updateOne({ studentId, kind: "fees" }, { $set: { data: toStored(rec) } }, { upsert: true }); };
export const loadFee = async (studentId: string): Promise<FeeRecord> => fromStored((await StudentData.findOne({ studentId, kind: "fees" }).lean() as Row | null)?.data);
const withIds = (plan: z.infer<typeof PlanBody>) => plan.map((p, i) => ({ id: `i${i + 1}`, ...p }));

/** Used when a student is added: copy the class's fee plan if the office has set one. */
export async function applyStructureTo(studentId: string, grade: string) {
  const st = (await Doc.findOne({ key: "feeStructure" }).lean() as Row | null)?.data as Record<string, FeeRecord["plan"]> | undefined;
  if (st?.[grade]?.length) await saveFee(studentId, { plan: st[grade], receipts: [] });
}

const MODES = ["Cash", "UPI", "Cheque", "Net Banking", "Card", "Bank transfer"] as const;
const clock = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
const istMinutes = () => { const d = new Date(Date.now() + 5.5 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
const mins = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

/** What the parent app shows for a student on a route. */
export function transportFor(route: Row, stopName?: string) {
  const now = istMinutes();
  const stops = (route.stops as { name: string; time: string }[]) ?? [];
  const nextIdx = stops.findIndex((s) => mins(s.time) >= now);
  return {
    route: route.name, busNo: route.busNo, status: route.status ?? "On time", notice: route.notice || undefined,
    attendant: route.attendant ?? { name: "", phone: "" },
    stops: stops.map((s, i) => ({ name: s.name, time: clock(s.time), state: nextIdx === -1 || i < nextIdx ? "done" : i === nextIdx ? "next" : "upcoming", mine: s.name === stopName || undefined })),
  };
}

export function mountOffice(r: Router, { wrap, parse, audit, esc }: Ctx) {
  /* ---------- fees ---------- */
  r.get("/fees", wrap(async (req, res) => {
    const q = String(req.query.q ?? "").trim().slice(0, 40), grade = String(req.query.grade ?? "");
    const filter: Row = {};
    if (grade) filter.grade = grade;
    if (q) filter.$or = [{ name: { $regex: esc(q), $options: "i" } }, { admissionNo: { $regex: "^" + esc(q), $options: "i" } }];
    const page = Math.max(1, Number(req.query.page) || 1);
    const [found, total] = await Promise.all([Student.find(filter, NO_ID).sort({ grade: 1, section: 1, rollNo: 1 }).skip((page - 1) * 50).limit(50).lean() as Promise<Row[]>, Student.countDocuments(filter)]);
    const recs = (await StudentData.find({ studentId: { $in: found.map((s) => s.id) }, kind: "fees" }, NO_ID).lean()) as Row[];
    res.json({ total, page, rows: found.map((s) => {
      const f = buildFees(fromStored(recs.find((x) => x.studentId === s.id)?.data));
      const overdue = f.installments.some((i) => i.status === "overdue");
      return { id: s.id, name: s.name, admissionNo: s.admissionNo, grade: s.grade, section: s.section, total: f.totalAnnual, paid: f.paid, balance: f.totalAnnual - f.paid, state: !f.installments.length ? "none" : f.paid >= f.totalAnnual ? "clear" : overdue ? "overdue" : "pending" };
    }) });
  }));

  r.get("/fees/structure", wrap(async (_req, res) => { res.json((await Doc.findOne({ key: "feeStructure" }).lean() as Row | null)?.data ?? {}); }));
  r.put("/fees/structure", wrap(async (req, res) => {
    const b = parse(z.object({ grades: z.array(z.enum(GRADES)).min(1, "Pick at least one class"), plan: PlanBody }), req.body);
    const plan = withIds(b.plan);
    const cur = ((await Doc.findOne({ key: "feeStructure" }).lean() as Row | null)?.data ?? {}) as Record<string, unknown>;
    for (const g of b.grades) cur[g] = plan;
    await Doc.updateOne({ key: "feeStructure" }, { $set: { data: cur } }, { upsert: true });
    // Payments already entered are kept; only the instalments change.
    const students = (await Student.find({ grade: { $in: b.grades } }, { id: 1 }).lean()) as Row[];
    const existing = (await StudentData.find({ studentId: { $in: students.map((s) => s.id) }, kind: "fees" }).lean()) as Row[];
    await StudentData.bulkWrite(students.map((s) => ({ updateOne: { filter: { studentId: s.id, kind: "fees" }, update: { $set: { data: toStored({ plan, receipts: fromStored(existing.find((x) => x.studentId === s.id)?.data).receipts }) } }, upsert: true } })));
    await audit(res, "fees.structure", b.grades.join(","), { instalments: plan.length, students: students.length });
    res.json({ students: students.length });
  }));

  const feeStudent = async (id: string) => { const s = (await Student.findOne({ id }, NO_ID).lean()) as Row | null; if (!s) throw new HttpError(404, "Student not found."); return s; };
  r.get("/fees/:id", wrap(async (req, res) => {
    const s = await feeStudent(String(req.params.id)); const rec = await loadFee(s.id);
    res.json({ student: { id: s.id, name: s.name, admissionNo: s.admissionNo, grade: s.grade, section: s.section }, plan: rec.plan, receipts: rec.receipts, summary: buildFees(rec) });
  }));
  r.put("/fees/:id/plan", wrap(async (req, res) => {
    const s = await feeStudent(String(req.params.id));
    const plan = withIds(parse(PlanBody, req.body?.plan));
    const rec = await loadFee(s.id); rec.plan = plan; await saveFee(s.id, rec);
    await audit(res, "fees.plan", s.id, { instalments: plan.length });
    res.json(buildFees(rec));
  }));
  r.post("/fees/:id/payments", wrap(async (req, res) => {
    const s = await feeStudent(String(req.params.id));
    const b = parse(z.object({ amount: z.coerce.number().int("Enter whole rupees").min(1, "Enter the amount received").max(1_000_000), mode: z.enum(MODES), ref: z.string().trim().max(40).optional(), date: Date_.optional() }), req.body);
    const rec = await loadFee(s.id);
    if (!rec.plan.length) throw new HttpError(400, "No fees are set for this student yet. Set the class fee structure first.");
    const f = buildFees(rec);
    if (b.amount > f.totalAnnual - f.paid) throw new HttpError(400, `That is more than the balance of ${f.totalAnnual - f.paid}.`);
    const date = b.date ?? today();
    const receipt = { id: rid("rc-"), date, amount: b.amount, mode: b.mode, ref: b.ref || `AVPS-${date.replace(/-/g, "")}-${crypto.randomInt(1000, 9999)}` };
    rec.receipts.push(receipt); await saveFee(s.id, rec);
    await audit(res, "fees.payment", s.id, { amount: b.amount, mode: b.mode, ref: receipt.ref });
    res.status(201).json({ receipt, summary: buildFees(rec) });
  }));
  r.delete("/fees/:id/payments/:rid", wrap(async (req, res) => {
    const s = await feeStudent(String(req.params.id)); const rec = await loadFee(s.id);
    const hit = rec.receipts.find((x) => x.id === req.params.rid);
    if (!hit) throw new HttpError(404, "Receipt not found.");
    rec.receipts = rec.receipts.filter((x) => x !== hit); await saveFee(s.id, rec);
    await audit(res, "fees.payment.remove", s.id, { amount: hit.amount, ref: hit.ref });
    res.json(buildFees(rec));
  }));

  /* ---------- bus routes ---------- */
  const RouteBody = z.object({
    name: z.string().trim().min(3, "Name the route").max(80), busNo: z.string().trim().min(3, "Enter the bus number").max(20),
    attendant: z.object({ name: z.string().trim().max(60), phone: z.string().trim().max(15) }),
    stops: z.array(z.object({ name: z.string().trim().min(2, "Name every stop").max(60), time: z.string().regex(/^\d{2}:\d{2}$/, "Set a time for every stop") })).min(2, "Add at least two stops").max(30),
  });
  r.get("/routes", wrap(async (_req, res) => {
    const list = (await Route.find({}, NO_ID).sort({ name: 1 }).lean()) as Row[];
    const counts = (await Student.aggregate([{ $match: { routeId: { $exists: true, $ne: null } } }, { $group: { _id: "$routeId", n: { $sum: 1 } } }])) as { _id: string; n: number }[];
    res.json(list.map((x) => ({ ...x, riders: counts.find((c) => c._id === x.id)?.n ?? 0 })));
  }));
  r.post("/routes", wrap(async (req, res) => {
    const b = parse(RouteBody, req.body); const id = rid("rt-");
    await Route.create({ id, ...b, status: "On time", notice: "" });
    await audit(res, "route.create", id, { name: b.name });
    res.status(201).json({ id });
  }));
  r.put("/routes/:id", wrap(async (req, res) => {
    const b = parse(RouteBody, req.body);
    const out = await Route.updateOne({ id: req.params.id }, { $set: b });
    if (!out.matchedCount) throw new HttpError(404, "Route not found.");
    await audit(res, "route.update", String(req.params.id), { name: b.name });
    res.json({ ok: true });
  }));
  r.patch("/routes/:id/status", wrap(async (req, res) => {
    const b = parse(z.object({ status: z.enum(["On time", "Delayed", "Not running"]), notice: z.string().trim().max(200).optional() }), req.body);
    const route = (await Route.findOne({ id: req.params.id }).lean()) as Row | null;
    if (!route) throw new HttpError(404, "Route not found.");
    await Route.updateOne({ id: route.id }, { $set: { status: b.status, notice: b.notice ?? "" } });
    if (b.status !== route.status || (b.notice ?? "") !== (route.notice ?? "")) {
      await Notification.create({ id: rid("n-"), kind: "transport", title: b.status === "On time" ? `${route.busNo} is back on time` : `${route.busNo}: ${b.status}`, body: b.notice || `${route.name} is ${b.status.toLowerCase()}.`, at: new Date().toISOString(), href: "/transport", read: false, routeId: route.id });
    }
    await audit(res, "route.status", route.id, { status: b.status });
    res.json({ ok: true });
  }));
  r.delete("/routes/:id", wrap(async (req, res) => {
    const out = await Route.deleteOne({ id: req.params.id });
    if (!out.deletedCount) throw new HttpError(404, "Route not found.");
    await Student.updateMany({ routeId: req.params.id }, { $unset: { routeId: "", stop: "" } });
    await audit(res, "route.delete", String(req.params.id));
    res.status(204).end();
  }));
  r.get("/routes/:id/students", wrap(async (req, res) => { res.json(await Student.find({ routeId: req.params.id }, { _id: 0, id: 1, name: 1, admissionNo: 1, grade: 1, section: 1, stop: 1 }).sort({ grade: 1, section: 1, rollNo: 1 }).lean()); }));
  r.put("/students/:id/transport", wrap(async (req, res) => {
    const b = parse(z.object({ routeId: z.string().max(30).nullable(), stop: z.string().max(60).optional() }), req.body);
    if (!(await Student.exists({ id: req.params.id }))) throw new HttpError(404, "Student not found.");
    if (!b.routeId) await Student.updateOne({ id: req.params.id }, { $unset: { routeId: "", stop: "" } });
    else {
      const route = (await Route.findOne({ id: b.routeId }).lean()) as Row | null;
      if (!route) throw new HttpError(400, "That route does not exist.");
      if (!b.stop || !route.stops.some((s: { name: string }) => s.name === b.stop)) throw new HttpError(400, "Pick the stop this student boards at.");
      await Student.updateOne({ id: req.params.id }, { $set: { routeId: b.routeId, stop: b.stop } });
    }
    await audit(res, "student.transport", String(req.params.id), b);
    res.json({ ok: true });
  }));

  /* ---------- photo albums ---------- */
  const HUES: [string, string][] = [["#C9DDF1", "#5C8DC4"], ["#F9D5DC", "#D6728A"], ["#D7EBCF", "#6FA05C"], ["#F6E3B5", "#C99A2E"], ["#E9D2EE", "#A8689C"]];
  const AlbumBody = z.object({ title: z.string().trim().min(3, "Name the album").max(80), date: Date_ });
  r.get("/albums", wrap(async (_req, res) => { res.json(await Album.find({}, NO_ID).sort({ date: -1 }).lean()); }));
  r.post("/albums", wrap(async (req, res) => {
    const b = parse(AlbumBody, req.body); const id = rid("al-");
    await Album.create({ id, ...b, count: 0, photos: [], hue: HUES[crypto.randomInt(HUES.length)] });
    await audit(res, "album.create", id, { title: b.title });
    res.status(201).json({ id });
  }));
  r.patch("/albums/:id", wrap(async (req, res) => {
    const b = parse(AlbumBody.partial(), req.body);
    const out = await Album.updateOne({ id: req.params.id }, { $set: b });
    if (!out.matchedCount) throw new HttpError(404, "Album not found.");
    await audit(res, "album.update", String(req.params.id), b);
    res.json({ ok: true });
  }));
  r.post("/albums/:id/photos", wrap(async (req, res) => {
    const b = parse(z.object({ photos: z.array(z.object({ url: PhotoUrl })).min(1).max(20) }), req.body);
    const a = (await Album.findOne({ id: req.params.id }).lean()) as Row | null;
    if (!a) throw new HttpError(404, "Album not found.");
    const photos = [...(a.photos ?? []), ...b.photos];
    if (photos.length > 200) throw new HttpError(400, "An album can hold up to 200 photos.");
    await Album.updateOne({ id: a.id }, { $set: { photos, count: photos.length } });
    await audit(res, "album.photos.add", a.id, { added: b.photos.length });
    res.status(201).json({ count: photos.length });
  }));
  r.post("/albums/:id/photos/remove", wrap(async (req, res) => {
    const b = parse(z.object({ url: PhotoUrl }), req.body);
    const a = (await Album.findOne({ id: req.params.id }).lean()) as Row | null;
    if (!a) throw new HttpError(404, "Album not found.");
    const photos = (a.photos ?? []).filter((p: { url: string }) => p.url !== b.url);
    await Album.updateOne({ id: a.id }, { $set: { photos, count: photos.length } });
    await audit(res, "album.photos.remove", a.id);
    res.json({ count: photos.length });
  }));
  r.delete("/albums/:id", wrap(async (req, res) => {
    const out = await Album.deleteOne({ id: req.params.id });
    if (!out.deletedCount) throw new HttpError(404, "Album not found.");
    await audit(res, "album.delete", String(req.params.id));
    res.status(204).end();
  }));
}

export { emptyRecord };
