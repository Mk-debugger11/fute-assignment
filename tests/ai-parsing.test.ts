import { describe, expect, it } from "vitest";
import { AiError, parseComparison } from "@/lib/ai";

const oldText = "Entrance facade: limestone. Clubhouse area: 1,200 sqm.";
const newText = "Entrance facade: terracotta. Clubhouse area: 1,350 sqm.";

const facade = {
  field: "Entrance facade",
  oldValue: "limestone",
  newValue: "terracotta",
  oldEvidence: "Entrance facade: limestone",
  newEvidence: "Entrance facade: terracotta",
  departments: ["MARKETING"],
  suggestedAction: "Update brochures.",
  certainty: "INFERRED",
};

const evidenceFound = (change: object) =>
  parseComparison(JSON.stringify({ changes: [{ ...facade, ...change }] }), oldText, newText)[0].evidenceFound;

describe("AI answers", () => {
  it("accepts a change whose quotes are in the documents", () => {
    expect(evidenceFound({})).toBe(true);
  });

  it("flags invented changes", () => {
    expect(evidenceFound({ newValue: "marble", newEvidence: "Entrance facade: marble" })).toBe(false);
    // a real quote used to support a made-up value
    expect(evidenceFound({ newValue: "marble" })).toBe(false);
    expect(evidenceFound({ newEvidence: null })).toBe(false);
  });

  it("rejects malformed answers", () => {
    for (const bad of [null, "", "not json", "{}", '{"changes":[{"field":"x"}]}', JSON.stringify({ changes: [{ ...facade, certainty: "STATED" }] })]) {
      expect(() => parseComparison(bad, oldText, newText)).toThrow(AiError);
    }
  });
});
