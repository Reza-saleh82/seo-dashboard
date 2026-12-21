import { NextResponse } from "next/server";
import { z } from "zod";
import { safeFetch, FetchError } from "@/lib/fetcher";
import { extractPageData , extractInternalLinks} from "@/lib/extractor";
import { analyze } from "@/lib/analyze";
import { runSiteChecks } from "@/lib/sitechecks";

const bodySchema = z.object({
  url: z.string().min(4).max(2000),
  keyword: z.string().max(100).optional(),
});

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "ورودی نامعتبر است" }, { status: 400 });
  }

  let url = parsed.data.url.trim();
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;

  try {
    const page = await safeFetch(url);
    const data = extractPageData(page.html, page.finalUrl);
    const links = extractInternalLinks(page.html, page.finalUrl);
    const site = await runSiteChecks(page.finalUrl, links);
    const analysis = analyze(data, { url: page.finalUrl, status: page.status, keyword: parsed.data.keyword }, site);
    return NextResponse.json({
      url: page.finalUrl,
      status: page.status,
      redirects: page.redirects,
      fetchMs: page.ms,
      analysis,
      data,
    });
  } catch (e) {
    if (e instanceof FetchError) {
      return NextResponse.json({ error: e.message }, { status: 422 });
    }
    return NextResponse.json({ error: "خطای داخلی" }, { status: 500 });
  }
}