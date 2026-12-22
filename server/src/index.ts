import mongoose from "mongoose";
import { hashPassword } from "./admin";
import { createApp } from "./app";
import { config } from "./config";
import { Admin } from "./models";
import { loadMissingTimetables } from "./timetableSeed";

await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10_000 });
console.log(`Connected to MongoDB database "${mongoose.connection.name}"`);
// The account named by ADMIN_EMAIL / ADMIN_PASSWORD always exists with exactly that password (checked at every start).
// To stop this, remove ADMIN_PASSWORD from the settings: the account then keeps whatever password it has.
if (config.adminEmail && config.adminPassword.length >= 12) {
  await Admin.updateOne({ email: config.adminEmail }, { $set: { email: config.adminEmail, name: "Office", role: "admin", disabled: false, mustChange: false, ...hashPassword(config.adminPassword) } }, { upsert: true });
  console.log(`Admin account ready: ${config.adminEmail}. Sign in at /admin.`);
} else if (!(await Admin.estimatedDocumentCount())) {
  console.warn("No admin accounts yet. Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) in .env and restart.");
}
try {
  const added = await loadMissingTimetables();
  if (added.length) console.log(`Timetables loaded for ${added.join(", ")}.`);
} catch (e) { console.warn("Could not load the class timetables:", (e as Error).message); }
createApp().listen(config.port, () => console.log(`Assisi Connect API listening on port ${config.port}`));
