import type { Change } from "@/generated/prisma/client";
import { Department } from "@/generated/prisma/enums";
import { ActionForm } from "./action-form";

// Hiding a button here is only a convenience: decideChange() enforces the rules.
export function ReviewForm({ change }: { change: Change }) {
  const buttons = [
    { label: "Approve", name: "outcome", value: "APPROVED", show: change.status !== "APPROVED" && change.evidenceFound },
    { label: "Reject", name: "outcome", value: "REJECTED", show: change.status !== "REJECTED" },
  ].filter((button) => button.show);
  if (buttons.length === 0) return null;
  const canApprove = buttons.some((button) => button.value === "APPROVED");

  return (
    <ActionForm action={`/api/changes/${change.id}/decision`} buttons={buttons} busyLabel="Saving…">
      <input type="hidden" name="expectedStatus" value={change.status} />
      {canApprove && (
        <fieldset className="flex w-full flex-wrap gap-x-4 gap-y-1 text-sm">
          <legend className="float-left mr-4">Alert on approval:</legend>
          {Object.values(Department).map((department) => (
            <label key={department} className="flex items-center gap-1">
              <input
                className="accent-lamp"
                type="checkbox"
                name="departments"
                value={department}
                defaultChecked={change.departments.includes(department)}
              />
              {department.toLowerCase()}
            </label>
          ))}
        </fieldset>
      )}
      <input
        name="comment"
        maxLength={1000}
        placeholder={change.status === "PENDING" ? "Comment" : "Why change this decision?"}
        aria-label="Comment"
        className="field w-full"
      />
    </ActionForm>
  );
}
