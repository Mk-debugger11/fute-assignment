import "dotenv/config";
import { afterAll, beforeAll, expect, it } from "vitest";
import { db } from "@/lib/db";
import { decideChange, listAlerts, listApproved } from "@/lib/decisions";
import { addVersion } from "@/lib/versions";
import { deleteProject, getUser } from "./helpers";

type User = Awaited<ReturnType<typeof getUser>>;
let designer: User, reviewer: User, marketing: User, sales: User, beta: User;
let projectId: string, analysisId: string;

const approve: Parameters<typeof decideChange>[2] = {
  outcome: "APPROVED",
  comment: "",
  expectedStatus: "PENDING",
  departments: ["MARKETING"],
};

const newChange = (evidenceFound = true) =>
  db.change.create({
    data: {
      organisationId: designer.organisationId,
      analysisId,
      field: "Entrance facade",
      oldValue: "limestone",
      newValue: "terracotta",
      departments: ["MARKETING"],
      aiDepartments: ["MARKETING"],
      suggestedAction: "Update brochures.",
      certainty: "INFERRED",
      evidenceFound,
    },
  });

const alertsFor = async (user: User, changeId: string) =>
  (await listAlerts(user)).filter((a) => a.decision.changeId === changeId).map((a) => a.decision.outcome);

beforeAll(async () => {
  [designer, reviewer, marketing, sales, beta] = await Promise.all(
    ["designer@alpha.test", "reviewer@alpha.test", "marketing@alpha.test", "sales@alpha.test", "reviewer@beta.test"].map(getUser),
  );
  const { organisationId, id: createdById } = designer;
  projectId = (await db.project.create({ data: { name: "Review test", organisationId } })).id;
  const from = await addVersion(designer, projectId, new File(["limestone"], "v1.txt"));
  const to = await addVersion(designer, projectId, new File(["terracotta"], "v2.txt"));
  const analysis = await db.analysis.create({
    data: { organisationId, projectId, createdById, fromVersionId: from.id, toVersionId: to.id, status: "COMPLETED" },
  });
  analysisId = analysis.id;
});

afterAll(async () => {
  if (projectId) await deleteProject(projectId);
  await db.$disconnect();
});

it("refuses anyone who is not a reviewer of this organisation", async () => {
  const { id } = await newChange();
  await expect(decideChange(designer, id, approve)).rejects.toMatchObject({ status: 403 });
  await expect(decideChange(marketing, id, approve)).rejects.toMatchObject({ status: 403 });
  await expect(decideChange(beta, id, { ...approve, comment: "ok" })).rejects.toMatchObject({ status: 404 });
  expect(await db.change.findUnique({ where: { id } })).toMatchObject({ status: "PENDING" });
});

it("refuses to approve a change without evidence", async () => {
  const { id } = await newChange(false);
  await expect(decideChange(reviewer, id, approve)).rejects.toMatchObject({ status: 422 });
});

it("requires comments by rule and by organisation setting", async () => {
  const { id } = await newChange();
  await expect(decideChange(reviewer, id, { ...approve, outcome: "REJECTED" })).rejects.toMatchObject({ status: 400 });
  const strict = { ...reviewer, organisation: { requireApprovalComment: true } };
  await expect(decideChange(strict, id, approve)).rejects.toMatchObject({ status: 400 });
});

it("saves one decision when two approvals arrive at the same moment", async () => {
  const { id } = await newChange();
  const results = await Promise.allSettled(Array.from({ length: 5 }, () => decideChange(reviewer, id, approve)));
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect(await db.decision.count({ where: { changeId: id } })).toBe(1);
  expect(await alertsFor(marketing, id)).toEqual(["APPROVED"]);
});

it("alerts only the affected department, and again when an approval is withdrawn", async () => {
  const { id } = await newChange();
  const isInFeed = async () => (await listApproved(marketing, projectId)).some((c) => c.id === id);
  expect(await isInFeed()).toBe(false);

  await decideChange(reviewer, id, approve);
  expect(await isInFeed()).toBe(true);
  expect(await alertsFor(marketing, id)).toEqual(["APPROVED"]);
  expect(await alertsFor(sales, id)).toEqual([]);

  await decideChange(reviewer, id, {
    outcome: "REJECTED",
    comment: "Wrong stone",
    expectedStatus: "APPROVED",
    departments: [],
  });
  expect(await isInFeed()).toBe(false);
  expect(await alertsFor(marketing, id)).toEqual(["REJECTED", "APPROVED"]);
  expect(await db.decision.count({ where: { changeId: id } })).toBe(2);
});

it("alerts the departments the reviewer chose, and remembers the AI's suggestion", async () => {
  const { id } = await newChange();
  await expect(decideChange(reviewer, id, { ...approve, departments: [] })).rejects.toMatchObject({ status: 400 });

  await decideChange(reviewer, id, { ...approve, departments: ["SALES"] });
  expect(await alertsFor(sales, id)).toEqual(["APPROVED"]);
  expect(await alertsFor(marketing, id)).toEqual([]);
  expect(await db.change.findUnique({ where: { id } })).toMatchObject({
    departments: ["SALES"],
    aiDepartments: ["MARKETING"],
  });
});
