import { NextResponse } from "next/server";
import { z } from "zod";
import { safeFetch, FetchError } from "@/lib/fetcher";
import { extractPageData, extractInternalLinks } from "@/lib/extractor";
import { runSiteChecks } from "@/lib/sitechecks";
import { analyze } from "@/lib/analyze";
import { analyzeLimiters, analyzeGate, checkAll, clientIp } from "@/lib/ratelimit";
import { makeEntry } from "@/lib/history-core";
import { appendHistory } from "@/lib/history-store";

const bodySchema = z.object({
  url: z.string().min(4).max(2000),
  keyword: z.string().max(100).optional(),
});

export async function POST(req: Request) {
  // ۱) سقف تعداد درخواست به‌ازای IP
  const limit = checkAll(analyzeLimiters, clientIp(req));
  if (!limit.ok) {
    return NextResponse.json(
      { error: `تعداد درخواست‌ها زیاد است. ${limit.retryAfterSec} ثانیه‌ی دیگر دوباره تلاش کنید.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  // ۲) سقف تحلیل‌های هم‌زمان
  const release = analyzeGate.tryEnter();
  if (!release) {
    return NextResponse.json(
      { error: "سرور در حال حاضر مشغول است. چند لحظه‌ی دیگر دوباره تلاش کنید." },
      { status: 503, headers: { "Retry-After": "5" } },
    );
  }

  try {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "ورودی نامعتبر است" }, { status: 400 });
    }

    let url = parsed.data.url.trim();
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;

    const page = await safeFetch(url);
    const data = extractPageData(page.html, page.finalUrl);
    const links = extractInternalLinks(page.html, page.finalUrl);
    const site = await runSiteChecks(page.finalUrl, links);
    const analysis = analyze(
      data,
      { url: page.finalUrl, status: page.status, keyword: parsed.data.keyword },
      site,
    );

    const analyzedAt = new Date().toISOString();
if (process.env.HISTORY_DISABLED !== "1") {
  try {
    await appendHistory(makeEntry(page.finalUrl, analysis, parsed.data.keyword, analyzedAt));
  } catch (e) {
    // خطای ذخیره نباید تحلیل را خراب کند
    console.error("history save failed:", e);
  }
}

    return NextResponse.json(
      {
        url: page.finalUrl,
        status: page.status,
        redirects: page.redirects,
        fetchMs: page.ms,
        analysis,
        site,
        data,
        analyzedAt,
      },
      { headers: { "X-RateLimit-Remaining": String(limit.remaining) } },
    );
  } catch (e) {
    if (e instanceof FetchError) {
      return NextResponse.json({ error: e.message }, { status: 422 });
    }
    console.error("analyze failed:", e);
    return NextResponse.json({ error: "خطای داخلی" }, { status: 500 });
  } finally {
    release(); // همیشه آزاد می‌شود، حتی در خطا
  }
}