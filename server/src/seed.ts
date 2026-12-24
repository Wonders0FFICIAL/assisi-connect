/**
 * Fills the database with the sample school (the same people the app shows today).
 * Safe to run once on an empty database. To start over: npm run seed -- --reset  (this EMPTIES the Assisi collections only).
 */
import mongoose from "mongoose";
import { DIRECTORY, SAMPLE_PARENT, toStudent } from "../../src/api/directory";
import { TEACHERS } from "../../src/api/staff";
import { addDays } from "../../src/lib/dates";
import { config } from "./config";
import * as content from "./content";
import { Album, Attendance, Circular, Doc, Event, Feedback, Homework, Leave, Mark, Notification, Otp, Parent, Alert, Consent, ConsentReply, GatePass, Meeting, Period, Resource, Route, Staff, Student, StudentData } from "./models";
import { examsFor, feesFor, homeworkFor, performanceFor } from "./studentContent";
import { fromStored, toStored } from "./fees";
import { buildTimetable } from "./timetableSeed";

export async function seed() {
  const reset = process.argv.includes("--reset");
  const models = [Student, Parent, Staff, Otp, Circular, Event, Notification, Resource, Album, Homework, Leave, StudentData, Feedback, Attendance, Mark, Route, Period, Alert, Consent, ConsentReply, GatePass, Meeting];
  if (await Student.estimatedDocumentCount()) {
    if (!reset) throw new Error("The database already has students. Run `npm run seed -- --reset` to empty the Assisi collections and load the sample school again.");
    for (const m of models) await m.deleteMany({});
  }

  const today = new Date();
  const students = DIRECTORY.map((d) => {
    const dob = new Date(today); dob.setDate(dob.getDate() + d.bdayOffset); dob.setFullYear(dob.getFullYear() - (Number(d.grade) + 5));
    return { ...toStudent(d), admissionNo: d.admissionNo, dob: dob.toISOString().slice(0, 10) };
  });
  await Student.insertMany(students);

  const own = DIRECTORY.filter((d) => d.phones.length > 0).map((d) => d.id);
  await Parent.create({ id: "p-" + config.seedPhone, name: SAMPLE_PARENT.name, relation: SAMPLE_PARENT.relation, phone: config.seedPhone, studentIds: own, linked: own });
  await Staff.insertMany(TEACHERS);
  await Period.insertMany(buildTimetable(TEACHERS));

  await Circular.insertMany(content.circulars());
  await Event.insertMany(content.events());
  await Album.insertMany(content.albums());
  await Resource.insertMany(content.resources());
  await Notification.insertMany(content.notifications());
  // school profile and transport are only filled in when missing, so edits made in the admin portal survive a re-seed
  for (const [key, data] of [["school", content.schoolInfo()]] as const) await Doc.updateOne({ key }, { $setOnInsert: { key, data } }, { upsert: true });

  await StudentData.insertMany(students.flatMap((s) => [
    { studentId: s.id, kind: "performance", data: performanceFor(s.id) },
    { studentId: s.id, kind: "exams", data: examsFor(s.id, s.grade, s.section) },
  ]));
  // Only the demo parent's children get sample fees and a bus route; every other student starts empty until the office fills it in.
  await StudentData.insertMany(own.map((id) => ({ studentId: id, kind: "fees", data: toStored(fromStored(feesFor(students.find((s) => s.id === id)!.grade))) })));
  await Route.create(content.sampleRoute());
  await Student.updateMany({ id: { $in: own } }, { $set: { routeId: "rt-12", stop: "Infopark Gate 2" } });
  const classes = Array.from(new Set(students.map((s) => `${s.grade}-${s.section}`)));
  await Homework.insertMany(classes.flatMap((c) => homeworkFor(c).map((h) => ({ ...h, class: c }))));
  await Leave.create({ id: "lv-seed-1", studentId: "st-7089", from: addDays(-20), to: addDays(-19), reason: "Fever / illness", note: "Viral fever, doctor’s rest advised.", status: "approved", createdAt: addDays(-21), reviewedBy: "Class teacher" });

  return { students: students.length, staff: TEACHERS.length, parentPhone: config.seedPhone };
}

if (process.argv[1]?.endsWith("seed.ts")) {
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10_000 });
  console.log(`Seeding database "${mongoose.connection.name}"...`);
  const r = await seed();
  console.log(`Done: ${r.students} students, ${r.staff} staff. Sample parent mobile number: ${r.parentPhone} (admission numbers 7089 or 6140P)`);
  await mongoose.disconnect();
}
