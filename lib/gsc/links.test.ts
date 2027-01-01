import { describe, it, expect } from "vitest";
import { analyzeHref } from "./links";

const params = (href: string) => new URLSearchParams(href.slice(2));

describe("analyzeHref", () => {
  it("برای هدف صفحه فقط url", () => {
    const href = analyzeHref({ targetType: "page", target: "https://a.com/x" })!;
    expect(href.startsWith("/?")).toBe(true);
    expect(params(href).get("url")).toBe("https://a.com/x");
    expect(params(href).has("keyword")).toBe(false);
  });

  it("برای هدف کوئری، صفحه و کلمه‌ی کلیدی هر دو", () => {
    const href = analyzeHref({ targetType: "query", target: "آموزش سئو", page: "https://a.com/x?p=1&q=2" })!;
    expect(params(href).get("url")).toBe("https://a.com/x?p=1&q=2");
    expect(params(href).get("keyword")).toBe("آموزش سئو");
  });

  it("بدون صفحه یا با آدرس غیر http مقدار null", () => {
    expect(analyzeHref({ targetType: "query", target: "x" })).toBeNull();
    expect(analyzeHref({ targetType: "page", target: "javascript:alert(1)" })).toBeNull();
    expect(analyzeHref({ targetType: "query", target: "x", page: "ftp://a.com" })).toBeNull();
  });
});