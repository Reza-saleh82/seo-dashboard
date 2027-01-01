import type { ActionKind, DeclineCause } from "./types";

export const KIND_BADGE: Record<ActionKind, string> = {
  "opportunity-rank": "فرصت رتبه",
  "opportunity-ctr": "فرصت CTR",
  decline: "افت",
  cannibalization: "کانیبالیزیشن",
};

export const CAUSE_LABEL: Record<DeclineCause, string> = {
  rank: "افت رتبه",
  impressions: "افت نمایش",
  ctr: "افت CTR",
  missing: "ناپدید شدن",
  mixed: "علت مختلط",
};