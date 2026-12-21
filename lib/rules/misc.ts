import type { Rule, Issue } from "../types";

export const imageRules: Rule = (d) => {
  if (d.images.withoutAlt === 0) return [];
  return [{
    id: "images-alt", category: "images", severity: "important", effort: "medium", impact: 3,
    message: `${d.images.withoutAlt} از ${d.images.total} تصویر متن جایگزین (alt) ندارد.`,
    why: "alt برای دسترس‌پذیری و سئوی تصاویر لازم است و به گوگل می‌گوید تصویر چیست.",
    suggestion: "برای هر تصویر مهم یک alt توصیفی و کوتاه بنویسید.",
    evidence: { withoutAlt: d.images.withoutAlt, total: d.images.total },
  }];
};

export const linkRules: Rule = (d) => {
  if (d.links.internal >= 3) return [];
  return [{
    id: "internal-links", category: "links", severity: "important", effort: "medium", impact: 3,
    message: "تعداد لینک‌های داخلی کم است.",
    why: "لینک داخلی اعتبار را بین صفحات پخش می‌کند و کشف صفحات را برای ربات آسان می‌کند.",
    suggestion: "حداقل ۳ لینک داخلی مرتبط در متن اضافه کنید.",
    evidence: { internal: d.links.internal },
  }];
};

export const socialRules: Rule = (d) => {
  const out: Issue[] = [];
  const hasOg = d.openGraph["og:title"] && d.openGraph["og:image"];
  if (!hasOg) {
    out.push({
      id: "open-graph", category: "social", severity: "improvement", effort: "low", impact: 1,
      message: "تگ‌های Open Graph (حداقل og:title و og:image) کامل نیستند.",
      why: "بدون آن‌ها پیش‌نمایش لینک در تلگرام، واتساپ و شبکه‌های اجتماعی ضعیف نمایش داده می‌شود.",
      suggestion: "og:title، og:description و og:image را اضافه کنید.",
      evidence: { found: Object.keys(d.openGraph).join(", ") || null },
    });
  }
  return out;
};

export const structuredRules: Rule = (d) =>
  d.jsonLdCount > 0 ? [] : [{
    id: "json-ld", category: "structured", severity: "improvement", effort: "medium", impact: 2,
    message: "داده‌ی ساختاریافته (JSON-LD) پیدا نشد.",
    why: "Schema می‌تواند صفحه را واجد نتایج غنی (ستاره، قیمت، سؤالات متداول) کند.",
    suggestion: "بسته به نوع صفحه Article، Product یا FAQPage را با JSON-LD اضافه کنید.",
  }];

export const technicalRules: Rule = (_d, ctx) => {
  const out: Issue[] = [];
  if (!ctx.url.startsWith("https://")) {
    out.push({
      id: "https", category: "technical", severity: "critical", effort: "medium", impact: 4,
      message: "سایت از HTTPS استفاده نمی‌کند.",
      why: "HTTPS یک سیگنال رتبه‌بندی و شرط اعتماد کاربران است و مرورگرها هشدار «ناامن» نشان می‌دهند.",
      suggestion: "گواهی SSL فعال کنید و همه‌ی آدرس‌ها را به https ریدایرکت کنید.",
    });
  }
  if (ctx.status >= 400) {
    out.push({
      id: "http-status", category: "technical", severity: "critical", effort: "medium", impact: 5,
      message: `صفحه کد وضعیت ${ctx.status} برمی‌گرداند.`,
      why: "صفحات با خطا ایندکس نمی‌شوند.",
      suggestion: "علت خطا را رفع کنید.",
      evidence: { status: ctx.status },
    });
  }
  return out;
};

export const keywordRules: Rule = (d, ctx) => {
  if (!ctx.keyword?.trim()) return [];
  const kw = ctx.keyword.trim().toLowerCase();
  let path = ctx.url;
  try { path = decodeURIComponent(ctx.url); } catch {}
  const checks: [string, string, boolean][] = [
    ["title", "عنوان (title)", (d.title ?? "").toLowerCase().includes(kw)],
    ["h1", "تیتر H1", d.h1.some((h) => h.toLowerCase().includes(kw))],
    ["paragraph", "پاراگراف اول", (d.firstParagraph ?? "").toLowerCase().includes(kw)],
    ["url", "آدرس (URL)", path.toLowerCase().includes(kw.replace(/\s+/g, "-")) || path.toLowerCase().includes(kw)],
  ];
  return checks
    .filter(([, , ok]) => !ok)
    .map(([key, label]) => ({
      id: `keyword-${key}`, category: "keyword" as const,
      severity: key === "title" || key === "h1" ? ("important" as const) : ("improvement" as const),
      effort: "low" as const,
      impact: (key === "title" ? 5 : key === "h1" ? 4 : 2) as 5 | 4 | 2,
      message: `کلمه‌ی کلیدی «${ctx.keyword}» در ${label} نیست.`,
      why: "حضور کلمه‌ی کلیدی در مکان‌های مهم به گوگل می‌گوید موضوع صفحه چیست.",
      suggestion: `کلمه‌ی «${ctx.keyword}» را به‌صورت طبیعی در ${label} بیاورید.`,
    }));
};