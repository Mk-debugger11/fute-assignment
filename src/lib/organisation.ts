import { db } from "./db";
import type { Viewer } from "./projects";

export function listMembers({ organisationId }: Viewer) {
  return db.user.findMany({
    where: { organisationId },
    select: { id: true, name: true, role: true, department: true },
    orderBy: { name: "asc" },
  });
}
