import { describe, it, expect } from "vitest";
import { cleanBody } from "./ollama";
import type { PageInput, SuggestionBody } from "./types";

const input: PageInput = {
  url: "https://example.com/python", lang: "fa", keyword: "آموزش پایتون", title: "پایتون",
  description: null, h1: ["پایتون"], headings: [], firstParagraph: null, wordCount: 300,
};
const body = (titles: string[], descriptions = ["توضیح کوتاه و معتبر برای صفحه"]): SuggestionBody => ({
  titles, descriptions, jsonLd: "{}", outline: ["الف"],
});

describe("cleanBody", () => {
  it("عنوان با سال حدسی حذف می‌شود", () => {
    const r = cleanBody(body(["آموزش پایتون 2024: ترفندها", "آموزش پایتون از صفر"]), input);
    expect(r.titles).toEqual(["آموزش پایتون از صفر"]);
  });
  it("سال فارسی هم تشخیص داده می‌شود", () => {
    const r = cleanBody(body(["آموزش پایتون ۱۴۰۴", "آموزش پایتون"]), input);
    expect(r.titles).toEqual(["آموزش پایتون"]);
  });
  it("عنوان خیلی بلند حذف می‌شود", () => {
    const long = "آ".repeat(80);
    const r = cleanBody(body([long, "عنوان خوب"]), input);
    expect(r.titles).toEqual(["عنوان خوب"]);
  });
  it("عددی که در صفحه هست مشکلی ندارد", () => {
    const withYear = { ...input, title: "راهنمای 2024" };
    expect(cleanBody(body(["راهنمای 2024"]), withYear).titles).toHaveLength(1);
  });
  it("اگر چیزی قابل استفاده نماند خطا می‌دهد", () => {
    expect(() => cleanBody(body(["آموزش 2031"]), input)).toThrow();
  });
});