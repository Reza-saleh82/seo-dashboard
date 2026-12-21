import { probe } from "./probe";

export interface SiteChecks {
  robots: { found: boolean; blocksAll: boolean; sitemaps: string[] };
  sitemap: { found: boolean };
  links: { checked: number; broken: { url: string; status: number }[] };
}

// تابع خالص، قابل تست
export function parseRobots(text: string) {
  let blocksAll = false;
  let inStar = false;
  let lastWasAgent = false;
  const sitemaps: string[] = [];

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const idx = line.indexOf(":");
    if (!line || idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim();

    if (key === "sitemap") { sitemaps.push(val); continue; }
    if (key === "user-agent") {
      inStar = lastWasAgent ? inStar || val === "*" : val === "*";
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (inStar && key === "disallow" && val === "/") blocksAll = true;
  }
  return { blocksAll, sitemaps };
}

async function checkRobotsAndSitemap(origin: string) {
  const res = await probe(`${origin}/robots.txt`, { readBody: true });
  const found = !!res && res.status === 200 && !res.contentType.includes("text/html");
  const parsed = found ? parseRobots(res!.body ?? "") : { blocksAll: false, sitemaps: [] as string[] };

  const candidates = parsed.sitemaps.length ? parsed.sitemaps.slice(0, 2) : [`${origin}/sitemap.xml`];
  let sitemapFound = false;
  for (const u of candidates) {
    const s = await probe(u, { readBody: true });
    if (s?.status === 200 && /<urlset|<sitemapindex/i.test(s.body ?? "")) {
      sitemapFound = true;
      break;
    }
  }
  return { robots: { found, ...parsed }, sitemap: { found: sitemapFound } };
}

async function linkStatus(url: string): Promise<number> {
  let r = await probe(url, { method: "HEAD", timeoutMs: 5000 });
  // بعضی سرورها HEAD را نمی‌پذیرند
  if (!r || [403, 405, 501].includes(r.status)) r = await probe(url, { method: "GET", timeoutMs: 5000 });
  return r?.status ?? 0;
}

async function checkLinks(urls: string[]) {
  const broken: { url: string; status: number }[] = [];
  const queue = [...urls];
  const worker = async () => {
    while (queue.length) {
      const u = queue.shift()!;
      const status = await linkStatus(u);
      // 403/429 و خطای شبکه را «شکسته» حساب نمی‌کنیم (احتمال مسدود کردن ربات)
      if (status === 404 || status === 410 || status >= 500) broken.push({ url: u, status });
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));
  return { checked: urls.length, broken };
}

export async function runSiteChecks(pageUrl: string, internalLinks: string[], maxLinks = 15): Promise<SiteChecks> {
  const origin = new URL(pageUrl).origin;
  const [rs, links] = await Promise.all([
    checkRobotsAndSitemap(origin),
    checkLinks(internalLinks.slice(0, maxLinks)),
  ]);
  return { ...rs, links };
}