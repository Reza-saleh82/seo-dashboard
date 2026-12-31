interface Point {
  at: string;
  score: number;
}

export default function TrendChart({ points }: { points: Point[] }) {
  if (points.length < 2) return null;

  const W = 560, H = 170, PX = 32, PY = 18;
  const x = (i: number) => PX + (i * (W - 2 * PX)) / (points.length - 1);
  const y = (s: number) => H - PY - (s / 100) * (H - 2 * PY);
  const line = points.map((p, i) => `${x(i)},${y(p.score)}`).join(" ");
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("fa-IR");

  return (
    <div dir="ltr" className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full min-w-[420px] text-indigo-600 dark:text-indigo-400"
        role="img"
        aria-label={`روند امتیاز از ${points[0].score} به ${points[points.length - 1].score}`}
      >
        {[0, 50, 100].map((g) => (
          <g key={g}>
            <line x1={PX} x2={W - PX} y1={y(g)} y2={y(g)} stroke="currentColor" strokeOpacity="0.12" />
            <text x={PX - 6} y={y(g) + 4} textAnchor="end" fontSize="10" fill="currentColor" fillOpacity="0.6">
              {g}
            </text>
          </g>
        ))}
        <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        {points.map((p, i) => (
          <circle key={`${p.at}-${i}`} cx={x(i)} cy={y(p.score)} r="4" fill="currentColor">
            <title>{`${fmt(p.at)}: ${p.score}`}</title>
          </circle>
        ))}
        <text x={PX} y={H - 2} fontSize="10" fill="currentColor" fillOpacity="0.6">{fmt(points[0].at)}</text>
        <text x={W - PX} y={H - 2} textAnchor="end" fontSize="10" fill="currentColor" fillOpacity="0.6">
          {fmt(points[points.length - 1].at)}
        </text>
      </svg>
    </div>
  );
}