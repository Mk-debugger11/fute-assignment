import Link from "next/link";
import { redirect } from "next/navigation";
import { Stage } from "@/components/stage";
import { getCurrentUser } from "@/lib/auth";
import { listApproved, listPending } from "@/lib/decisions";
import { can } from "@/lib/permissions";
import { listProjects } from "@/lib/projects";
import { facadeColor, zoneStatuses } from "@/lib/zones";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [projects, approved, pending] = await Promise.all([
    listProjects(user),
    listApproved(user),
    // Undecided changes are only for people who may read the briefs.
    can(user.role, "version:read") ? listPending(user) : [],
  ]);
  const count = (changes: typeof pending, id: string) => changes.filter((c) => c.analysis.project.id === id).length;
  const shown = [...approved, ...pending].filter((change) => change.analysis.project.id === projects[0]?.id);

  return (
    <Stage
      statuses={zoneStatuses(shown)}
      wall={facadeColor(shown)}
      title={<h1 className="text-5xl lg:text-7xl">{projects[0]?.name ?? "Projects"}</h1>}
    >
      <h2 className="mb-4 text-3xl">Projects</h2>
      {projects.length === 0 && <p>Your organisation has no projects yet.</p>}
      <ul>
        {projects.map((project) => (
          <li key={project.id} className="border-t border-paper/20 py-5">
            <Link className="font-display text-2xl hover:text-lamp" href={`/projects/${project.id}`}>
              {project.name}
            </Link>
            <p className="mt-1 text-stone">
              {can(user.role, "version:read") && `${count(pending, project.id)} waiting for a decision, `}
              {count(approved, project.id)} approved
            </p>
            {can(user.role, "version:upload") && (
              <Link className="mt-4 inline-block bg-lamp px-5 py-2.5 font-semibold text-ink" href={`/projects/${project.id}`}>
                Upload a brief
              </Link>
            )}
            {can(user.role, "change:review") &&
              (count(pending, project.id) > 0 ? (
                <Link className="mt-4 inline-block bg-lamp px-5 py-2.5 font-semibold text-ink" href="/reviews">
                  Review changes
                </Link>
              ) : (
                <p className="mt-4 text-sm">
                  Nothing to review yet. A designer uploads two versions of the brief and compares them, then the changes come to you.
                </p>
              ))}
          </li>
        ))}
      </ul>
    </Stage>
  );
}
