import type { Effort } from "../types";
import type {
  ActionItem, Biz, DeclineCause, Draft, GscData, GscRow, QueryPageRow,
} from "./types";

// تقریب‌های رایج صنعت، نه آمار رسمی گوگل
const CURVE: [number, number][] = [
  [1, 0.28], [2, 0.15], [3, 0.11], [5, 0.06], [10, 0.02], [20, 0.005], [50, 0.001],
];

export function expectedCtr(position: number): number {
  if (position <= CURVE[0][0]) return CURVE[0][1];
  for (let i = 1; i < CURVE.length; i++) {
    const [p1, c1] = CURVE[i - 1];
    const [p2, c2] = CURVE[i];
    if (position <= p2) return c1 + (c2 - c1) * ((position - p1) / (p2 - p1));
  }
  return CURVE[CURVE.length - 1][1];
}

export const DEFAULTS = {
  minImpressions: 100,
  minPrevClicks: 10,
  dropRatio: 0.2,
  rankDrop: 1.5,
  lowCtrRatio: 0.6,
  cannibalMinImpressions: 200,
  cannibalMinPageImpressions: 50,
  cannibalMinShare: 0.15,
};
export type Config = typeof DEFAULTS;

const EFFORT_COST: Record<Effort, number> = { low: 1, medium: 2, high: 3 };
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const shortUrl = (u: string) => {
  try {
    const p = new URL(u);
    return p.pathname + p.search;
  } catch {
    return u;
  }
};

export function summarize(rows: GscRow[] | undefined) {
  if (!rows?.length) return null;
  const clicks = rows.reduce((s, r) => s + r.clicks, 0);
  const impressions = rows.reduce((s, r) => s + r.impressions, 0);
  const position = impressions ? rows.reduce((s, r) => s + r.position * r.impressions, 0) / impressions : 0;
  return { clicks, impressions, ctr: impressions ? clicks / impressions : 0, position };
}

export function findOpportunities(
  rows: GscRow[],
  targetType: "query" | "page",
  cfg: Config = DEFAULTS,
  topPage?: Map<string, string>,
): Draft[] {
  const out: Draft[] = [];
  for (const r of rows) {
    if (r.impressions < cfg.minImpressions || r.position < 1) continue;
    const exp = expectedCtr(r.position);
    const page = topPage?.get(r.key);

    if (r.position <= 10 && r.ctr < exp * cfg.lowCtrRatio) {
      const extra = Math.round(r.impressions * (exp * 0.8 - r.ctr));
      if (extra < 1) continue;
      out.push({
        id: `opportunity-ctr:${r.key}`, kind: "opportunity-ctr", target: r.key, targetType, page,
        action: "عنوان و توضیحات متا را جذاب‌تر بنویسید و عبارت اصلی را نزدیک ابتدای عنوان بیاورید.",
        reason: `CTR واقعی ${pct(r.ctr)} است، در حالی که برای رتبه‌ی ${r.position.toFixed(1)} معمولاً حدود ${pct(exp)} انتظار می‌رود.`,
        effort: "low", extraClicks: extra,
        evidence: { نمایش: r.impressions, کلیک: r.clicks, رتبه: r.position.toFixed(1), "CTR واقعی": pct(r.ctr), "CTR مورد انتظار": pct(exp) },
      });
    } else if (r.position >= 4 && r.position <= 20) {
      const target = r.position <= 10 ? 3 : 8;
      const extra = Math.round(r.impressions * Math.max(0, expectedCtr(target) - r.ctr));
      if (extra < 1) continue;
      out.push({
        id: `opportunity-rank:${r.key}`, kind: "opportunity-rank", target: r.key, targetType, page,
        action: `محتوا و لینک‌های داخلی صفحه‌ی مربوط به این عبارت را تقویت کنید تا از رتبه‌ی ${r.position.toFixed(1)} به حدود ${target} برسد.`,
        reason: `${r.impressions} نمایش با رتبه‌ی ${r.position.toFixed(1)}؛ رسیدن به رتبه‌ی ${target} سقف خوش‌بینانه‌ی کلیک را بالا می‌برد.`,
        effort: "medium", extraClicks: extra,
        evidence: { نمایش: r.impressions, کلیک: r.clicks, رتبه: r.position.toFixed(1), "رتبه‌ی هدف": target },
      });
    }
  }
  return out;
}

