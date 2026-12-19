/**
 * Assisi's staff, taken from the printed school faculty list: leadership, 13 departments (123 teachers),
 * Heads of Department, section heads, coordinators and class teachers (one per class, sections A to F).
 * Which classes each teacher teaches is a sample split until the timetable is entered.
 */
import type { Teacher } from "./types";

const SECTIONS = ["A", "B", "C", "D", "E", "F"];
const classesIn = (from: number, to: number) => Array.from({ length: 12 }, (_, i) => i + 1).filter((g) => g >= from && g <= to).flatMap((g) => SECTIONS.map((s) => `${g}-${s}`));

/** name | degree | optional titles after "#" separated by ";" */
const L = (s: string) => s.trim().split("\n").map((line) => { const [name, degree, titles] = line.split("|").map((x) => x.trim()); return { name, degree, titles: titles ? titles.split(";").map((x) => x.trim()) : [] }; });

type Group = { dept: string; subject: string; from: number; to: number; noClasses?: boolean; people: ReturnType<typeof L> };
const GROUPS: Group[] = [
  { dept: "English", subject: "English", from: 1, to: 12, people: L(`
Binu M. J.|M.A. B.Ed.|Head of English
Bindu Polat|M.A. B.Ed.
Ambili Krishna P.|B.A. B.Ed.
Elizabeth Thomas|M.A. B.Ed.
Nisha Prayan|M.A. B.Ed.
Betsy Machado|B.A. B.Ed.
Annie Angel Joseph|B.A. AITTC
Nimmy V. S.|B.A. TTC
Elizabeth Rinu D'Silva|M.A. B.Ed.
Sherine Christine D'Almeida|H. Sec. AITTC
Jubeeta Correya|B.A. AITTC
Maria Stephy|M.A. B.Ed.
Deecy Joseph|MBA, Dip. in Special Education|Assistant Co-curricular Coordinator
Sesna S. Nair|B.A. B.Ed. M.A. D.El.Ed.
Maria Heslin|M.A. B.Ed.
Aneeta Sebin|M.A. B.Ed.
Shilpa Venugopal|M.A. B.Ed.
Onita Pinheiro|M.Com. B.Ed. MBA NTTC
Saranya M. S.|M.A. B.Ed.`) },
  { dept: "Hindi", subject: "Hindi", from: 1, to: 12, people: L(`
Preena Jose|M.A. B.Ed.|Head of Hindi
Jessy T. E.|M.A. B.Ed.
Sheeba George|B.A. B.Ed.
Deepa James|B.A. B.Ed.
Deepa K. P.|M.A. B.Ed.
Gigi Varghese|B.Sc. B.Ed.|Section Head · Classes 3 to 5
Jiffy Joy|M.A. B.Ed.|Section Head · Classes 1 and 2
Nigy Paul|B.A. B.Ed.
Ranjana Lal Shaji|M.A. B.Ed.
Disha Rani|M.A. B.Ed.
Athulya Vijayan|M.A. B.Ed.`) },
  { dept: "Mathematics", subject: "Mathematics", from: 1, to: 12, people: L(`
Jancy Mary Tomson|M.Sc. B.Ed.|Head of Mathematics; Academic Coordinator
Priya Pascal|B.Sc. B.Ed.
Sara K. G.|B.Sc. B.Ed.
Bindhu P. Thankachan|M.Sc. B.Ed.
Krishna Kumar P. J.|M.Sc. B.Ed.
Lallu K. Antony|B.Sc. B.Ed.
Shabnam V. K.|B.Sc. B.Ed.
Lima Paulose|M.Sc. B.Ed.
Shilpa Sivaraj|M.Sc. B.Ed.
Jomy Joseph K.|M.Sc. B.Ed.
Juby Joseph|M.Sc. B.Ed.
Jeny John|M.Sc. B.Ed.
Amitha Antony T.|B.Sc. B.Ed.
Mary Wilsha Jacob|B.Sc. B.Ed.`) },
  { dept: "Malayalam", subject: "Malayalam", from: 1, to: 12, people: L(`
Nyji Joseph|M.A. B.Ed.|Head of Malayalam
K. J. Mary Deepa|B.A. B.Ed.
Priyadarsini K.|M.A. B.Ed.
Lilly C. P.|B.A. B.Ed.
Kochuthresia Linda O. D.|M.A. B.Ed.
Riya Joseph|M.A. B.Ed.
Asha C. K.|M.A. B.Ed.
Neeraja P. S.|M.A. B.Ed.
Lakshmi K. S.|B.A. B.Ed.
Abhirami Premkumar|B.A. B.Ed.`) },
  { dept: "Social Science", subject: "Social Science", from: 1, to: 12, people: L(`
Radhika P. K.|M.A. B.Ed.|Head of Social Science
Anu Joseph|M.Com. B.Ed.
Ancy Paul|M.Com. B.Ed.
Preetha E. R.|M.A. History, M.A. Pol. Sci., B.Ed.
Jollet Telma Rodrigues|M.A. B.Ed.
Venitia Peter|B.A. B.Ed.
Leena Davis|B.A. B.Ed.
Tinza Merrin Thomas|M.A. M.Phil. B.Ed.
Sonia Peter|M.Com. B.Ed.
Kripa M. Kottiath|M.A. B.Ed.
Juby M. S.|M.Com. TTC
Stephaniya Charles|M.A. B.Ed.
Revathy K. L.|M.A. B.Ed.`) },
  { dept: "Science", subject: "Science", from: 1, to: 5, people: L(`
Sindhu R.|M.Sc. B.Ed.|Head of Science
Daphin P. T.|M.Sc. B.Ed.
Lakshmi R.|M.Sc. B.Ed.
Priya Xavier|M.Sc. B.Ed.
Remyamol K. D.|M.A. M.Sc. B.Ed.
Vincy P. J.|B.Sc. B.Ed.
Mini Shaju|B.Sc. B.Ed.
Anitha Nair A.|M.Sc. B.Ed.|Head of General Knowledge`) },
  { dept: "Science", subject: "Physics", from: 6, to: 12, people: L(`
Sini K. Nair|M.Sc. B.Ed.
Treasa Cassetta Luiz|B.Sc. B.Ed.
Aruna Rani|M.Sc. M.Phil. B.Ed.
Ann Agnes Zita James|B.Sc. B.Ed.
Manju Lawrence|B.Sc. B.Ed.`) },
  { dept: "Science", subject: "Chemistry", from: 6, to: 12, people: L(`
Mini John|B.Sc. B.Ed.
Jiji Thomas|B.Sc. B.Ed. PGDCA
Jaisy P. P.|B.Sc. B.Ed.
Mini Thomas V.|B.Sc. M.A. B.Ed.
Juli Helana|B.Sc. B.Ed.`) },
  { dept: "Science", subject: "Biology", from: 6, to: 12, people: L(`
Emily Johnson|B.Sc. B.Ed.
Swathi Surendran|M.Sc. B.Ed.
Elizabeth Jancy Rani|M.Sc. B.Ed.
Meera Narayanan|M.Sc. B.Ed.
Riya Jain|M.Sc. B.Ed.`) },
  { dept: "Music and Dance", subject: "Music", from: 1, to: 8, people: L(`
Hilda Lewis|B.A. NTTC, LCM 8th Grade
Aloysius|ITI
Felix P. A.|Dip. in Ganapraveena`) },
  { dept: "Music and Dance", subject: "Dance", from: 1, to: 8, people: L(`
Augustine T. S.|Dip. in KGTEL
Vishnupriya S.|M.A. Dance`) },
  { dept: "Art and Craft", subject: "Arts", from: 1, to: 12, people: L(`
Soumya N. S.|MFA Painting
Arya Murali|KGCE in Fine Arts`) },
  { dept: "Art and Craft", subject: "Crafts", from: 1, to: 8, people: L(`
M. Gayathri|B.Com. TTC`) },
  { dept: "Computer Science", subject: "Computer Science", from: 1, to: 12, people: L(`
Minsa Shany|M.Sc. IT|Head of Computer Science
Vinaya P. Kamath|MCA
Aswathy Ravi K.|MCA
Simi Irani|B.Sc. PGDCA
Judit V. V.|M.Sc. IT
Beena C. P.|M.Sc. IT, PGDCA, M.Sc. Psy.
Bijily Tony|B.Sc. PGDCA
Reshmi R. Pillai|NTTC CTTC`) },
  { dept: "Robotics", subject: "Robotics", from: 6, to: 9, people: L(`
Surabhi M. V.|B.Sc. PGDCA MCA`) },
  { dept: "Library", subject: "Library", from: 1, to: 12, noClasses: true, people: L(`
Mary Judit|B.A. M.LIS.
Dhanya V.|M.Sc. B.LIS.`) },
  { dept: "Health and Wellness", subject: "Health and Wellness", from: 1, to: 12, noClasses: true, people: L(`
Sumi John|BBA MSW M.Sc.|Head of Life Skills
Dhershana Jose|B.Sc. Nursing
Rosy Nidiya|M.Sc. B.Ed.`) },
  { dept: "Special Education", subject: "Special Education", from: 1, to: 12, noClasses: true, people: L(`
Rose Mary Joy|M.Sc. B.Ed.
Mary Blessy C. J.|B.A. MSW B.Ed.`) },
  { dept: "Physical Education", subject: "PE", from: 1, to: 12, people: L(`
Renjith Kumar K.|M.P.Ed.|Head of Physical Education
Babu B.|M.P.Ed.
Selma Peter|M.P.Ed.
Sneha|B.P.Ed.
Shoba G. Menon|B.Sc. Yoga
Josey Joseph|B.P.Ed.
Smithamol E. P.|ASCA Level II
S. Deva Kumar|ASCA, SAI
Prince M.|ASCA`) },
];

