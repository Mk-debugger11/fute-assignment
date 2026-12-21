import Link from "next/link";
import { getNextComparison, listAnalyses } from "@/lib/analyses";
import type { getCurrentUser } from "@/lib/auth";
import { listApproved } from "@/lib/decisions";
import { formatTime } from "@/lib/format";
import { can } from "@/lib/permissions";
import { listVersions } from "@/lib/versions";
import { ActionForm } from "./action-form";
import { ApprovedList } from "./approved-list";
import { BriefUpload } from "./brief-upload";
import { ChangeCard } from "./change-card";
import { Icon, type IconName } from "./icon";
import { PaperCompare } from "./paper-compare";
import { ProjectStage } from "./project-stage";
import { ReviewForm } from "./review-form";
import { Section } from "./section";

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
  const waiting = all.filter((change) => change.status === "PENDING").length;
  const latest = analyses.find((analysis) => analysis.status === "COMPLETED");
  const versionOf = (number?: number) => versions.find((version) => version.number === number);
  const from = versionOf(latest?.fromVersion.number);
  const to = versionOf(latest?.toVersion.number);
  // Set when the next comparison was already tried: it failed or is still running.
  const attempt = analyses.find((a) => a.fromVersionId === next?.from.id && a.toVersionId === next?.to.id);
  const api = `/api/projects/${project.id}`;

  const note = !canRead
    ? approved.length ? "Decided by the reviewer. Only these are safe to act on." : "Nothing is approved yet."
    : !latest ? "Changes appear here after a designer uploads two versions of the brief and compares them."
    : `Version ${latest.fromVersion.number} compared with version ${latest.toVersion.number}.${latest.changes.length ? "" : " Nothing changed between them."}`;

  const steps: { icon: IconName; name: string; note: string; done: boolean }[] = [
    { icon: "file", name: "Uploaded", note: versions[0] ? `Version ${versions[0].number}` : "No brief yet", done: versions.length > 0 },
    { icon: "spark", name: "Compared by AI", note: next ? "Ready to compare" : latest ? plural(latest.changes.length, "change") : "Needs two versions", done: Boolean(latest) && !next },
    { icon: "clock", name: "Reviewed", note: `${waiting} waiting`, done: Boolean(latest) && !next && waiting === 0 },
    { icon: "bell", name: "Teams alerted", note: `${approved.length} approved`, done: Boolean(latest) && !next && waiting === 0 && approved.length > 0 },
  ];
  const current = steps.findIndex((step) => !step.done);

  const activity = [
    ...versions.map((v) => ({ id: v.id, at: v.createdAt, icon: "file" as const, text: `${v.uploadedBy.name} uploaded version ${v.number}` })),
    ...analyses.map((a) => ({ id: a.id, at: a.startedAt, icon: "spark" as const, text: `AI compared version ${a.fromVersion.number} with ${a.toVersion.number}` })),
    ...all.flatMap((change) =>
      change.decisions.map((d) => ({ id: d.id, at: d.createdAt, icon: "check" as const, text: `${d.reviewer.name} ${d.outcome.toLowerCase()} ${change.field}` })),
    ),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 6);

  return (
    <>
      <ProjectStage
        drawn={canRead ? all : approved}
        listed={canRead ? (latest?.changes ?? []) : approved}
        canReview={canReview}
        heading={canRead ? "What the AI found" : "Approved changes"}
        note={note}
        stats={[
          ...(canRead ? [{ icon: "spark" as const, name: "Found", value: all.length }, { icon: "clock" as const, name: "Waiting", value: waiting }] : []),
          { icon: "check", name: "Approved", value: approved.length },
        ]}
        title={
          <>
            <h1 className="max-w-80 text-5xl xl:text-[4rem]">{project.name}</h1>
            <p className="mt-5 text-lg text-stone">{user.organisation.name}</p>
            {versions[0] && <p className="mt-1 text-sm text-stone/70">Brief version {versions[0].number}, {formatTime(versions[0].createdAt)}</p>}
          </>
        }
        before={
          can(user.role, "analysis:run") && next && (
            <div className="mb-6 space-y-3 border-b border-paper/12 pb-6">
              <h2 className="text-2xl">Version {next.to.number} is ready to compare</h2>
              {attempt?.status === "FAILED" && <p className="notice">Last attempt failed: {attempt.errorMessage}</p>}
              <ActionForm action={`${api}/compare`} buttons={[{ label: attempt ? "Retry comparison" : "Compare", main: true }]} busyLabel="AI is reading both briefs…" />
            </div>
          )
        }
      >
        {canReview && waiting > 0 && <Link href="/reviews" className="button main mt-5 block text-center">Review {plural(waiting, "change")}</Link>}
        {can(user.role, "version:upload") && (
          <div className="mt-6 space-y-3">
            <h2 className="text-2xl">{versions.length === 0 ? "Upload the first brief" : "Upload a new version"}</h2>
            <BriefUpload action={`${api}/versions`} nextVersion={(versions[0]?.number ?? 0) + 1} />
          </div>
        )}
      </ProjectStage>

      <div className="px-5 pb-16 lg:px-12">
        {canRead && (
          <Section title="Progress">
            <ol className="grid gap-y-6 sm:grid-cols-4">
              {steps.map((step, i) => (
                <li key={step.name} aria-current={i === current ? "step" : undefined} className="relative flex items-center gap-4 sm:block">
                  {i < 3 && <span aria-hidden className={`absolute top-5 left-14 hidden h-px w-[calc(100%-4.5rem)] sm:block ${step.done ? "bg-lamp" : "bg-paper/20"}`} />}
                  <span className={`grid size-10 place-items-center rounded-full border ${step.done ? "border-lamp bg-lamp text-ink" : i === current ? "border-lamp text-lamp" : "border-paper/25 text-stone"}`}>
                    <Icon name={step.done ? "tick" : step.icon} />
                  </span>
                  <span>
                    <span className="block font-medium sm:mt-3">{step.name}</span>
                    <span className="block text-sm text-stone">{step.note}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {latest && from && to && (
          <Section title="What changed in the brief" note="Every changed value, marked where it stands in the text.">
            <PaperCompare from={from} to={to} changes={latest.changes} />
          </Section>
        )}

        {!canRead && <Section title="Details"><ApprovedList changes={approved} /></Section>}
        {analyses.map((analysis) => (
          <Section key={analysis.id} title={`Version ${analysis.fromVersion.number} to ${analysis.toVersion.number}`} note="Evidence, impact and every decision.">
            {analysis.status !== "COMPLETED" && <p>This comparison is {analysis.status.toLowerCase()}.</p>}
            {analysis.status === "COMPLETED" && analysis.changes.length === 0 && <p>No changes found.</p>}
            {analysis.changes.map((change) => (
              <ChangeCard key={change.id} change={change}>
                {canReview && <ReviewForm change={change} />}
              </ChangeCard>
            ))}
          </Section>
        ))}

        {canRead && (
          <Section title="Documents" note="Every version is kept.">
            {versions.length === 0 && <p className="text-stone">Nothing uploaded yet.{!can(user.role, "version:upload") && " Only a designer can upload briefs."}</p>}
            {versions.map((version) => (
              <details key={version.id} className="group border-b border-paper/12 py-3.5 first:pt-0 last:border-0">
                <summary className="flex cursor-pointer list-none items-center gap-3 hover:text-lamp">
                  <Icon name="file" className="size-5 text-lamp" />
                  <span className="flex-1">Version {version.number}: {version.fileName}</span>
                  <span className="hidden text-sm text-stone sm:inline">{version.uploadedBy.name}, {formatTime(version.createdAt)}</span>
                  <Icon name="chevron" className="size-4 text-stone transition-transform group-open:rotate-90" />
                </summary>
                <p className="my-4 max-w-prose font-display text-lg whitespace-pre-wrap text-stone">{version.text}</p>
                <a className="text-sm underline underline-offset-4 hover:text-lamp" href={`${api}/versions/${version.number}`} download>Download original</a>
              </details>
            ))}
          </Section>
        )}

        {activity.length > 0 && (
          <Section title="Recent activity">
            <ul className="text-sm">
              {activity.map((event) => (
                <li key={event.id} className="flex items-center gap-3 border-b border-paper/12 py-3 first:pt-0 last:border-0">
                  <Icon name={event.icon} className="size-4 text-lamp" />
                  <span className="flex-1">{event.text}</span>
                  <time className="text-stone">{formatTime(event.at)}</time>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </>
  );
}
