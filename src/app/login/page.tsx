export default async function Login({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  const input = "w-full rounded border border-gray-400 p-2";

  return (
    <form action="/api/auth/login" method="post" className="mx-auto mt-16 max-w-sm space-y-4">
      <h1 className="text-2xl font-semibold">Project Change Desk</h1>
      {error && <p role="alert" className="text-red-600">Wrong email or password.</p>}
      <label className="block">
        Email
        <input name="email" type="email" required autoComplete="username" className={input} />
      </label>
      <label className="block">
        Password
        <input name="password" type="password" required autoComplete="current-password" className={input} />
      </label>
      <button className="w-full rounded bg-gray-900 p-2 text-white">Log in</button>
    </form>
  );
}
