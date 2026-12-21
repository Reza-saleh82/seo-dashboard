import { assertPublicUrl, readLimited } from "./fetcher";

export interface ProbeResult {
  status: number;
  finalUrl: string;
  contentType: string;
  body: string | null;
}

interface ProbeOptions {
  method?: "GET" | "HEAD";
  readBody?: boolean;
  timeoutMs?: number;
}

const MAX_REDIRECTS = 3;

// در هر خطا (timeout، شبکه، آدرس داخلی) null برمی‌گرداند و هرگز throw نمی‌کند
export async function probe(rawUrl: string, opts: ProbeOptions = {}): Promise<ProbeResult | null> {
  const { method = "GET", readBody = false, timeoutMs = 6000 } = opts;
  let current = rawUrl;
  try {
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      const url = await assertPublicUrl(current); // بعد از هر redirect دوباره چک می‌شود
      const res = await fetch(url, {
        method,
        redirect: "manual",
        signal: AbortSignal.timeout(timeoutMs),
        headers: { "User-Agent": "SeoDashboardBot/1.0" },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        await res.body?.cancel().catch(() => {});
        if (!loc) return { status: res.status, finalUrl: url.toString(), contentType: "", body: null };
        current = new URL(loc, url).toString();
        continue;
      }

      const contentType = res.headers.get("content-type") ?? "";
      let body: string | null = null;
      if (readBody && method === "GET") body = await readLimited(res);
      else await res.body?.cancel().catch(() => {});
      return { status: res.status, finalUrl: url.toString(), contentType, body };
    }
    return null;
  } catch {
    return null;
  }
}