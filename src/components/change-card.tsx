import type { ReactNode } from "react";
import type { Change, Decision } from "@/generated/prisma/client";
import { formatTime } from "@/lib/format";
import { ChangeFacts } from "./change-facts";

type Props = {
  change: Change & { decisions: (Decision & { reviewer: { name: string } })[] };
  label?: string;
  children?: ReactNode;
};

const statusStyle = {
  PENDING: "bg-crimson text-paper",
  APPROVED: "bg-lamp text-ink",
  REJECTED: "border border-current",
};

export function ChangeCard({ change, label, children }: Props) {
  return (
    <article className="grid gap-6 border-t border-paper/10 py-8 first:border-0 md:grid-cols-[14rem_1fr]">
      <div>
        <h3 className="text-2xl">{change.field}</h3>
        <span className={`mt-3 inline-block rounded-full px-3 py-0.5 text-sm ${statusStyle[change.status]}`}>
          {change.status[0] + change.status.slice(1).toLowerCase()}
        </span>
        {label && <p className="mt-3 text-sm opacity-70">{label}</p>}
      </div>
      <div className="space-y-5">
        <ChangeFacts change={change} />
        {change.decisions.length > 0 && (
          <ul className="text-sm">
            {change.decisions.map((decision) => (
              <li key={decision.id}>
                {formatTime(decision.createdAt)}: {decision.outcome.toLowerCase()} by {decision.reviewer.name}
                {decision.comment && `, “${decision.comment}”`}
              </li>
            ))}
          </ul>
        )}
        {children}
      </div>
    </article>
  );
}
