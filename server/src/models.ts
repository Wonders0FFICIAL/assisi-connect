import mongoose, { Schema } from "mongoose";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const make = <T = any>(name: string, def: Record<string, unknown>, extra?: (s: Schema) => void) => {
  const s = new Schema(def, { versionKey: false });
  extra?.(s);
  return (mongoose.models[name] as mongoose.Model<T>) ?? mongoose.model<T>(name, s);
};
const Mixed = Schema.Types.Mixed;

export const Student = make("Student", {
  id: { type: String, required: true, unique: true }, admissionNo: { type: String, required: true, unique: true },
  name: String, grade: String, section: String, rollNo: Number, house: String, dob: String, classTeacher: String,
  routeId: String, stop: String, // school bus route and the stop this student boards at
}, (s) => s.index({ grade: 1 }));

export const Parent = make("Parent", {
  id: { type: String, required: true, unique: true }, name: String, relation: String,
  phone: { type: String, required: true, unique: true },
  studentIds: [String], // set by the school: the children this mobile number belongs to
  linked: [String], // the children currently shown in the app
});

export const Staff = make("Staff", {
  id: { type: String, required: true, unique: true }, name: String, subject: String, department: String, degree: String,
  titles: [String], leadership: Boolean, classes: [String], classTeacherOf: String,
});

export const Otp = make("Otp", { phone: { type: String, index: true }, codeHash: String, tries: { type: Number, default: 0 }, expiresAt: { type: Date, index: { expireAfterSeconds: 0 } } });
export const Circular = make("Circular", { id: { type: String, unique: true }, date: String, pinned: Boolean, grades: [String] }, (s) => s.set("strict", false));
export const Event = make("Event", { id: String, date: String }, (s) => s.set("strict", false));
export const Notification = make("Notification", { id: String, at: String, grades: [String] }, (s) => s.set("strict", false));
export const Alert = make("Alert", { id: { type: String, unique: true }, at: String, until: { type: String, index: true } }, (s) => s.set("strict", false));
export const Meeting = make("Meeting", { id: { type: String, unique: true }, staffId: { type: String, index: true }, classKey: { type: String, index: true }, date: String, start: String, end: String, studentId: { type: String, default: null }, note: String, bookedAt: String }, (s) => s.index({ staffId: 1, date: 1, start: 1 }, { unique: true }));
export const GatePass = make("GatePass", { id: { type: String, unique: true }, studentId: { type: String, index: true }, classKey: { type: String, index: true }, date: { type: String, index: true }, time: String, pickupBy: String, relation: String, reason: String, status: String, code: String, decidedBy: String, decidedAt: String, collectedAt: String, createdAt: String });
export const Consent = make("Consent", { id: { type: String, unique: true }, title: String, body: String, eventDate: String, deadline: String, grades: [String], createdAt: String });
export const ConsentReply = make("ConsentReply", { consentId: { type: String, index: true }, studentId: String, answer: String, by: String, at: String }, (s) => s.index({ consentId: 1, studentId: 1 }, { unique: true }));
/** One paper in an exam schedule, entered by the office. section "" means every section of the class. */
export const Exam = make("Exam", { id: { type: String, unique: true }, grade: String, section: String, title: String, subject: String, date: String, time: String, room: String, syllabus: String }, (s) => s.index({ grade: 1, date: 1 }));
export const Resource = make("Resource", { id: String }, (s) => s.set("strict", false));
export const Album = make("Album", { id: String, date: String }, (s) => s.set("strict", false));
export const Homework = make("Homework", { id: String, class: { type: String, index: true }, due: String }, (s) => s.set("strict", false));
export const Leave = make("Leave", { id: { type: String, unique: true }, studentId: { type: String, index: true }, from: String, to: String, reason: String, note: String, status: String, createdAt: String, reviewedBy: String });
export const StudentData = make("StudentData", { studentId: String, kind: String, data: Mixed }, (s) => s.index({ studentId: 1, kind: 1 }, { unique: true }));
export const Doc = make("Doc", { key: { type: String, unique: true }, data: Mixed });
export const Feedback = make("Feedback", { parentId: String, category: String, rating: Number, message: String, at: Date });

export const Admin = make("Admin", { email: { type: String, unique: true }, name: String, role: { type: String, default: "admin" }, staffId: String, disabled: { type: Boolean, default: false }, mustChange: { type: Boolean, default: false }, salt: String, hash: String, lastLogin: Date });
export const AuditLog = make("AuditLog", { at: Date, admin: String, action: String, target: String, detail: Mixed }, (s) => s.index({ at: -1 }));

export const Attendance = make("Attendance", { studentId: String, date: String, status: String, markedBy: String, createdAt: Date, editedAt: Date, editedBy: String, reason: String }, (s) => s.index({ studentId: 1, date: 1 }, { unique: true }));

/** Uploaded files (circular PDFs, homework sheets, library items). Kept in the database so it needs no extra service. */
export const FileDoc = make("FileDoc", { id: { type: String, unique: true }, name: String, mime: String, size: Number, data: Buffer, by: String, at: Date });
/** One mark for one student in one exam and subject. Entered by that subject's teacher. */
export const Mark = make("Mark", { studentId: String, term: String, subject: String, marks: Number, max: Number, by: String, at: Date }, (s) => s.index({ studentId: 1, term: 1, subject: 1 }, { unique: true }));

/** A school bus route. Students are assigned a route and a stop in the admin portal. */
export const Route = make("Route", { id: { type: String, unique: true }, name: String, busNo: String, status: String, notice: String, attendant: Mixed, stops: Mixed }, (s) => s.set("strict", false));

/** Timetable cell: which teacher teaches what to a class in a period of a weekday (1 = Monday). */
export const Period = make("Period", { classKey: String, day: Number, period: Number, subject: String, staffId: String }, (s) => { s.index({ classKey: 1, day: 1, period: 1, subject: 1 }, { unique: true }); s.index({ staffId: 1, day: 1, period: 1 }); });
/** A teacher's own leave. approver is a staff id (the HoD) or "admin" (the vice principal's office). */
export const StaffLeave = make("StaffLeave", { id: { type: String, unique: true }, staffId: String, from: String, to: String, reason: String, status: { type: String, default: "pending" }, approver: String, decidedBy: String, decidedAt: Date, createdAt: Date });
/** A substitute teacher for one period of one class on one date. */
export const Cover = make("Cover", { id: { type: String, unique: true }, date: String, period: Number, classKey: String, absentStaffId: String, subStaffId: String, by: String, at: Date }, (s) => { s.index({ date: 1, period: 1, classKey: 1, absentStaffId: 1 }, { unique: true }); s.index({ subStaffId: 1, date: 1 }); });
/** Notices for staff (cover duty, leave decisions, teachers on leave in your section). */
export const StaffNotice = make("StaffNotice", { id: { type: String, unique: true }, staffId: String, title: String, body: String, at: Date, read: { type: Boolean, default: false } }, (s) => s.index({ staffId: 1, at: -1 }));
