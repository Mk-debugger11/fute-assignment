import { notFound, redirect } from "next/navigation";
import { ReviewDesk } from "@/components/review-desk";
import { getCurrentUser } from "@/lib/auth";
import { listApproved, listPending } from "@/lib/decisions";
import { can } from "@/lib/permissions";

export default async function ReviewsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!can(user.role, "change:review")) notFound();
  const [pending, approved] = await Promise.all([listPending(user), listApproved(user)]);

  return <ReviewDesk pending={pending} approved={approved} />;
}
