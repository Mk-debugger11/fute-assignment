"use client";

// Shown when a page fails, for example in a tab left open while a new version was deployed.
// A full reload fetches the current version; nothing that was saved is lost.
export default function ErrorPage() {
  return (
    <div className="flex min-h-svh flex-col items-start justify-center px-5 lg:px-12">
      <h1 className="text-5xl lg:text-6xl">This page did not load</h1>
      <p className="mt-5 max-w-md text-lg text-stone">The app may have been updated while this tab was open. Your saved work is safe.</p>
      <button className="button main mt-8" onClick={() => window.location.reload()}>Reload the page</button>
    </div>
  );
}