const staff: Teacher[] = [];
const push = (t: Omit<Teacher, "id">) => staff.push({ ...t, id: "t" + (staff.length + 1) });

/* ---- administration: principal and vice principal teach no classes ---- */
push({ name: "Suma Paul", subject: "Leadership", department: "Leadership", degree: "M.Sc. B.Ed.", classes: [], titles: ["Principal"], leadership: true });
push({ name: "Nimmy Augustine", subject: "Leadership", department: "Leadership", degree: "M.Sc. B.Ed.", classes: [], titles: ["Vice Principal", "Section Head · Senior Secondary (Classes 11 and 12)"], leadership: true });

/* ---- the printed list names these five by role only, with no subject ---- */
const ROLE_ONLY = [
  ["Neethu Fathima", "B.A. B.Ed.", "Primary Head Teacher"],
  ["Mereena V. Xavier", "B.A. B.Ed.", "Section Head · Middle (Classes 6 to 8)"],
  ["Deepa Prasad", "M.A. B.Ed.", "Assistant Section Head · Middle (Classes 6 to 8)"],
  ["Sheeja K. S.", "M.Sc. B.Ed.", "Section Head · Secondary (Classes 9 and 10)"],
  ["Varsha Varghese", "M.A. B.Ed. M.Ed. PGDCA", "Co-curricular Coordinator"],
];
for (const [name, degree, title] of ROLE_ONLY) push({ name, subject: "Coordination", department: "Coordination", degree, classes: [], titles: [title] });

/* ---- departments ---- */
const byDept: Record<string, Teacher[]> = {};
for (const g of GROUPS) {
  const all = g.noClasses ? [] : classesIn(g.from, g.to);
  g.people.forEach((p, k) => {
    const classes = all.slice(Math.floor((k * all.length) / g.people.length), Math.floor(((k + 1) * all.length) / g.people.length));
    push({ name: p.name, subject: g.subject, department: g.dept, degree: p.degree, classes, titles: p.titles });
    (byDept[g.dept] ??= []).push(staff[staff.length - 1]);
  });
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
