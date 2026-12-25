/** Exam schedule (entered by the office) and exam results (worked out from the marks teachers enter). */
import crypto from "node:crypto";
import { Router, type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import type { Exams } from "../../src/api/types";
import { HttpError } from "./errors";
import { Exam, Mark } from "./models";
import { istNow } from "./requests";

const NO_ID = { _id: 0 };
const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);
const clean = (max: number) => z.string().trim().max(max);
const ExamBody = z.object({
  grade: z.enum(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]),
  section: z.enum(["", "A", "B", "C", "D", "E", "F"]).default(""),
  title: clean(40).min(2, "Name the exam, for example PA-1."),
  subject: clean(40).min(2, "Enter the subject."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.")
    .refine((d) => !Number.isNaN(Date.parse(d + "T00:00:00Z")) && ![0, 6].includes(new Date(d + "T00:00:00Z").getUTCDay()), "Exams are held Monday to Friday."),
  time: clean(30).min(1, "Enter the time, for example 9:00 to 10:30."),
  room: clean(30).default(""),
  syllabus: clean(400).default(""),
});

type Row = { id: string; grade: string; section: string; title: string; subject: string; date: string; time: string; room: string; syllabus: string };

const gradeFor = (pct: number) => (pct >= 90 ? "A+" : pct >= 80 ? "A" : pct >= 70 ? "B+" : pct >= 60 ? "B" : pct >= 50 ? "C" : pct >= 35 ? "D" : "E");

/** What the parent app shows: papers from today onwards, and one result per exam that has marks. */
export async function examsForStudent(studentId: string, grade: string, section: string): Promise<Exams> {
  const rows = (await Exam.find({ grade, section: { $in: ["", section] }, date: { $gte: istNow().date } }, NO_ID).sort({ date: 1, time: 1 }).lean()) as unknown as Row[];
  const marks = (await Mark.find({ studentId }, NO_ID).lean()) as unknown as { term: string; marks: number; max: number; at: Date }[];
  const results = [...new Set(marks.map((m) => m.term))].map((term) => {
    const mine = marks.filter((m) => m.term === term);
    const percent = Math.round((mine.reduce((a, m) => a + m.marks, 0) / mine.reduce((a, m) => a + m.max, 0)) * 100);
    const at = new Date(Math.max(...mine.map((m) => +m.at)));
    return { id: term, title: term, date: new Date(at.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10), percent, grade: gradeFor(percent) };
  }).sort((a, b) => b.date.localeCompare(a.date));
  return { upcoming: rows.map((x) => ({ id: x.id, title: x.title, subject: x.subject, date: x.date, time: x.time, room: x.room, syllabus: x.syllabus })), results };
}

export function mountAdminExams(r: Router, audit: (res: Response, action: string, target: string, detail?: unknown) => unknown) {
  r.get("/exams", wrap(async (_req, res) => {
    res.json(await Exam.find({ date: { $gte: istNow().date } }, NO_ID).sort({ date: 1, grade: 1, section: 1 }).lean());
  }));
  r.post("/exams", wrap(async (req, res) => {
    const out = ExamBody.safeParse(req.body);
    if (!out.success) throw new HttpError(400, out.error.issues[0].message);
    const b = out.data;
    if (b.date < istNow().date) throw new HttpError(400, "That date has already passed.");
    if (await Exam.exists({ grade: b.grade, section: { $in: b.section ? ["", b.section] : ["", "A", "B", "C", "D", "E", "F"] }, date: b.date, subject: b.subject, title: b.title }))
      throw new HttpError(409, "That paper is already on the schedule.");
    const x = { id: "ex-" + crypto.randomBytes(5).toString("hex"), ...b };
    await Exam.create(x);
    await audit(res, "exam.create", x.id, { class: b.grade + (b.section ? "-" + b.section : ""), title: b.title, subject: b.subject, date: b.date });
    res.status(201).json(x);
  }));
  r.delete("/exams/:id", wrap(async (req, res) => {
    const out = await Exam.deleteOne({ id: req.params.id });
    if (!out.deletedCount) throw new HttpError(404, "Exam not found.");
    await audit(res, "exam.delete", String(req.params.id));
    res.status(204).end();
  }));
}
