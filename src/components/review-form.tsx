import type { Change } from "@/generated/prisma/client";
import { ActionForm } from "./action-form";

// Hiding a button here is only a convenience: decideChange() enforces the rules.
export function ReviewForm({ change }: { change: Change }) {
  const buttons = [
    { label: "Approve", name: "outcome", value: "APPROVED", show: change.status !== "APPROVED" && change.evidenceFound },
    { label: "Reject", name: "outcome", value: "REJECTED", show: change.status !== "REJECTED" },
  ].filter((button) => button.show);
  if (buttons.length === 0) return null;

  return (
    <ActionForm action={`/api/changes/${change.id}/decision`} buttons={buttons} busyLabel="Saving…">
      <input type="hidden" name="expectedStatus" value={change.status} />
      <input
        name="comment"
        maxLength={1000}
        placeholder={change.status === "PENDING" ? "Comment" : "Why change this decision?"}
        aria-label="Comment"
        className="grow rounded border border-gray-400 p-1.5"
      />
    </ActionForm>
  );
}
