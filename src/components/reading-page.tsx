import type { ReactNode } from "react";

export function ReadingPage({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 lg:px-12 lg:py-16">
      <h1 className="text-5xl lg:text-6xl">{title}</h1>
      {lead && <p className="mt-4 max-w-xl text-lg text-stone">{lead}</p>}
      <div className="mt-10 lg:mt-14">{children}</div>
    </div>
  );
}
