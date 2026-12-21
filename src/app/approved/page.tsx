import { redirect } from "next/navigation";
import { ApprovedList } from "@/components/approved-list";
import { ReadingPage } from "@/components/reading-page";
import { getCurrentUser } from "@/lib/auth";
import { listApproved } from "@/lib/decisions";

export default async function ApprovedPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <ReadingPage title="Approved changes" lead="The register of what is decided. Open a line for its evidence.">
      <ApprovedList changes={await listApproved(user)} />
    </ReadingPage>
  );
}
