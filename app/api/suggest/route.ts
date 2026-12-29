import { NextResponse } from "next/server";
import { z } from "zod";
import { safeFetch, FetchError } from "@/lib/fetcher";
import { extractPageData } from "@/lib/extractor";
import { generateSuggestions } from "@/lib/ai";
import { AiError, type PageInput, type Suggestion } from "@/lib/ai/types";
import { suggestLimiters, suggestGate, checkAll, clientIp } from "@/lib/ratelimit";

const bodySchema = z.object({
  url: z.string().min(4).max(2000),
  keyword: z.string().max(100).optional(),
});

const TTL_MS = 10 * 60_000;
const cache = new Map<string, { at: number; value: Suggestion }>();

export async function POST(req: Request) {
  const limit = checkAll(suggestLimiters, clientIp(req));
  if (!limit.ok) {
    return NextResponse.json(
      { error: `محدودیت درخواست پیشنهاد. ${limit.retryAfterSec} ثانیه‌ی دیگر دوباره تلاش کنید.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ورودی نامعتبر است" }, { status: 400 });

  const release = suggestGate.tryEnter();
  if (!release) return NextResponse.json({ error: "سرور مشغول است. چند لحظه‌ی دیگر تلاش کنید." }, { status: 503 });

  try {
    let url = parsed.data.url.trim();
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;
    const keyword = parsed.data.keyword?.trim() || undefined;

    const cacheKey = `${url}|${keyword ?? ""}`;
    const hit = cache.get(cacheKey);
    if (hit && Date.now() - hit.at < TTL_MS) return NextResponse.json(hit.value);

    // صفحه را سمت سرور دوباره می‌گیریم تا ورودی مدل از کاربر جعل نشود
    const page = await safeFetch(url);
    const d = extractPageData(page.html, page.finalUrl);
    const input: PageInput = {
      url: page.finalUrl,
      lang: d.lang ?? "fa",
      keyword,
      title: d.title,
      description: d.description,
      h1: d.h1,
      headings: d.headings.map((h) => h.text).filter(Boolean),
      firstParagraph: d.firstParagraph,
      wordCount: d.wordCount,
    };

    const value = await generateSuggestions(input);

    if (value.provider === "claude") {
      if (cache.size >= 200) cache.delete(cache.keys().next().value!);
      cache.set(cacheKey, { at: Date.now(), value });
    }
    return NextResponse.json(value);
  } catch (e) {
    if (e instanceof FetchError || e instanceof AiError) {
      return NextResponse.json({ error: e.message }, { status: 422 });
    }
    console.error("suggest failed:", e);
    return NextResponse.json({ error: "خطای داخلی" }, { status: 500 });
  } finally {
    release();
  }
}