import type { ReactNode } from "react";
import { formatTime } from "@/lib/format";
import type { Change, Decision } from "@/generated/prisma/client";

const listDepartments = (departments: string[]) => departments.join(", ").toLowerCase() || "no department";
const isSameSet = (a: string[], b: string[]) => a.length === b.length && a.every((item) => b.includes(item));

type Props = {
  change: Change & { decisions: (Decision & { reviewer: { name: string } })[] };
  children?: ReactNode;
};

const certaintyLabel = {
  STATED: "Impact stated in brief",
  INFERRED: "Impact inferred by AI",
  UNCERTAIN: "Impact uncertain: check",
};

export function ChangeCard({ change, children }: Props) {
  return (
    <article className="space-y-2 rounded border border-gray-300 p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <h3 className="mr-auto text-base font-semibold">{change.field}</h3>
        <span className={`rounded px-2 py-0.5 ${change.certainty === "STATED" ? "bg-gray-200" : "bg-amber-200"}`}>
          {certaintyLabel[change.certainty]}
        </span>
        <span className="rounded bg-gray-200 px-2 py-0.5">{change.status.toLowerCase()}</span>
      </div>
      <p>
        <del>{change.oldValue ?? "(not present)"}</del> → <strong>{change.newValue ?? "(removed)"}</strong>
      </p>
      {!change.evidenceFound && (
        <p className="rounded bg-red-100 p-2 text-red-800">
          Evidence not found in the documents. The AI may have invented this, so it cannot be approved.
        </p>
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
        <dt>Old evidence</dt>
        <dd>{change.oldEvidence ? `“${change.oldEvidence}”` : "none"}</dd>
        <dt>New evidence</dt>
        <dd>{change.newEvidence ? `“${change.newEvidence}”` : "none"}</dd>
        <dt>Affects</dt>
        <dd>
          {listDepartments(change.departments)}
          {!isSameSet(change.departments, change.aiDepartments) &&
            ` (corrected by reviewer; AI suggested ${listDepartments(change.aiDepartments)})`}
        </dd>
        <dt>Suggested action</dt>
        <dd>{change.suggestedAction}</dd>
      </dl>
      {change.decisions.length > 0 && (
        <ul className="border-t border-gray-200 pt-2 text-sm">
          {change.decisions.map((decision) => (
            <li key={decision.id}>
              {formatTime(decision.createdAt)}: {decision.outcome.toLowerCase()} by {decision.reviewer.name}
              {decision.comment && `, “${decision.comment}”`}
            </li>
          ))}
        </ul>
      )}
      {children}
    </article>
  );
}
