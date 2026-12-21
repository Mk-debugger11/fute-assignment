import { createSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { isSameOrigin, jsonError, seeOther } from "@/lib/http";
import { hashPassword, verifyPassword } from "@/lib/password";

// Checked when the email is unknown, so both failures take the same time.
const dummyHash = hashPassword("not-a-real-password");

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-site request refused");

  const form = await request.formData().catch(() => null);
  const email = String(form?.get("email") ?? "").trim().toLowerCase();
  const password = String(form?.get("password") ?? "");

  const user = email ? await db.user.findUnique({ where: { email } }) : null;
  const ok = verifyPassword(password, user?.passwordHash ?? dummyHash);
  if (!user || !ok) return seeOther("/login?error=1");

  await createSession(user.id);
  return seeOther("/");
}
