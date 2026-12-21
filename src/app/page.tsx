import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listProjects } from "@/lib/projects";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const projects = await listProjects(user);

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Projects</h1>
      <ul className="space-y-2">
        {projects.map((project) => (
          <li key={project.id}>
            <Link className="underline" href={`/projects/${project.id}`}>
              {project.name}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
