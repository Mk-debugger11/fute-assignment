"use client";

import { useRef } from "react";
import { organisations } from "@/lib/demo-accounts";

const does = {
  DESIGNER: "Uploads briefs, runs the AI",
  REVIEWER: "Approves or rejects",
  VIEWER: "Sees approved changes, gets alerts",
};
const notes = { alpha: "The main demo", beta: "A separate company. It cannot see Alpha." };

// Choosing a demo account fills in the form. The password is only there if the server shares it.
export function LoginForm({ failed, demoPassword }: { failed: boolean; demoPassword?: string }) {
  const email = useRef<HTMLInputElement>(null);
  const password = useRef<HTMLInputElement>(null);
  const submit = useRef<HTMLButtonElement>(null);

  function choose(address: string) {
    if (!email.current || !password.current) return;
    email.current.value = address;
    if (demoPassword) password.current.value = demoPassword;
    (demoPassword ? submit : password).current?.focus();
  }

  return (
    <>
      <h2 className="text-3xl">Project Change Desk</h2>
      <form action="/api/auth/login" method="post" className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4">
        {failed && <p role="alert" className="notice col-span-2">Wrong email or password.</p>}
        <label className="text-sm text-stone">
          Email
          <input ref={email} name="email" type="email" required autoComplete="username" className="field w-full text-base text-paper" />
        </label>
        <label className="text-sm text-stone">
          Password
          <input ref={password} name="password" type="password" required autoComplete="current-password" className="field w-full text-base text-paper" />
        </label>
        <button ref={submit} className="button main col-span-2">Log in</button>
      </form>

      <section className="mt-6 border-t border-paper/12 pt-5">
        <h3 className="text-xl">Demo accounts</h3>
        <p className="mt-1.5 text-sm text-stone">
          Choose one to fill in the form.{" "}
          {demoPassword ? <span className="block whitespace-nowrap">Password for all: <code className="rounded bg-paper/10 px-1.5 py-0.5 text-paper select-all">{demoPassword}</code></span> : "The password is shared separately."}
        </p>
        {organisations.map((organisation) => (
          <div key={organisation.slug} className="mt-4">
            <p className="flex items-center gap-2 text-sm">
              <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: organisation.brandColor }} />
              <span className="font-medium">{organisation.name}</span>
              <span className="text-stone">{notes[organisation.slug]}</span>
            </p>
            <ul className="mt-1.5 divide-y divide-paper/10 border-y border-paper/10">
              {organisation.users.map((user) => (
                <li key={user.email}>
                  <button type="button" onClick={() => choose(user.email)} className="group flex w-full cursor-pointer items-center justify-between gap-3 py-2 text-left text-sm">
                    <span>
                      <span className="block font-medium group-hover:text-lamp">{user.name.split(" ")[1]}</span>
                      <span className="block text-xs text-stone">{does[user.role]}</span>
                    </span>
                    <span className="text-xs text-stone group-hover:text-lamp">{user.email}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </>
  );
}
