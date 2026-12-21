import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { ApprovedList } from "@/components/approved-list";
import { ChangeCard } from "@/components/change-card";
import { Icon, type IconName } from "@/components/icon";
import { PaperCompare } from "@/components/paper-compare";
import { ReviewForm } from "@/components/review-form";
import { Stage } from "@/components/stage";
import { getNextComparison, listAnalyses } from "@/lib/analyses";
import type { getCurrentUser } from "@/lib/auth";
import { listApproved } from "@/lib/decisions";
import { formatTime } from "@/lib/format";
import { can } from "@/lib/permissions";
import { listVersions } from "@/lib/versions";
import { facadeColor, zoneOf, zoneStatuses } from "@/lib/zones";

type User = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

// Everything about one project. Viewers only ever load approved changes.
export async function Dashboard({ user, project }: { user: User; project: { id: string; name: string } }) {
  const canRead = can(user.role, "version:read");
  const canReview = can(user.role, "change:review");
  const [versions, analyses, next, approved] = await Promise.all([
    canRead ? listVersions(user, project.id) : [],
    canRead ? listAnalyses(user, project.id) : [],
    canRead ? getNextComparison(user, project.id) : null,
    listApproved(user, project.id),
  ]);

  const all = analyses.flatMap((analysis) => analysis.changes);
  const pending = all.filter((change) => change.status === "PENDING");
  const latest = analyses.find((analysis) => analysis.status === "COMPLETED");
  const shown = canRead ? (latest?.changes ?? []) : approved;
  const drawn = canRead ? all : approved;
  const versionOf = (number?: number) => versions.find((version) => version.number === number);
  const from = versionOf(latest?.fromVersion.number);
  const to = versionOf(latest?.toVersion.number);
  // Set when the next comparison was already tried: it failed or is still running.
  const attempt = analyses.find((a) => a.fromVersionId === next?.from.id && a.toVersionId === next?.to.id);
  const api = `/api/projects/${project.id}`;
  const marked = pending[0] ?? approved[0];

  const steps: { icon: IconName; name: string; note: string; done: boolean }[] = [
    { icon: "file", name: "Uploaded", note: versions[0] ? `Version ${versions[0].number}` : "No brief yet", done: versions.length > 0 },
    { icon: "spark", name: "Compared by AI", note: next ? "Ready to compare" : latest ? plural(latest.changes.length, "change") : "Needs two versions", done: Boolean(latest) && !next },
    { icon: "clock", name: "Reviewed", note: `${pending.length} waiting`, done: Boolean(latest) && !next && pending.length === 0 },
    { icon: "check", name: "Teams alerted", note: `${approved.length} approved`, done: approved.length > 0 && pending.length === 0 && !next },
  ];

  const activity = [
    ...versions.map((v) => ({ id: v.id, at: v.createdAt, icon: "file" as const, text: `${v.uploadedBy.name} uploaded version ${v.number}` })),
    ...analyses.map((a) => ({ id: a.id, at: a.startedAt, icon: "spark" as const, text: `AI compared version ${a.fromVersion.number} with ${a.toVersion.number}` })),
    ...all.flatMap((change) =>
      change.decisions.map((d) => ({ id: d.id, at: d.createdAt, icon: "check" as const, text: `${d.reviewer.name} ${d.outcome.toLowerCase()} ${change.field}` })),
    ),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 5);

  return (
    <>
      <Stage
        statuses={zoneStatuses(drawn)}
        wall={facadeColor(drawn)}
        label={marked && { zone: zoneOf(marked.field), name: marked.field, text: `${marked.oldValue ?? "Not present"} to ${marked.newValue ?? "removed"}` }}
        title={
          <>
            <h1 className="max-w-xs text-5xl xl:text-6xl">{project.name}</h1>
            <p className="mt-4 flex items-center gap-2 text-stone"><Icon name="building" /> {user.organisation.name}</p>
          </>
        }
        top={
          <dl className="grid auto-cols-fr grid-flow-col gap-3">
            {canRead && <Stat icon="spark" value={all.length} name="Found" />}
            {canRead && <Stat icon="clock" value={pending.length} name="Waiting" />}
            <Stat icon="check" value={approved.length} name="Approved" />
          </dl>
        }
      >
        {can(user.role, "analysis:run") && next && (
          <div className="mb-6 space-y-3 border-b border-paper/15 pb-6">
            <h2 className="text-2xl">Version {next.to.number} is ready to compare</h2>
            {attempt?.status === "FAILED" && <p>Last attempt failed: {attempt.errorMessage}</p>}
            <ActionForm action={`${api}/compare`} buttons={[{ label: attempt ? "Retry comparison" : "Compare", main: true }]} busyLabel="AI is comparing…" />
          </div>
        )}

        <div className="flex items-center gap-3">
          <Icon name="spark" className="size-6 text-lamp" />
          <h2 className="text-2xl">{canRead ? "What the AI found" : "Approved changes"}</h2>
        </div>
        {canRead && latest && <p className="mt-1 text-sm text-stone">Version {latest.fromVersion.number} compared with version {latest.toVersion.number}</p>}
        {shown.length === 0 && (
          <p className="mt-3 text-stone">
            {!canRead ? "Nothing is approved yet." : latest ? "No changes between these versions." : "Changes appear here after a designer uploads two versions of the brief and compares them."}
          </p>
        )}
        <ul className="mt-4 space-y-2">
          {shown.map((change) => (
            <li key={change.id}>
              <Link className="row" href={canReview && change.status === "PENDING" ? `/reviews?change=${change.id}` : "#changes"}>
                <span aria-hidden className={`h-10 w-1 rounded-full ${change.status === "APPROVED" ? "bg-lamp" : change.status === "PENDING" ? "bg-crimson-light" : "bg-stone/40"}`} />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{change.field}</span>
                  <span className="block text-sm text-stone"><del className="opacity-60">{change.oldValue ?? "Not present"}</del> {change.newValue ?? "Removed"}</span>
                </span>
                <span className={`text-right text-xs ${change.status === "APPROVED" ? "text-lamp" : change.status === "PENDING" ? "text-crimson-light" : "text-stone"}`}>
                  {change.status[0] + change.status.slice(1).toLowerCase()}
                  <span className="block text-stone">{change.departments.join(", ").toLowerCase()}</span>
                </span>
                <Icon name="chevron" className="size-4 text-stone" />
              </Link>
            </li>
          ))}
        </ul>
        {canReview && pending.length > 0 && <Link href="/reviews" className="button main mt-4 block text-center">Review {plural(pending.length, "change")}</Link>}

        {can(user.role, "version:upload") && (
          <div className="mt-6 space-y-3 border-t border-paper/15 pt-6">
            <h2 className="text-2xl">{versions.length === 0 ? "Upload the first brief" : "Upload a new version"}</h2>
            <ActionForm action={`${api}/versions`} buttons={[{ label: "Upload", main: !next }]} busyLabel="Uploading…">
              <input type="file" name="file" accept=".txt,.pdf" required aria-label="Brief (TXT or PDF)" className="w-full rounded-xl border border-dashed border-lamp/40 p-3 text-sm" />
            </ActionForm>
            <p className="text-sm text-stone">TXT or PDF with real text (not a scan), up to 2 MB.</p>
          </div>
        )}
      </Stage>

      <div className="space-y-5 p-5 lg:px-8 lg:pb-12">
        {canRead && (
          <div className="grid gap-5 xl:grid-cols-[3fr_2fr]">
            <section className="glass p-6">
              <h2 className="mb-7 text-2xl">Progress</h2>
              <ol className="grid grid-cols-2 gap-y-6 sm:grid-cols-4">
                {steps.map((step, i) => (
                  <li key={step.name} className="relative text-center">
                    {i > 0 && <span aria-hidden className={`absolute top-6 right-1/2 mr-6 hidden h-px w-[calc(100%-3rem)] sm:block ${step.done ? "bg-lamp" : "bg-paper/20"}`} />}
                    <span className={`mx-auto grid size-12 place-items-center rounded-full border ${step.done ? "border-lamp bg-lamp text-ink" : "border-paper/30 text-stone"}`}><Icon name={step.icon} /></span>
                    <span className="mt-3 block font-medium">{step.name}</span>
                    <span className="block text-sm text-stone">{step.note}</span>
                  </li>
                ))}
              </ol>
            </section>
            <section className="glass p-6">
              <h2 className="mb-4 text-2xl">Recent activity</h2>
              {activity.length === 0 && <p className="text-stone">Nothing has happened yet.</p>}
              <ul className="divide-y divide-paper/10 text-sm">
                {activity.map((event) => (
                  <li key={event.id} className="flex items-center gap-3 py-2.5">
                    <Icon name={event.icon} className="size-4 text-lamp" />
                    <span className="flex-1">{event.text}</span>
                    <time className="text-stone">{formatTime(event.at)}</time>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {canRead && (
          <section className="glass p-6">
            <h2 className="mb-3 text-2xl">Documents</h2>
            {versions.length === 0 && <p className="text-stone">Nothing uploaded yet.{!can(user.role, "version:upload") && " Only a designer can upload briefs."}</p>}
            {versions.map((version) => (
              <details key={version.id} className="border-t border-paper/10 py-3">
                <summary className="cursor-pointer">Version {version.number}: {version.fileName}</summary>
                <p className="my-3 max-w-prose whitespace-pre-wrap text-sm text-stone">{version.text}</p>
                <a className="text-sm underline underline-offset-4" href={`${api}/versions/${version.number}`} download>Download original</a>
              </details>
            ))}
          </section>
        )}

        {latest && from && to && (
          <section className="glass p-6">
            <h2 className="mb-5 text-2xl">What changed in the brief</h2>
            <PaperCompare from={from} to={to} changes={latest.changes} />
          </section>
        )}

        <div id="changes" className="scroll-mt-6 space-y-5">
          {!canRead && <section className="glass px-6 [&>p]:py-6"><ApprovedList changes={approved} /></section>}
          {analyses.map((analysis) => (
            <section key={analysis.id} className="glass p-6">
              <h2 className="mb-5 text-2xl">Version {analysis.fromVersion.number} to {analysis.toVersion.number}</h2>
              {analysis.status !== "COMPLETED" && <p>This comparison is {analysis.status.toLowerCase()}.</p>}
              {analysis.status === "COMPLETED" && analysis.changes.length === 0 && <p>No changes found.</p>}
              {analysis.changes.map((change) => (
                <ChangeCard key={change.id} change={change}>
                  {canReview && <ReviewForm change={change} />}
                </ChangeCard>
              ))}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

function Stat({ icon, value, name }: { icon: IconName; value: number; name: string }) {
  return (
    <div className="glass flex items-center gap-3 p-4">
      <Icon name={icon} className="size-6 text-lamp" />
      <div className="flex flex-col-reverse">
        <dt className="text-sm text-stone">{name}</dt>
        <dd className="font-display text-2xl leading-none">{value}</dd>
      </div>
    </div>
  );
}
