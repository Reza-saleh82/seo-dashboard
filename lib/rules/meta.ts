import type { Rule, Issue } from "../types";

export const metaRules: Rule = (d) => {
  const out: Issue[] = [];

  // title
  if (!d.title) {
    out.push({
      id: "title-missing", category: "meta", severity: "critical", effort: "low", impact: 5,
      message: "صفحه عنوان (title) ندارد.",
      why: "عنوان مهم‌ترین عامل on-page است و همان چیزی است که در نتایج گوگل نمایش داده می‌شود.",
      suggestion: "یک عنوان یکتا با کلمه‌ی کلیدی اصلی در ابتدای آن بنویسید.",
    });
  } else {
    const len = [...d.title].length;
    if (len < 30 || len > 60) {
      out.push({
        id: "title-length", category: "meta", severity: "important", effort: "low", impact: 4,
        message: len < 30 ? "عنوان صفحه کوتاه است." : "عنوان صفحه بلند است و در نتایج بریده می‌شود.",
        why: "عنوان کوتاه فرصت استفاده از کلمات کلیدی را هدر می‌دهد و عنوان بلند در نتایج گوگل بریده می‌شود و CTR را کم می‌کند.",
        suggestion: "طول عنوان را بین ۳۰ تا ۶۰ کاراکتر نگه دارید.",
        evidence: { length: len, title: d.title },
      });
    }
  }

  // description
  if (!d.description) {
    out.push({
      id: "description-missing", category: "meta", severity: "important", effort: "low", impact: 3,
      message: "meta description وجود ندارد.",
      why: "توضیحات متا مستقیم رتبه نمی‌دهد، ولی روی نرخ کلیک در نتایج تأثیر دارد. بدون آن گوگل خودش متنی را انتخاب می‌کند.",
      suggestion: "یک خلاصه‌ی جذاب ۷۰ تا ۱۶۰ کاراکتری با دعوت به اقدام بنویسید.",
    });
  } else {
    const len = [...d.description].length;
    if (len < 70 || len > 160) {
      out.push({
        id: "description-length", category: "meta", severity: "improvement", effort: "low", impact: 2,
        message: len < 70 ? "meta description کوتاه است." : "meta description بلند است.",
        why: "طول نامناسب باعث می‌شود متن در نتایج ناقص یا بریده نمایش داده شود.",
        suggestion: "طول را بین ۷۰ تا ۱۶۰ کاراکتر تنظیم کنید.",
        evidence: { length: len },
      });
    }
  }

  // canonical
  if (!d.canonical) {
    out.push({
      id: "canonical-missing", category: "meta", severity: "important", effort: "low", impact: 3,
      message: "تگ canonical وجود ندارد.",
      why: "بدون canonical، نسخه‌های تکراری یک صفحه (مثل پارامترهای URL) سیگنال رتبه را بین خود تقسیم می‌کنند.",
      suggestion: 'در head اضافه کنید: <link rel="canonical" href="آدرس اصلی صفحه">',
    });
  }

  // robots
  if (d.robots && /noindex/i.test(d.robots)) {
    out.push({
      id: "robots-noindex", category: "meta", severity: "critical", effort: "low", impact: 5,
      message: "صفحه noindex است و در گوگل ایندکس نمی‌شود.",
      why: "با noindex صفحه از نتایج جستجو حذف می‌شود و هیچ ترافیک ارگانیکی نخواهد داشت.",
      suggestion: "اگر نمی‌خواهید صفحه مخفی بماند، noindex را از meta robots بردارید.",
      evidence: { robots: d.robots },
    });
  }

  // lang
  if (!d.lang) {
    out.push({
      id: "lang-missing", category: "meta", severity: "improvement", effort: "low", impact: 1,
      message: "ویژگی lang روی تگ html تعریف نشده است.",
      why: "زبان صفحه به موتورهای جستجو و فناوری‌های کمکی کمک می‌کند.",
      suggestion: 'مثلاً <html lang="fa"> را تنظیم کنید.',
    });
  }
  return out;
};