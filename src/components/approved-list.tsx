import type { listApproved } from "@/lib/decisions";
import { ChangeCard } from "./change-card";

export function ApprovedList({ changes }: { changes: Awaited<ReturnType<typeof listApproved>> }) {
  if (changes.length === 0) return <p>No approved changes yet.</p>;
  return changes.map((change) => (
    <section key={change.id} className="mb-4 space-y-1">
      <h2 className="text-sm">
        {change.analysis.project.name}, version {change.analysis.toVersion.number}:{" "}
        <strong>{change.isCurrent ? "current" : "replaced by a newer change"}</strong>
      </h2>
      <ChangeCard change={change} />
    </section>
  ));
}
