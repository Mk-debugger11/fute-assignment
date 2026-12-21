import type { ReactNode } from "react";
import { Building } from "./building";
import type { SceneProps } from "./building-scene";

// The building fills the screen; its panel floats over the right side.
export function Stage({ children, title, full, ...scene }: SceneProps & { children: ReactNode; title?: ReactNode; full?: boolean }) {
  return (
    <section className={`relative flex ${full ? "min-h-svh" : "min-h-[calc(100svh-4rem)]"} flex-col justify-end lg:flex-row lg:items-center lg:justify-between`}>
      <div className="relative h-[46svh] w-full lg:absolute lg:inset-0 lg:h-auto">
        <Building shift={0.03} {...scene} />
        {/* Keeps the words on the left readable over the building. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 hidden bg-linear-to-r from-ink via-ink/55 via-25% to-transparent to-45% lg:block" />
      </div>
      <div className="pointer-events-none relative z-10 self-start p-6 lg:self-stretch lg:p-10">
        {title}
        <p className="mt-3 text-sm text-stone lg:absolute lg:bottom-8 lg:mt-0 lg:whitespace-nowrap">Illustrative building. Drag to turn it.</p>
      </div>
      <div className="glass relative z-10 w-full p-6 lg:mr-10 lg:max-h-[calc(100svh-8rem)] lg:w-[27rem] lg:shrink-0 lg:overflow-y-auto lg:p-8">
        {children}
      </div>
    </section>
  );
}
