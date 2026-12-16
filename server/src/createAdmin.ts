/** Creates (or resets the password of) an admin account for the admin portal: npm run create-admin */
import mongoose from "mongoose";
import readline from "node:readline";
import { hashPassword } from "./admin";
import { config } from "./config";
import { Admin } from "./models";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
let muted = false;
const w = (rl as unknown as { _writeToOutput: (s: string) => void });
const orig = w._writeToOutput.bind(rl);
w._writeToOutput = (s: string) => { if (!muted) orig(s); };
const ask = (q: string, hide = false) => new Promise<string>((res) => { muted = false; rl.question(q, (a) => { muted = false; if (hide) console.log(); res(a.trim()); }); muted = hide; });

const name = await ask("Name (shown in the portal, e.g. Office): ");
const email = (await ask("Email: ")).toLowerCase();
const password = await ask("Password (at least 12 characters; typing is hidden): ", true);
rl.close();
if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("That is not a valid email.");
if (password.length < 12) throw new Error("Use a password of at least 12 characters.");
await mongoose.connect(config.mongoUri);
await Admin.updateOne({ email }, { email, name: name || "Office", ...hashPassword(password) }, { upsert: true });
console.log(`Admin ${email} is ready. Open /admin on the server and sign in.`);
await mongoose.disconnect();
