/**
 * Sample school records used by the mock API (the real school database replaces this later).
 * Admission number + parent mobile number identify a family; siblings share the same mobile number.
 */
import type { Student, Teacher } from "./types";

/** Deterministic pseudo-random 0..1 per (seed, slot). */
export function rnd(seed: string, slot: number) {
  let h = 2166136261;
  for (const ch of seed + ":" + slot) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

export type DirStudent = Student & { admissionNo: string; /** ["*"] = belongs to the sample family */ phones: string[]; bdayOffset: number };

/** The sample family every sign-in opens (any admission number and mobile number). */
export const SAMPLE_PARENT = { name: "Ryan Eapen", relation: "Father" as const };

const HOUSES = ["Blue", "Red", "Green", "Yellow"];
export const CLASS_TEACHERS: Record<string, string> = { "9-A": "Nisha Rahman", "9-B": "Rekha Menon", "9-C": "Gopika Nair", "9-D": "Suresh Kumar", "6-A": "Sheela Joseph", "6-B": "Deepa Mathew", "6-C": "Mary Thomas", "6-D": "Latha Pillai" };

const dir = (admissionNo: string, name: string, grade: string, section: string, phones: string[], rollNo: number, house?: string): DirStudent => ({
  id: "st-" + admissionNo.toLowerCase(), admissionNo, name, grade, section, rollNo, phones,
  house: house ?? HOUSES[rollNo % 4], classTeacher: CLASS_TEACHERS[`${grade}-${section}`], bdayOffset: 30 + rollNo,
});

const LINKED: DirStudent[] = [
  dir("7089", "April Eapen", "9", "B", ["*"], 12, "Blue"),
  dir("6140P", "Hazel Eapen", "6", "A", ["*"], 7, "Green"),
];

/** Classmates' names. Grades 9 and 6 start with specific names (including a few long ones to test layouts). */
const SPECIAL: Record<string, string[]> = {
  "9": ["Anupamkrishna", "Mohammed Izaan", "Faheem Ayath", "Aishwarya Lakshmi Narayanan", "Joel Mathew", "Muhammed Ameen Abdul Khader"],
  "6": ["Anush Suresh", "Joshua Joesph", "Nandana Menon", "Ahaan Thomas", "Sreya Pillai"],
};
const FIRST = ["Aadhya", "Adithya", "Aiswarya", "Alan", "Amrutha", "Anjana", "Ashwin", "Devika", "Diya", "Gayathri", "Hannah", "Irfan", "Jeevan", "Kavya", "Lakshmi", "Meera", "Navya", "Nihal", "Rizwan", "Sana", "Thomas", "Zoya", "Abel", "Ria", "Sidharth", "Fathima", "Ayana", "Rohan", "Tara", "Arjun"];
const LAST = ["Nair", "Menon", "Pillai", "Varghese", "Thomas", "Mathew", "Joseph", "Kurian", "Abraham", "Rahman", "Antony", "Das", "Jacob", "Sebastian", "Suresh", "Krishnan"];
const GRADES = ["LKG", "UKG", ...Array.from({ length: 12 }, (_, i) => String(i + 1))];
const OFFSETS = [0, 0, 1, 2, 4, 6, 9, 13, 18, 25, 33, 44, 58, 75];

const reserved = new Set(LINKED.map((s) => s.admissionNo));
const classmates: DirStudent[] = [];
let counter = 4000;
for (const g of GRADES) {
  for (let k = 0; k < OFFSETS.length; k++) {
    do { counter += 7 + Math.floor(rnd(g, counter) * 9); } while (reserved.has(String(counter)));
    const adm = String(counter) + (rnd(g, counter + 1) > 0.88 ? "P" : "");
    const off = k === 1 && Number(g) % 2 === 1 ? 1 : OFFSETS[k]; // vary: not every grade has two birthdays today
    const first = FIRST[Math.floor(rnd(adm, 1) * FIRST.length)];
    const last = LAST[Math.floor(rnd(adm, 2) * LAST.length)];
    const name = SPECIAL[g]?.[k] ?? `${first} ${last}`;
    classmates.push({ ...dir(adm, name, g, "ABCD"[k % 4], [], 1 + k), bdayOffset: off });
  }
}
export const DIRECTORY: DirStudent[] = [...LINKED, ...classmates];

export const normAdmission = (s: string) => s.trim().toUpperCase();
export const findByAdmission = (adm: string) => DIRECTORY.find((s) => s.admissionNo === normAdmission(adm));

/** Sample mode: any admission number + mobile number opens the sample family. A real school database checks that the pair belongs together. */
export function matchLogin(_adm: string, _phone: string) {
  return { parent: SAMPLE_PARENT, students: DIRECTORY.filter((d) => d.phones.length > 0) };
}
export const toStudent = ({ phones: _p, bdayOffset: _b, ...s }: DirStudent): Student => s;

/* ---------- Teachers ---------- */
type T = { name: string; subject: string; degree: string; from: number; to: number };
// Mostly women. The only men: two PE teachers and one maths teacher.
const BANDS: T[] = [
  { name: "Latha Pillai", subject: "Mathematics", degree: "M.Sc. Mathematics, B.Ed", from: 1, to: 5 },
  { name: "Deepa Mathew", subject: "Mathematics", degree: "M.Sc. Mathematics, B.Ed", from: 6, to: 8 },
  { name: "Suresh Kumar", subject: "Mathematics", degree: "M.Sc. Mathematics, M.Phil", from: 9, to: 12 },
  { name: "Annie Sebastian", subject: "Social Science", degree: "M.A. History, B.Ed", from: 1, to: 5 },
  { name: "Mary Thomas", subject: "Social Science", degree: "M.A. History, B.Ed", from: 6, to: 8 },
  { name: "Rekha Menon", subject: "Social Science", degree: "M.A. Political Science, B.Ed", from: 9, to: 12 },
  { name: "Deepa Krishnan", subject: "Physics", degree: "M.Sc. Physics, B.Ed", from: 6, to: 10 },
  { name: "Ramya Nambiar", subject: "Physics", degree: "M.Sc. Physics, M.Phil", from: 11, to: 12 },
  { name: "Sheela Joseph", subject: "Chemistry", degree: "M.Sc. Chemistry, B.Ed", from: 6, to: 10 },
  { name: "Fathima Beevi", subject: "Chemistry", degree: "M.Sc. Chemistry, M.Phil", from: 11, to: 12 },
  { name: "Nisha Rahman", subject: "Biology", degree: "M.Sc. Zoology, B.Ed", from: 6, to: 10 },
  { name: "Remya Raj", subject: "Biology", degree: "M.Sc. Botany, B.Ed", from: 11, to: 12 },
  { name: "Savitha Sharma", subject: "Hindi", degree: "M.A. Hindi, B.Ed", from: 1, to: 8 },
  { name: "Meenakshi Iyer", subject: "Hindi", degree: "M.A. Hindi, B.Ed", from: 9, to: 12 },
  { name: "Radha Devi", subject: "Malayalam", degree: "M.A. Malayalam, B.Ed", from: 1, to: 6 },
  { name: "Gopika Nair", subject: "Malayalam", degree: "M.A. Malayalam, B.Ed", from: 7, to: 12 },
  { name: "Sreelakshmi Ramachandran", subject: "Computer Science", degree: "M.C.A., B.Ed", from: 1, to: 12 },
  { name: "Teresa Joy", subject: "Crafts", degree: "B.F.A. Applied Art", from: 1, to: 8 },
  { name: "Anjali Varma", subject: "Arts", degree: "M.F.A. Painting", from: 1, to: 12 },
  { name: "Sunil Joseph", subject: "PE", degree: "M.P.Ed.", from: 1, to: 5 },
  { name: "Vinod Mathew", subject: "PE", degree: "M.P.Ed., B.P.Ed.", from: 6, to: 12 },
];
const SECTIONS = ["A", "B", "C", "D"];
export const TEACHERS: Teacher[] = BANDS.map((t, i) => {
  const grades = GRADES.filter((g) => Number(g) >= t.from && Number(g) <= t.to);
  const ctOf = Object.entries(CLASS_TEACHERS).filter(([, n]) => n === t.name).map(([k]) => k);
  return {
    id: "t" + (i + 1), name: t.name, subject: t.subject, degree: t.degree,
    classes: grades.flatMap((g) => SECTIONS.map((s) => `${g}-${s}`)),
    classTeacherOf: ctOf[0],
  };
}).sort((a, b) => a.name.localeCompare(b.name));
