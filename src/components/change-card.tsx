import type { Change } from "@/generated/prisma/client";

const certaintyLabel = {
  STATED: "Impact stated in brief",
  INFERRED: "Impact inferred by AI",
  UNCERTAIN: "Impact uncertain: check",
};

export function ChangeCard({ change }: { change: Change }) {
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
        <dd>{change.departments.join(", ").toLowerCase() || "no department"}</dd>
        <dt>Suggested action</dt>
        <dd>{change.suggestedAction}</dd>
      </dl>
    </article>
  );
}
