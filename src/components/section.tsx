import type { ReactNode } from "react";

// A ruled block: name on the left, content on the right.
export function Section({ id, title, note, children }: { id?: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-4 gap-5 border-t border-paper/12 py-9 xl:grid-cols-[13rem_minmax(0,1fr)] xl:gap-10">
      <div>
        <h2 className="text-2xl">{title}</h2>
        {note && <p className="mt-2 text-sm text-stone">{note}</p>}
      </div>
      <div>{children}</div>
    </section>
  );
}
