import "dotenv/config";
import { db } from "../src/lib/db";
import { organisations } from "../src/lib/demo-accounts";
import { hashPassword } from "../src/lib/password";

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
