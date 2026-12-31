import type { Effort } from "../types";

export interface GscRow {
  key: string; // کوئری یا آدرس صفحه
  clicks: number;
  impressions: number;
  ctr: number; // کسر بین ۰ و ۱
  position: number;
}

export interface QueryPageRow {
  query: string;
  page: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export type GscKind = "queries" | "pages" | "query-page";

export type Parsed =
  | { kind: "queries" | "pages"; rows: GscRow[] }
  | { kind: "query-page"; rows: QueryPageRow[] };

export class GscParseError extends Error {}

export interface GscData {
  queries?: GscRow[];
  pages?: GscRow[];
  prevQueries?: GscRow[];
  prevPages?: GscRow[];
  queryPage?: QueryPageRow[];
}

export type ActionKind = "opportunity-rank" | "opportunity-ctr" | "decline" | "cannibalization";
export type DeclineCause = "rank" | "impressions" | "ctr" | "missing" | "mixed";

export interface Draft {
  id: string;
  kind: ActionKind;
  target: string;
  targetType: "query" | "page";
  page?: string;
  action: string;
  reason: string;
  effort: Effort;
  extraClicks: number;
  cause?: DeclineCause;
  evidence: Record<string, string | number>;
}

export interface ActionItem extends Draft {
  value: number; // ارزش تخمینی ماهانه (تومان)
  priority: number; // ۰ تا ۱۰۰
}

export interface Biz {
  conversionRate: number; // کسر، مثلاً ۰.۰۲
  valuePerConversion: number;
}