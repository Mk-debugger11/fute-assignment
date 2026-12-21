import { notFound, redirect } from "next/navigation";
import { Dashboard } from "@/components/dashboard";
import { getCurrentUser } from "@/lib/auth";
import { getProject } from "@/lib/projects";

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const project = await getProject(user, (await params).id);
  if (!project) notFound();
  return <Dashboard user={user} project={project} />;
}
