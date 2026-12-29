import type { PageInput, SuggestionBody } from "./types";

// بدون هیچ تماس شبکه‌ای؛ فقط برای نمایش جریان کار وقتی کلید نیست
export function generateMock(p: PageInput): SuggestionBody {
  const topic = (p.keyword?.trim() || p.h1[0] || p.title || "موضوع صفحه").slice(0, 40);
  return {
    titles: [
      `${topic}: راهنمای کامل و گام‌به‌گام`,
      `آموزش ${topic} با مثال‌های عملی`,
      `${topic} چیست؟ هرآنچه باید بدانید`,
    ],
    descriptions: [
      `در این صفحه درباره‌ی ${topic} می‌خوانید و با نکات کاربردی آن آشنا می‌شوید. همین حالا مطالعه کنید.`,
      `راهنمای ${topic} به زبان ساده، همراه با مثال و پاسخ پرسش‌های رایج.`,
    ],
    jsonLd: JSON.stringify(
      { "@context": "https://schema.org", "@type": "Article", headline: topic, inLanguage: p.lang, url: p.url },
      null,
      2,
    ),
    outline: [`${topic} چیست؟`, `چرا ${topic} مهم است؟`, `مراحل انجام ${topic}`, "اشتباهات رایج"],
  };
}