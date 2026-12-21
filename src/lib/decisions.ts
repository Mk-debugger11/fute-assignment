import type { Department, Role } from "@/generated/prisma/enums";
import { db } from "./db";
import { HttpError } from "./http";
import { can } from "./permissions";
import type { Viewer } from "./projects";

type Reviewer = Viewer & { id: string; role: Role; organisation: { requireApprovalComment: boolean } };

type DecisionInput = {
  outcome: "APPROVED" | "REJECTED";
  comment: string;
  // What the reviewer saw on screen. Refused if someone else decided meanwhile.
  expectedStatus: "PENDING" | "APPROVED" | "REJECTED";
  // Who to alert, confirmed or corrected by the reviewer. Only used when approving.
  departments: Department[];
};

// The ONLY place that sets Change.status. Every rule about approval lives here.
export async function decideChange(reviewer: Reviewer, changeId: string, input: DecisionInput) {
  const { organisationId } = reviewer;
  const { outcome, comment, expectedStatus } = input;

  if (!can(reviewer.role, "change:review")) throw new HttpError(403, "Your role is not allowed to do this");

  const change = await db.change.findFirst({ where: { id: changeId, organisationId } });
  if (!change) throw new HttpError(404, "Change not found");

  if (outcome === "APPROVED" && !change.evidenceFound) {
    throw new HttpError(422, "This change cannot be approved: its evidence is not in the documents");
  }
  if (outcome === "REJECTED" && !comment) throw new HttpError(400, "Add a comment explaining the rejection");
  if (outcome === "APPROVED" && !comment && reviewer.organisation.requireApprovalComment) {
    throw new HttpError(400, "Your organisation requires a comment for every approval");
  }

  if (outcome === "APPROVED" && input.departments.length === 0) {
    throw new HttpError(400, "Tick at least one affected department");
  }
  const departments = outcome === "APPROVED" ? [...new Set(input.departments)] : change.departments;

  // All or nothing: status, history and alerts can never disagree.
  await db.$transaction(async (tx) => {
    // Atomic: of two simultaneous requests, the second finds the status already changed.
    const { count } = await tx.change.updateMany({
      where: { id: changeId, organisationId, status: { equals: expectedStatus, not: outcome } },
      data: { status: outcome, departments },
    });
    if (count === 0) throw new HttpError(409, "This change was already decided. Reload to see the latest status.");

    const decision = await tx.decision.create({
      data: { organisationId, changeId, reviewerId: reviewer.id, outcome, comment: comment || null },
    });

    // Tell departments about an approval, and about an approval being withdrawn.
    if (outcome === "APPROVED" || expectedStatus === "APPROVED") {
      await tx.alert.createMany({
        data: departments.map((department) => ({ organisationId, decisionId: decision.id, department })),
      });
    }
  });
}

const withContext = {
  analysis: {
    select: {
      project: { select: { id: true, name: true } },
      fromVersion: { select: { number: true } },
      toVersion: { select: { number: true } },
    },
  },
  decisions: { include: { reviewer: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
} as const;

export function listPending({ organisationId }: Viewer) {
  return db.change.findMany({
    where: { organisationId, status: "PENDING" },
    include: withContext,
    orderBy: [{ createdAt: "asc" }, { field: "asc" }],
  });
}

// The approved-change feed, newest version first.
export async function listApproved({ organisationId }: Viewer, projectId?: string) {
  const changes = await db.change.findMany({
    where: { organisationId, status: "APPROVED", analysis: { projectId } },
    include: withContext,
    orderBy: [{ analysis: { toVersion: { number: "desc" } } }, { field: "asc" }],
  });

  // The newest approved value of a field is the current one; older ones were replaced.
  const seen = new Set<string>();
  return changes.map((change) => {
    const key = `${change.analysis.project.id}:${change.field.trim().toLowerCase()}`;
    const isCurrent = !seen.has(key);
    seen.add(key);
    return { ...change, isCurrent };
  });
}

export async function listAlerts(viewer: Viewer & { department: Department | null }) {
  if (!viewer.department) return [];
  return db.alert.findMany({
    where: { organisationId: viewer.organisationId, department: viewer.department },
    include: {
      decision: {
        include: { change: { include: { analysis: { select: { project: { select: { name: true } } } } } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}
