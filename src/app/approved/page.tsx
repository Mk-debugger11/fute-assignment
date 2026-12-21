import { redirect } from "next/navigation";
import { ApprovedList } from "@/components/approved-list";
import { PaperPage } from "@/components/paper-page";
import { getCurrentUser } from "@/lib/auth";
import { listApproved } from "@/lib/decisions";

export default async function ApprovedPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <PaperPage title="Approved changes">
      <ApprovedList changes={await listApproved(user)} />
    </PaperPage>
  );
}
