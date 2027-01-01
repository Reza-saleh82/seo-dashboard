"use client";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface Point {
  at: string;
  score: number;
}

export default function TrendChart({ points }: { points: Point[] }) {
  if (points.length < 2) return null;

  const data = points.map((p, i) => ({ i, score: p.score }));
  const short = points.map((p) => new Date(p.at).toLocaleDateString("fa-IR", { month: "numeric", day: "numeric" }));
  const full = points.map((p) => new Date(p.at).toLocaleString("fa-IR", { dateStyle: "short", timeStyle: "short" }));
  const tick = { fill: "#93a3bb", fontSize: 11 };

  return (
    <div dir="ltr" className="h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="trendLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#2c3b57" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="i" tick={tick} axisLine={false} tickLine={false} tickFormatter={(i: number) => short[i] ?? ""} />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={tick} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{ background: "#1B2638", border: "1px solid #2c3b57", borderRadius: 12, color: "#e6edf7" }}
            labelFormatter={(i) => full[Number(i)] ?? ""}
            formatter={(v) => [String(v), "امتیاز"]}
          />
          <Area
            type="monotone"
            dataKey="score"
            stroke="url(#trendLine)"
            strokeWidth={3}
            fill="url(#trendFill)"
            dot={{ r: 4, fill: "#8B5CF6", stroke: "#1B2638", strokeWidth: 2 }}
            activeDot={{ r: 6 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}