import { db } from "@/lib/db";
import { respond } from "@/lib/http";

// For Docker and uptime checks: is the app up, and can it reach the database?
export async function GET() {
  return respond(async () => {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ ok: true });
  });
}

export const dynamic = "force-dynamic";
