import type { Issue, Severity, Effort } from "./types";

const SEVERITY_WEIGHT: Record<Severity, number> = { critical: 3, important: 2, improvement: 1 };
const EFFORT_COST: Record<Effort, number> = { low: 1, medium: 2, high: 3 };
const PENALTY: Record<Severity, number> = { critical: 20, important: 8, improvement: 3 };

// اولویت = (اثر × شدت) ÷ تلاش
export function priorityOf(i: Issue): number {
  return Math.round(((i.impact * SEVERITY_WEIGHT[i.severity]) / EFFORT_COST[i.effort]) * 10) / 10;
}

export function scoreOf(issues: Issue[]): number {
  const penalty = issues.reduce((s, i) => s + PENALTY[i.severity], 0);
  return Math.max(0, 100 - penalty);
}