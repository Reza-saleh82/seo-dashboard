import type { Rule, Issue } from "../types";

export const contentRules: Rule = (d) => {
  const out: Issue[] = [];

  if (d.h1.length === 0) {
    out.push({
      id: "h1-missing", category: "content", severity: "important", effort: "low", impact: 4,
      message: "صفحه تگ H1 ندارد.",
      why: "H1 موضوع اصلی صفحه را به گوگل و کاربر می‌گوید.",
      suggestion: "دقیقاً یک H1 شامل کلمه‌ی کلیدی اصلی اضافه کنید.",
    });
  } else if (d.h1.length > 1) {
    out.push({
      id: "h1-multiple", category: "content", severity: "improvement", effort: "low", impact: 2,
      message: `صفحه ${d.h1.length} تگ H1 دارد.`,
      why: "چند H1 تمرکز موضوعی صفحه را مبهم می‌کند.",
      suggestion: "فقط یک H1 نگه دارید و بقیه را به H2 تبدیل کنید.",
      evidence: { count: d.h1.length },
    });
  }

  // پرش در سلسله‌مراتب
  let prev = 0;
  for (const h of d.headings) {
    if (prev && h.level > prev + 1) {
      out.push({
        id: "heading-skip", category: "content", severity: "improvement", effort: "medium", impact: 1,
        message: `سلسله‌مراتب تیترها پرش دارد (H${prev} ← H${h.level}).`,
        why: "ساختار منظم تیترها فهم محتوا را برای ربات‌ها و کاربران ساده‌تر می‌کند.",
        suggestion: "سطح تیترها را پشت‌سرهم و بدون پرش استفاده کنید.",
        evidence: { heading: h.text.slice(0, 60) },
      });
      break; // یک بار کافی است
    }
    prev = h.level;
  }

  if (d.wordCount < 300) {
    out.push({
      id: "thin-content", category: "content", severity: d.wordCount < 100 ? "important" : "improvement",
      effort: "high", impact: 3,
      message: "محتوای صفحه کم است.",
      why: "صفحات با محتوای کم معمولاً نمی‌توانند به‌اندازه‌ی کافی نیت جستجو را پوشش دهند.",
      suggestion: "محتوا را با پاسخ به سؤالات رایج کاربران گسترش دهید (هدف حدود ۳۰۰ کلمه یا بیشتر، بسته به نوع صفحه).",
      evidence: { wordCount: d.wordCount },
    });
  }
  return out;
};