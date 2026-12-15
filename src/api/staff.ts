/**
 * Sample staff list that mirrors how Assisi is organised: leadership, 13 departments (123 teachers),
 * Heads of Department, section heads, and class teachers (only some teachers are class teachers).
 * The real staff records replace this later.
 */
import type { Teacher } from "./types";

const SECTIONS = ["A", "B", "C", "D"];
const classesIn = (from: number, to: number) => Array.from({ length: 12 }, (_, i) => i + 1).filter((g) => g >= from && g <= to).flatMap((g) => SECTIONS.map((s) => `${g}-${s}`));

const FEMALE = ["Latha", "Deepa", "Annie", "Mary", "Rekha", "Sheela", "Nisha", "Gopika", "Remya", "Savitha", "Meenakshi", "Radha", "Teresa", "Anjali", "Ramya", "Fathima", "Sreelakshmi", "Divya", "Anitha", "Bindu", "Shalini", "Reena", "Jincy", "Sandhya", "Preethi", "Manju", "Smitha", "Lekha", "Nimmy", "Sini", "Rani", "Jisha", "Asha", "Mini", "Seena", "Prameela", "Beena", "Soumya", "Rosily", "Sunitha", "Ambili", "Leena", "Rajani", "Sajna", "Neethu", "Vineetha", "Shiny", "Jessy", "Thasni", "Aparna"];
const MALE = ["Suresh", "Sunil", "Vinod", "Biju", "Rajesh", "Joby"];
const LAST = ["Pillai", "Mathew", "Menon", "Nair", "Thomas", "Joseph", "Kumar", "Krishnan", "Sebastian", "Nambiar", "Beevi", "Raj", "Sharma", "Iyer", "Devi", "Varma", "Rahman", "Ramachandran", "Varghese", "Kurian", "George", "Antony", "Philip", "Paul", "Das", "Warrier", "Panicker", "Abraham", "Jacob", "Chacko"];

type Group = { dept: string; subject: string; n: number; from: number; to: number; degree: string; male?: number[]; noClasses?: boolean };
const GROUPS: Group[] = [
  { dept: "English", subject: "English", n: 19, from: 1, to: 12, degree: "M.A. English, B.Ed" },
  { dept: "Hindi", subject: "Hindi", n: 11, from: 1, to: 12, degree: "M.A. Hindi, B.Ed" },
  { dept: "Mathematics", subject: "Mathematics", n: 14, from: 1, to: 12, degree: "M.Sc. Mathematics, B.Ed", male: [6] },
  { dept: "Malayalam", subject: "Malayalam", n: 10, from: 1, to: 12, degree: "M.A. Malayalam, B.Ed" },
  { dept: "Social Science", subject: "Social Science", n: 13, from: 1, to: 12, degree: "M.A. History, B.Ed" },
  { dept: "Science", subject: "Science", n: 8, from: 1, to: 5, degree: "M.Sc. Zoology, B.Ed" },
  { dept: "Science", subject: "Physics", n: 5, from: 6, to: 12, degree: "M.Sc. Physics, B.Ed" },
  { dept: "Science", subject: "Chemistry", n: 5, from: 6, to: 12, degree: "M.Sc. Chemistry, B.Ed" },
  { dept: "Science", subject: "Biology", n: 5, from: 6, to: 12, degree: "M.Sc. Botany, B.Ed" },
  { dept: "Music and Dance", subject: "Music", n: 3, from: 1, to: 8, degree: "B.A. Music" },
  { dept: "Music and Dance", subject: "Dance", n: 2, from: 1, to: 8, degree: "Diploma in Dance" },
  { dept: "Art and Craft", subject: "Arts", n: 2, from: 1, to: 12, degree: "M.F.A. Painting" },
  { dept: "Art and Craft", subject: "Crafts", n: 1, from: 1, to: 8, degree: "B.F.A. Applied Art" },
  { dept: "Computer Science", subject: "Computer Science", n: 8, from: 1, to: 12, degree: "M.C.A., B.Ed" },
  { dept: "Robotics", subject: "Robotics", n: 1, from: 6, to: 9, degree: "B.Tech Electronics" },
  { dept: "Library", subject: "Library", n: 2, from: 1, to: 12, degree: "M.L.I.Sc.", noClasses: true },
  { dept: "Health and Wellness", subject: "Health and Wellness", n: 3, from: 1, to: 12, degree: "M.A. Psychology", noClasses: true },
  { dept: "Special Education", subject: "Special Education", n: 2, from: 1, to: 12, degree: "B.Ed Special Education", noClasses: true },
  { dept: "Physical Education", subject: "PE", n: 9, from: 1, to: 12, degree: "M.P.Ed., B.P.Ed.", male: [2, 5] },
];

