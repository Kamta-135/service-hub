"use client";

// Last-resort screen if the root layout itself fails. It replaces the whole
// document, so it cannot rely on app styles - everything is inline.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#F7F7F5", color: "#1A1A1A" }}>
        <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 24, margin: 0 }}>Service.Hub hit a problem</h1>
          <p style={{ maxWidth: 360, color: "#666", fontSize: 14 }}>Your data is safe. Please reload the page.</p>
          <button
            onClick={reset}
            style={{ marginTop: 16, minHeight: 44, padding: "0 20px", border: 0, borderRadius: 12, background: "#FF7A1A", color: "#fff", fontWeight: 700, fontSize: 14 }}
          >
            Reload
          </button>
        </main>
      </body>
    </html>
  );
}
