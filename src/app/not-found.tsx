import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[calc(100svh-4rem)] flex-col justify-center px-6 lg:px-20">
      <h1 className="text-6xl lg:text-8xl">Page not found</h1>
      <p className="mt-6 max-w-md text-lg text-stone">It does not exist, or your organisation has no access to it.</p>
      <Link href="/" className="button mt-8 self-start">Back to your projects</Link>
    </div>
  );
}
