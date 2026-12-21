import type { ReactNode } from "react";

// Next.js renders a new template for every page, so this fade runs on each visit.
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
