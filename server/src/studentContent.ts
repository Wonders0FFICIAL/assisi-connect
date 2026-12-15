/** Sample per-student and per-class data (marks, exams, fees, homework). Generated once by the seed script. */
import { rnd } from "../../src/api/directory";
import { addDays } from "../../src/lib/dates";
import type { Exams, Fees, HomeworkItem, Performance } from "../../src/api/types";

export function performanceFor(id: string): Performance {
  const subj = (name: string, max: number, slot: number) => ({ subject: name, marks: Math.round(max * (0.6 + 0.38 * rnd(id, slot))), max, classAvg: Math.round(max * (0.58 + 0.14 * rnd(id, slot + 50))) });
  const total = 150;
  const present = Math.round(total * (0.88 + 0.11 * rnd(id, 99)));
  return {
    attendance: present / total, daysPresent: present, daysTotal: total,
    terms: [
      { term: "Term 1", rank: 1 + Math.floor(rnd(id, 1) * 14), classSize: 38, subjects: [subj("English", 100, 9), subj("Mathematics", 100, 1), subj("Physics", 100, 2), subj("Chemistry", 100, 3), subj("Biology", 100, 4), subj("Social Science", 100, 5), subj("Hindi", 100, 6), subj("Malayalam", 100, 7), subj("Computer Science", 50, 8)] },
      { term: "PA-1", rank: 1 + Math.floor(rnd(id, 7) * 14), classSize: 38, subjects: [subj("English", 40, 17), subj("Mathematics", 40, 11), subj("Physics", 40, 12), subj("Chemistry", 40, 13), subj("Biology", 40, 14), subj("Social Science", 40, 15), subj("Malayalam", 40, 16)] },
    ],
  };
}

export function examsFor(id: string, grade: string, section: string): Exams {
  const room = `Room ${grade}${section}`;
  const mk = (n: number, subject: string, days: number, syllabus: string) => ({ id: `x${n}`, title: "PA-1", subject, date: addDays(days), time: "9:00 – 10:30", room, syllabus });
  const res = (n: number, title: string, days: number) => {
    const percent = Math.round(66 + 26 * rnd(id, 200 + n));
    return { id: `r${n}`, title, date: addDays(days), percent, grade: percent >= 90 ? "A+" : percent >= 80 ? "A" : percent >= 70 ? "B+" : "B" };
  };
  return {
    upcoming: [
      mk(0, "English", 3, "Letter writing, Unseen passage, Grammar: tenses"),
      mk(1, "Mathematics", 5, "Polynomials, Linear equations in two variables"),
      mk(2, "Physics", 7, "Motion, Force and laws of motion"),
      mk(3, "Chemistry", 9, "Matter in our surroundings, Atoms and molecules"),
      mk(4, "Social Science", 11, "The French Revolution, Democracy and rights"),
    ],
    results: [res(1, "Term 1 Final", -90), res(2, "Unit Test 2", -130), res(3, "Unit Test 1", -170)],
  };
}

export function feesFor(grade: string): Fees {
  const term = 16000 + (Number(grade) || 1) * 1500;
  return {
    currency: "INR", totalAnnual: term * 4, paid: term * 2,
    installments: [
      { id: "i1", title: "Term 1", amount: term, dueDate: addDays(-80), status: "paid" },
      { id: "i2", title: "Term 2", amount: term, dueDate: addDays(-40), status: "paid" },
      { id: "i3", title: "Term 3", amount: term, dueDate: addDays(9), status: "due" },
      { id: "i4", title: "Term 4", amount: term, dueDate: addDays(100), status: "upcoming" },
    ],
    receipts: [
      { id: "rc2", date: addDays(-42), amount: term, mode: "UPI", ref: "AVPS-RC-2208" },
      { id: "rc1", date: addDays(-82), amount: term, mode: "Net Banking", ref: "AVPS-RC-1971" },
    ],
  };
}

export function homeworkFor(cls: string): HomeworkItem[] {
  const [g] = cls.split("-");
  const hw = (n: number, subject: string, title: string, details: string, due: number, kind: HomeworkItem["kind"] = "homework"): HomeworkItem =>
    ({ id: `hw-${cls}-${n}`, subject, title, details, assigned: addDays(due - 2 - Math.floor(rnd(cls, 300 + n) * 3)), due: addDays(due), kind });
  return [
    hw(1, "Mathematics", "Exercise 4.2, Q1–10", `Class ${g} textbook. Show all steps neatly in the notebook.`, 1),
    hw(2, "Hindi", "Patra lekhan: letter to the Principal", "Write a formal letter (150 words) requesting a library period each week.", 2),
    hw(9, "English", "Formal letter to the Editor", "Write a letter (120 words) about waste on your street. Use the format taught in class.", 3),
    hw(3, "Biology", "Draw & label the cell diagram", "Use a pencil first; colour only after the teacher checks it.", 3),
    hw(4, "Social Science", "Map work: rivers of India", "Mark and label any 8 major rivers on the outline map.", 4),
    hw(5, "Malayalam", "Vayana kurippu", "Read the lesson aloud and write 5 new words with meanings.", 0),
    hw(6, "Computer Science", "Mini project: My school website", "Design one page in a text editor. Bring it on a pen drive.", 8, "project"),
    hw(7, "Mathematics", "Worksheet 3 – Rational numbers", "Printed copy given in class. Return with a parent signature.", -1),
    hw(8, "Physics", "Numericals on speed and velocity", "Solve questions 1 to 8 from the worksheet and write the formulae used.", 5),
    hw(10, "Class teacher", "PA-1 prep reminder", "Please revise Chapters 1–3 daily and keep the diary signed.", 5, "note"),
  ];
}
