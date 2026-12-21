import type { listApproved } from "@/lib/decisions";
import { ChangeFacts } from "./change-facts";
import { Decisions } from "./change-card";
import { Icon } from "./icon";

// A register: one line per approved change, opened for the evidence.
export function ApprovedList({ changes }: { changes: Awaited<ReturnType<typeof listApproved>> }) {
  if (changes.length === 0) return <p className="text-stone">No approved changes yet. They appear here once a reviewer approves them.</p>;
  return changes.map((change) => (
    <details key={change.id} className="group border-b border-paper/12 first:border-t">
      <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-5 md:grid-cols-[1.1fr_1.6fr_1fr_auto]">
        <span>
          <span className="block font-medium group-hover:text-lamp">{change.field}</span>
          <span className="block text-sm text-stone">{change.analysis.project.name}, version {change.analysis.toVersion.number}</span>
        </span>
        <span className="order-last col-span-2 font-display text-xl md:order-none md:col-span-1">
          <del className="mr-3 text-stone/60 decoration-1">{change.oldValue ?? "Not present"}</del>
          {change.newValue ?? "Removed"}
        </span>
        <span className="hidden text-sm text-stone md:block">
          {change.departments.join(", ").toLowerCase()}
          <span className={`block ${change.isCurrent ? "text-lamp" : ""}`}>{change.isCurrent ? "Current" : "Replaced by a newer change"}</span>
        </span>
        <Icon name="chevron" className="size-4 text-stone transition-transform group-open:rotate-90" />
      </summary>
      <div className="max-w-2xl space-y-5 pb-7">
        <ChangeFacts change={change} compact />
        <Decisions decisions={change.decisions} />
      </div>
    </details>
  ));
}
