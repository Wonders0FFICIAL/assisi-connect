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

export type DirStudent = Student & { admissionNo: string; phones: string[]; bdayOffset: number };

export const FAMILIES: Record<string, { name: string; relation: "Mother" | "Father" | "Guardian" }> = {
  "+919876543210": { name: "Rajesh Menon", relation: "Father" },
  "+919847012345": { name: "Priya Nair", relation: "Mother" },
  "+919446098765": { name: "Joseph Mathew", relation: "Father" },
};

const HOUSES = ["Francis", "Clare", "Anthony", "Teresa"];
export const CLASS_TEACHERS: Record<string, string> = { "8-A": "Suresh Kumar", "8-B": "Anitha Nair", "8-C": "Deepa Krishnan", "8-D": "Joseph Kurian", "4-A": "Susan Varghese", "9-A": "Latha Pillai", "9-B": "Mary Thomas" };

const dir = (admissionNo: string, name: string, grade: string, section: string, phones: string[], rollNo: number): DirStudent => ({
  id: "st-" + admissionNo.toLowerCase(), admissionNo, name, grade, section, rollNo, phones,
  house: HOUSES[rollNo % 4], classTeacher: CLASS_TEACHERS[`${grade}-${section}`], bdayOffset: 30 + rollNo,
});

// Families you can sign in with (see docs/GUIDE.md): admission number + mobile number.
const LINKED: DirStudent[] = [
  dir("7089", "Aarav Menon", "8", "B", ["+919876543210"], 14),
  dir("6140P", "Anaya Menon", "4", "A", ["+919876543210"], 9),
  dir("5231", "Diya Nair", "9", "A", ["+919847012345"], 21),
  dir("7156", "Joel Mathew", "8", "C", ["+919446098765"], 31),
];

const FIRST = ["Aditya", "Ananya", "Arjun", "Meera", "Rohan", "Sana", "Nihal", "Ishita", "Adwait", "Kavya", "Joshua", "Neha", "Ayaan", "Tara", "Eldho", "Maria", "Vishnu", "Hannah", "Gautham", "Riya", "Abel", "Devika", "Sidharth", "Ria", "Jerin", "Lakshmi", "Adhil", "Sneha", "Alan", "Nandana"];
const LAST = ["Pillai", "Varghese", "Nair", "Krishnan", "Thomas", "George", "Fathima", "Mathew", "Joseph", "Kurian", "Menon", "Rahman", "Antony", "Das", "Jacob", "Sebastian"];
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
    classmates.push({ ...dir(adm, `${first} ${last}`, g, "ABCD"[k % 4], [], 1 + k), bdayOffset: off });
  }
}
export const DIRECTORY: DirStudent[] = [...LINKED, ...classmates];

export const normAdmission = (s: string) => s.trim().toUpperCase();
export const findByAdmission = (adm: string) => DIRECTORY.find((s) => s.admissionNo === normAdmission(adm));

/** Admission number + mobile must belong together. */
export function matchLogin(adm: string, phone: string) {
  const s = findByAdmission(adm);
  if (!s || !s.phones.includes(phone)) return null;
  return { parent: FAMILIES[phone], students: DIRECTORY.filter((d) => d.phones.includes(phone)) };
}
export const toStudent = ({ phones: _p, bdayOffset: _b, ...s }: DirStudent): Student => s;

/* ---------- Teachers ---------- */
type T = { name: string; subject: string; degree: string; from: number; to: number; sections?: string };
const BANDS: T[] = [
  { name: "Susan Varghese", subject: "English", degree: "M.A. English, B.Ed", from: 1, to: 5 },
  { name: "Anitha Nair", subject: "English", degree: "M.A. English, B.Ed", from: 6, to: 8 },
  { name: "Mary Thomas", subject: "English", degree: "M.A. English Literature, B.Ed", from: 9, to: 10 },
  { name: "Rekha Menon", subject: "English", degree: "M.A. English, M.Phil", from: 11, to: 12 },
  { name: "Jose Antony", subject: "Mathematics", degree: "B.Sc. Mathematics, B.Ed", from: 1, to: 5 },
  { name: "Suresh Kumar", subject: "Mathematics", degree: "M.Sc. Mathematics, B.Ed", from: 6, to: 8 },
  { name: "Latha Pillai", subject: "Mathematics", degree: "M.Sc. Mathematics, B.Ed", from: 9, to: 10 },
  { name: "Biju Mathew", subject: "Mathematics", degree: "M.Sc. Mathematics, M.Phil", from: 11, to: 12 },
  { name: "Lissy Paul", subject: "Environmental Science", degree: "M.Sc. Environmental Science, B.Ed", from: 1, to: 5 },
  { name: "Deepa Krishnan", subject: "Science", degree: "M.Sc. Physics, B.Ed", from: 6, to: 8 },
  { name: "Shiny George", subject: "Science", degree: "M.Sc. Chemistry, B.Ed", from: 9, to: 10 },
  { name: "Ramesh Babu", subject: "Physics", degree: "M.Sc. Physics, B.Ed", from: 11, to: 12 },
  { name: "Sheela Joseph", subject: "Chemistry", degree: "M.Sc. Chemistry, B.Ed", from: 11, to: 12 },
  { name: "Nisha Rahman", subject: "Biology", degree: "M.Sc. Zoology, B.Ed", from: 11, to: 12 },
  { name: "Annie Sebastian", subject: "Social Science", degree: "M.A. History, B.Ed", from: 1, to: 5 },
  { name: "Joseph Kurian", subject: "Social Science", degree: "M.A. History, B.Ed", from: 6, to: 10 },
  { name: "Fathima Beevi", subject: "Economics", degree: "M.A. Economics, B.Ed", from: 11, to: 12 },
  { name: "Radha Devi", subject: "Malayalam", degree: "M.A. Malayalam, B.Ed", from: 1, to: 8 },
  { name: "Gopinath Nair", subject: "Malayalam", degree: "M.A. Malayalam, B.Ed", from: 9, to: 12 },
  { name: "Savitha Sharma", subject: "Hindi", degree: "M.A. Hindi, B.Ed", from: 1, to: 10 },
  { name: "Arun Raj", subject: "Computer Science", degree: "M.C.A., B.Ed", from: 3, to: 12 },
  { name: "Vinod Mathew", subject: "Physical Education", degree: "M.P.Ed.", from: 1, to: 12 },
  { name: "Teresa Joy", subject: "Art", degree: "B.F.A., B.Ed", from: 1, to: 8 },
  { name: "Jaya Prakash", subject: "Music", degree: "M.A. Music", from: 1, to: 8 },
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
