import * as cheerio from "cheerio";

export interface PageData {
  title: string | null;
  description: string | null;
  canonical: string | null;
  robots: string | null;
  lang: string | null;
  h1: string[];
  headings: { level: number; text: string }[];
  wordCount: number;
  firstParagraph: string | null;
  images: { total: number; withoutAlt: number };
  links: { internal: number; external: number };
  openGraph: Record<string, string>;
  twitterCard: string | null;
  jsonLdCount: number;
}

export function extractPageData(html: string, pageUrl: string): PageData {
  const $ = cheerio.load(html);
  const origin = new URL(pageUrl).hostname;
  const meta = (name: string) => $(`meta[name="${name}"]`).attr("content")?.trim() || null;

  const headings = $("h1,h2,h3,h4,h5,h6")
    .map((_, el) => ({
      level: Number(el.tagName.slice(1)),
      text: $(el).text().trim(),
    }))
    .get();

  const images = $("img").toArray();
  const withoutAlt = images.filter((el) => !($(el).attr("alt") ?? "").trim()).length;

  let internal = 0;
  let external = 0;
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href")!;
    if (/^(#|mailto:|tel:|javascript:)/i.test(href)) return;
    try {
      if (new URL(href, pageUrl).hostname === origin) internal++;
  else external++;
    } catch {}
  });

  const openGraph: Record<string, string> = {};
  $('meta[property^="og:"]').each((_, el) => {
    openGraph[$(el).attr("property")!] = $(el).attr("content") ?? "";
  });

  const body = $("body").clone();
  body.find("script,style,noscript,nav,footer,header").remove();
  const text = body.text().replace(/\s+/g, " ").trim();

  return {
    title: $("title").first().text().trim() || null,
    description: meta("description"),
    canonical: $('link[rel="canonical"]').attr("href")?.trim() || null,
    robots: meta("robots"),
    lang: $("html").attr("lang") ?? null,
    h1: headings.filter((h) => h.level === 1).map((h) => h.text),
    headings,
    wordCount: text ? text.split(" ").length : 0,
    firstParagraph: $("p").first().text().trim() || null,
    images: { total: images.length, withoutAlt },
    links: { internal, external },
    openGraph,
    twitterCard: meta("twitter:card"),
    jsonLdCount: $('script[type="application/ld+json"]').length,
  };
}
export function extractInternalLinks(html: string, pageUrl: string): string[] {
  const $ = cheerio.load(html);
  const base = new URL(pageUrl);
  const found = new Set<string>();
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href")!;
    if (/^(#|mailto:|tel:|javascript:)/i.test(href)) return;
    try {
      const u = new URL(href, base);
      if (!/^https?:$/.test(u.protocol) || u.hostname !== base.hostname) return;
      u.hash = "";
      if (u.toString() === base.toString()) return;
      found.add(u.toString());
    } catch {}
  });
  return [...found];
}