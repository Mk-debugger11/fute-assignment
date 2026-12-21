import type { Change } from "@/generated/prisma/client";

type Version = { number: number; text: string };

// Both briefs side by side, with every changed value marked where it stands.
export function PaperCompare({ from, to, changes }: { from: Version; to: Version; changes: Change[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Sheet version={from} values={changes.map((change) => change.oldValue)} mark="bg-transparent text-ink/55 line-through decoration-ink/70 decoration-2" />
      <Sheet version={to} values={changes.map((change) => change.newValue)} mark="rounded bg-lamp px-1 text-ink" />
    </div>
  );
}

function Sheet({ version, values, mark }: { version: Version; values: (string | null)[]; mark: string }) {
  const found = values.filter((value): value is string => Boolean(value?.trim()));
  const pattern = found.map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const pieces = pattern ? version.text.split(new RegExp(`(${pattern})`, "gi")) : [version.text];

  return (
    <div className="rounded-lg bg-paper p-6 text-ink lg:p-8">
      <p className="mb-4 text-sm text-ink/60">Version {version.number}</p>
      <p className="max-w-prose whitespace-pre-wrap font-display text-xl leading-relaxed">
        {/* split() with a group puts every match at an odd position */}
        {pieces.map((piece, i) => (i % 2 ? <mark key={i} className={`${mark}`}>{piece}</mark> : piece))}
      </p>
    </div>
  );
}
