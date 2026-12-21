// Where on the 3D building a change is shown. The building is an illustration,
// so a change that matches no part is shown on the site as a whole.
export const zoneNames = {
  facade: "Entrance",
  clubhouse: "Clubhouse",
  gallery: "Sales gallery",
  apartments: "Apartments",
  site: "Whole project",
} as const;

export type Zone = keyof typeof zoneNames;
// drawing: nothing decided yet, plain lines. pending: golden glass.
// unsupported: AI evidence missing. built: unchanged. approved: built and lit.
export type ZoneStatus = "drawing" | "pending" | "unsupported" | "built" | "approved";
export type ZoneStatuses = Record<Zone, ZoneStatus>;

type ZoneChange = {
  field: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  evidenceFound: boolean;
  oldValue: string | null;
  newValue: string | null;
};

export function zoneOf(field: string): Zone {
  if (/facade|façade|cladding|exterior|entrance/i.test(field)) return "facade";
  if (/club|amenit|pool|gym/i.test(field)) return "clubhouse";
  if (/gallery|opening|launch/i.test(field)) return "gallery";
  if (/apartment|bhk|unit|flat|tower|floor/i.test(field)) return "apartments";
  return "site";
}

export const allZones = (status: ZoneStatus): ZoneStatuses => ({
  facade: status,
  clubhouse: status,
  gallery: status,
  apartments: status,
  site: status,
});

export function zoneStatuses(changes: ZoneChange[]): ZoneStatuses {
  const statuses = allZones("built");
  for (const change of changes) {
    const zone = zoneOf(change.field);
    // An open question on a part outranks what was already approved there.
    if (change.status === "PENDING") statuses[zone] = change.evidenceFound ? "pending" : "unsupported";
    else if (change.status === "APPROVED" && statuses[zone] === "built") statuses[zone] = "approved";
  }
  return statuses;
}

const materials: [RegExp, string][] = [
  [/terracotta/i, "#a4553a"],
  [/limestone/i, "#cdbf9f"],
  [/brick/i, "#8a3f30"],
  [/marble/i, "#e4e2dd"],
  [/granite|concrete/i, "#7d7d7a"],
  [/timber|wood/i, "#8b5e3a"],
];

// The entrance material. A pending one is only ever drawn as see-through glass, so it
// reads as a proposal; the wall turns solid when it is approved.
export function facadeColor(changes: ZoneChange[]) {
  const facade = changes.filter((change) => zoneOf(change.field) === "facade");
  const approved = facade.find((change) => change.status === "APPROVED");
  const pending = facade.find((change) => change.status === "PENDING" && change.evidenceFound);
  const value = pending?.newValue ?? approved?.newValue ?? facade.at(-1)?.oldValue ?? "";
  return materials.find(([name]) => name.test(value))?.[1] ?? "#b9b1a3";
}
