"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Change } from "@/generated/prisma/client";
import { facadeColor, zoneNames, zoneOf, zoneStatuses, type Zone } from "@/lib/zones";
import { ChangeFacts } from "./change-facts";
import { Icon, type IconName } from "./icon";
import { Stage } from "./stage";
import { StatusChip } from "./status-chip";

type Props = {
  title: ReactNode;
  heading: string;
  note: string;
  drawn: Change[]; // everything the building shows
  listed: Change[]; // what the panel lists
  stats: { icon: IconName; name: string; value: number }[];
  canReview: boolean;
  before?: ReactNode;
  children?: ReactNode;
};

// The building and the list point at each other: hover or open one, the other answers.
export function ProjectStage({ title, heading, note, drawn, listed, stats, canReview, before, children }: Props) {
  const [hovered, setHovered] = useState<Zone | null>(null);
  const [openId, setOpenId] = useState<string>();
  const open = listed.find((change) => change.id === openId);
  const first = listed.find((change) => change.status === "PENDING") ?? listed[0];
  const zone = hovered ?? (open ? zoneOf(open.field) : first && zoneOf(first.field));
  const inZone = open && zoneOf(open.field) === zone ? open : listed.find((change) => zoneOf(change.field) === zone);

  return (
    <Stage
      statuses={zoneStatuses(drawn)}
      wall={facadeColor(drawn)}
      highlight={hovered ?? (open && zoneOf(open.field))}
      onHover={setHovered}
      onPick={(picked) => setOpenId(listed.find((change) => zoneOf(change.field) === picked)?.id)}
      label={
        zone && {
          zone,
          name: inZone?.field ?? zoneNames[zone],
          text: inZone ? `${inZone.oldValue ?? "Not present"} to ${inZone.newValue ?? "removed"}` : "No change",
        }
      }
      title={title}
      top={
        <dl className="glass flex divide-x divide-paper/12 py-4">
          {stats.map((stat) => (
            <div key={stat.name} className="flex flex-1 flex-col-reverse px-4 lg:px-5">
              <dt className="mt-1 flex items-center gap-1.5 text-sm text-stone"><Icon name={stat.icon} className="size-4 text-lamp max-sm:hidden" /> {stat.name}</dt>
              <dd className="h-8 overflow-hidden font-display text-3xl leading-8">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span key={stat.value} className="block" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -24, opacity: 0 }}>
                    {stat.value}
                  </motion.span>
                </AnimatePresence>
              </dd>
            </div>
          ))}
        </dl>
      }
    >
      {before}
      <h2 className="text-2xl">{heading}</h2>
      <p className="mt-1.5 text-sm text-stone">{note}</p>
      <ul className="mt-4 divide-y divide-paper/12 border-y border-paper/12 empty:hidden">
        {listed.map((change, i) => (
          <motion.li key={change.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}>
            <button
              aria-expanded={openId === change.id}
              onClick={() => setOpenId(openId === change.id ? undefined : change.id)}
              onMouseEnter={() => setHovered(zoneOf(change.field))}
              onMouseLeave={() => setHovered(null)}
              className="group flex w-full cursor-pointer items-center gap-3 py-3.5 text-left"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-medium transition-colors group-hover:text-lamp">{change.field}</span>
                <span className="mt-0.5 block text-sm">
                  <del className="text-stone/70">{change.oldValue ?? "Not present"}</del>
                  <span className="ml-2">{change.newValue ?? "Removed"}</span>
                </span>
                <span className="mt-1 block text-xs text-stone">Affects {change.departments.join(", ").toLowerCase() || "no department"}</span>
              </span>
              <StatusChip status={change.status} />
              <Icon name="chevron" className={`size-4 text-stone transition-transform ${openId === change.id ? "rotate-90" : ""}`} />
            </button>
            <AnimatePresence initial={false}>
              {openId === change.id && (
                <motion.div className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                  <div className="space-y-4 pb-5">
                    <ChangeFacts change={change} compact />
                    {canReview && change.status === "PENDING" && <Link href={`/reviews?change=${change.id}`} className="button inline-block">Review this change</Link>}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.li>
        ))}
      </ul>
      {children}
    </Stage>
  );
}
