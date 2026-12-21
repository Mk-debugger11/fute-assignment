import { notFound, redirect } from "next/navigation";
import { ChangeCard } from "@/components/change-card";
import { ReviewForm } from "@/components/review-form";
import { getCurrentUser } from "@/lib/auth";
import { listPending } from "@/lib/decisions";
import { can } from "@/lib/permissions";

export default async function ReviewsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!can(user.role, "change:review")) notFound();
  const changes = await listPending(user);

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Pending review</h1>
      {changes.length === 0 && <p>Nothing is waiting for review.</p>}
      {changes.map((change) => (
        <section key={change.id} className="mb-4 space-y-1">
          <h2 className="text-sm">
            {change.analysis.project.name}, version {change.analysis.fromVersion.number} →{" "}
            {change.analysis.toVersion.number}
          </h2>
          <ChangeCard change={change}>
            <ReviewForm change={change} />
          </ChangeCard>
        </section>
      ))}
    </>
  );
}
