import { LoginForm } from "@/components/login-form";
import { Stage } from "@/components/stage";
import { allZones } from "@/lib/zones";

export default async function Login({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;

  return (
    <Stage
      full
      statuses={allZones("built")}
      wall="#b9b1a3"
      title={
        <h1 className="max-w-sm text-5xl lg:text-6xl">
          Nothing is built until it is approved.
        </h1>
      }
    >
      {/* Only for a demo: leave DEMO_PASSWORD unset to keep the password off this page. */}
      <LoginForm failed={Boolean(error)} demoPassword={process.env.DEMO_PASSWORD || undefined} />
    </Stage>
  );
}
