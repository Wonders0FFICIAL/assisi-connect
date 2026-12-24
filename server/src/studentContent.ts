/** Sample per-student and per-class data (fees, homework). Generated once by the seed script. */
import { rnd } from "../../src/api/directory";
import { addDays } from "../../src/lib/dates";
import type { Fees, HomeworkItem } from "../../src/api/types";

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
