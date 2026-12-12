import { addDays, iso } from "../lib/dates";
import type { Api, AppNotification, Circular, Student } from "./types";

const wait = <T,>(v: T, ms = 220) => new Promise<T>((r) => setTimeout(() => r(v), ms));

const STUDENTS: Student[] = [
  { id: "s1", name: "Aarav Menon", grade: "8", section: "B", rollNo: 14, admissionNo: "AVPS/2019/0412", house: "Francis", classTeacher: "Mrs. Anitha Nair", dob: "2012-03-18" },
  { id: "s2", name: "Anaya Menon", grade: "4", section: "A", rollNo: 7, admissionNo: "AVPS/2022/0873", house: "Clare", classTeacher: "Mrs. Rekha Thomas", dob: "2016-11-02" },
];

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
  { id: "n4", kind: "exam", title: "Exam schedule", body: "PA-1 begins soon — view the schedule", at: new Date(Date.now() - 3600e3 * 72).toISOString(), href: "/exams", read: true },
];

export const mockApi: Api = {
  requestOtp: () => wait(undefined, 500),
  async verifyOtp(phone, code) {
    await wait(undefined, 500);
    if (code !== "123456") throw new Error("Invalid code. In demo mode use 123456.");
    return { token: "demo-token", parent: { id: "p1", name: "Rajesh Menon", phone, email: "rajesh.menon@example.com" } };
  },
  students: () => wait(STUDENTS),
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
  performance: (id) =>
    wait({
      attendance: id === "s1" ? 0.94 : 0.97,
      daysPresent: id === "s1" ? 141 : 146,
      daysTotal: 150,
      terms: [
        {
          term: "Term 1", rank: id === "s1" ? 6 : 3, classSize: 38,
          subjects: [
            { subject: "English", marks: 82, max: 100, classAvg: 71 },
            { subject: "Mathematics", marks: 91, max: 100, classAvg: 68 },
            { subject: "Science", marks: 78, max: 100, classAvg: 66 },
            { subject: "Social Science", marks: 85, max: 100, classAvg: 72 },
            { subject: "Malayalam", marks: 88, max: 100, classAvg: 77 },
            { subject: "Computer", marks: 47, max: 50, classAvg: 38 },
          ],
        },
        {
          term: "PA-1", rank: id === "s1" ? 5 : 2, classSize: 38,
          subjects: [
            { subject: "English", marks: 36, max: 40, classAvg: 29 },
            { subject: "Mathematics", marks: 38, max: 40, classAvg: 27 },
            { subject: "Science", marks: 33, max: 40, classAvg: 27 },
            { subject: "Social Science", marks: 35, max: 40, classAvg: 29 },
            { subject: "Malayalam", marks: 34, max: 40, classAvg: 30 },
          ],
        },
      ],
    }),
  exams: () =>
    wait({
      upcoming: [
        { id: "x1", title: "PA-1", subject: "English", date: addDays(5), time: "9:00 – 10:30", room: "Room 8B", syllabus: "Ch 1–3, Grammar: tenses, letter writing" },
        { id: "x2", title: "PA-1", subject: "Mathematics", date: addDays(7), time: "9:00 – 10:30", room: "Room 8B", syllabus: "Rational numbers, Linear equations" },
        { id: "x3", title: "PA-1", subject: "Science", date: addDays(9), time: "9:00 – 10:30", room: "Room 8B", syllabus: "Crop production, Microorganisms" },
        { id: "x4", title: "PA-1", subject: "Social Science", date: addDays(11), time: "9:00 – 10:30", room: "Room 8B", syllabus: "How, when and where; Resources" },
      ],
      results: [
        { id: "r1", title: "Term 1 Final", date: addDays(-90), percent: 84, grade: "A" },
        { id: "r2", title: "Unit Test 2", date: addDays(-130), percent: 79, grade: "B+" },
        { id: "r3", title: "Unit Test 1", date: addDays(-170), percent: 88, grade: "A" },
      ],
    }),
  transport: () =>
    wait({
      route: "Route 12 · Kakkanad – Infopark – School",
      busNo: "KL-07 BX 2412",
      status: "On time",
      driver: { name: "Sunil Kumar", phone: "+919876500012" },
      attendant: { name: "Mary Jose", phone: "+919876500013" },
      stops: [
        { name: "Kakkanad Junction", time: "6:55 AM", state: "done" },
        { name: "Collectorate", time: "7:02 AM", state: "done" },
        { name: "Infopark Gate 2", time: "7:10 AM", state: "next", mine: true },
        { name: "Seaport–Airport Rd", time: "7:22 AM", state: "upcoming" },
        { name: "Assisi Vidyaniketan", time: "7:40 AM", state: "upcoming" },
      ],
    }),
  fees: () =>
    wait({
      currency: "INR", totalAnnual: 96000, paid: 48000,
      installments: [
        { id: "i1", title: "Term 1", amount: 24000, dueDate: addDays(-80), status: "paid" },
        { id: "i2", title: "Term 2", amount: 24000, dueDate: addDays(-40), status: "paid" },
        { id: "i3", title: "Term 3", amount: 24000, dueDate: addDays(9), status: "due" },
        { id: "i4", title: "Term 4", amount: 24000, dueDate: addDays(100), status: "upcoming" },
      ],
      receipts: [
        { id: "rc2", date: addDays(-42), amount: 24000, mode: "UPI", ref: "AVPS-RC-2208" },
        { id: "rc1", date: addDays(-82), amount: 24000, mode: "Net Banking", ref: "AVPS-RC-1971" },
      ],
    }),
  albums: () =>
    wait([
      { id: "a1", title: "Science Exhibition", date: addDays(-4), count: 48, hue: ["#F6D488", "#E8A23A"] },
      { id: "a2", title: "Independence Day", date: addDays(-40), count: 36, hue: ["#F5C9B5", "#D9774F"] },
      { id: "a3", title: "Inter-school Football", date: addDays(-55), count: 62, hue: ["#CFE3C6", "#6E9A5F"] },
      { id: "a4", title: "Art & Craft Fair", date: addDays(-70), count: 27, hue: ["#E9D2EE", "#A8689C"] },
      { id: "a5", title: "Annual Day", date: addDays(-180), count: 120, hue: ["#C9DDF1", "#5C8DC4"] },
      { id: "a6", title: "Field Trip: Munnar", date: addDays(-200), count: 85, hue: ["#F9D5DC", "#D6728A"] },
    ]),
  birthdays() {
    const t = new Date();
    const mk = (id: string, name: string, grade: string, off: number) => {
      const d = new Date(t);
      d.setDate(t.getDate() + off);
      return { id, name, grade, date: iso(d) };
    };
    return wait([mk("b1", "Diya Pillai", "8B", 0), mk("b2", "Rohan Varghese", "8B", 0), mk("b3", "Meera Nair", "7A", 2), mk("b4", "Joel Mathew", "8C", 4), mk("b5", "Sana Fathima", "8B", 9), mk("b6", "Adwait Krishnan", "9A", 13)]);
  },
  resources: () =>
    wait([
      { id: "rs1", title: "Class 8 Syllabus 2026–27", kind: "pdf", subject: "All subjects", size: "820 KB", url: "https://assisi.ac.in/" },
      { id: "rs2", title: "Mathematics worksheet – Rational numbers", kind: "pdf", subject: "Mathematics", size: "340 KB", url: "https://assisi.ac.in/" },
      { id: "rs3", title: "Science lab manual", kind: "doc", subject: "Science", size: "1.1 MB", url: "https://assisi.ac.in/" },
      { id: "rs4", title: "Reading list: Grade 8", kind: "pdf", subject: "English", size: "190 KB", url: "https://assisi.ac.in/" },
      { id: "rs5", title: "Khan Academy – Linear equations", kind: "link", subject: "Mathematics", url: "https://www.khanacademy.org/" },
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
