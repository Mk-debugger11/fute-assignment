// The organisations and people created by the seed, also listed on the login page.
// Onboarding an organisation is data only: add an entry here (no code changes).
export const organisations = [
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
    users: [
      { email: "designer@beta.test", name: "Beta Designer", role: "DESIGNER", department: "DESIGN" },
      { email: "reviewer@beta.test", name: "Beta Reviewer", role: "REVIEWER", department: null },
      { email: "marketing@beta.test", name: "Beta Marketing", role: "VIEWER", department: "MARKETING" },
    ],
  },
] as const;
