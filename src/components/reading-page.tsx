import type { ReactNode } from "react";

export function ReadingPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl px-5 py-10 lg:px-10 lg:py-14">
      <h1 className="mb-10 text-5xl lg:text-6xl">{title}</h1>
      <div className="glass px-5 lg:px-8 [&>p]:py-8">{children}</div>
    </div>
  );
}
