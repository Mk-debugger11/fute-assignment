import type { ReactNode } from "react";
import type { Change, Decision } from "@/generated/prisma/client";
import { formatTime } from "@/lib/format";
import { ChangeFacts } from "./change-facts";
import { StatusChip } from "./status-chip";

type Props = { change: Change & { decisions: (Decision & { reviewer: { name: string } })[] }; children?: ReactNode };

export function ChangeCard({ change, children }: Props) {
  return (
    <article className="grid gap-5 border-b border-paper/12 py-7 first:pt-0 last:border-0 last:pb-0 md:grid-cols-[11rem_minmax(0,1fr)]">
      <div className="space-y-3">
        <h3 className="text-xl">{change.field}</h3>
        <StatusChip status={change.status} />
      </div>
      <div className="space-y-5">
        <ChangeFacts change={change} />
        <Decisions decisions={change.decisions} />
        {children}
      </div>
    </article>
  );
}

export function Decisions({ decisions }: { decisions: Props["change"]["decisions"] }) {
  if (decisions.length === 0) return null;
  return (
    <ul className="space-y-1 border-l border-lamp/50 pl-4 text-sm">
      {decisions.map((decision) => (
        <li key={decision.id}>
          {decision.reviewer.name} {decision.outcome.toLowerCase()} this
          {decision.comment && `: “${decision.comment}”`}
          <span className="ml-2 text-stone">{formatTime(decision.createdAt)}</span>
        </li>
      ))}
    </ul>
  );
}
