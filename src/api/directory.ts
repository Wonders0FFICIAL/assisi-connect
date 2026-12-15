/**
 * Sample school records used by the mock API (the real school database replaces this later).
 * Admission number + parent mobile number identify a family; siblings share the same mobile number.
 */
import { CLASS_TEACHERS } from "./staff";
import type { Student } from "./types";
export { CLASS_TEACHERS, TEACHERS } from "./staff";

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
