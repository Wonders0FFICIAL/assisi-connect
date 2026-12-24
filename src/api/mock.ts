import { addDays, iso, today } from "../lib/dates";
import { useSession } from "../store/session";
import { DIRECTORY, TEACHERS, findByAdmission, matchLogin, rnd, toStudent } from "./directory";
import type { Api, AppNotification, Birthday, Circular, Exams, Fees, HomeworkItem, LeaveRequest, NewLeave, Performance, Student } from "./types";

const wait = <T,>(v: T, ms = 220) => new Promise<T>((r) => setTimeout(() => r(v), ms));

const studentOf = (id: string): Student =>
  useSession.getState().children.find((c) => c.id === id) ?? { id, name: "Student", grade: "8", section: "A" };

const CIRCULARS: Circular[] = [
  {
    id: "pa1-timetable", title: "PA-1 Timetable Released", category: "Academics", important: true, pinned: true,
    date: addDays(-1), postedBy: "Anitha Nair",
    summary: "The PA-1 timetable for Grades 6 to 10 has been released. Please find the detailed schedule attached.",
    body: ["Dear Parents,", "This is to inform you that the PA-1 timetable for Grades 6 to 10 has been released. Please find the detailed schedule in the attached PDF.", "Students are advised to prepare well and follow the schedule strictly.", "Regards,", "Assisi School Administration"],
    attachment: { name: "Timetable_PA1.pdf", url: "https://assisi.ac.in/", size: "1.24 MB" },
  },
  { id: "canteen-prices", title: "Updated Canteen Prices", category: "General", important: false, date: addDays(-1), postedBy: "Office",
    summary: "From 1 July, there will be a revision in the prices of food items available at the canteen.",
    body: ["Dear Parents,", "From 1 July, there will be a revision in the prices of food items available at the canteen. The revised menu is displayed outside the canteen.", "Regards,", "Assisi School Administration"] },
  { id: "talent-fest", title: "Assisi Talent Fest", category: "Event", important: false, date: addDays(-2), postedBy: "Cultural Committee",
    summary: "The Assisi Talent Fest has begun! Students can register for the following events.",
    body: ["Dear Parents,", "The Assisi Talent Fest has begun! Students can register through their class teachers for singing, dance, instrumental, drama and art events.", "Registrations close on Friday.", "Regards,", "Cultural Committee"] },
  { id: "bus-routes", title: "Bus Route Changes", category: "Transport", important: true, date: addDays(-3), postedBy: "Transport Office",
    summary: "Please note the changes in bus routes starting from next Monday.",
    body: ["Dear Parents,", "Please note the changes in bus routes starting from next Monday. Updated stop timings are available in the Transport section of this app.", "Regards,", "Transport Office"] },
  { id: "fee-reminder", title: "Fee Payment Reminder", category: "Fees", important: true, date: addDays(-3), postedBy: "Accounts Office",
    summary: "This is a reminder to pay the Term 2 fees before the due date to avoid late charges.",
    body: ["Dear Parents,", "This is a reminder to pay the Term 2 fees before the due date shown in the Fees section to avoid late charges.", "Regards,", "Accounts Office"] },
  { id: "holiday-onam", title: "Holiday Notice", category: "Holiday", important: false, date: addDays(-6), postedBy: "Principal's Office",
    summary: "The school will remain closed for the upcoming festival holidays.",
    body: ["Dear Parents,", "The school will remain closed for the upcoming festival holidays. Classes resume as per the school calendar.", "Regards,", "Principal"] },
];

