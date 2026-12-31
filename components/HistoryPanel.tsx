"use client";
import { useEffect, useState } from "react";
import { compareEntries, type HistoryEntry } from "@/lib/history-core";
import TrendChart from "./TrendChart";

async function request(body: unknown): Promise<HistoryEntry[]> {
  const res = await fetch("/api/history", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "خطای نامشخص");
  return json.entries as HistoryEntry[];
}

const when = (iso: string) => new Date(iso).toLocaleString("fa-IR", { dateStyle: "short", timeStyle: "short" });

export default function HistoryPanel({ url }: { url: string }) {
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    request({ action: "list", url })
      .then((e) => !cancelled && setEntries(e))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [url]);

  async function act(body: unknown) {
    setError(null);
    try {
      const next = await request(body);
      setEntries(next.filter((e) => e.url === url || next.every((x) => x.url !== url)));
      await request(body);
      setEntries(await request({ action: "list", url }));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (error) {
    return (
      <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
        {error}
      </p>
    );
  }
  if (!entries) return <p className="p-8 text-center text-sm text-gray-500">در حال بارگذاری تاریخچه...</p>;
  if (entries.length === 0) {
    return <p className="rounded-lg border border-dashed p-8 text-center text-sm text-gray-500">برای این آدرس هنوز تاریخچه‌ای ثبت نشده است.</p>;
  }

  const last = entries[entries.length - 1];
  const prev = entries.length > 1 ? entries[entries.length - 2] : null;
  const cmp = prev ? compareEntries(prev, last) : null;
  const rows = [...entries].reverse();

  return (
    <section className="space-y-5">
      <p className="text-xs text-gray-500">
        تاریخچه فقط روی همین کامپیوتر و در فایل <span dir="ltr">data/history.json</span> ذخیره می‌شود.
      </p>

      {entries.length < 2 && (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm leading-7 text-gray-500">
          فعلاً یک تحلیل ثبت شده. بعد از اصلاح صفحه دوباره آن را تحلیل کن تا روند امتیاز و مقایسه‌ی قبل و بعد را ببینی.
        </p>
      )}

      {entries.length >= 2 && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="mb-3 font-semibold">روند امتیاز</h3>
          <TrendChart points={entries.map((e) => ({ at: e.at, score: e.score }))} />
        </div>
      )}

      {cmp && prev && (
        <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="font-semibold">مقایسه با تحلیل قبلی ({when(prev.at)})</h3>
          <p className="text-sm">
            امتیاز{" "}
            <strong className={cmp.scoreDelta > 0 ? "text-green-700 dark:text-green-400" : cmp.scoreDelta < 0 ? "text-red-700 dark:text-red-400" : ""}>
              {cmp.scoreDelta > 0 ? "+" : ""}
              {cmp.scoreDelta}
            </strong>{" "}
            · {cmp.resolved.length} مشکل حل شد · {cmp.added.length} مشکل جدید
          </p>
          {!cmp.comparable && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              کلمه‌ی کلیدی یا نوع رندر صفحه در دو تحلیل فرق دارد و مقایسه ممکن است دقیق نباشد.
            </p>
          )}
          {cmp.resolved.length > 0 && (
            <div>
              <p className="mb-1 text-sm font-medium text-green-700 dark:text-green-400">حل‌شده</p>
              <ul className="list-disc space-y-1 pr-5 text-sm">
                {cmp.resolved.map((i) => <li key={i.id}>{i.message}</li>)}
              </ul>
            </div>
          )}
          {cmp.added.length > 0 && (
            <div>
              <p className="mb-1 text-sm font-medium text-red-700 dark:text-red-400">جدید</p>
              <ul className="list-disc space-y-1 pr-5 text-sm">
                {cmp.added.map((i) => <li key={i.id}>{i.message}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <table className="w-full text-sm">
          <thead className="text-gray-500">
            <tr className="border-b border-gray-200 dark:border-gray-800">
              <th className="p-3 text-right font-medium">تاریخ</th>
              <th className="p-3 text-right font-medium">امتیاز</th>
              <th className="p-3 text-right font-medium">تغییر</th>
              <th className="p-3 text-right font-medium">بحرانی / مهم / بهبود</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((e, idx) => {
              const before = rows[idx + 1];
              const d = before ? e.score - before.score : null;
              return (
                <tr key={e.id} className="border-b border-gray-100 last:border-0 dark:border-gray-800/60">
                  <td className="p-3">{when(e.at)}</td>
                  <td className="p-3 font-semibold">{e.score}</td>
                  <td className={`p-3 ${d === null ? "text-gray-400" : d > 0 ? "text-green-700 dark:text-green-400" : d < 0 ? "text-red-700 dark:text-red-400" : "text-gray-500"}`}>
                    {d === null ? "—" : d > 0 ? `▲ ${d}` : d < 0 ? `▼ ${Math.abs(d)}` : "بدون تغییر"}
                  </td>
                  <td className="p-3">{e.counts.critical} / {e.counts.important} / {e.counts.improvement}</td>
                  <td className="p-3 text-left">
                    <button onClick={() => act({ action: "delete", id: e.id })} className="text-xs text-red-600 hover:underline">
                      حذف
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-3 text-sm">
        <button
          onClick={() => window.confirm("تاریخچه‌ی این آدرس پاک شود؟") && act({ action: "deleteUrl", url })}
          className="rounded-lg border border-gray-300 px-3 py-1.5 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
        >
          پاک کردن تاریخچه‌ی این آدرس
        </button>
        <button
          onClick={() => window.confirm("کل تاریخچه‌ی همه‌ی آدرس‌ها پاک شود؟") && act({ action: "clear" })}
          className="rounded-lg border border-red-300 px-3 py-1.5 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
        >
          پاک کردن کل تاریخچه
        </button>
      </div>
    </section>
  );
}