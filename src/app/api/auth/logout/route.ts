import { destroySession } from "@/lib/auth";
import { isSameOrigin, jsonError, seeOther } from "@/lib/http";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "Cross-site request refused");
  await destroySession();
  return seeOther("/login");
}
