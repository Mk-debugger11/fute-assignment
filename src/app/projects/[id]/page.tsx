import { notFound, redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { PaperCompare } from "@/components/paper-compare";
import { Stage } from "@/components/stage";
import { ApprovedList } from "@/components/approved-list";
import { ChangeCard } from "@/components/change-card";
import { ReviewForm } from "@/components/review-form";
import { getNextComparison, listAnalyses } from "@/lib/analyses";
import { getCurrentUser } from "@/lib/auth";
import { listApproved } from "@/lib/decisions";
import { formatTime } from "@/lib/format";
import { can } from "@/lib/permissions";
import { getProject } from "@/lib/projects";
import { listVersions } from "@/lib/versions";
import { facadeColor, zoneStatuses } from "@/lib/zones";

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const project = await getProject(user, (await params).id);
  if (!project) notFound();

  const canRead = can(user.role, "version:read");
  const [versions, analyses, next] = canRead
    ? await Promise.all([
        listVersions(user, project.id),
        listAnalyses(user, project.id),
        getNextComparison(user, project.id),
      ])
    : [[], [], null];

  // Set when the next comparison was already tried: it failed or is still running.
  const attempt = analyses.find((a) => a.fromVersionId === next?.from.id && a.toVersionId === next?.to.id);
  const api = `/api/projects/${project.id}`;

  const approved = canRead ? [] : await listApproved(user, project.id);
  const changes = canRead ? analyses.flatMap((analysis) => analysis.changes) : approved;
  const latest = analyses.find((analysis) => analysis.status === "COMPLETED");
  const textOf = (number?: number) => versions.find((version) => version.number === number);
  const from = textOf(latest?.fromVersion.number);
  const to = textOf(latest?.toVersion.number);

  return (
    <>
      <Stage
        statuses={zoneStatuses(changes)}
        wall={facadeColor(changes)}
        title={<h1 className="text-5xl lg:text-7xl">{project.name}</h1>}
      >
        {can(user.role, "version:upload") && (
          <section className="mb-8 space-y-4">
            <h2 className="text-2xl">{versions.length === 0 ? "Upload the first brief" : "Upload a new version"}</h2>
            <p className="text-sm text-stone">
              TXT or PDF, up to 2 MB. The PDF must contain real text, not a scan.
              {versions.length < 2 && " Upload two versions to compare them."}
            </p>
            <ActionForm action={`${api}/versions`} buttons={[{ label: "Upload" }]} busyLabel="Uploading…">
              <input type="file" name="file" accept=".txt,.pdf" required aria-label="Brief (TXT or PDF)" className="w-full text-sm" />
            </ActionForm>
          </section>
        )}

        {can(user.role, "analysis:run") && next && (
          <section className="mb-8 space-y-4 border-t border-paper/20 pt-6">
            <h2 className="text-2xl">
              Compare version {next.from.number} with version {next.to.number}
            </h2>
            {attempt?.status === "FAILED" && <p>Last attempt failed: {attempt.errorMessage}</p>}
            <ActionForm
              action={`${api}/compare`}
              buttons={[{ label: attempt ? "Retry comparison" : "Compare" }]}
              busyLabel="Comparing…"
            />
          </section>
        )}

        {canRead ? (
          <section>
            <h2 className="mb-3 text-2xl">Versions</h2>
            {versions.length === 0 && <p className="text-stone">Nothing uploaded yet.{!can(user.role, "version:upload") && " Only a designer can upload briefs."}</p>}
            {versions.map((version) => (
              <details key={version.id} className="border-t border-paper/20 py-3">
                <summary className="cursor-pointer">Version {version.number}: {version.fileName}</summary>
                <p className="mt-2 text-sm text-stone">
                  {version.uploadedBy.name}, {formatTime(version.createdAt)}
                </p>
                <p className="my-3 whitespace-pre-wrap text-sm">{version.text}</p>
                <a className="underline underline-offset-4" href={`${api}/versions/${version.number}`} download>
                  Download original
                </a>
              </details>
            ))}
          </section>
        ) : (
          <p className="font-display text-2xl">
            {approved.length === 0 ? "No approved changes yet." : `${approved.length} approved ${approved.length === 1 ? "change" : "changes"}`}
          </p>
        )}
      </Stage>

      {(analyses.length > 0 || approved.length > 0) && (
        <div className="on-paper bg-paper text-ink">
          <div className="mx-auto max-w-5xl px-6 py-16">
            {latest && from && to && (
              <section className="mb-16">
                <h2 className="mb-6 text-4xl">What changed in the brief</h2>
                <PaperCompare from={from} to={to} changes={latest.changes} />
              </section>
            )}
            {!canRead && <ApprovedList changes={approved} />}
            {analyses.map((analysis) => (
              <section key={analysis.id} className="mb-12">
                <h2 className="mb-6 text-4xl">
                  Version {analysis.fromVersion.number} to {analysis.toVersion.number}
                </h2>
                {analysis.status !== "COMPLETED" && <p>This comparison is {analysis.status.toLowerCase()}.</p>}
                {analysis.status === "COMPLETED" && analysis.changes.length === 0 && <p>No changes found.</p>}
                {analysis.changes.map((change) => (
                  <ChangeCard key={change.id} change={change}>
                    {can(user.role, "change:review") && <ReviewForm change={change} />}
                  </ChangeCard>
                ))}
              </section>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
