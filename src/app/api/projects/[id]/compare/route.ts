import { runComparison } from "@/lib/analyses";
import { requireUser, respond } from "@/lib/http";

export async function POST(request: Request, { params }: RouteContext<"/api/projects/[id]/compare">) {
  return respond(async () => {
    const user = await requireUser(request, "analysis:run");
    await runComparison(user, (await params).id);
    return Response.json({ ok: true });
  });
}
