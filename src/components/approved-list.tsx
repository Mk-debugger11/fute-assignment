import type { listApproved } from "@/lib/decisions";
import { ChangeCard } from "./change-card";

export function ApprovedList({ changes }: { changes: Awaited<ReturnType<typeof listApproved>> }) {
  if (changes.length === 0) return <p>No approved changes yet. They appear here once a reviewer approves them.</p>;
  return changes.map((change) => (
    <ChangeCard
      key={change.id}
      change={change}
      label={`${change.analysis.project.name}, version ${change.analysis.toVersion.number}. ${
        change.isCurrent ? "Current." : "Replaced by a newer change."
      }`}
    />
  ));
}
