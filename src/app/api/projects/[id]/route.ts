import { getCurrentUser } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { getProject } from "@/lib/projects";

export async function GET(_request: Request, { params }: RouteContext<"/api/projects/[id]">) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Not logged in");

  const project = await getProject(user, (await params).id);
  if (!project) return jsonError(404, "Project not found");

  return Response.json({ id: project.id, name: project.name });
}
