import { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { readDocument } from "./documents";
import { HttpError } from "./http";
import { getProject, type Viewer } from "./projects";

export function listVersions(viewer: Viewer, projectId: string) {
  return db.documentVersion.findMany({
    where: { projectId, organisationId: viewer.organisationId },
    omit: { originalFile: true },
    include: { uploadedBy: { select: { name: true } } },
    orderBy: { number: "desc" },
  });
}

export function getVersionFile(viewer: Viewer, projectId: string, number: number) {
  return db.documentVersion.findFirst({
    where: { projectId, number, organisationId: viewer.organisationId },
    select: { fileName: true, originalFile: true },
  });
}

export async function addVersion(user: Viewer & { id: string }, projectId: string, file: File) {
  const { organisationId } = user;
  const project = await getProject(user, projectId);
  if (!project) throw new HttpError(404, "Project not found");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const text = await readDocument(file.name, bytes);

  const latest = await db.documentVersion.findFirst({
    where: { projectId, organisationId },
    orderBy: { number: "desc" },
    select: { number: true },
  });

  try {
    return await db.documentVersion.create({
      data: {
        organisationId,
        projectId,
        number: (latest?.number ?? 0) + 1,
        fileName: file.name,
        originalFile: bytes,
        text,
        uploadedById: user.id,
      },
      select: { id: true, number: true },
    });
  } catch (error) {
    if (isDuplicate(error)) throw new HttpError(409, "Someone else uploaded at the same moment. Please try again.");
    throw error;
  }
}

// P2002 is Prisma's code for "a unique constraint refused this row".
export const isDuplicate = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
