import type { PageData } from "./extractor";
import type { AnalysisResult, Issue, Rule, RuleContext } from "./types";
import { metaRules, } from "./rules/meta";
import { contentRules } from "./rules/content";
import {
  imageRules, linkRules, socialRules, structuredRules, technicalRules, keywordRules,
} from "./rules/misc";
import { priorityOf, scoreOf } from "./scoring";
import type { SiteChecks } from "./sitechecks";
import { siteRules } from "./rules/site";

export function isLikelyJsRendered(d: PageData): boolean {
  return d.wordCount === 0 && d.h1.length === 0 && d.images.total === 0 && d.links.internal === 0;
}

export function analyze(data: PageData, ctx: RuleContext ,site?: SiteChecks): AnalysisResult {
  const jsRendered = isLikelyJsRendered(data);

  // اگر محتوا با JS ساخته می‌شود، قواعد محتوایی بی‌معنی‌اند؛ فقط متا و فنی اجرا می‌شود
  const rules: Rule[] = jsRendered
    ? [metaRules, technicalRules]
    : [metaRules, contentRules, imageRules, linkRules, socialRules, structuredRules, technicalRules, keywordRules];

  const issues: Issue[] = rules.flatMap((r) => r(data, ctx));
  if (site) issues.push(...siteRules(site));

  if (jsRendered) {
    issues.push({
      id: "js-rendered", category: "technical", severity: "important", effort: "high", impact: 4,
      message: "محتوای صفحه در HTML اولیه وجود ندارد و احتمالاً با جاوااسکریپت ساخته می‌شود.",
      why: "اگر ربات‌ها محتوا را در HTML اولیه نبینند، ایندکس شدن کند یا ناقص می‌شود. ضمناً تحلیل این ابزار برای این صفحه ناقص است.",
      suggestion: "از SSR یا SSG استفاده کنید تا محتوای اصلی در HTML اولیه باشد.",
    });
  }

  const ranked = issues
    .map((i) => ({ ...i, priority: priorityOf(i) }))
    .sort((a, b) => b.priority - a.priority);

  return {
    score: scoreOf(issues),
    issues: ranked,
    jsRendered,
    counts: {
      critical: issues.filter((i) => i.severity === "critical").length,
      important: issues.filter((i) => i.severity === "important").length,
      improvement: issues.filter((i) => i.severity === "improvement").length,
    },
  };
}