import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import { getProject, listProjects } from "@/lib/projects";

// Runs against the seeded database: npm run db:up && npm run db:seed
const userByEmail = (email: string) => db.user.findUniqueOrThrow({ where: { email } });

afterAll(() => db.$disconnect());

describe("organisation isolation", () => {
  it("hides Alpha's project from the Beta reviewer", async () => {
    const alpha = await userByEmail("reviewer@alpha.test");
    const beta = await userByEmail("reviewer@beta.test");
    const [alphaProject] = await listProjects(alpha);

    expect(await getProject(alpha, alphaProject.id)).not.toBeNull();
    expect(await getProject(beta, alphaProject.id)).toBeNull();
  });
});

describe("role permissions", () => {
  it("lets only reviewers approve or reject", () => {
    expect(can("REVIEWER", "change:review")).toBe(true);
    expect(can("DESIGNER", "change:review")).toBe(false);
    expect(can("MARKETING", "change:review")).toBe(false);
  });
});
