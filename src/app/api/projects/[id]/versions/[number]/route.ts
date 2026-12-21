import { HttpError, requireUser, respond } from "@/lib/http";
import { getVersionFile } from "@/lib/versions";

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/projects/[id]/versions/[number]">,
) {
  return respond(async () => {
    const user = await requireUser(request, "version:read");
    const { id, number } = await params;
    const version = /^\d{1,6}$/.test(number) ? await getVersionFile(user, id, Number(number)) : null;
    if (!version) throw new HttpError(404, "Version not found");

    // Always a download, so an uploaded file can never run as a page on our site.
    return new Response(version.originalFile, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(version.fileName)}`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  });
}
