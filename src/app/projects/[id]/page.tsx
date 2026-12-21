import { notFound, redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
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

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">{project.name}</h1>

      {can(user.role, "version:upload") && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Upload a new version</h2>
          <ActionForm action={`${api}/versions`} buttons={[{ label: "Upload" }]} busyLabel="Uploading…">
            <input type="file" name="file" accept=".txt,.pdf" required aria-label="Brief (TXT or PDF)" />
          </ActionForm>
        </section>
      )}

      {can(user.role, "analysis:run") && next && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">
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

      {!canRead && <ApprovedList changes={await listApproved(user, project.id)} />}

      {canRead && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Detected changes</h2>
          {analyses.length === 0 && <p>No comparison has been run yet.</p>}
          {analyses.map((analysis) => (
            <div key={analysis.id} className="space-y-3">
              <h3>
                Version {analysis.fromVersion.number} → {analysis.toVersion.number} (
                {analysis.status.toLowerCase()})
              </h3>
              {analysis.status === "COMPLETED" && analysis.changes.length === 0 && <p>No changes found.</p>}
              {analysis.changes.map((change) => (
                <ChangeCard key={change.id} change={change}>
                  {can(user.role, "change:review") && <ReviewForm change={change} />}
                </ChangeCard>
              ))}
            </div>
          ))}
        </section>
      )}

      {canRead && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Versions</h2>
          {versions.length === 0 && <p>Nothing uploaded yet.</p>}
          {versions.map((version) => (
            <details key={version.id} className="rounded border border-gray-300 p-3">
              <summary>
                Version {version.number}: {version.fileName}, by {version.uploadedBy.name}, {formatTime(version.createdAt)}
              </summary>
              <p className="my-2 whitespace-pre-wrap">{version.text}</p>
              <a className="underline" href={`${api}/versions/${version.number}`} download>
                Download original
              </a>
            </details>
          ))}
        </section>
      )}
    </div>
  );
}
