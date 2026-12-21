import type { Change } from "@/generated/prisma/client";

type Version = { number: number; text: string };

// Both briefs side by side, with every changed value marked where it stands.
export function PaperCompare({ from, to, changes }: { from: Version; to: Version; changes: Change[] }) {
  return (
    <div className="grid gap-px bg-ink/20 md:grid-cols-2">
      <Sheet version={from} values={changes.map((change) => change.oldValue)} mark="line-through decoration-crimson decoration-2" />
      <Sheet version={to} values={changes.map((change) => change.newValue)} mark="bg-lamp px-1" />
    </div>
  );
}

function Sheet({ version, values, mark }: { version: Version; values: (string | null)[]; mark: string }) {
  const found = values.filter((value): value is string => Boolean(value?.trim()));
  const pattern = found.map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const pieces = pattern ? version.text.split(new RegExp(`(${pattern})`, "gi")) : [version.text];

  return (
    <div className="bg-[#fbfaf7] p-6 md:p-10">
      <p className="mb-5 text-sm">Version {version.number}</p>
      <p className="max-w-prose whitespace-pre-wrap font-display text-xl leading-relaxed">
        {/* split() with a group puts every match at an odd position */}
        {pieces.map((piece, i) => (i % 2 ? <mark key={i} className={`text-ink ${mark} ${mark.startsWith("bg") ? "" : "bg-transparent"}`}>{piece}</mark> : piece))}
      </p>
    </div>
  );
}
