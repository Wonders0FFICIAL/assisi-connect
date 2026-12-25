/**
 * Rate limits. A whole school (staff WiFi) or many phones on one mobile carrier can share a single public
 * address, so ordinary requests are limited per signed-in session, with a much higher ceiling per address.
 */
import crypto from "node:crypto";
import type { Request } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

const ip = (req: Request) => ipKeyGenerator(req.ip ?? "0.0.0.0");
const session = (req: Request) => {
  const h = req.headers.authorization;
  return h ? crypto.createHash("sha256").update(h).digest("hex") : ip(req);
};
const busy = { message: "Too many requests. Wait a minute and try again." };

export const apiLimits = (perSession = 240, perAddress = perSession * 10) => [
  rateLimit({ windowMs: 60_000, limit: perAddress, keyGenerator: ip, standardHeaders: false, legacyHeaders: false, message: busy }),
  rateLimit({ windowMs: 60_000, limit: perSession, keyGenerator: session, standardHeaders: true, legacyHeaders: false, message: busy }),
];

/** Portal sign-in: only wrong attempts count. 10 per account from one address, 100 from one address in total. */
export const loginLimits = () => {
  const common = { windowMs: 15 * 60_000, skipSuccessfulRequests: true, legacyHeaders: false, message: { message: "Too many sign-in attempts. Try again in 15 minutes." } };
  return [
    rateLimit({ ...common, limit: 100, standardHeaders: false, keyGenerator: ip }),
    rateLimit({ ...common, limit: 10, standardHeaders: true, keyGenerator: (req) => `${ip(req)} ${String(req.body?.email ?? "").trim().toLowerCase()}` }),
  ];
};

/** Parent sign-in: stops one address trying endless admission and mobile number pairs. Only failures count. */
export const authLimit = () => rateLimit({ windowMs: 15 * 60_000, limit: 100, skipSuccessfulRequests: true, standardHeaders: false, legacyHeaders: false, keyGenerator: ip, message: { message: "Too many sign-in attempts. Try again in 15 minutes." } });
