import "dotenv/config";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { getNextComparison, runComparison } from "@/lib/analyses";
import { db } from "@/lib/db";
import { addVersion } from "@/lib/versions";

// A stand-in for the AI service, so tests are free and we can make it hang.
let hang = true;
const answer = {
  changes: [
    {
      field: "Entrance facade",
      oldValue: "limestone",
      newValue: "terracotta",
      oldEvidence: "Entrance facade: limestone",
      newEvidence: "Entrance facade: terracotta",
      departments: ["MARKETING", "SALES"],
      suggestedAction: "Update brochures.",
      certainty: "INFERRED",
    },
  ],
};
const fakeAi = createServer((_request, response) => {
  if (hang) return; // never answers
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify({ model: "fake", choices: [{ message: { content: JSON.stringify(answer) } }] }));
});

let projectId: string;

beforeAll(async () => {
  await new Promise<void>((ready) => fakeAi.listen(0, "127.0.0.1", ready));
  vi.stubEnv("LLM_BASE_URL", `http://127.0.0.1:${(fakeAi.address() as AddressInfo).port}`);
  vi.stubEnv("LLM_API_KEY", "fake");
  vi.stubEnv("LLM_MODEL", "fake");
  vi.stubEnv("LLM_TIMEOUT_MS", "200");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterAll(async () => {
  if (projectId) {
    await db.change.deleteMany({ where: { analysis: { projectId } } });
    await db.analysis.deleteMany({ where: { projectId } });
    await db.documentVersion.deleteMany({ where: { projectId } });
    await db.project.delete({ where: { id: projectId } });
  }
  await db.$disconnect();
  fakeAi.closeAllConnections();
  fakeAi.close();
});

it("survives an AI timeout, then succeeds on retry", async () => {
  const designer = await db.user.findUniqueOrThrow({ where: { email: "designer@alpha.test" } });
  const project = await db.project.create({
    data: { name: "Workflow test", organisationId: designer.organisationId },
  });
  projectId = project.id;
  await addVersion(designer, projectId, new File(["Entrance facade: limestone."], "v1.txt"));
  await addVersion(designer, projectId, new File(["Entrance facade: terracotta."], "v2.txt"));

  await expect(runComparison(designer, projectId)).rejects.toMatchObject({ status: 502 });
  expect(await db.analysis.findFirst({ where: { projectId } })).toMatchObject({ status: "FAILED" });
  expect(await db.documentVersion.count({ where: { projectId } })).toBe(2);

  hang = false;
  await runComparison(designer, projectId);
  const changes = await db.change.findMany({ where: { analysis: { projectId } } });
  expect(changes).toMatchObject([{ newValue: "terracotta", status: "PENDING", evidenceFound: true }]);

  // A finished comparison cannot be run (or paid for) again.
  await expect(runComparison(designer, projectId)).rejects.toMatchObject({ status: 409 });

  // Two uploads in a row: the next comparison starts from version 2, not version 3.
  await addVersion(designer, projectId, new File(["Entrance facade: brick."], "v3.txt"));
  await addVersion(designer, projectId, new File(["Entrance facade: glass."], "v4.txt"));
  expect(await getNextComparison(designer, projectId)).toMatchObject({ from: { number: 2 }, to: { number: 4 } });
});
