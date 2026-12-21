import "dotenv/config";
import { db } from "../src/lib/db";
import { hashPassword } from "../src/lib/password";

// Onboarding an organisation is data only: add an entry here (no code changes).
const organisations = [
  {
    slug: "alpha",
    name: "Alpha Developments",
    brandColor: "#0f766e",
    requireApprovalComment: false,
    project: "Cedar Heights",
    users: [
      { email: "designer@alpha.test", name: "Alpha Designer", role: "DESIGNER", department: "DESIGN" },
      { email: "reviewer@alpha.test", name: "Alpha Reviewer", role: "REVIEWER", department: null },
      { email: "marketing@alpha.test", name: "Alpha Marketing", role: "VIEWER", department: "MARKETING" },
      { email: "sales@alpha.test", name: "Alpha Sales", role: "VIEWER", department: "SALES" },
    ],
  },
  {
    slug: "beta",
    name: "Beta Estates",
    brandColor: "#7c3aed",
    requireApprovalComment: true,
    project: "Maple Court",
    users: [{ email: "reviewer@beta.test", name: "Beta Reviewer", role: "REVIEWER", department: null }],
  },
] as const;

async function main() {
  const password = process.env.SEED_PASSWORD;
  if (!password) throw new Error("Set SEED_PASSWORD in .env");

  for (const { project, users, ...org } of organisations) {
    const { id: organisationId } = await db.organisation.upsert({
      where: { slug: org.slug },
      create: org,
      update: org,
    });

    for (const user of users) {
      await db.user.upsert({
        where: { email: user.email },
        create: { ...user, organisationId, passwordHash: hashPassword(password) },
        update: { name: user.name },
      });
    }

    const existing = await db.project.findFirst({ where: { organisationId, name: project } });
    if (!existing) await db.project.create({ data: { organisationId, name: project } });
  }
}

main().finally(() => db.$disconnect());