export function findDeclines(
  curr: GscRow[],
  prev: GscRow[],
  targetType: "query" | "page",
  cfg: Config = DEFAULTS,
): Draft[] {
  const now = new Map(curr.map((r) => [r.key, r]));
  const out: Draft[] = [];

  for (const p of prev) {
    if (p.clicks < cfg.minPrevClicks) continue;
    const c = now.get(p.key) ?? null;
    const cc = c?.clicks ?? 0;
    const drop = (p.clicks - cc) / p.clicks;
    if (drop < cfg.dropRatio) continue;

    let cause: DeclineCause;
    let action: string;
    let reason: string;
    let effort: Effort;
    const dropText = `${Math.round(drop * 100)}%`;

    if (!c) {
      cause = "missing";
      action = "بررسی کنید صفحه یا عبارت هنوز ایندکس است و حذف یا ریدایرکت نشده باشد.";
      reason = `در دوره‌ی فعلی هیچ نمایشی ثبت نشده و کلیک ${p.clicks} به صفر رسیده است.`;
      effort = "low";
    } else {
      const posDelta = c.position - p.position;
      const imprRatio = p.impressions ? c.impressions / p.impressions : 1;
      const ctrRatio = p.ctr > 0 ? c.ctr / p.ctr : 1;
      if (posDelta >= cfg.rankDrop) {
        cause = "rank";
        action = "تغییرات اخیر صفحه را بررسی کنید، محتوا را تازه‌سازی کنید و لینک‌های داخلی به آن را تقویت کنید.";
        reason = `رتبه از ${p.position.toFixed(1)} به ${c.position.toFixed(1)} رسیده و کلیک ${dropText} کم شده است.`;
        effort = "medium";
      } else if (imprRatio < 1 - cfg.dropRatio) {
        cause = "impressions";
        action = "وضعیت ایندکس را در Search Console بررسی کنید؛ ممکن است تقاضای جستجو کم شده باشد (مثلاً فصلی بودن).";
        reason = `رتبه تقریباً ثابت مانده ولی نمایش ${Math.round((1 - imprRatio) * 100)}% کم شده و کلیک ${dropText} افت کرده است.`;
        effort = "low";
      } else if (ctrRatio < 0.85) {
        cause = "ctr";
        action = "عنوان و توضیحات متا را بازنویسی کنید؛ احتمالاً جذابیت قبلی را ندارند یا رقیب نتیجه‌ی بهتری دارد.";
        reason = `رتبه و نمایش تقریباً ثابت‌اند ولی CTR از ${pct(p.ctr)} به ${pct(c.ctr)} رسیده است.`;
        effort = "low";
      } else {
        cause = "mixed";
        action = "رتبه، نمایش و CTR را در بازه‌های کوتاه‌تر بررسی کنید؛ علت واحد مشخصی دیده نمی‌شود.";
        reason = `کلیک ${dropText} کم شده، ولی هیچ‌کدام از رتبه، نمایش و CTR به‌تنهایی دلیل روشن نیست.`;
        effort = "medium";
      }
    }

    out.push({
      id: `decline:${p.key}`, kind: "decline", target: p.key, targetType, cause, action, reason, effort,
      extraClicks: p.clicks - cc,
      evidence: {
        "کلیک قبلی": p.clicks, "کلیک فعلی": cc,
        "رتبه‌ی قبلی": p.position.toFixed(1), "رتبه‌ی فعلی": c ? c.position.toFixed(1) : "—",
        "نمایش قبلی": p.impressions, "نمایش فعلی": c?.impressions ?? 0,
      },
    });
  }
  return out;
}

