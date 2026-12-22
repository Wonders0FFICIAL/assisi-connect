/** Class timetables for 2026-27, copied from the printed ones for 9A, 9B and 9C (nine periods a day, Monday to Friday).
 *  Teachers are not on the printouts, so each period gets a free teacher of that subject's department as a placeholder until the office enters the real ones. */
import type { Teacher as Staff } from "../../src/api/types";

const SS = "Social Science", MA = "Mathematics", EN = "English", PH = "Physics", CH = "Chemistry", BI = "Biology", L2 = "Second Language", L3 = "Third Language";
const LS = "Life Skills", WE = "Work Experience", AE = "Art Education", AI = "Artificial Intelligence", AIL = "Artificial Intelligence (Lab)", LIB = "Library", YG = "Yoga", GM = "Games", SP = "Science Practical";
const H2 = "Second Language (Hindi)";

/** Monday to Friday, periods 1 to 9. */
export const TIMETABLES: Record<string, string[][]> = {
  "9-A": [
    [MA, PH, EN, SS, BI, L3, WE, SS, CH],
    [L2, EN, EN, LS, SP, SP, MA, SS, YG],
    [SS, AI, MA, MA, L2, L2, SS, AE, EN],
    [L2, SS, EN, MA, MA, CH, SS, L2, GM],
    [L2, SS, BI, LIB, SS, EN, PH, MA, AIL],
  ],
  "9-B": [
    [SS, EN, BI, SS, L3, YG, EN, CH, MA],
    [SS, LS, L2, L2, SP, SP, MA, LIB, EN],
    [SS, PH, AI, MA, MA, CH, AE, SS, L2],
    [SS, SS, EN, EN, PH, MA, L2, L2, GM],
    [SS, MA, MA, L2, BI, EN, WE, AIL, SS],
  ],
  "9-C": [
    [MA, SS, PH, EN, EN, H2, H2, AE, SS],
    [MA, MA, AI, SS, SP, SP, EN, SS, LS],
    [H2, GM, SS, CH, H2, WE, SS, BI, MA],
    [MA, MA, AIL, SS, EN, H2, SS, L3, YG],
    [MA, SS, PH, CH, L2, BI, LIB, EN, EN],
  ],
};
/** Special class (period 10), only 9C's printout shows it. */
export const SPECIAL: Record<string, string[]> = { "9-C": [SS, EN, "Science", MA, L2] };

const DEPT = (subject: string): string =>
  /Mathematics/.test(subject) ? "Mathematics" : /^(Physics|Chemistry|Biology|Science)/.test(subject) ? "Science" : subject === EN ? "English" : subject === SS ? "Social Science"
  : /^Second Language/.test(subject) ? "Hindi" : subject === L3 ? "Malayalam" : subject === LS ? "Health and Wellness" : /^(Work Experience|Art Education)/.test(subject) ? "Art and Craft"
  : /^Artificial/.test(subject) ? "Computer Science" : subject === LIB ? "Library" : "Physical Education";

export type Cell = { classKey: string; day: number; period: number; subject: string; staffId: string };
export function buildTimetable(staff: Staff[], only?: string[], taken: { staffId: string; day: number; period: number }[] = []): Cell[] {
  const busy = new Set<string>(taken.map((t) => `${t.staffId}|${t.day}|${t.period}`)), load = new Map<string, number>(), out: Cell[] = [];
  const pick = (dept: string, classKey: string, day: number, period: number) => {
    const free = staff.filter((s) => s.department === dept && !busy.has(`${s.id}|${day}|${period}`));
    free.sort((a, b) => Number(b.classes.includes(classKey)) - Number(a.classes.includes(classKey)) || (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0));
    return free[0];
  };
  const put = (classKey: string, day: number, period: number, subject: string) => {
    const t = pick(DEPT(subject), classKey, day, period); if (!t) return;
    busy.add(`${t.id}|${day}|${period}`); load.set(t.id, (load.get(t.id) ?? 0) + 1);
    out.push({ classKey, day, period, subject, staffId: t.id });
  };
  // A class keeps one teacher per subject through the week where it can, which looks like a real timetable.
  for (const [classKey, week] of Object.entries(TIMETABLES)) {
    if (only && !only.includes(classKey)) continue;
    week.forEach((row, d) => row.forEach((subject, p) => put(classKey, d + 1, p + 1, subject)));
    (SPECIAL[classKey] ?? []).forEach((subject, d) => put(classKey, d + 1, 10, subject));
  }
  return out;
}

/** Runs at every server start on the live database. A class that has no periods yet gets its printed timetable; a class the office has already
 *  started or edited is never touched, so nothing is overwritten and nobody has to reseed or recreate logins. */
export async function loadMissingTimetables(): Promise<string[]> {
  const { Period, Staff: StaffModel } = await import("./models");
  const have = new Set((await Period.distinct("classKey")) as string[]);
  const missing = Object.keys(TIMETABLES).filter((k) => !have.has(k));
  if (!missing.length) return [];
  const staff = (await StaffModel.find({}, { _id: 0 }).lean()) as unknown as Staff[];
  if (!staff.length) return [];
  const taken = (await Period.find({}, { _id: 0, staffId: 1, day: 1, period: 1 }).lean()) as unknown as { staffId: string; day: number; period: number }[];
  const cells = buildTimetable(staff, missing, taken);
  if (cells.length) await Period.insertMany(cells, { ordered: false });
  return missing;
}
