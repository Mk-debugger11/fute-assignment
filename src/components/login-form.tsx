"use client";

import { useEffect, useRef, useState } from "react";
import { organisations } from "@/lib/demo-accounts";

// Choosing a demo account fills in the form. The password is only there if the server shares it.
export function LoginForm({ failed, demoPassword }: { failed: boolean; demoPassword?: string }) {
  const email = useRef<HTMLInputElement>(null);
  const password = useRef<HTMLInputElement>(null);
  const [company, setCompany] = useState<(typeof organisations)[number]>(organisations[0]);
  const [chosen, setChosen] = useState<string>();

  // Back can show a stored copy of this page. Reloading lets the server check the login again.
  useEffect(() => {
    const check = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", check);
    return () => window.removeEventListener("pageshow", check);
  }, []);

  function choose(address: string) {
    if (!email.current || !password.current) return;
    setChosen(address);
    email.current.value = address;
    if (demoPassword) password.current.value = demoPassword;
    else password.current.focus();
  }

  return (
    <>
      <h2 className="text-3xl">Log in</h2>
      <form action="/api/auth/login" method="post" className="mt-5 space-y-4">
        {failed && <p role="alert" className="notice">Wrong email or password.</p>}
        <label className="block text-sm text-stone">
          Email
          <input ref={email} name="email" type="email" required autoComplete="username" onChange={() => setChosen(undefined)} className="field mt-1.5" />
        </label>
        <label className="block text-sm text-stone">
          Password
          <input ref={password} name="password" type="password" required autoComplete="current-password" className="field mt-1.5" />
        </label>
        <button className="button main w-full">Log in</button>
      </form>

      <section className="mt-7 border-t border-paper/12 pt-6">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-xl">Demo accounts</h3>
          <div role="group" aria-label="Company" className="flex rounded-lg bg-paper/6 p-1 text-sm">
            {organisations.map((organisation) => (
              <button
                key={organisation.slug}
                type="button"
                aria-pressed={company === organisation}
                onClick={() => setCompany(organisation)}
                className="cursor-pointer rounded-md px-3 py-1 text-stone transition-colors hover:text-paper aria-pressed:bg-paper/14 aria-pressed:text-paper"
              >
                {organisation.name.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-2">
          {company.users.map((user) => (
            <li key={user.email}>
              <button
                type="button"
                aria-pressed={chosen === user.email}
                onClick={() => choose(user.email)}
                className="w-full cursor-pointer rounded-lg border border-paper/12 px-3 py-2.5 text-left transition-colors hover:border-paper/40 aria-pressed:border-lamp"
              >
                <span className="block text-sm font-medium">{user.name.split(" ")[1]}</span>
                <span className="block truncate text-xs text-stone">{user.email}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-stone">
          {demoPassword ? <>Password for all: <code className="text-paper select-all">{demoPassword}</code></> : "The password is shared separately."}
        </p>
      </section>
    </>
  );
}
