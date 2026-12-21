import { z } from "zod";
import { decideChange } from "@/lib/decisions";
import { HttpError, requireUser, respond } from "@/lib/http";

const inputSchema = z.object({
  outcome: z.enum(["APPROVED", "REJECTED"]),
  expectedStatus: z.enum(["PENDING", "APPROVED", "REJECTED"]),
  comment: z.string().trim().max(1000).default(""),
});

export async function POST(request: Request, { params }: RouteContext<"/api/changes/[id]/decision">) {
  return respond(async () => {
    const user = await requireUser(request, "change:review");
    const form = await request.formData().catch(() => new FormData());
    const input = inputSchema.safeParse(Object.fromEntries(form));
    if (!input.success) throw new HttpError(400, "Send an outcome, the expected status and a comment (max 1000 characters)");

    await decideChange(user, (await params).id, input.data);
    return Response.json({ ok: true });
  });
}
