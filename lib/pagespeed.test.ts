import { describe, it, expect } from "vitest";
import { parsePsi } from "./pagespeed";

const sample = {
  lighthouseResult: {
    categories: { performance: { score: 0.61 } },
    audits: {
      "largest-contentful-paint": { numericValue: 3400 },
      "cumulative-layout-shift": { numericValue: 0.08 },
      "total-blocking-time": { numericValue: 320 },
      "first-contentful-paint": { numericValue: 1500 },
      "modern-image-formats": { title: "Serve images in next-gen formats", details: { overallSavingsMs: 1200 } },
      "unused-javascript": { title: "Reduce unused JavaScript", details: { overallSavingsMs: 600 } },
      "image-delivery-insight": { title: "Improve image delivery", metricSavings: { LCP: 400, CLS: 0.1 } },
      "offscreen-images": { title: "Defer offscreen images", details: { overallSavingsMs: 0 } },
      "dom-size": { title: "Avoid an excessive DOM size" },
    },
  },
};

describe("parsePsi", () => {
  const r = parsePsi(sample, "mobile");

  it("امتیاز را به ۱۰۰ تبدیل می‌کند", () => expect(r.score).toBe(61));
  it("شاخص‌ها را می‌خواند", () => {
    expect(r.metrics.lcpMs).toBe(3400);
    expect(r.metrics.cls).toBe(0.08);
    expect(r.metrics.tbtMs).toBe(320);
  });
  it("رتبه‌بندی طبق آستانه‌ها", () => {
    expect(r.ratings.lcp).toBe("needs-improvement");
    expect(r.ratings.cls).toBe("good");
    expect(r.ratings.tbt).toBe("needs-improvement");
  });
  it("فرصت‌ها بر اساس صرفه‌جویی مرتب‌اند و موارد صفر حذف می‌شوند", () => {
    expect(r.opportunities.map((o) => o.id)).toEqual([
      "modern-image-formats", "unused-javascript", "image-delivery-insight",
    ]);
    expect(r.opportunities[2].savingsMs).toBe(400);
  });
  it("پاسخ نامعتبر خطا می‌دهد", () => {
    expect(() => parsePsi({}, "mobile")).toThrow();
  });
});