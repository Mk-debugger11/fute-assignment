import { redirect } from "next/navigation";
import { ApprovedList } from "@/components/approved-list";
import { getCurrentUser } from "@/lib/auth";
import { listApproved } from "@/lib/decisions";

export default async function ApprovedPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Approved changes</h1>
      <ApprovedList changes={await listApproved(user)} />
    </>
  );
}