const NOTIFS: AppNotification[] = [
  { id: "n1", kind: "circular", title: "New circular", body: "PA-1 Timetable Released", at: new Date(Date.now() - 3600e3 * 3).toISOString(), href: "/circulars/pa1-timetable", read: false },
  { id: "n2", kind: "fees", title: "Fee reminder", body: "Term 2 instalment is due soon", at: new Date(Date.now() - 3600e3 * 26).toISOString(), href: "/fees", read: false },
  { id: "n3", kind: "transport", title: "Route update", body: "Bus 12 timings changed from Monday", at: new Date(Date.now() - 3600e3 * 50).toISOString(), href: "/transport", read: true },
  { id: "n4", kind: "exam", title: "Exam schedule", body: "PA-1 begins soon. View the schedule", at: new Date(Date.now() - 3600e3 * 72).toISOString(), href: "/exams", read: true },
];

export const mockApi: Api = {
  async requestOtp(admissionNo, phone) {
    await wait(undefined, 500);
    if (!matchLogin(admissionNo, phone)) throw new Error("These details don’t match the school’s records. Check the admission number and the mobile number registered with the school.");
  },
  async verifyOtp(admissionNo, phone, code) {
    await wait(undefined, 500);
    if (!/^\d{6}$/.test(code)) throw new Error("Enter the 6-digit code we sent you.");
    const m = matchLogin(admissionNo, phone);
    if (!m) throw new Error("These details don’t match the school’s records.");
    return { token: "session-" + phone, parent: { id: "p-" + phone, name: m.parent.name, relation: m.parent.relation, phone }, students: m.students.map(toStudent) };
  },
  students: () => wait(useSession.getState().children, 120),
  async linkStudent(admissionNo) {
    await wait(undefined, 450);
    const { parent, children, setChildren } = useSession.getState();
    const found = findByAdmission(admissionNo);
    if (!found || !parent || found.phones.length === 0) throw new Error("No child with this admission number is linked to your mobile number.");
    if (children.some((c) => c.id === found.id)) throw new Error("This child is already added.");
    const child = toStudent(found);
    setChildren([...children, child]);
    return child;
  },
  async removeStudent(id) {
    await wait(undefined, 300);
    useSession.getState().setChildren(useSession.getState().children.filter((c) => c.id !== id));
  },
  circulars: () => wait(CIRCULARS),
  circular: (id) => wait(CIRCULARS.find((c) => c.id === id)),
  events: () =>
    wait([
      { id: "e1", title: "PA-1 begins", date: addDays(5), endDate: addDays(11), type: "exam", note: "Grades 6–10" },
      { id: "e2", title: "Talent Fest finals", date: addDays(3), type: "event", note: "Main auditorium, 10:00 AM" },
      { id: "e3", title: "Parent–Teacher Meeting", date: addDays(14), type: "ptm", note: "Slots shared by class teachers" },
      { id: "e4", title: "Festival holiday", date: addDays(8), endDate: addDays(9), type: "holiday" },
      { id: "e5", title: "Sports Day", date: addDays(21), type: "event", note: "Bring sports uniform" },
      { id: "e6", title: "Science Exhibition", date: addDays(-4), type: "event" },
      { id: "e7", title: "Term 2 begins", date: addDays(-12), type: "event" },
      { id: "e8", title: "Founder's Day", date: addDays(27), type: "holiday" },
    ]),
  performance(id) {
    const subj = (name: string, max: number, slot: number) => ({
      subject: name,
      marks: Math.round(max * (0.6 + 0.38 * rnd(id, slot))),
      max,
      classAvg: Math.round(max * (0.58 + 0.14 * rnd(id, slot + 50))),
    });
    const total = 150;
    const present = Math.round(total * (0.88 + 0.11 * rnd(id, 99)));
    const result: Performance = {
      attendance: present / total, daysPresent: present, daysTotal: total,
      terms: [
        { term: "Term 1", rank: 1 + Math.floor(rnd(id, 1) * 14), classSize: 38, subjects: [subj("English", 100, 9), subj("Mathematics", 100, 1), subj("Physics", 100, 2), subj("Chemistry", 100, 3), subj("Biology", 100, 4), subj("Social Science", 100, 5), subj("Hindi", 100, 6), subj("Malayalam", 100, 7), subj("Computer Science", 50, 8)] },
        { term: "PA-1", rank: 1 + Math.floor(rnd(id, 7) * 14), classSize: 38, subjects: [subj("English", 40, 17), subj("Mathematics", 40, 11), subj("Physics", 40, 12), subj("Chemistry", 40, 13), subj("Biology", 40, 14), subj("Social Science", 40, 15), subj("Malayalam", 40, 16)] },
      ],
    };
    return wait(result);
  },
  exams(id) {
    const st = studentOf(id);
    const room = `Room ${st.grade}${st.section}`;
    const mk = (n: number, subject: string, days: number, syllabus: string) => ({ id: `x${n}`, title: "PA-1", subject, date: addDays(days), time: "9:00 – 10:30", room, syllabus });
    const res = (n: number, title: string, days: number) => {
      const percent = Math.round(66 + 26 * rnd(id, 200 + n));
      return { id: `r${n}`, title, date: addDays(days), percent, grade: percent >= 90 ? "A+" : percent >= 80 ? "A" : percent >= 70 ? "B+" : "B" };
    };
    const out: Exams = {
      upcoming: [
        mk(0, "English", 3, "Letter writing, Unseen passage, Grammar: tenses"),
        mk(1, "Mathematics", 5, "Polynomials, Linear equations in two variables"),
        mk(2, "Physics", 7, "Motion, Force and laws of motion"),
        mk(3, "Chemistry", 9, "Matter in our surroundings, Atoms and molecules"),
        mk(4, "Social Science", 11, "The French Revolution, Democracy and rights"),
      ],
      results: [res(1, "Term 1 Final", -90), res(2, "Unit Test 2", -130), res(3, "Unit Test 1", -170)],
    };
    return wait(out);
  },
  alerts: () => wait([]),
  meetings: () => wait({ teacher: "", booked: null, open: [] }),
  bookMeeting: () => wait({ teacher: "", booked: null, open: [] }),
  cancelMeeting: () => wait({ teacher: "", booked: null, open: [] }),
  gatePasses: () => wait([]),
  async requestGatePass() { throw new Error("Connect to the school server to request a gate pass."); },
  cancelGatePass: () => wait(undefined),
  consents: () => wait([]),
  answerConsent: () => wait(undefined),
  timetable: (studentId) => {
    const st = DIRECTORY.find((d) => d.id === studentId);
    const g = Number(st ? st.grade : 9);
    const wk = [
      ["Social Science", "English", "Biology", "Social Science", "Third Language", "Yoga", "English", "Chemistry", "Mathematics"],
      ["Social Science", "Life Skills", "Second Language", "Second Language", "Science Practical", "Science Practical", "Mathematics", "Library", "English"],
      ["Social Science", "Physics", "Artificial Intelligence", "Mathematics", "Mathematics", "Chemistry", "Art Education", "Social Science", "Second Language"],
      ["Social Science", "Social Science", "English", "English", "Physics", "Mathematics", "Second Language", "Second Language", "Games"],
      ["Social Science", "Mathematics", "Mathematics", "Second Language", "Biology", "English", "Work Experience", "Artificial Intelligence (Lab)", "Social Science"],
    ];
    const times = [["08:15", "08:55"], ["08:55", "09:35"], ["09:45", "10:25"], ["10:25", "11:05"], ["11:05", "11:45"], ["11:45", "12:25"], ["12:55", "13:35"], ["13:35", "14:15"], ["14:20", "15:00"], ["15:00", "15:30"]];
    const last = g >= 9 ? 10 : 9;
    return wait({
      classKey: st ? `${st.grade}-${st.section}` : "9-B", ends: times[last - 1][1], entered: true,
      breaks: [{ after: 2, label: "Break", from: "09:35", to: "09:45" }, { after: 6, label: "Lunch break", from: "12:25", to: "12:55" }, { after: 8, label: "Break", from: "14:15", to: "14:20" }],
      days: wk.map((row, i) => ({ day: i + 1, periods: Array.from({ length: last }, (_, p) => ({ period: p + 1, start: times[p][0], end: times[p][1], entries: p < 9 ? [{ subject: row[p], teacher: "" }] : [{ subject: "Special class", teacher: "" }] })) })),
    });
  },
  transport: () =>
    wait({
      route: "Route 12 · Kakkanad – Infopark – School",
      busNo: "KL-07 BX 2412",
      status: "On time",
      attendant: { name: "Mary Jose", phone: "+919876500013" },
      stops: [
        { name: "Kakkanad Junction", time: "6:55 AM", state: "done" },
        { name: "Collectorate", time: "7:02 AM", state: "done" },
        { name: "Infopark Gate 2", time: "7:10 AM", state: "next", mine: true },
        { name: "Seaport–Airport Rd", time: "7:22 AM", state: "upcoming" },
        { name: "Assisi Vidyaniketan", time: "7:40 AM", state: "upcoming" },
      ],
    }),
  fees(id) {
    const st = studentOf(id);
    const term = 16000 + (Number(st.grade) || 1) * 1500;
    const out: Fees = {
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
    return wait(out);
  },
  homework(id) {
    const st = studentOf(id);
    const g = st.grade;
    const hw = (n: number, subject: string, title: string, details: string, due: number, kind: HomeworkItem["kind"] = "homework"): HomeworkItem =>
      ({ id: `hw-${id}-${n}`, subject, title, details, assigned: addDays(due - 2 - Math.floor(rnd(id, 300 + n) * 3)), due: addDays(due), kind });
    const all: HomeworkItem[] = [
      hw(1, "Mathematics", `Exercise 4.2, Q1–10`, `Class ${g} textbook. Show all steps neatly in the notebook.`, 1),
      hw(2, "Hindi", "Patra lekhan: letter to the Principal", "Write a formal letter (150 words) requesting a library period each week.", 2),
      hw(9, "English", "Formal letter to the Editor", "Write a letter (120 words) about waste on your street. Use the format taught in class.", 3),
      hw(3, "Biology", "Draw & label the cell diagram", "Use a pencil first; colour only after the teacher checks it.", 3),
      hw(4, "Social Science", "Map work: rivers of India", "Mark and label any 8 major rivers on the outline map.", 4),
      hw(5, "Malayalam", "Vayana kurippu", "Read the lesson aloud and write 5 new words with meanings.", 0),
      hw(6, "Computer Science", "Mini project: My school website", "Design one page in a text editor. Bring it on a pen drive.", 8, "project"),
      hw(7, "Mathematics", "Worksheet 3 – Rational numbers", "Printed copy given in class. Return with a parent signature.", -1),
      hw(8, "Physics", "Numericals on speed and velocity", "Solve questions 1 to 8 from the worksheet and write the formulae used.", 5),
      { id: `hw-${id}-note`, subject: "Class teacher", title: "PA-1 prep reminder", details: `Please revise Chapters 1–3 daily and keep the ${st.name.split(" ")[0]}'s diary signed.`, assigned: addDays(0), due: addDays(5), kind: "note" },
    ];
    return wait(all);
  },
  leaves: (id) => wait(useSession.getState().leaves[id] ?? [{ id: `lv-${id}-seed`, from: addDays(-20), to: addDays(-19), reason: "Fever / illness" as const, note: "Viral fever, doctor’s rest advised.", status: "approved" as const, createdAt: addDays(-21), reviewedBy: "Class teacher" }], 160),
  async applyLeave(id, input: NewLeave) {
    await wait(undefined, 600);
    const lv: LeaveRequest = { id: "lv-" + Date.now().toString(36), from: input.from, to: input.to, reason: input.reason, note: input.note?.trim() || undefined, status: "pending", createdAt: today() };
    // first time: persist the seeded history too so it doesn't vanish once a real request is added
    if (!useSession.getState().leaves[id]) useSession.setState((s) => ({ leaves: { ...s.leaves, [id]: [{ id: `lv-${id}-seed`, from: addDays(-20), to: addDays(-19), reason: "Fever / illness", note: "Viral fever, doctor’s rest advised.", status: "approved", createdAt: addDays(-21), reviewedBy: "Class teacher" }] } }));
    useSession.getState().addLeave(id, lv);
    return lv;
  },
  albums: () =>
    wait([
      { id: "a1", title: "Science Exhibition", date: addDays(-4), count: 48, hue: ["#F6D488", "#E8A23A"] },
      { id: "a2", title: "Independence Day", date: addDays(-40), count: 36, hue: ["#F5C9B5", "#D9774F"] },
      { id: "a3", title: "Inter-school Football", date: addDays(-55), count: 62, hue: ["#CFE3C6", "#6E9A5F"] },
      { id: "a4", title: "Art & Craft Fair", date: addDays(-70), count: 27, hue: ["#E9D2EE", "#A8689C"] },
      { id: "a5", title: "Annual Day", date: addDays(-180), count: 120, hue: ["#C9DDF1", "#5C8DC4"] },
      { id: "a6", title: "Field Trip: Munnar", date: addDays(-200), count: 85, hue: ["#F9D5DC", "#D6728A"] },
    ]),
  birthdays(id) {
    const grade = studentOf(id).grade;
    const list: Birthday[] = DIRECTORY.filter((d) => d.grade === grade && d.id !== id).map((d) => ({ id: d.id, name: d.name, grade: d.grade, section: d.section, date: addDays(d.bdayOffset) }));
    return wait(list.sort((a, b) => a.date.localeCompare(b.date)));
  },
  teachers: () => wait(TEACHERS),
  resources: () =>
    wait([
      { id: "rs1", title: "Class 8 Syllabus 2026-27", kind: "pdf", subject: "General", size: "820 KB", url: "https://assisi.ac.in/", grades: ["8"] },
      { id: "rs2", title: "Mathematics worksheet: Rational numbers", kind: "pdf", subject: "Mathematics", size: "340 KB", url: "https://assisi.ac.in/", grades: ["8"] },
      { id: "rs3", title: "Chemistry lab manual", kind: "doc", subject: "Chemistry", size: "1.1 MB", url: "https://assisi.ac.in/", grades: ["9", "10"] },
      { id: "rs9", title: "English grammar practice: tenses", kind: "pdf", subject: "English", size: "260 KB", url: "https://assisi.ac.in/" },
      { id: "rs4", title: "Hindi vyakaran worksheet", kind: "pdf", subject: "Hindi", size: "190 KB", url: "https://assisi.ac.in/", grades: ["6", "7", "8"] },
      { id: "rs5", title: "Khan Academy: Linear equations", kind: "link", subject: "Mathematics", url: "https://www.khanacademy.org/", grades: ["8", "9"] },
      { id: "rs6", title: "School uniform guidelines", kind: "pdf", subject: "General", size: "260 KB", url: "https://assisi.ac.in/" },
    ]),
  schoolInfo: () =>
    wait({
      name: "Assisi Vidyaniketan Public School",
      tagline: "Kakkanad, Kochi",
      address: "Kakkanad, Kochi, Kerala, India",
      phone: "+91 484 000 0000",
      email: "office@assisi.ac.in",
      website: "https://assisi.ac.in/",
      timings: "Mon–Fri · 8:30 AM – 3:30 PM",
      mapsUrl: "https://maps.google.com/?q=Assisi+Vidyaniketan+Public+School+Kakkanad",
      leaders: [{ name: "Principal", role: "Head of School" }, { name: "Vice Principal", role: "Academics" }],
      facts: [{ label: "Board", value: "CBSE" }, { label: "Medium", value: "English" }, { label: "Houses", value: "4" }],
    }),
  notifications: () => wait(NOTIFS),
  submitFeedback: () => wait(undefined, 600),
};
