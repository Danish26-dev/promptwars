import { RISK_META } from "../lib/constants";

export default function RiskBadge({ level, className = "", testId }) {
  const meta = RISK_META[level] || RISK_META.LOW;
  return (
    <span
      data-testid={testId || `risk-badge-${level?.toLowerCase()}`}
      className={`risk-pill ${meta.className} ${className}`}
    >
      <span className="risk-dot" />
      {meta.label}
    </span>
  );
}
