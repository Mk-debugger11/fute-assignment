import { db } from "@/lib/db";

export const getUser = (email: string) =>
  db.user.findUniqueOrThrow({ where: { email }, include: { organisation: true } });

export async function deleteProject(projectId: string) {
  const change = { analysis: { projectId } };
  await db.alert.deleteMany({ where: { decision: { change } } });
  await db.decision.deleteMany({ where: { change } });
  await db.change.deleteMany({ where: change });
  await db.analysis.deleteMany({ where: { projectId } });
  await db.documentVersion.deleteMany({ where: { projectId } });
  await db.project.delete({ where: { id: projectId } });
}
