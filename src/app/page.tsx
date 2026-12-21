import { redirect } from "next/navigation";
import { Dashboard } from "@/components/dashboard";
import { ReadingPage } from "@/components/reading-page";
import { getCurrentUser } from "@/lib/auth";
import { listProjects } from "@/lib/projects";

// Opens the first project. The sidebar links to the others.
export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [project] = await listProjects(user);
  if (!project) return <ReadingPage title="Projects"><p>Your organisation has no projects yet.</p></ReadingPage>;
  return <Dashboard user={user} project={project} />;
}
