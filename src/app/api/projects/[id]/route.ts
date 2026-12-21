import { HttpError, requireUser, respond } from "@/lib/http";
import { getProject } from "@/lib/projects";

export async function GET(request: Request, { params }: RouteContext<"/api/projects/[id]">) {
  return respond(async () => {
    const user = await requireUser(request, "approved:read");
    const project = await getProject(user, (await params).id);
    if (!project) throw new HttpError(404, "Project not found");
    return Response.json({ id: project.id, name: project.name });
  });
}
