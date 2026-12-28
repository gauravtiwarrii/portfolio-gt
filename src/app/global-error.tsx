"use client";

/** Last resort, when even the root layout failed. No styles or fonts to rely on. */
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#080e15", color: "#eef3f7", fontFamily: "system-ui, sans-serif" }}>
        <title>Something went wrong</title>
        <main style={{ padding: "2rem", maxWidth: "32rem" }}>
          <h1 style={{ fontSize: "2rem", fontWeight: 500 }}>The site hit an error.</h1>
          <p style={{ color: "#b6c3cf", lineHeight: 1.6 }}>Reload the page to try again.</p>
          <button type="button" onClick={reset} style={{ marginTop: "1rem", padding: "0.75rem 1.25rem", borderRadius: 7, border: 0, background: "#ffcf9c", color: "#1d1206", fontSize: "1rem", fontWeight: 500 }}>
            Reload
          </button>
        </main>
      </body>
    </html>
  );
}
