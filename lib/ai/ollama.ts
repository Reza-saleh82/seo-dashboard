import { AiError, type PageInput, type SuggestionBody } from "./types";
import { parseSuggestion } from "./parse";
import { SYSTEM, buildUserMessage } from "./claude";

// به‌جای localhost از 127.0.0.1 استفاده می‌کنیم؛ Node گاهی localhost را به ::1 می‌برد و وصل نمی‌شود
const BASE = process.env.OLLAMA_URL || "http://127.0.0.1:11434";

const SCHEMA = {
  type: "object",
  properties: {
    titles: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3 },
    descriptions: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 2 },
    jsonLd: {
      type: "object",
      properties: { "@context": { type: "string" }, "@type": { type: "string" } },
      required: ["@context", "@type"],
    },
    outline: { type: "array", items: { type: "string" }, minItems: 4, maxItems: 4 },
  },
  required: ["titles", "descriptions", "jsonLd", "outline"],
};

// تابع خالص و قابل تست: متن‌های نامناسب مدل کوچک را حذف می‌کند
export function cleanBody(b: SuggestionBody, p: PageInput): SuggestionBody {
  const pageText = JSON.stringify(p);
  // عدد چهار رقمی که در داده‌ی صفحه نیست (مثل سال حدسی) یعنی مدل از خودش ساخته
  const noStrayNumbers = (t: string) => (t.match(/[0-9۰-۹]{4}/g) ?? []).every((n) => pageText.includes(n));

  const titles = b.titles.filter((t) => [...t].length <= 70 && noStrayNumbers(t));
  const descriptions = b.descriptions.filter((d) => [...d].length <= 200 && noStrayNumbers(d));
  if (!titles.length || !descriptions.length) {
    throw new AiError("خروجی مدل محلی قابل استفاده نبود (عنوان یا توضیح نامناسب).");
  }
  return { ...b, titles, descriptions };
}

async function callOnce(p: PageInput, model: string): Promise<SuggestionBody> {
  const res = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      format: SCHEMA,
      options: { temperature: 0.3 },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: buildUserMessage(p) },
      ],
    }),
    signal: AbortSignal.timeout(120_000),
  }).catch(() => {
    throw new AiError("به Ollama وصل نشد. مطمئن شوید برنامه اجرا است (http://127.0.0.1:11434) یا زمان پاسخ تمام شد.");
  });

  if (res.status === 404) {
    throw new AiError(`مدل «${model}» پیدا نشد. اسم دقیق را با ollama list ببینید و در OLLAMA_MODEL بگذارید.`);
  }
  if (!res.ok) {
    console.error("Ollama error:", res.status, (await res.text().catch(() => "")).slice(0, 300));
    throw new AiError(`Ollama خطا داد (کد ${res.status}).`);
  }

  const json = (await res.json()) as { message?: { content?: string } };
  return parseSuggestion(json.message?.content ?? "");
}

export async function generateWithOllama(p: PageInput, model: string): Promise<SuggestionBody> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return cleanBody(await callOnce(p, model), p);
    } catch (e) {
      lastError = e;
      // فقط خروجی خراب را دوباره امتحان می‌کنیم؛ خطای اتصال یا نبود مدل تکرار نمی‌شود
      if (!(e instanceof AiError) || /وصل نشد|پیدا نشد|خطا داد/.test(e.message)) throw e;
    }
  }
  throw lastError;
}