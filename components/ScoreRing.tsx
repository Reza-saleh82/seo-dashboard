export default function ScoreRing({ score }: { score: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = score >= 80 ? "#16a34a" : score >= 50 ? "#d97706" : "#dc2626";
  const label = score >= 80 ? "خوب" : score >= 50 ? "نیازمند بهبود" : "ضعیف";

  return (
    <div className="flex flex-col items-center">
      <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label={`امتیاز ${score} از ۱۰۰`}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="12" />
        <circle
          cx="70" cy="70" r={r} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)}
          transform="rotate(-90 70 70)"
        />
        <text x="70" y="76" textAnchor="middle" fontSize="34" fontWeight="700" fill="currentColor">
          {score}
        </text>
      </svg>
      <span className="mt-1 text-sm font-medium" style={{ color }}>{label}</span>
    </div>
  );
}