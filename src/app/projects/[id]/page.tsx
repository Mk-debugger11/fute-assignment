import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getProject } from "@/lib/projects";

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const project = await getProject(user, (await params).id);
  if (!project) notFound();

  return <h1 className="text-2xl font-semibold">{project.name}</h1>;
}
