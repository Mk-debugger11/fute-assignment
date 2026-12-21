import type { ReactNode } from "react";

// Reading screens are ink on paper. Screens about deciding are dark.
export function PaperPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="on-paper min-h-[calc(100svh-4rem)] bg-paper text-ink">
      <div className="mx-auto max-w-5xl px-6 py-12 lg:py-20">
        <h1 className="mb-12 text-5xl lg:text-7xl">{title}</h1>
        {children}
      </div>
    </div>
  );
}
