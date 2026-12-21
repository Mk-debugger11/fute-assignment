import { redirect } from "next/navigation";
import { Icon } from "@/components/icon";
import { LoginForm } from "@/components/login-form";
import { Stage } from "@/components/stage";
import { getCurrentUser } from "@/lib/auth";
import { allZones } from "@/lib/zones";

const steps = [
  { icon: "file", who: "Designer", does: "uploads a new version of the brief" },
  { icon: "spark", who: "AI", does: "finds each change and shows its evidence" },
  { icon: "check", who: "Reviewer", does: "approves or rejects it" },
  { icon: "bell", who: "Marketing and Sales", does: "hear only what is approved" },
] as const;

export default async function Login({ searchParams }: PageProps<"/login">) {
  // For example after pressing Back: someone logged in has no use for this page.
  if (await getCurrentUser()) redirect("/");
  const { error } = await searchParams;

  return (
    <Stage
      full
      shift={0.02}
      statuses={allZones("built")}
      wall="#b9b1a3"
      title={
        <div className="max-w-sm">
          <p className="text-stone">Project Change Desk</p>
          <h1 className="mt-2 text-4xl sm:mt-3 sm:text-5xl">Nothing is built until it is approved.</h1>
          <ol className="mt-7 hidden space-y-3 text-sm sm:block">
            {steps.map((step) => (
              <li key={step.who} className="flex gap-3">
                <Icon name={step.icon} className="size-5 text-lamp" />
                <span className="text-stone"><span className="font-medium text-paper">{step.who}</span> {step.does}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 hidden max-w-xs text-sm text-stone sm:block">Each company sees only its own projects. Log in as Beta to try it.</p>
        </div>
      }
    >
      {/* Only for a demo: leave DEMO_PASSWORD unset to keep the password off this page. */}
      <LoginForm failed={Boolean(error)} demoPassword={process.env.DEMO_PASSWORD || undefined} />
    </Stage>
  );
}
