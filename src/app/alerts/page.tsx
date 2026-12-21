import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listAlerts } from "@/lib/decisions";
import { formatTime } from "@/lib/format";

export default async function AlertsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const alerts = await listAlerts(user);

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Alerts for {user.department?.toLowerCase() ?? "you"}</h1>
      {alerts.length === 0 && <p>No alerts yet.</p>}
      <ul className="space-y-3">
        {alerts.map(({ id, createdAt, decision: { outcome, comment, change } }) => (
          <li key={id} className="rounded border border-gray-300 p-4">
            <p className="font-semibold">
              {outcome === "APPROVED" ? "Approved" : "Approval withdrawn"}: {change.analysis.project.name},{" "}
              {change.field}
            </p>
            <p>
              {change.oldValue ?? "(not present)"} → {change.newValue ?? "(removed)"}
            </p>
            {outcome === "APPROVED" && <p>Suggested action: {change.suggestedAction}</p>}
            {comment && <p>Reviewer: “{comment}”</p>}
            <p className="text-sm text-gray-600">{formatTime(createdAt)}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
