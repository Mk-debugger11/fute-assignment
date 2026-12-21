import type { Change } from "@/generated/prisma/client";

const certaintyLabel = { INFERRED: "Impact inferred by AI", UNCERTAIN: "Impact uncertain, please check" };
const listDepartments = (departments: string[]) => departments.join(", ").toLowerCase() || "no department";
const isSameSet = (a: string[], b: string[]) => a.length === b.length && a.every((item) => b.includes(item));

// Everything the AI claimed about one change, and what our server found.
export function ChangeFacts({ change }: { change: Change }) {
  return (
    <div className="space-y-5">
      <p className="font-display text-3xl leading-tight">
        <del className="opacity-60 decoration-1">{change.oldValue ?? "Not present"}</del>
        <br />
        {change.newValue ?? "Removed"}
      </p>
      {!change.evidenceFound && (
        <p className="border-l-2 border-crimson bg-crimson/15 p-3">
          Evidence not found in the documents. The AI may have invented this, so it cannot be approved.
        </p>
      )}
      <div className="grid grid-cols-2 gap-4 text-sm">
        <blockquote>
          <span className="block opacity-70">Old brief says</span>
          {change.oldEvidence ? `“${change.oldEvidence}”` : "Nothing"}
        </blockquote>
        <blockquote>
          <span className="block opacity-70">New brief says</span>
          {change.newEvidence ? `“${change.newEvidence}”` : "Nothing"}
        </blockquote>
      </div>
      <div className="text-sm">
        <p>{change.suggestedAction}</p>
        <p className="mt-2 opacity-70">
          Affects {listDepartments(change.departments)}
          {!isSameSet(change.departments, change.aiDepartments) &&
            ` (corrected by the reviewer; AI suggested ${listDepartments(change.aiDepartments)})`}
          . {certaintyLabel[change.certainty]}.
        </p>
      </div>
    </div>
  );
}
