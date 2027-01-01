export default function ScoreRing({
  score,
  className = "h-32 w-32",
  showLabel = true,
}: {
  score: number;
  className?: string;
  showLabel?: boolean;
}) {
  const size = 140;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const tone = score >= 80 ? "var(--color-success)" : score >= 50 ? "var(--color-warning)" : "var(--color-danger)";
  const label = score >= 80 ? "خوب" : score >= 50 ? "نیازمند بهبود" : "ضعیف";

  return (
    <div className="flex shrink-0 flex-col items-center">
      <svg viewBox={`0 0 ${size} ${size}`} className={className} role="img" aria-label={`امتیاز ${score} از ۱۰۰`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} style={{ stroke: "var(--color-line)" }} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ stroke: tone, transition: "stroke-dashoffset 0.6s ease" }}
        />
        <text
          x="50%"
          y="50%"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="42"
          fontWeight="700"
          style={{ fill: "var(--color-ink)" }}
        >
          {score}
        </text>
      </svg>
      {showLabel && (
        <span className="mt-1 text-xs font-medium" style={{ color: tone }}>
          {label}
        </span>
      )}
    </div>
  );
}