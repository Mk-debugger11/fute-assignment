"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

type Button = { label: string; name?: string; value?: string; main?: boolean };
type Props = { action: string; buttons: Button[]; busyLabel: string; children?: ReactNode };

// Sends a form to one of our API routes, shows its error, then reloads the page data.
export function ActionForm({ action, buttons, busyLabel, children }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    // The submitter is the clicked button, so its name and value are sent too.
    const body = new FormData(form, (event.nativeEvent as SubmitEvent).submitter);
    setBusy(true);
    setError(undefined);
    try {
      const response = await fetch(action, { method: "POST", body });
      if (response.ok) form.reset();
      else setError((await response.json().catch(() => null))?.error ?? "Something went wrong.");
    } catch {
      setError("The server could not be reached. Please try again.");
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-3">
      {children}
      {buttons.map(({ label, name, value, main }) => (
        <button
          key={label}
          name={name}
          value={value}
          disabled={busy}
          className={`button ${main ? "main" : ""}`}
        >
          {busy ? busyLabel : label}
        </button>
      ))}
      {busy && <span aria-hidden className="busy-line" />}
      {error && <p role="alert" className="notice w-full">{error}</p>}
    </form>
  );
}
