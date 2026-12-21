import type { PageData } from "./extractor";

export type Severity = "critical" | "important" | "improvement";
export type Effort = "low" | "medium" | "high";
export type Category = "meta" | "content" | "images" | "links" | "social" | "structured" | "keyword" | "technical";

export interface Issue {
  id: string;
  category: Category;
  severity: Severity;
  effort: Effort;
  impact: 1 | 2 | 3 | 4 | 5; // اثر تقریبی بر سئو
  message: string;           // چه مشکلی هست
  why: string;               // چرا مهم است (پنل «چرا؟»)
  suggestion: string;        // چه کاری بکنیم
  evidence?: Record<string, string | number | null>; // اعداد پشت تشخیص
}

export interface RuleContext {
  url: string;
  status: number;
  keyword?: string;
}

export type Rule = (data: PageData, ctx: RuleContext) => Issue[];

export interface AnalysisResult {
  score: number;
  issues: (Issue & { priority: number })[];
  counts: Record<Severity, number>;
  jsRendered: boolean;
}