export function findCannibalization(rows: QueryPageRow[], cfg: Config = DEFAULTS): Draft[] {
  const byQuery = new Map<string, QueryPageRow[]>();
  for (const r of rows) byQuery.set(r.query, [...(byQuery.get(r.query) ?? []), r]);

  const out: Draft[] = [];
  for (const [query, list] of byQuery) {
    const total = list.reduce((s, r) => s + r.impressions, 0);
    if (total < cfg.cannibalMinImpressions) continue;

    const sig = list.filter(
      (r) => r.impressions >= cfg.cannibalMinPageImpressions && r.impressions / total >= cfg.cannibalMinShare,
    );
    if (sig.length < 2) continue;

    const primary = [...sig].sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)[0];
    const totalClicks = list.reduce((s, r) => s + r.clicks, 0);
    const bestPos = Math.min(...sig.map((r) => r.position));
    // فرض: ادغام باعث می‌شود بهترین صفحه حدود ۳ رتبه بالاتر برود
    const goal = Math.max(3, bestPos - 3);
    const extra = Math.max(0, Math.round(total * expectedCtr(goal) - totalClicks));

    out.push({
      id: `cannibalization:${query}`, kind: "cannibalization", target: query, targetType: "query", page: primary.page,
      action: `یک صفحه را به‌عنوان صفحه‌ی اصلی انتخاب کنید (پیشنهاد: ${shortUrl(primary.page)}) و بقیه را با لینک داخلی، canonical یا ادغام محتوا به آن متصل کنید.`,
      reason: `${sig.length} صفحه برای این عبارت نمایش می‌گیرند و سیگنال رتبه بین‌شان تقسیم می‌شود.`,
      effort: "medium", extraClicks: extra,
      evidence: Object.fromEntries(
        sig.map((r) => [shortUrl(r.page), `${r.impressions} نمایش، رتبه ${r.position.toFixed(1)}`]),
      ),
    });
  }
  return out;
}

export function finalize(drafts: Draft[], biz: Biz): ActionItem[] {
  const unit = biz.conversionRate * biz.valuePerConversion || 1; // اگر ورودی صفر بود، فقط کلیک مقایسه می‌شود
  const scored = drafts.map((d) => ({
    d,
    raw: (d.extraClicks * unit) / EFFORT_COST[d.effort],
  }));
  const max = Math.max(1e-9, ...scored.map((s) => s.raw));
  return scored
    .sort((a, b) => b.raw - a.raw)
    .map(({ d, raw }) => ({
      ...d,
      value: Math.round(d.extraClicks * biz.conversionRate * biz.valuePerConversion),
      priority: Math.round((raw / max) * 100),
    }));
}
export interface BuildOptions {
  // وقتی فایل‌های کوئری دو دوره هست، افت را در سطح کوئری بررسی کن (برای کنار گذاشتن عبارت‌های برندی)
  preferQueryDeclines?: boolean;
}
export function buildActions(
  data: GscData,
  biz: Biz,
  cfg: Config = DEFAULTS,
  opts: BuildOptions = {},
): ActionItem[] {
  const { queries, pages, prevQueries, prevPages, queryPage } = data;
  const drafts: Draft[] = [];

  // برای هر کوئری، صفحه‌ای که بیشترین نمایش را دارد
  let topPage: Map<string, string> | undefined;
  if (queryPage) {
    const best = new Map<string, QueryPageRow>();
    for (const r of queryPage) {
      const cur = best.get(r.query);
      if (!cur || r.impressions > cur.impressions) best.set(r.query, r);
    }
    topPage = new Map([...best].map(([q, r]) => [q, r.page]));
  }

  // افت: پیش‌فرض در سطح صفحه؛ با فیلتر برند در سطح کوئری
  let declines: Draft[] = [];
  if (queries && prevQueries && (opts.preferQueryDeclines || !(pages && prevPages))) {
    declines = findDeclines(queries, prevQueries, "query", cfg);
  } else if (pages && prevPages) {
    declines = findDeclines(pages, prevPages, "page", cfg);
  }

  const cannibal = queryPage ? findCannibalization(queryPage, cfg) : [];

  // فرصت‌ها: ترجیحاً در سطح کوئری
  const oppRows = queries ?? pages;
  let opps: Draft[] = [];
  if (oppRows) {
    opps = findOpportunities(oppRows, queries ? "query" : "page", cfg, topPage);
    // اگر هدف در حال افت است یا کانیبالیزیشن دارد، همان توضیح کافی است
    const declined = new Set(declines.map((d) => d.target));
    const cannibalQueries = new Set(cannibal.map((c) => c.target));
    opps = opps.filter(
      (o) => !(o.page && declined.has(o.page)) && !declined.has(o.target) && !cannibalQueries.has(o.target),
    );
  }

  drafts.push(...opps, ...declines, ...cannibal);
  return finalize(drafts, biz);
  
}