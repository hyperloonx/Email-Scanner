import { useMemo, useState } from "react";
import {
  analyzeEmail,
  createBillingPortalSession,
  createCheckoutSession,
  getInbox,
  getPriorityInbox,
  logout,
  syncEmails,
} from "../api/client";
import type { EmailRecord, PriorityLabel, UserSession } from "../types/api";
import { EmailCard } from "../components/EmailCard";
import { StatusPill } from "../components/StatusPill";
import { useAsyncAction } from "../hooks/useAsyncAction";

type DashboardPageProps = {
  session: UserSession;
  onLoggedOut: () => void;
};

type InboxFilter = "ALL" | PriorityLabel;

function formatDate(isoDate: string | null): string {
  if (!isoDate) {
    return "-";
  }
  return new Date(isoDate).toLocaleDateString();
}

export function DashboardPage({ session, onLoggedOut }: DashboardPageProps) {
  const [emails, setEmails] = useState<EmailRecord[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<InboxFilter>("ALL");
  const [analyzingEmailId, setAnalyzingEmailId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const syncAction = useAsyncAction();
  const inboxAction = useAsyncAction();
  const billingAction = useAsyncAction();
  const logoutAction = useAsyncAction();

  const highPriorityCount = useMemo(
    () => emails.filter((email) => email.analysis?.priorityLabel === "HIGH").length,
    [emails]
  );

  async function handleSync(forceReanalyze = false) {
    const result = await syncAction.run(() =>
      syncEmails({
        limit: 40,
        forceReanalyze,
      })
    );
    if (result) {
      setEmails(result.emails);
      setMessage(`Synced ${result.syncedCount} emails from Gmail.`);
    }
  }

  async function handleLoadInbox(priority?: PriorityLabel) {
    const result = await inboxAction.run(() => getInbox(priority));
    if (result) {
      setEmails(result.emails);
      setSelectedFilter(priority ?? "ALL");
      setMessage(`Loaded ${result.count} emails.`);
    }
  }

  async function handleLoadPriorityInbox() {
    const result = await inboxAction.run(() => getPriorityInbox());
    if (result) {
      setEmails(result.emails);
      setSelectedFilter("ALL");
      setMessage(`Loaded priority inbox with ${result.count} emails.`);
    }
  }

  async function handleAnalyzeEmail(emailId: string) {
    setAnalyzingEmailId(emailId);
    try {
      const result = await analyzeEmail(emailId);
      setEmails((current) =>
        current.map((entry) => (entry.id === emailId ? result.email : entry))
      );
      setMessage("Email analysis refreshed.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to analyze email.");
    } finally {
      setAnalyzingEmailId(null);
    }
  }

  async function handleStartCheckout() {
    const result = await billingAction.run(createCheckoutSession);
    if (result?.checkoutUrl) {
      window.location.href = result.checkoutUrl;
    }
  }

  async function handleOpenBillingPortal() {
    const result = await billingAction.run(createBillingPortalSession);
    if (result?.portalUrl) {
      window.location.href = result.portalUrl;
    }
  }

  async function handleLogout() {
    const done = await logoutAction.run(logout);
    if (done !== null) {
      onLoggedOut();
    }
  }

  const visibleEmails = emails.filter((email) => {
    if (selectedFilter === "ALL") {
      return true;
    }
    return email.analysis?.priorityLabel === selectedFilter;
  });

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f8fafc",
        color: "#111827",
        padding: "24px clamp(16px, 5vw, 48px)",
      }}
    >
      <header
        style={{
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          borderRadius: 16,
          padding: 18,
          display: "grid",
          gap: 14,
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 28 }}>Founder Inbox Agent</h1>
            <p style={{ margin: "8px 0 0", color: "#4b5563" }}>
              Signed in as <strong>{session.user.name || session.user.email}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutAction.isLoading}
            style={{
              alignSelf: "flex-start",
              border: "1px solid #d1d5db",
              background: "#ffffff",
              borderRadius: 10,
              padding: "8px 12px",
              fontWeight: 600,
              cursor: logoutAction.isLoading ? "not-allowed" : "pointer",
            }}
          >
            {logoutAction.isLoading ? "Signing out..." : "Logout"}
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 12,
          }}
        >
          <div style={{ border: "1px solid #e5e7eb", borderRadius: 12, padding: 12, background: "#fcfcfd" }}>
            <div style={{ fontSize: 13, color: "#6b7280" }}>Subscription status</div>
            <div style={{ marginTop: 8 }}>
              <StatusPill label={session.subscription.status} />
            </div>
          </div>
          <div style={{ border: "1px solid #e5e7eb", borderRadius: 12, padding: 12, background: "#fcfcfd" }}>
            <div style={{ fontSize: 13, color: "#6b7280" }}>Renewal / period end</div>
            <div style={{ marginTop: 8, fontWeight: 600 }}>{formatDate(session.subscription.currentPeriodEnd)}</div>
          </div>
          <div style={{ border: "1px solid #e5e7eb", borderRadius: 12, padding: 12, background: "#fcfcfd" }}>
            <div style={{ fontSize: 13, color: "#6b7280" }}>High-priority emails loaded</div>
            <div style={{ marginTop: 8, fontWeight: 700, fontSize: 22 }}>{highPriorityCount}</div>
          </div>
        </div>
      </header>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr",
          gap: 20,
          alignItems: "start",
        }}
      >
        <div style={{ display: "grid", gap: 14 }}>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e5e7eb",
              borderRadius: 14,
              padding: 14,
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <button
              type="button"
              onClick={() => void handleSync(false)}
              disabled={syncAction.isLoading}
              style={{
                border: "none",
                background: "#2563eb",
                color: "#fff",
                borderRadius: 10,
                padding: "10px 12px",
                fontWeight: 700,
                cursor: syncAction.isLoading ? "not-allowed" : "pointer",
              }}
            >
              {syncAction.isLoading ? "Syncing..." : "Sync Gmail"}
            </button>
            <button
              type="button"
              onClick={() => void handleSync(true)}
              disabled={syncAction.isLoading}
              style={{
                border: "1px solid #2563eb",
                color: "#2563eb",
                background: "#eff6ff",
                borderRadius: 10,
                padding: "10px 12px",
                fontWeight: 700,
                cursor: syncAction.isLoading ? "not-allowed" : "pointer",
              }}
            >
              Re-sync + Re-analyze
            </button>
            <button
              type="button"
              onClick={() => void handleLoadPriorityInbox()}
              disabled={inboxAction.isLoading}
              style={{
                border: "1px solid #111827",
                color: "#111827",
                background: "#fff",
                borderRadius: 10,
                padding: "10px 12px",
                fontWeight: 700,
                cursor: inboxAction.isLoading ? "not-allowed" : "pointer",
              }}
            >
              Load Priority Inbox
            </button>
          </div>

          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e5e7eb",
              borderRadius: 14,
              padding: 14,
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            {(["ALL", "HIGH", "MEDIUM", "LOW"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => void handleLoadInbox(filter === "ALL" ? undefined : filter)}
                style={{
                  border: selectedFilter === filter ? "2px solid #2563eb" : "1px solid #d1d5db",
                  background: selectedFilter === filter ? "#eff6ff" : "#fff",
                  color: "#1f2937",
                  borderRadius: 999,
                  padding: "7px 12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {filter}
              </button>
            ))}
          </div>

          {message ? (
            <div
              style={{
                borderRadius: 10,
                border: "1px solid #bbf7d0",
                background: "#f0fdf4",
                color: "#166534",
                padding: "10px 12px",
              }}
            >
              {message}
            </div>
          ) : null}

          {syncAction.error || inboxAction.error ? (
            <div
              style={{
                borderRadius: 10,
                border: "1px solid #fecaca",
                background: "#fef2f2",
                color: "#991b1b",
                padding: "10px 12px",
              }}
            >
              {syncAction.error || inboxAction.error}
            </div>
          ) : null}

          {visibleEmails.length ? (
            <div style={{ display: "grid", gap: 12 }}>
              {visibleEmails.map((email) => (
                <EmailCard
                  key={email.id}
                  email={email}
                  onAnalyze={(emailId) => void handleAnalyzeEmail(emailId)}
                  isAnalyzing={analyzingEmailId === email.id}
                />
              ))}
            </div>
          ) : (
            <div
              style={{
                border: "1px dashed #cbd5e1",
                borderRadius: 14,
                padding: 20,
                background: "#fff",
                color: "#64748b",
              }}
            >
              No emails loaded yet. Start by clicking <strong>Sync Gmail</strong>.
            </div>
          )}
        </div>

        <aside
          style={{
            background: "#ffffff",
            border: "1px solid #e5e7eb",
            borderRadius: 14,
            padding: 14,
            display: "grid",
            gap: 10,
            position: "sticky",
            top: 16,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 18 }}>Billing</h2>
          <p style={{ margin: 0, color: "#4b5563", lineHeight: 1.5 }}>
            Upgrade for higher sync quotas, richer AI analysis pipelines, and team access controls.
          </p>
          <button
            type="button"
            onClick={() => void handleStartCheckout()}
            disabled={billingAction.isLoading}
            style={{
              border: "none",
              borderRadius: 10,
              background: "#16a34a",
              color: "#fff",
              padding: "10px 12px",
              fontWeight: 700,
              cursor: billingAction.isLoading ? "not-allowed" : "pointer",
            }}
          >
            {billingAction.isLoading ? "Opening..." : "Start / Upgrade Plan"}
          </button>
          <button
            type="button"
            onClick={() => void handleOpenBillingPortal()}
            disabled={billingAction.isLoading}
            style={{
              border: "1px solid #111827",
              borderRadius: 10,
              background: "#fff",
              color: "#111827",
              padding: "10px 12px",
              fontWeight: 700,
              cursor: billingAction.isLoading ? "not-allowed" : "pointer",
            }}
          >
            Open Billing Portal
          </button>
          {billingAction.error ? (
            <div
              style={{
                borderRadius: 10,
                border: "1px solid #fecaca",
                background: "#fef2f2",
                color: "#991b1b",
                padding: "10px 12px",
              }}
            >
              {billingAction.error}
            </div>
          ) : null}
        </aside>
      </section>
    </main>
  );
}
