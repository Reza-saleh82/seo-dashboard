import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const TIMEOUT_MS = 10_000;
const MAX_BYTES = 2 * 1024 * 1024; // 2MB
const MAX_REDIRECTS = 5;

export class FetchError extends Error {}

export function isPrivateIp(ip: string): boolean {
  if (ip.startsWith("::ffff:")) return isPrivateIp(ip.slice(7));
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  return (
    v6 === "::1" ||
    v6 === "::" ||
    v6.startsWith("fc") ||
    v6.startsWith("fd") ||
    v6.startsWith("fe80")
  );
}

export async function assertPublicUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new FetchError("آدرس نامعتبر است");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new FetchError("فقط http و https مجاز است");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host)
    ? [{ address: host }]
    : await lookup(host, { all: true }).catch(() => {
        throw new FetchError("دامنه پیدا نشد");
      });
  if (addresses.some((a) => isPrivateIp(a.address))) {
    throw new FetchError("دسترسی به آدرس‌های داخلی مجاز نیست");
  }
  return url;
}

export async function readLimited(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new FetchError("حجم صفحه بیش از حد مجاز است");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf-8");
}

export interface FetchResult {
  finalUrl: string;
  status: number;
  html: string;
  redirects: string[];
  ms: number;
}

export async function safeFetch(rawUrl: string): Promise<FetchResult> {
  const start = Date.now();
  const redirects: string[] = [];
  let current = rawUrl;

  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const url = await assertPublicUrl(current); // بعد از هر redirect دوباره چک می‌شود
    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        "User-Agent": "SeoDashboardBot/1.0",
        Accept: "text/html,application/xhtml+xml",
      },
    }).catch(() => {
      throw new FetchError("دریافت صفحه ناموفق بود (timeout یا خطای شبکه)");
    });

    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new FetchError("ریدایرکت بدون مقصد");
      current = new URL(loc, url).toString();
      redirects.push(current);
      continue;
    }

    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("text/html") && !type.includes("xhtml")) {
      throw new FetchError("این آدرس یک صفحه‌ی HTML نیست");
    }
    const html = await readLimited(res);
    return { finalUrl: url.toString(), status: res.status, html, redirects, ms: Date.now() - start };
  }
  throw new FetchError("تعداد ریدایرکت‌ها بیش از حد است");
}