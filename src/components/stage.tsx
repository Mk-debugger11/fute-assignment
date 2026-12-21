import type { ReactNode } from "react";
import { Building } from "./building";
import type { SceneProps } from "./building-scene";

type Props = SceneProps & { children: ReactNode; title?: ReactNode; top?: ReactNode; full?: boolean; tall?: boolean };

// The building fills the area. The title floats on the left, the panel on the right.
export function Stage({ children, title, top, full, tall, ...scene }: Props) {
  return (
    <section className={`relative flex flex-col lg:flex-row lg:justify-between ${full ? "min-h-svh lg:items-center" : tall ? "lg:min-h-svh" : "lg:min-h-[44rem]"}`}>
      <div className="relative h-[46svh] w-full lg:absolute lg:inset-0 lg:h-auto">
        <Building shift={0.15} {...scene} />
      </div>
      <div className="pointer-events-none relative z-10 p-5 lg:self-stretch lg:p-10">
        {title}
        <p className="mt-3 text-sm text-stone/70 lg:absolute lg:bottom-6 lg:mt-0 lg:whitespace-nowrap">Illustrative building. Drag to turn it.</p>
      </div>
      <div className="relative z-10 space-y-4 p-5 lg:w-[29rem] lg:shrink-0 lg:p-8 lg:pl-0">
        {top}
        <div className="glass p-5 lg:p-6">{children}</div>
      </div>
    </section>
  );
}
