import { MAX_FILE_BYTES } from "@/lib/documents";
import { HttpError, requireUser, respond } from "@/lib/http";
import { addVersion } from "@/lib/versions";

export async function POST(request: Request, { params }: RouteContext<"/api/projects/[id]/versions">) {
  return respond(async () => {
    const user = await requireUser(request, "version:upload");

    // Refuse huge bodies before reading them into memory.
    if (Number(request.headers.get("content-length")) > MAX_FILE_BYTES + 10_000) {
      throw new HttpError(413, "The file is larger than 2 MB");
    }
    const file = (await request.formData().catch(() => null))?.get("file");
    if (!(file instanceof File) || !file.name) throw new HttpError(400, "Choose a file to upload");

    return Response.json(await addVersion(user, (await params).id, file), { status: 201 });
  });
}
