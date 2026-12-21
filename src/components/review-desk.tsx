"use client";

import { useState } from "react";
import type { Change } from "@/generated/prisma/client";
import { facadeColor, zoneNames, zoneOf, zoneStatuses } from "@/lib/zones";
import { ChangeFacts } from "./change-facts";
import { ReviewForm } from "./review-form";
import { Stage } from "./stage";

type Item = Change & {
  analysis: { project: { id: string; name: string }; fromVersion: { number: number }; toVersion: { number: number } };
};

// The chosen change stays on screen after a decision, so the reviewer sees the
// building change before moving on.
export function ReviewDesk({ pending, approved, start }: { pending: Item[]; approved: Item[]; start?: string }) {
  const [current, setCurrent] = useState<Item | undefined>(pending.find((change) => change.id === start) ?? pending[0]);

  if (!current) {
    return (
      <Stage tall statuses={zoneStatuses(approved)} wall={facadeColor(approved)} title={<h1 className="max-w-xs text-5xl">Pending review</h1>}>
        <h2 className="text-3xl">Nothing is waiting for review</h2>
        <p className="mt-3 text-stone">New changes appear here after a designer compares two versions.</p>
      </Stage>
    );
  }

  const project = current.analysis.project;
  const inProject = [...approved, ...pending].filter((change) => change.analysis.project.id === project.id);
  const waiting = pending.find((change) => change.id === current.id);
  const wasApproved = approved.some((change) => change.id === current.id);
  const next = pending.find((change) => change.id !== current.id);

  return (
    <Stage
      tall
      shift={0.08}
      statuses={zoneStatuses(inProject)}
      wall={facadeColor(inProject)}
      focus={zoneOf(current.field)}
      title={
        <>
          <h1 className="max-w-xs text-5xl">Pending review</h1>
          <p className="mt-3 text-stone">
            {project.name}, version {current.analysis.fromVersion.number} to {current.analysis.toVersion.number}
          </p>
          <ul className="pointer-events-auto mt-8 max-w-60 space-y-1">
            {pending.map((change) => (
              <li key={change.id}>
                <button
                  onClick={() => setCurrent(change)}
                  aria-pressed={change.id === current.id}
                  className="cursor-pointer border-l-2 border-paper/25 py-1.5 pl-4 text-left text-stone hover:text-paper aria-pressed:border-crimson-light aria-pressed:text-paper"
                >
                  {change.field}
                </button>
              </li>
            ))}
          </ul>
        </>
      }
    >
      <article aria-live="polite" className="space-y-6">
        <div>
          <h2 className="text-2xl">{current.field}</h2>
          <p className="mt-1 text-sm text-stone">Shown on the building: {zoneNames[zoneOf(current.field)].toLowerCase()}</p>
        </div>
        <ChangeFacts change={waiting ?? current} />
        {waiting ? (
          <ReviewForm key={waiting.id} change={waiting} />
        ) : (
          <div className="space-y-4 border-t border-paper/20 pt-5">
            <p className={`font-display text-2xl ${wasApproved ? "text-lamp" : ""}`}>
              {wasApproved ? "Approved. The teams have been alerted." : "Rejected. The project stays as it was."}
            </p>
            {next ? (
              <button className="button" onClick={() => setCurrent(next)}>
                Next: {next.field}
              </button>
            ) : (
              <p className="text-stone">That was the last one.</p>
            )}
          </div>
        )}
      </article>
    </Stage>
  );
}
