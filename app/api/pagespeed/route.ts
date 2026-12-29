import { NextResponse } from "next/server";
import { z } from "zod";
import { assertPublicUrl, FetchError } from "@/lib/fetcher";
import { fetchPageSpeed, PsiError, type PageSpeedResult } from "@/lib/pagespeed";
import { psiLimiters, psiGate, checkAll, clientIp } from "@/lib/ratelimit";
import { runLocalLighthouse } from "@/lib/lighthouse-local";

const bodySchema = z.object({
  url: z.string().min(4).max(2000),
  strategy: z.enum(["mobile", "desktop"]),
});

// کش ساده‌ی ۱۰ دقیقه‌ای برای صرفه‌جویی در سهمیه
const TTL_MS = 10 * 60_000;
const cache = new Map<string, { at: number; value: PageSpeedResult }>();

export async function POST(req: Request) {
  const limit = checkAll(psiLimiters, clientIp(req));
  if (!limit.ok) {
    return NextResponse.json(
      { error: `تست سرعت محدودیت دارد. ${limit.retryAfterSec} ثانیه‌ی دیگر دوباره تلاش کنید.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ورودی نامعتبر است" }, { status: 400 });

  const release = psiGate.tryEnter();
  if (!release) {
    return NextResponse.json({ error: "سرور مشغول است. چند لحظه‌ی دیگر تلاش کنید." }, { status: 503 });
  }

  try {
    const url = (await assertPublicUrl(parsed.data.url)).toString();
    const key = `${parsed.data.strategy}:${url}`;

    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < TTL_MS) return NextResponse.json(hit.value);

    const value =
  process.env.SPEED_MODE === "api"
    ? await fetchPageSpeed(url, parsed.data.strategy, process.env.PAGESPEED_API_KEY)
    : await runLocalLighthouse(url, parsed.data.strategy);

    if (cache.size >= 200) cache.delete(cache.keys().next().value!);
    cache.set(key, { at: Date.now(), value });
    return NextResponse.json(value);
  } catch (e) {
    if (e instanceof FetchError || e instanceof PsiError) {
      return NextResponse.json({ error: e.message }, { status: 422 });
    }
    console.error("pagespeed failed:", e);
    return NextResponse.json({ error: "خطای داخلی" }, { status: 500 });
  } finally {
    release();
  }
}