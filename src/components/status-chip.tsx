import type { ChangeStatus } from "@/generated/prisma/enums";
import { Icon } from "./icon";

const looks = {
  PENDING: { text: "Waiting", icon: "clock", style: "border-lamp/60 text-lamp" },
  APPROVED: { text: "Approved", icon: "check", style: "border-lamp bg-lamp text-ink" },
  REJECTED: { text: "Rejected", icon: "close", style: "border-paper/25 text-stone" },
} as const;

export function StatusChip({ status }: { status: ChangeStatus }) {
  const look = looks[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${look.style}`}>
      <Icon name={look.icon} className="size-3.5" /> {look.text}
    </span>
  );
}
