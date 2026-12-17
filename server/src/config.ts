import "dotenv/config";

const need = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Missing ${k}. Copy server/.env.example to server/.env and fill it in.`);
  return v;
};

export const config = {
  port: Number(process.env.PORT ?? 3000),
  mongoUri: need("MONGODB_URI"),
  jwtSecret: need("JWT_SECRET"),
  otpMode: process.env.OTP_MODE ?? "console",
  seedPhone: (process.env.SEED_PARENT_PHONE ?? "9876543210").replace(/\D/g, "").slice(-10),
  adminEmail: (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD ?? "",
  corsOrigin: process.env.CORS_ORIGIN ?? "*",
};
if (config.jwtSecret.length < 32) throw new Error("JWT_SECRET must be at least 32 characters.");
