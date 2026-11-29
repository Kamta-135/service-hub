"use client";

import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
      <p className="text-5xl">⚠️</p>
      <h1 className="mt-4 font-display text-2xl text-ink">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-black/55">
        This page hit a problem. Your data is safe. Please try again, and if it keeps happening, call our help line.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          onClick={reset}
          className="min-h-11 rounded-xl bg-brand px-5 text-sm font-bold text-white transition-transform duration-150 ease-smooth active:scale-95"
        >
          Try again
        </button>
        <a
          href="/"
          className="flex min-h-11 items-center rounded-xl bg-white px-5 text-sm font-bold text-ink shadow-soft transition-transform duration-150 ease-smooth active:scale-95"
        >
          Go to home
        </a>
      </div>
    </main>
  );
}
