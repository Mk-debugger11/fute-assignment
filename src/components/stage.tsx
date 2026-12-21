import type { ReactNode } from "react";
import { Building } from "./building";
import type { SceneProps } from "./building-scene";

type Props = SceneProps & { children: ReactNode; title?: ReactNode; top?: ReactNode; full?: boolean };

// The building fills the area. The title floats on the left, the panel on the right.
export function Stage({ children, title, top, full, ...scene }: Props) {
  return (
    <section className={`relative flex flex-col overflow-hidden lg:min-h-svh lg:flex-row lg:justify-between ${full ? "min-h-svh lg:items-center" : ""}`}>
      <div className="relative h-[40svh] w-full lg:absolute lg:inset-0 lg:h-auto">
        <Building shift={0.15} {...scene} />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-ink to-transparent" />
      </div>
      <div className="pointer-events-none relative z-10 px-5 lg:self-stretch lg:p-12">
        {title}
        <p className="mt-3 text-sm text-stone/70 lg:absolute lg:bottom-8 lg:mt-0 lg:whitespace-nowrap">Illustrative building. Drag to turn it.</p>
      </div>
      <div className="relative z-10 space-y-3 p-5 lg:w-[29rem] lg:shrink-0 lg:p-8 lg:pl-0">
        {top}
        <div className="glass p-5 lg:p-6">{children}</div>
      </div>
    </section>
  );
}
