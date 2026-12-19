/** File uploads. Files are stored in MongoDB and served from /files/<random id>/<name>. */
import crypto from "node:crypto";
import express, { type Request, type Response } from "express";
import { HttpError } from "./errors";
import { FileDoc } from "./models";

export const MAX_MB = 8;
/** Allowed types, and the first bytes every real file of that type starts with. */
const TYPES: Record<string, { ext: string; magic: number[][]; inline: boolean }> = {
  "application/pdf": { ext: ".pdf", magic: [[0x25, 0x50, 0x44, 0x46]], inline: true },
  "image/png": { ext: ".png", magic: [[0x89, 0x50, 0x4e, 0x47]], inline: true },
  "image/jpeg": { ext: ".jpg", magic: [[0xff, 0xd8, 0xff]], inline: true },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { ext: ".docx", magic: [[0x50, 0x4b]], inline: false },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { ext: ".xlsx", magic: [[0x50, 0x4b]], inline: false },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": { ext: ".pptx", magic: [[0x50, 0x4b]], inline: false },
};

/** Put on a route: reads the raw file body. */
export const rawBody = express.raw({ type: Object.keys(TYPES), limit: `${MAX_MB}mb` });

const humanSize = (n: number) => (n >= 1024 * 1024 ? (n / 1024 / 1024).toFixed(2) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");

/** Stores the uploaded file and returns what to save on a circular, homework item or resource. */
export async function saveUpload(req: Request, by: string) {
  const mime = String(req.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
  const t = TYPES[mime];
  if (!t) throw new HttpError(400, "Only PDF, image (PNG or JPG), Word, Excel and PowerPoint files can be uploaded.");
  const buf = req.body as unknown;
  if (!Buffer.isBuffer(buf) || buf.length === 0) throw new HttpError(400, "Choose a file to upload.");
  if (!t.magic.some((m) => m.every((b, i) => buf[i] === b))) throw new HttpError(400, "That file looks damaged or is not really a " + t.ext.slice(1).toUpperCase() + " file.");
  let name = "file";
  try { name = decodeURIComponent(String(req.headers["x-file-name"] ?? "file")); } catch { /* keep default */ }
  name = name.replace(/[^\p{L}\p{N} _().-]+/gu, "").trim().slice(0, 80) || "file";
  if (!name.toLowerCase().endsWith(t.ext)) name += t.ext;
  const id = crypto.randomBytes(16).toString("hex");
  await FileDoc.create({ id, name, mime, size: buf.length, data: buf, by, at: new Date() });
  return { id, name, size: humanSize(buf.length), url: `/files/${id}/${encodeURIComponent(name)}` };
}

/** GET /files/:id/:name. The 32-character random id is the secret, so only people who were given the link can open it. */
export async function serveFile(req: Request, res: Response) {
  const f = (await FileDoc.findOne({ id: String(req.params.id) }).lean()) as { name: string; mime: string; data: { buffer?: Uint8Array } | Buffer } | null;
  if (!f) throw new HttpError(404, "File not found.");
  const t = TYPES[f.mime];
  const data = Buffer.isBuffer(f.data) ? f.data : Buffer.from((f.data as { buffer: Uint8Array }).buffer);
  res.removeHeader("Content-Security-Policy"); // the browser's own PDF viewer needs this off for a plain file response
  res.set({
    "Content-Type": f.mime, "Content-Length": String(data.length), "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `${t?.inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
    "Cache-Control": "public, max-age=86400, immutable", "Cross-Origin-Resource-Policy": "cross-origin",
  });
  res.end(data);
}

/** Turns "/files/..." paths into full addresses so the phone app can open them. */
export function absolutize<T>(value: T, origin: string): T {
  if (Array.isArray(value)) return value.map((x) => absolutize(x, origin)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, k === "url" && typeof v === "string" && v.startsWith("/files/") ? origin + v : absolutize(v, origin)])) as T;
  }
  return value;
}
export const originOf = (req: Request) => `${req.protocol}://${req.get("host")}`;
