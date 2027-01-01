import type { Category, Effort, Severity } from "./types";

export const SEVERITY_LABEL: Record<Severity, string> = {
  critical: "بحرانی",
  important: "مهم",
  improvement: "بهبود",
};

export const EFFORT_LABEL: Record<Effort, string> = {
  low: "تلاش کم",
  medium: "تلاش متوسط",
  high: "تلاش زیاد",
};

export const CATEGORY_LABEL: Record<Category, string> = {
  meta: "متا",
  content: "محتوا",
  images: "تصاویر",
  links: "لینک‌ها",
  social: "شبکه‌های اجتماعی",
  structured: "داده‌ی ساختاریافته",
  keyword: "کلمه‌ی کلیدی",
  technical: "فنی",
};