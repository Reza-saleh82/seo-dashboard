import type { ActionItem } from "./types";

// آدرس صفحه‌ی تحلیل برای یک اقدام؛ اگر صفحه‌ی معتبری نداشته باشد null
export function analyzeHref(a: Pick<ActionItem, "targetType" | "target" | "page">): string | null {
  const pageUrl = a.targetType === "page" ? a.target : a.page;
  if (!pageUrl || !/^https?:\/\//i.test(pageUrl)) return null;

  const params = new URLSearchParams({ url: pageUrl });
  if (a.targetType === "query") params.set("keyword", a.target);
  return `/?${params.toString()}`;
}