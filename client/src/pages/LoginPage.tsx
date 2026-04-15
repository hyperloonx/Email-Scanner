import { loginAsDemoUser, loginWithGoogle } from "../api/client";
import { useState } from "react";

type LoginPageProps = {
  notice: string | null;
  error: string | null;
  onDemoLoggedIn: () => void;
};

export function LoginPage({ notice, error, onDemoLoggedIn }: LoginPageProps) {
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  async function handleDemoLogin() {
    setIsDemoLoading(true);
    setDemoError(null);
    try {
      await loginAsDemoUser();
      onDemoLoggedIn();
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : "Demo login failed.");
    } finally {
      setIsDemoLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "linear-gradient(135deg, #f8fbff, #eef4ff)",
        padding: 20,
      }}
    >
      <section
        style={{
          width: "min(560px, 100%)",
          background: "#ffffff",
          borderRadius: 18,
          padding: 28,
          border: "1px solid #e5e7eb",
          boxShadow: "0 16px 40px rgba(17, 24, 39, 0.08)",
          display: "grid",
          gap: 18,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 30, color: "#111827" }}>Email Scanner AI</h1>
          <p style={{ margin: "8px 0 0", color: "#4b5563", lineHeight: 1.6 }}>
            Launch your AI-powered product agent: connect Gmail, summarize inbound emails, and auto-rank
            urgent threads in a founder-focused priority inbox.
          </p>
        </div>

        {notice ? (
          <div
            style={{
              borderRadius: 10,
              border: "1px solid #93c5fd",
              background: "#eff6ff",
              color: "#1d4ed8",
              padding: "10px 12px",
            }}
          >
            {notice}
          </div>
        ) : null}

        {error ? (
          <div
            style={{
              borderRadius: 10,
              border: "1px solid #fda4af",
              background: "#fff1f2",
              color: "#be123c",
              padding: "10px 12px",
            }}
          >
            {error}
          </div>
        ) : null}

        <div style={{ display: "grid", gap: 10 }}>
          <button
            type="button"
            onClick={loginWithGoogle}
            style={{
              width: "100%",
              border: "none",
              borderRadius: 10,
              background: "#111827",
              color: "#ffffff",
              fontSize: 15,
              fontWeight: 700,
              padding: "12px 14px",
              cursor: "pointer",
            }}
          >
            Continue with Gmail OAuth
          </button>

          <button
            type="button"
            onClick={() => void handleDemoLogin()}
            disabled={isDemoLoading}
            style={{
              width: "100%",
              border: "1px solid #2563eb",
              borderRadius: 10,
              background: "#eff6ff",
              color: "#1d4ed8",
              fontSize: 15,
              fontWeight: 700,
              padding: "12px 14px",
              cursor: isDemoLoading ? "not-allowed" : "pointer",
            }}
          >
            {isDemoLoading ? "Launching demo..." : "Try Instant Demo"}
          </button>
        </div>

        {demoError ? (
          <div
            style={{
              borderRadius: 10,
              border: "1px solid #fda4af",
              background: "#fff1f2",
              color: "#be123c",
              padding: "10px 12px",
            }}
          >
            {demoError}
          </div>
        ) : null}

        <ul style={{ margin: 0, paddingLeft: 20, color: "#6b7280", lineHeight: 1.7 }}>
          <li>OAuth access includes read-only Gmail scope.</li>
          <li>AI summary + priority scoring happens per synced message.</li>
          <li>Stripe subscriptions gate premium usage and billing management.</li>
        </ul>
      </section>
    </main>
  );
}
