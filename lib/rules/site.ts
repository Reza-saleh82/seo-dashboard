import type { Issue } from "../types";
import type { SiteChecks } from "../sitechecks";

export function siteRules(s: SiteChecks): Issue[] {
  const out: Issue[] = [];

  if (!s.robots.found) {
    out.push({
      id: "robots-missing", category: "technical", severity: "improvement", effort: "low", impact: 2,
      message: "فایل robots.txt پیدا نشد.",
      why: "robots.txt به ربات‌ها می‌گوید کجا را کرال کنند و آدرس sitemap را معرفی می‌کند.",
      suggestion: "فایلی در /robots.txt بسازید و خط Sitemap را در آن بنویسید.",
    });
  } else if (s.robots.blocksAll) {
    out.push({
      id: "robots-blocks-all", category: "technical", severity: "critical", effort: "low", impact: 5,
      message: "robots.txt کل سایت را برای همه‌ی ربات‌ها مسدود کرده است.",
      why: "قانون «Disallow: /» جلوی کرال همه‌ی صفحات را می‌گیرد و سایت از نتایج جستجو حذف می‌شود.",
      suggestion: "اگر عمداً نیست، خط «Disallow: /» را از بخش User-agent: * بردارید.",
    });
  }

  if (!s.sitemap.found) {
    out.push({
      id: "sitemap-missing", category: "technical", severity: "important", effort: "medium", impact: 3,
      message: "فایل sitemap.xml پیدا نشد.",
      why: "نقشه‌ی سایت کشف و ایندکس صفحات جدید را سریع‌تر می‌کند.",
      suggestion: "یک sitemap.xml بسازید، آن را در robots.txt معرفی کنید و در Search Console ثبت کنید.",
    });
  }

  if (s.links.broken.length > 0) {
    out.push({
      id: "broken-links", category: "links", severity: "important", effort: "medium", impact: 3,
      message: `${s.links.broken.length} لینک داخلی شکسته پیدا شد (از ${s.links.checked} لینک بررسی‌شده).`,
      why: "لینک شکسته تجربه‌ی کاربر را خراب می‌کند و اعتبار لینک‌دهی داخلی را هدر می‌دهد.",
      suggestion: "این لینک‌ها را اصلاح یا حذف کنید یا به صفحه‌ی جایگزین ریدایرکت کنید.",
      evidence: Object.fromEntries(s.links.broken.slice(0, 5).map((b) => [b.url, b.status])),
    });
  }
  return out;
}