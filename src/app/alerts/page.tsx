import { redirect } from "next/navigation";
import { PaperPage } from "@/components/paper-page";
import { getCurrentUser } from "@/lib/auth";
import { listAlerts } from "@/lib/decisions";
import { formatTime } from "@/lib/format";

export default async function AlertsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const alerts = await listAlerts(user);

  return (
    <PaperPage title={`Alerts for ${user.department?.toLowerCase() ?? "you"}`}>
      {alerts.length === 0 && <p>No alerts yet. You are told here when an approved change affects your team.</p>}
      <ul>
        {alerts.map(({ id, createdAt, decision: { outcome, comment, change } }) => (
          <li key={id} className="grid gap-6 border-t border-ink/25 py-8 md:grid-cols-[14rem_1fr]">
            <div>
              <span className={`px-2 py-0.5 text-sm ${outcome === "APPROVED" ? "bg-lamp" : "bg-ink text-paper"}`}>
                {outcome === "APPROVED" ? "Approved" : "Approval withdrawn"}
              </span>
              <p className="mt-3 text-sm">{change.analysis.project.name}</p>
              <p className="text-sm opacity-70">{formatTime(createdAt)}</p>
            </div>
            <div className="space-y-3">
              <h2 className="text-2xl">{change.field}</h2>
              <p className="font-display text-3xl leading-tight">
                <del className="opacity-60 decoration-1">{change.oldValue ?? "Not present"}</del>
                <br />
                {change.newValue ?? "Removed"}
              </p>
              {outcome === "APPROVED" && <p>What to do: {change.suggestedAction}</p>}
              {comment && <p>Reviewer: “{comment}”</p>}
            </div>
          </li>
        ))}
      </ul>
    </PaperPage>
  );
}
