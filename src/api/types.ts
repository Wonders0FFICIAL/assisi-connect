/**
 * Shared contract between the mobile app and the website/backend.
 * Dates are ISO strings: `YYYY-MM-DD` for days, full ISO for timestamps.
 * See docs/API.md for the matching REST endpoints.
 */
export type ID = string;

export type Relation = "Mother" | "Father" | "Guardian";
export type Parent = { id: ID; name: string; phone: string; email?: string; relation?: Relation };

export type Student = {
  id: ID;
  name: string;
  grade: string; // "8"
  section: string; // "B"
  rollNo?: number;
  admissionNo?: string;
  house?: string;
  classTeacher?: string;
  dob?: string;
};

export type Teacher = {
  id: ID;
  name: string;
  subject: string;
  department: string;
  /** shown in the parent app, e.g. "Head of Science", "Section Head · Classes 3 to 5" */
  titles: string[];
  /** school leadership (principal, section heads, coordinators) */
  leadership?: boolean;
  /** e.g. "M.Sc. Mathematics, B.Ed" */
  degree: string;
  /** classes they teach, "8-B" style */
  classes: string[];
  /** set when they are the class teacher of one class */
  classTeacherOf?: string;
};

export type CircularCategory = "General" | "Academics" | "Event" | "Transport" | "Fees" | "Holiday";
export type Circular = {
  id: ID;
  title: string;
  summary: string;
  body: string[];
  category: CircularCategory;
  important: boolean;
  pinned?: boolean;
  date: string;
  postedBy: string;
  attachment?: { name: string; url: string; size: string };
};

export type EventType = "holiday" | "exam" | "event" | "ptm";
export type CalendarEvent = { id: ID; title: string; date: string; endDate?: string; type: EventType; note?: string };

export type SubjectMark = { subject: string; marks: number; max: number; classAvg: number };
export type TermResult = { term: string; subjects: SubjectMark[]; rank: number; classSize: number };
export type Performance = { attendance: number; daysPresent: number; daysTotal: number; terms: TermResult[] };

export type Exam = { id: ID; title: string; subject: string; date: string; time: string; room: string; syllabus: string };
export type Exams = { upcoming: Exam[]; results: { id: ID; title: string; date: string; percent: number; grade: string }[] };

export type TimetablePeriod = { period: number; start: string; end: string; entries: { subject: string; teacher: string }[] };
export type SchoolAlert = { id: ID; title: string; body: string; level: "urgent" | "info"; at: string; until: string };
export type MeetingSlot = { id: ID; date: string; start: string; end: string; note: string };
export type Meetings = { teacher: string; booked: MeetingSlot | null; open: MeetingSlot[] };
export type GatePass = { id: ID; date: string; time: string; pickupBy: string; relation: string; reason: string; status: "pending" | "approved" | "declined" | "cancelled" | "collected"; code?: string; decidedBy?: string; createdAt: string };
export type NewGatePass = Pick<GatePass, "date" | "time" | "pickupBy" | "relation" | "reason">;
export type Consent = { id: ID; title: string; body: string; eventDate?: string; deadline: string; open: boolean; answer: "yes" | "no" | null; answeredBy: string; answeredAt: string };
export type Timetable = { classKey: string; ends: string; entered: boolean; breaks: { after: number; label: string; from: string; to: string }[]; days: { day: number; periods: TimetablePeriod[] }[] };

export type Stop = { name: string; time: string; state: "done" | "next" | "upcoming"; mine?: boolean };
export type Transport = {
  route: string;
  busNo: string;
  status: "On time" | "Delayed" | "Not running";
  /** a short note from the office, shown when the bus is delayed or not running */
  notice?: string;
  attendant: { name: string; phone: string };
  stops: Stop[];
};

export type Installment = { id: ID; title: string; amount: number; dueDate: string; status: "paid" | "due" | "overdue" | "upcoming" };
export type Fees = {
  currency: "INR";
  totalAnnual: number;
  paid: number;
  installments: Installment[];
  receipts: { id: ID; date: string; amount: number; mode: string; ref: string }[];
};

