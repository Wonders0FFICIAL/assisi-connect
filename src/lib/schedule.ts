/** The school day. Periods 1 to 9 are for everyone; period 10 is the Special class for Class 9 and above. No Saturdays. */
export const PERIOD_TIMES: [string, string][] = [
  ["08:15", "08:55"], ["08:55", "09:35"], ["09:45", "10:25"], ["10:25", "11:05"], ["11:05", "11:45"],
  ["11:45", "12:25"], ["12:55", "13:35"], ["13:35", "14:15"], ["14:20", "15:00"], ["15:00", "15:30"],
];
export const REGULAR_PERIODS = 9;
export const SPECIAL_PERIOD = 10;
export const SCHOOL_DAYS = 5;
/** Breaks shown in the timetable, as "after period N". */
export const BREAKS: { after: number; label: string; from: string; to: string }[] = [
  { after: 2, label: "Break", from: "09:35", to: "09:45" },
  { after: 6, label: "Lunch break", from: "12:25", to: "12:55" },
  { after: 8, label: "Break", from: "14:15", to: "14:20" },
];
export const DAY_NAMES = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
export const periodsFor = (grade: number) => (grade >= 9 ? SPECIAL_PERIOD : REGULAR_PERIODS);
export const clock12 = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")}`; };
export const periodLabel = (p: number) => `${clock12(PERIOD_TIMES[p - 1][0])} to ${clock12(PERIOD_TIMES[p - 1][1])}`;
