/** Display order for the school's faculty: Principal, Vice Principal, section heads and coordinators, then departments. */
type Ranked = { id: string; name: string; department: string; titles: string[]; leadership?: boolean };

export const DEPARTMENT_ORDER = ["English", "Hindi", "Mathematics", "Malayalam", "Social Science", "Science", "Music and Dance", "Art and Craft", "Computer Science", "Robotics", "Library", "Health and Wellness", "Special Education", "Physical Education"];

const has = (t: Ranked, re: RegExp) => t.titles.some((x) => re.test(x));

/** 0 Principal, 1 Vice Principal, 2 section heads and coordinators, 3 everyone else. */
export function tier(t: Ranked): number {
  if (has(t, /^Principal$/i)) return 0;
  if (has(t, /^Vice Principal/i)) return 1;
  if (t.leadership || has(t, /Section Head|Coordinator|Head Teacher/i)) return 2;
  return 3;
}

const SECTION_ORDER = [/Primary Head/i, /Classes 1 and 2/i, /Classes 3 to 5/i, /^Section Head · Middle/i, /^Assistant Section Head/i, /Classes 9/i, /^Co-?curricular Coordinator/i, /^Assistant Co-?curricular/i];
function sectionRank(t: Ranked): number {
  const i = SECTION_ORDER.findIndex((re) => has(t, re));
  return i === -1 ? 99 : i;
}

export function facultyCompare(a: Ranked, b: Ranked): number {
  const ta = tier(a), tb = tier(b);
  if (ta !== tb) return ta - tb;
  if (ta === 2) { const d = sectionRank(a) - sectionRank(b); if (d) return d; }
  if (ta === 3) {
    const da = DEPARTMENT_ORDER.indexOf(a.department), db = DEPARTMENT_ORDER.indexOf(b.department);
    const d = (da === -1 ? 99 : da) - (db === -1 ? 99 : db);
    if (d) return d;
    const ha = has(a, /^Head of /i) ? 0 : 1, hb = has(b, /^Head of /i) ? 0 : 1;
    if (ha !== hb) return ha - hb;
  }
  const na = Number(a.id.replace(/\D/g, "")), nb = Number(b.id.replace(/\D/g, ""));
  return na - nb || a.name.localeCompare(b.name);
}

export const sortFaculty = <T extends Ranked>(list: T[]): T[] => [...list].sort(facultyCompare);

/** Subject order used for filters and the Resources screen. */
export const SUBJECT_ORDER = ["English", "Hindi", "Mathematics", "Malayalam", "Social Science", "Science", "Physics", "Chemistry", "Biology", "Music", "Dance", "Arts", "Crafts", "Computer Science", "Robotics", "Library", "Health and Wellness", "Special Education", "PE", "General"];
export const subjectRank = (s: string) => { const i = SUBJECT_ORDER.indexOf(s); return i === -1 ? SUBJECT_ORDER.length - 1 : i; };
export const sortSubjects = (list: string[]) => [...list].sort((a, b) => subjectRank(a) - subjectRank(b) || a.localeCompare(b));