export type Album = { id: ID; title: string; date: string; count: number; hue: [string, string]; /** real photos once the office has uploaded some */ photos?: { url: string }[] };
export type Birthday = { id: ID; name: string; grade: string; section: string; /** next birthday */ date: string };
export type Resource = { id: ID; title: string; kind: "pdf" | "link" | "doc" | "video"; subject: string; size?: string; url: string; /** classes it is meant for; empty or missing means the whole school */ grades?: string[] };

export type SchoolInfo = {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  timings: string;
  mapsUrl: string;
  leaders: { name: string; role: string }[];
  facts: { label: string; value: string }[];
};

export type AppNotification = { id: ID; title: string; body: string; at: string; kind: "circular" | "fees" | "exam" | "transport" | "general"; href?: string; read: boolean };

export type LeaveReason = "Fever / illness" | "Medical appointment" | "Family function" | "Travel" | "Other";
export type LeaveRequest = { id: ID; from: string; to: string; reason: LeaveReason; note?: string; status: "pending" | "approved" | "declined"; createdAt: string; reviewedBy?: string };
export type NewLeave = { from: string; to: string; reason: LeaveReason; note?: string };

export type HomeworkItem = { id: ID; subject: string; title: string; details?: string; assigned: string; due: string; kind: "homework" | "project" | "note"; attachment?: { name: string; url: string; size: string } };

export type FeedbackInput = { category: "Bug" | "Idea" | "Praise" | "Other"; rating: number; message: string };

/** Everything the UI needs from a backend. Implemented by mock.ts and http.ts. */
export interface Api {
  /** Sends an OTP to the mobile number if it is linked to the admission number; rejects otherwise. */
  requestOtp(admissionNo: string, phone: string): Promise<void>;
  /** Returns the parent and all children linked to that mobile number (from the school database). */
  verifyOtp(admissionNo: string, phone: string, code: string): Promise<{ token: string; parent: Parent; students: Student[] }>;
  students(): Promise<Student[]>;
  /** Link (back) a child by admission number; it must belong to the signed-in mobile number. */
  linkStudent(admissionNo: string): Promise<Student>;
  removeStudent(id: ID): Promise<void>;
  circulars(): Promise<Circular[]>;
  circular(id: ID): Promise<Circular | undefined>;
  events(): Promise<CalendarEvent[]>;
  performance(studentId: ID): Promise<Performance>;
  exams(studentId: ID): Promise<Exams>;
  /** null when this child does not use school transport */
  transport(studentId: ID): Promise<Transport | null>;
  fees(studentId: ID): Promise<Fees>;
  timetable(studentId: ID): Promise<Timetable>;
  alerts(): Promise<SchoolAlert[]>;
  meetings(studentId: ID): Promise<Meetings>;
  bookMeeting(studentId: ID, slotId: ID, note: string): Promise<Meetings>;
  cancelMeeting(studentId: ID, slotId: ID): Promise<Meetings>;
  gatePasses(studentId: ID): Promise<GatePass[]>;
  requestGatePass(studentId: ID, input: NewGatePass): Promise<GatePass>;
  cancelGatePass(studentId: ID, passId: ID): Promise<void>;
  consents(studentId: ID): Promise<Consent[]>;
  answerConsent(studentId: ID, consentId: ID, answer: "yes" | "no"): Promise<void>;
  homework(studentId: ID): Promise<HomeworkItem[]>;
  leaves(studentId: ID): Promise<LeaveRequest[]>;
  applyLeave(studentId: ID, input: NewLeave): Promise<LeaveRequest>;
  albums(): Promise<Album[]>;
  /** Birthdays of everyone in the same grade (all sections) as the student. */
  birthdays(studentId: ID): Promise<Birthday[]>;
  teachers(): Promise<Teacher[]>;
  resources(): Promise<Resource[]>;
  schoolInfo(): Promise<SchoolInfo>;
  notifications(): Promise<AppNotification[]>;
  submitFeedback(input: FeedbackInput): Promise<void>;
}
