import { redirect } from "next/navigation";
import { ReadingPage } from "@/components/reading-page";
import { Section } from "@/components/section";
import { getCurrentUser } from "@/lib/auth";
import { listMembers } from "@/lib/organisation";

const roles = {
  DESIGNER: "Uploads briefs and runs comparisons",
  REVIEWER: "Approves or rejects changes",
  VIEWER: "Sees approved changes and alerts",
};

// Read only: these settings are kept in the database, with no screen to edit them yet.
export default async function OrganisationPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { organisation } = user;
  const members = await listMembers(user);

  return (
    <ReadingPage title={organisation.name} lead="How this organisation is set up. Nobody outside it can see its projects.">
      <Section title="Brand colour">
        <p className="flex items-center gap-4">
          <span aria-hidden className="size-12 rounded-full ring-2 ring-paper/15" style={{ backgroundColor: organisation.brandColor }} />
          {organisation.brandColor}
        </p>
      </Section>
      <Section title="Review rules">
        <ul className="space-y-2">
          <li>Rejecting a change always needs a comment.</li>
          <li>Approving a change {organisation.requireApprovalComment ? "also needs a comment" : "does not need a comment"}.</li>
          <li>A change without evidence in the documents cannot be approved.</li>
        </ul>
      </Section>
      <Section title="People">
        <ul>
          {members.map((member) => (
            <li key={member.id} className="flex flex-wrap justify-between gap-x-6 border-b border-paper/12 py-3.5 first:pt-0 last:border-0">
              <span className="font-medium">{member.name}{member.department && <span className="ml-2 font-normal text-stone">{member.department.toLowerCase()}</span>}</span>
              <span className="text-stone">{roles[member.role]}</span>
            </li>
          ))}
        </ul>
      </Section>
    </ReadingPage>
  );
}
