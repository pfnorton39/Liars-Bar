export interface Metric {
  label: string;
  value: string;
  tone?: "good" | "bad" | "warn" | "default";
}

interface ResultCardProps {
  verdictText: string;
  verdictClass: string;
  confidence: number;
  metrics: Metric[];
  reasons: string[];
}

const toneColor: Record<string, string> = {
  good: "var(--good)",
  bad: "var(--bad)",
  warn: "var(--warn)",
  default: "var(--text)",
};

export function ResultCard({
  verdictText,
  verdictClass,
  confidence,
  metrics,
  reasons,
}: ResultCardProps) {
  return (
    <div className="result-card">
      <div className={`verdict ${verdictClass}`}>{verdictText}</div>
      <div className="confidence">
        Confidence {(confidence * 100).toFixed(0)}%
        <div className="bar">
          <span
            style={{
              width: `${Math.round(confidence * 100)}%`,
              background: "var(--accent)",
            }}
          />
        </div>
      </div>
      <div className="metric-grid">
        {metrics.map((m) => (
          <div className="metric" key={m.label}>
            <div className="k">{m.label}</div>
            <div className="v" style={{ color: toneColor[m.tone ?? "default"] }}>
              {m.value}
            </div>
          </div>
        ))}
      </div>
      <ul className="reasons">
        {reasons.map((r, i) => (
          <li key={i}>{r}</li>
        ))}
      </ul>
    </div>
  );
}
