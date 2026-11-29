import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
      <p className="font-display text-6xl text-brand">404</p>
      <h1 className="mt-3 font-display text-2xl text-ink">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-black/55">That page doesn&apos;t exist or has moved.</p>
      <Link
        href="/"
        className="mt-6 flex min-h-11 items-center rounded-xl bg-brand px-5 text-sm font-bold text-white transition-transform duration-150 ease-smooth active:scale-95"
      >
        Go to home
      </Link>
    </main>
  );
}
