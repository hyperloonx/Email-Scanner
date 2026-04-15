import type { PriorityLabel, SubscriptionStatus } from "../types/api";

type StatusPillProps = {
  label: PriorityLabel | SubscriptionStatus;
};

function getColor(label: StatusPillProps["label"]): string {
  if (label === "HIGH" || label === "ACTIVE") {
    return "#e5484d";
  }
  if (label === "MEDIUM" || label === "TRIALING" || label === "PAST_DUE") {
    return "#f5a524";
  }
  if (label === "LOW" || label === "INACTIVE" || label === "CANCELED") {
    return "#27ae60";
  }
  return "#7f8c8d";
}

export function StatusPill({ label }: StatusPillProps) {
  return (
    <span
      style={{
        backgroundColor: `${getColor(label)}20`,
        color: getColor(label),
        borderRadius: 999,
        padding: "4px 10px",
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: 0.2,
      }}
    >
      {label}
    </span>
  );
}
