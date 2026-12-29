import { z } from "zod";
import { AiError, type SuggestionBody } from "./types";

const bodySchema = z.object({
  titles: z.array(z.string().trim().min(1).max(150)).min(1).max(3),
  descriptions: z.array(z.string().trim().min(1).max(320)).min(1).max(2),
  jsonLd: z.record(z.string(), z.unknown()),
  outline: z.array(z.string().trim().min(1).max(150)).max(6),
});

export function parseSuggestion(text: string): SuggestionBody {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new AiError("پاسخ مدل قابل خواندن نبود.");

  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new AiError("پاسخ مدل JSON معتبر نبود.");
  }

  const r = bodySchema.safeParse(raw);
  if (!r.success) throw new AiError("ساختار پاسخ مدل درست نبود.");

  const ld = r.data.jsonLd;
  if (typeof ld["@context"] !== "string" || typeof ld["@type"] !== "string") {
    throw new AiError("JSON-LD پیشنهادی ناقص بود.");
  }
  return { ...r.data, jsonLd: JSON.stringify(ld, null, 2) };
}