import { Stage } from "@/components/stage";
import { allZones } from "@/lib/zones";

export default async function Login({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;

  return (
    <Stage
      full
      statuses={allZones("drawing")}
      wall="#b9b1a3"
      title={
        <h1 className="max-w-md text-5xl lg:text-7xl">
          Nothing is built until it is approved.
        </h1>
      }
    >
      <form action="/api/auth/login" method="post" className="space-y-6">
        <div>
          <h2 className="text-3xl">Project Change Desk</h2>
          <p className="mt-2 text-stone">See what changed in a brief, decide, and tell the right teams.</p>
        </div>
        {error && <p role="alert" className="text-crimson-light">Wrong email or password.</p>}
        <label className="block">
          Email
          <input name="email" type="email" required autoComplete="username" className="field w-full" />
        </label>
        <label className="block">
          Password
          <input name="password" type="password" required autoComplete="current-password" className="field w-full" />
        </label>
        <button className="button main w-full">Log in</button>
      </form>
    </Stage>
  );
}