/** [dept, group subject, index in group] -> titles */
const TITLES: Record<string, string[]> = {
  "English:English:0": ["Head of English"],
  "Hindi:Hindi:0": ["Head of Hindi"],
  "Hindi:Hindi:1": ["Section Head · Classes 1 and 2"],
  "Hindi:Hindi:2": ["Section Head · Classes 3 to 5"],
  "Mathematics:Mathematics:0": ["Head of Mathematics"],
  "Mathematics:Mathematics:1": ["Academic Coordinator"],
  "Malayalam:Malayalam:0": ["Head of Malayalam"],
  "Social Science:Social Science:0": ["Head of Social Science"],
  "Science:Physics:0": ["Head of Science"],
  "Science:Chemistry:1": ["Head of General Knowledge"],
  "Computer Science:Computer Science:0": ["Head of Computer Science"],
  "Health and Wellness:Health and Wellness:0": ["Head of Life Skills"],
  "Physical Education:PE:0": ["Head of Physical Education"],
};

let seq = 0;
const used = new Set<string>();
function nextName(male: boolean) {
  const first = male ? MALE : FEMALE;
  for (;;) {
    const i = seq++;
    const name = `${first[(i * 7 + (male ? 1 : 0)) % first.length]} ${LAST[(i * 11 + Math.floor(i / 7)) % LAST.length]}`;
    if (!used.has(name)) { used.add(name); return name; }
  }
}

const staff: Teacher[] = [];
const push = (t: Omit<Teacher, "id">) => staff.push({ ...t, id: "t" + (staff.length + 1) });

/* ---- leadership ---- */
const LEAD: { name: string; role: string; degree: string; titles?: string[] }[] = [
  { name: "Dr. Mary Kurian", role: "Principal", degree: "M.A., M.Ed., Ph.D." },
  { name: "Elizabeth Chacko", role: "Vice Principal", degree: "M.Sc., M.Ed." },
  { name: "Jessy Varghese", role: "Primary Head Teacher", degree: "M.A., B.Ed" },
  { name: "Rosily Antony", role: "Section Head · Middle (Classes 6 to 8)", degree: "M.A., B.Ed" },
  { name: "Sini Paul", role: "Assistant Section Head · Middle (Classes 6 to 8)", degree: "M.Sc., B.Ed" },
  { name: "Sajitha Warrier", role: "Section Head · Secondary (Classes 9 and 10)", degree: "M.Sc., M.Ed." },
  { name: "Anitha George", role: "Section Head · Senior Secondary (Classes 11 and 12)", degree: "M.Sc., M.Ed." },
  { name: "Sandhya Panicker", role: "Co-curricular Coordinator", degree: "M.A., B.Ed" },
  { name: "Manju Philip", role: "Assistant Co-curricular Coordinator", degree: "M.P.Ed., B.Ed" },
];
for (const l of LEAD) {
  used.add(l.name);
  push({ name: l.name, subject: "Leadership", department: "Leadership", degree: l.degree, classes: [], titles: [l.role], leadership: true });
}

/* ---- departments ---- */
const byDept: Record<string, Teacher[]> = {};
for (const g of GROUPS) {
  const all = g.noClasses ? [] : classesIn(g.from, g.to);
  for (let k = 0; k < g.n; k++) {
    const classes = all.slice(Math.floor((k * all.length) / g.n), Math.floor(((k + 1) * all.length) / g.n));
    const t = { name: nextName(!!g.male?.includes(k)), subject: g.subject, department: g.dept, degree: g.degree, classes, titles: TITLES[`${g.dept}:${g.subject}:${k}`] ?? [] };
    push(t);
    (byDept[g.dept] ??= []).push(staff[staff.length - 1]);
  }
}

/* ---- class teachers: one per class, drawn from the main subject departments ---- */
const CT_DEPTS = ["English", "Mathematics", "Hindi", "Malayalam", "Social Science", "Science"];
export const CLASS_TEACHERS: Record<string, string> = {};
classesIn(1, 12).forEach((cls, c) => {
  for (let j = 0; j < CT_DEPTS.length; j++) {
    const pick = byDept[CT_DEPTS[(c + j) % CT_DEPTS.length]].find((t) => t.classes.includes(cls) && !t.classTeacherOf);
    if (pick) { pick.classTeacherOf = cls; CLASS_TEACHERS[cls] = pick.name; return; }
  }
});

export const TEACHERS: Teacher[] = staff;
