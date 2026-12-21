import { AiError, compareBriefs } from "./ai";
import { db } from "./db";
import { HttpError } from "./http";
import { getProject, type Viewer } from "./projects";
import { isDuplicate } from "./versions";

// A run older than this was cut off (for example by a server restart) and may be retried.
const STALE_AFTER_MS = 3 * 60 * 1000;

export function listAnalyses(viewer: Viewer, projectId: string) {
  return db.analysis.findMany({
    where: { projectId, organisationId: viewer.organisationId },
    include: {
      fromVersion: { select: { number: true } },
      toVersion: { select: { number: true } },
      changes: { orderBy: { field: "asc" } },
    },
    orderBy: { toVersion: { number: "desc" } },
  });
}

// Compares the two newest versions. Used for the first run and for every retry.
export async function runComparison(user: Viewer & { id: string }, projectId: string) {
  const { organisationId } = user;
  const project = await getProject(user, projectId);
  if (!project) throw new HttpError(404, "Project not found");

  const [to, from] = await db.documentVersion.findMany({
    where: { projectId, organisationId },
    orderBy: { number: "desc" },
    take: 2,
    select: { id: true, text: true },
  });
  if (!from) throw new HttpError(400, "Upload two versions before comparing");

  const startedAt = new Date();
  const id = await claimRun(user, projectId, from.id, to.id, startedAt);
  // Only the run that claimed the row may finish it.
  const myRun = { id, organisationId, status: "RUNNING", startedAt } as const;

  try {
    const { changes, ...usage } = await compareBriefs(from.text, to.text);
    // All or nothing: never "completed" with half of the changes saved.
    await db.$transaction(async (tx) => {
      const { count } = await tx.analysis.updateMany({
        where: myRun,
        data: { ...usage, status: "COMPLETED", errorMessage: null, finishedAt: new Date() },
      });
      if (count === 0) return; // a newer retry took over
      await tx.change.createMany({
        data: changes.map((change) => ({ ...change, organisationId, analysisId: id })),
      });
    });
  } catch (error) {
    const message = error instanceof AiError ? error.message : "The comparison could not be saved.";
    await db.analysis.updateMany({
      where: myRun,
      data: { status: "FAILED", errorMessage: message, finishedAt: new Date() },
    });
    if (error instanceof AiError) throw new HttpError(502, `${message} Your files are safe. Please retry.`);
    throw error;
  }
}

// Reserves the comparison, so two clicks cannot start (and pay for) two AI calls.
async function claimRun(
  user: Viewer & { id: string },
  projectId: string,
  fromVersionId: string,
  toVersionId: string,
  startedAt: Date,
) {
  const { organisationId, id: createdById } = user;
  const busy = new HttpError(409, "This comparison is already running or finished");

  const existing = await db.analysis.findFirst({ where: { fromVersionId, toVersionId, organisationId } });
  if (!existing) {
    try {
      const created = await db.analysis.create({
        data: { organisationId, projectId, fromVersionId, toVersionId, createdById, startedAt },
      });
      return created.id;
    } catch (error) {
      if (isDuplicate(error)) throw busy;
      throw error;
    }
  }

  const { count } = await db.analysis.updateMany({
    where: {
      id: existing.id,
      organisationId,
      OR: [
        { status: "FAILED" },
        { status: "RUNNING", startedAt: { lt: new Date(startedAt.getTime() - STALE_AFTER_MS) } },
      ],
    },
    data: { status: "RUNNING", startedAt, finishedAt: null, errorMessage: null, createdById },
  });
  if (count === 0) throw busy;
  return existing.id;
}
