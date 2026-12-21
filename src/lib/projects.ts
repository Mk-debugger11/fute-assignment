import { db } from "./db";

export type Viewer = { organisationId: string };

// Every read takes the viewer, so it is impossible to call one without a tenant.
export function listProjects(viewer: Viewer) {
  return db.project.findMany({
    where: { organisationId: viewer.organisationId },
    orderBy: { name: "asc" },
  });
}

// Returns null both for "does not exist" and "belongs to someone else".
export function getProject(viewer: Viewer, id: string) {
  return db.project.findFirst({ where: { id, organisationId: viewer.organisationId } });
}
