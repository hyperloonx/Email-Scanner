import type { EmailRecord } from "../types/api";
import { StatusPill } from "./StatusPill";

type EmailCardProps = {
  email: EmailRecord;
  onAnalyze: (emailId: string) => void;
  isAnalyzing: boolean;
};

function formatDate(isoDate: string) {
  return new Date(isoDate).toLocaleString();
}

export function EmailCard({ email, onAnalyze, isAnalyzing }: EmailCardProps) {
  const isActionDisabled = isAnalyzing || !email.bodyText.trim();

  return (
    <article
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: 14,
        padding: 16,
        display: "grid",
        gap: 10,
        backgroundColor: "#fff",
      }}
    >
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 16 }}>{email.subject || "(no subject)"}</h3>
          <div style={{ color: "#6b7280", fontSize: 13 }}>From: {email.fromAddress}</div>
        </div>
        {email.analysis ? <StatusPill label={email.analysis.priorityLabel} /> : null}
      </header>

      <p style={{ margin: 0, color: "#374151" }}>{email.analysis?.summary || email.snippet || "No preview"}</p>

      {email.analysis ? (
        <div
          style={{
            backgroundColor: "#f9fafb",
            borderRadius: 10,
            padding: 12,
            color: "#4b5563",
            fontSize: 13,
            lineHeight: 1.5,
          }}
        >
          <div>
            <strong>Priority score:</strong> {email.analysis.priorityScore}/100
          </div>
          <div>
            <strong>Reasoning:</strong> {email.analysis.rationale}
          </div>
        </div>
      ) : null}

      <footer style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <small style={{ color: "#9ca3af" }}>{formatDate(email.receivedAt)}</small>
        <button
          type="button"
          onClick={() => onAnalyze(email.id)}
          disabled={isActionDisabled}
          style={{
            border: "1px solid #2563eb",
            color: "#2563eb",
            background: "#eff6ff",
            borderRadius: 8,
            padding: "6px 10px",
            fontWeight: 600,
            cursor: isActionDisabled ? "not-allowed" : "pointer",
          }}
        >
          {isAnalyzing ? "Analyzing..." : "Re-analyze"}
        </button>
      </footer>
    </article>
  );
}
