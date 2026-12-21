import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";

const COOKIE = "session";
const LIFETIME_MS = 8 * 60 * 60 * 1000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + LIFETIME_MS);
  await db.session.create({ data: { id: hashToken(token), userId, expiresAt } });

  (await cookies()).set(COOKIE, token, {
    httpOnly: true, // page JavaScript cannot read it
    sameSite: "lax", // not sent on POSTs coming from other sites
    secure: process.env.NODE_ENV === "production", // HTTPS only
    expires: expiresAt,
    path: "/",
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: hashToken(token) } });
  jar.delete(COOKIE);
}

// The ONLY source of "who is asking". Organisation and role come from the
// database, never from anything the browser sends.
export async function getCurrentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { id: hashToken(token) },
    include: { user: { omit: { passwordHash: true }, include: { organisation: true } } },
  });
  if (!session || session.expiresAt < new Date()) return null;
  return session.user;
}
