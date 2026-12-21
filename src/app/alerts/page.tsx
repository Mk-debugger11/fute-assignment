import { redirect } from "next/navigation";
import { Icon } from "@/components/icon";
import { ReadingPage } from "@/components/reading-page";
import { getCurrentUser } from "@/lib/auth";
import { listAlerts } from "@/lib/decisions";
import { formatTime } from "@/lib/format";

export default async function AlertsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const alerts = await listAlerts(user);

  return (
    <ReadingPage title={`Alerts for ${user.department?.toLowerCase() ?? "you"}`} lead="Approved changes that affect your team, newest first.">
      {alerts.length === 0 && <p className="text-stone">No alerts yet. You are told here when an approved change affects your team.</p>}
      <ol className="ml-5 border-l border-paper/15">
        {alerts.map(({ id, createdAt, decision: { outcome, comment, change } }) => {
          const approved = outcome === "APPROVED";
          return (
            <li key={id} className="relative pb-12 pl-10 last:pb-0">
              <span className={`absolute top-0 -left-5 grid size-10 place-items-center rounded-full ${approved ? "bg-lamp text-ink" : "border border-paper/40 bg-ink"}`}>
                <Icon name={approved ? "bell" : "close"} />
              </span>
              <p className="pt-2 text-sm text-stone">
                {change.analysis.project.name}, {formatTime(createdAt)}
              </p>
              <h2 className="mt-3 text-3xl">{change.field}{!approved && ": approval withdrawn"}</h2>
              <p className="mt-2 font-display text-2xl">
                <del className="mr-3 text-stone/60 decoration-1">{change.oldValue ?? "Not present"}</del>
                {change.newValue ?? "Removed"}
              </p>
              {approved && <p className="mt-4 max-w-prose border-l-2 border-lamp pl-4">{change.suggestedAction}</p>}
              {comment && <p className="mt-3 text-stone">Reviewer: “{comment}”</p>}
            </li>
          );
        })}
      </ol>
    </ReadingPage>
  );
}
