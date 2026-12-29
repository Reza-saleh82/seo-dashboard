import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { assertPublicUrl } from "./fetcher";
import { parsePsi, PsiError, type PageSpeedResult, type Strategy } from "./pagespeed";

const run = promisify(execFile);
const CLI = path.join(process.cwd(), "node_modules", "lighthouse", "cli", "index.js");

function tryParse(stdout: unknown, strategy: Strategy): PageSpeedResult | null {
  if (typeof stdout !== "string" || !stdout.trimStart().startsWith("{")) return null;
  try {
    return parsePsi({ lighthouseResult: JSON.parse(stdout) }, strategy);
  } catch {
    return null;
  }
}

export async function runLocalLighthouse(rawUrl: string, strategy: Strategy): Promise<PageSpeedResult> {
  const url = (await assertPublicUrl(rawUrl)).toString();

  const args = [
    CLI,
    url,
    "--output=json",
    "--output-path=stdout",
    "--quiet",
    "--only-categories=performance",
    "--chrome-flags=--headless",
  ];
  if (strategy === "desktop") args.push("--preset=desktop");

  try {
    const { stdout } = await run(process.execPath, args, {
      timeout: 120_000,
      maxBuffer: 64 * 1024 * 1024,
      windowsHide: true,
    });
    const parsed = tryParse(stdout, strategy);
    if (parsed) return parsed;
    throw new PsiError("خروجی Lighthouse قابل خواندن نبود.");
  } catch (e) {
    if (e instanceof PsiError) throw e;
    // گاهی ویندوز موقع پاک کردن فایل‌های موقت خطا می‌دهد ولی خروجی کامل است
    const recovered = tryParse((e as { stdout?: unknown }).stdout, strategy);
    if (recovered) return recovered;
    console.error("lighthouse failed:", (e as Error).message.slice(0, 400));
    throw new PsiError("اجرای Lighthouse محلی ناموفق بود. مطمئن شوید Google Chrome نصب است و آدرس از همین سیستم باز می‌شود.");
  }
}