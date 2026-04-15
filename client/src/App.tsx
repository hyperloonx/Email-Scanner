import { useEffect, useMemo, useState } from "react";
import { getCurrentUser } from "./api/client";
import type { UserSession } from "./types/api";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";

type AppState =
  | { status: "loading"; error: string | null }
  | { status: "unauthenticated"; notice: string | null; error: string | null }
  | { status: "authenticated"; session: UserSession };

function getNoticeFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const auth = params.get("auth");
  const billing = params.get("billing");

  if (auth === "success") {
    return "Gmail connected successfully. You can now sync your inbox.";
  }
  if (billing === "success") {
    return "Payment succeeded. Refresh your dashboard to see updated subscription status.";
  }
  if (billing === "cancel") {
    return "Billing checkout canceled. You can try again anytime.";
  }
  return null;
}

function clearQueryParams() {
  const url = new URL(window.location.href);
  url.search = "";
  window.history.replaceState({}, "", url.toString());
}

export default function App() {
  const [state, setState] = useState<AppState>({
    status: "loading",
    error: null,
  });

  const initialNotice = useMemo(getNoticeFromUrl, []);

  async function loadSession() {
    try {
      const session = await getCurrentUser();
      setState({
        status: "authenticated",
        session,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to load user session.";
      const isUnauthorized = message.toLowerCase().includes("unauthorized");
      setState({
        status: "unauthenticated",
        notice: initialNotice,
        error: isUnauthorized ? null : message,
      });
    } finally {
      clearQueryParams();
    }
  }

  useEffect(() => {
    void loadSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (state.status === "loading") {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#f8fafc",
          color: "#1f2937",
        }}
      >
        <p>Loading Email Scanner AI...</p>
      </main>
    );
  }

  if (state.status === "unauthenticated") {
    return (
      <LoginPage
        notice={state.notice}
        error={state.error}
        onDemoLoggedIn={() => {
          void loadSession();
        }}
      />
    );
  }

  return (
    <DashboardPage
      session={state.session}
      onLoggedOut={() =>
        setState({
          status: "unauthenticated",
          notice: null,
          error: null,
        })
      }
    />
  );
}
