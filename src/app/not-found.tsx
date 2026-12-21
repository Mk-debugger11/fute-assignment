import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mt-16 text-center">
      <p className="text-6xl font-bold text-gray-400">404</p>
      <h1 className="mt-2 text-xl font-semibold">Page not found</h1>
      <p className="mt-2">It does not exist, or your organisation has no access to it.</p>
      <Link href="/" className="mt-4 inline-block underline">Back to your projects</Link>
    </div>
  );
}
