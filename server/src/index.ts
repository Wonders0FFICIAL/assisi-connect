import mongoose from "mongoose";
import { hashPassword } from "./admin";
import { createApp } from "./app";
import { config } from "./config";
import { Admin } from "./models";

await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10_000 });
console.log(`Connected to MongoDB database "${mongoose.connection.name}"`);
if (!(await Admin.estimatedDocumentCount())) {
  if (config.adminEmail && config.adminPassword.length >= 12) {
    await Admin.create({ email: config.adminEmail, name: "Office", role: "admin", ...hashPassword(config.adminPassword) });
    console.log(`First admin account created for ${config.adminEmail}. Sign in at /admin.`);
  } else console.warn("No admin accounts yet. Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) in .env and restart to create the first one.");
}
createApp().listen(config.port, () => console.log(`Assisi Connect API listening on port ${config.port}`));
