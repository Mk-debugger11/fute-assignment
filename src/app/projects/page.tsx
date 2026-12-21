import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icon";
import { ReadingPage } from "@/components/reading-page";
import { getCurrentUser } from "@/lib/auth";
import { listApproved, listPending } from "@/lib/decisions";
import { can } from "@/lib/permissions";
import { listProjects } from "@/lib/projects";

export default async function ProjectsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const canRead = can(user.role, "version:read");
  const [projects, approved, pending] = await Promise.all([
    listProjects(user),
    listApproved(user),
    // Undecided changes are only for people who may read the briefs.
    canRead ? listPending(user) : [],
  ]);
  const count = (changes: typeof pending, id: string) => changes.filter((change) => change.analysis.project.id === id).length;

  return (
    <ReadingPage title="Projects" lead={`Everything ${user.organisation.name} is working on.`}>
      {projects.length === 0 && <p className="text-stone">Your organisation has no projects yet.</p>}
      <ul>
        {projects.map((project) => (
          <li key={project.id} className="border-b border-paper/12 first:border-t">
            <Link href={`/projects/${project.id}`} className="group flex flex-wrap items-center gap-x-10 gap-y-2 py-8">
              <span className="w-full font-display text-4xl transition-colors group-hover:text-lamp sm:w-auto sm:flex-1">{project.name}</span>
              {canRead && <span className={count(pending, project.id) ? "text-lamp" : "text-stone"}>{count(pending, project.id)} waiting</span>}
              <span className="text-stone">{count(approved, project.id)} approved</span>
              <Icon name="chevron" className="size-5 text-stone transition-transform group-hover:translate-x-1" />
            </Link>
          </li>
        ))}
      </ul>
    </ReadingPage>
  );
}
