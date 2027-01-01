"use client";
import { useEffect, useState } from "react";
import { CircleAlert, Minus, Trash2, TrendingDown, TrendingUp } from "lucide-react";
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
      await request(body);
      setEntries(await request({ action: "list", url }));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (error) {
    return (
      <div role="alert" className="flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm leading-7 text-danger-soft">
        <CircleAlert size={18} className="mt-1 shrink-0" aria-hidden />
        <span>{error}</span>
      </div>
    );
  }
  if (!entries) return <p className="p-8 text-center text-sm text-muted">در حال بارگذاری تاریخچه...</p>;
  if (entries.length === 0) {
    return <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">برای این آدرس هنوز تاریخچه‌ای ثبت نشده است.</p>;
  }

  const last = entries[entries.length - 1];
  const prev = entries.length > 1 ? entries[entries.length - 2] : null;
  const cmp = prev ? compareEntries(prev, last) : null;
  const rows = [...entries].reverse();

  return (
    <section className="space-y-4">
      <p className="text-xs leading-6 text-muted">
        تاریخچه فقط روی همین کامپیوتر و در فایل <span dir="ltr">data/history.json</span> ذخیره می‌شود.
      </p>

      {entries.length < 2 ? (
        <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm leading-7 text-muted">
          فعلاً یک تحلیل ثبت شده. بعد از اصلاح صفحه دوباره آن را تحلیل کنید تا روند امتیاز و مقایسه‌ی قبل و بعد را ببینید.
        </p>
      ) : (
        <div className="surface p-4">
          <h3 className="mb-2 font-semibold">روند امتیاز</h3>
          <TrendChart points={entries.map((e) => ({ at: e.at, score: e.score }))} />
        </div>
      )}

      {cmp && prev && (
        <div className="surface space-y-3 p-4">
          <h3 className="font-semibold">مقایسه با تحلیل قبلی ({when(prev.at)})</h3>
          <div className="flex flex-wrap gap-2 text-xs font-medium">
            <span className={`rounded-full px-2.5 py-1 ${cmp.scoreDelta > 0 ? "bg-success/15 text-success" : cmp.scoreDelta < 0 ? "bg-danger/15 text-danger-soft" : "bg-bg text-muted"}`}>
              امتیاز {cmp.scoreDelta > 0 ? "+" : ""}{cmp.scoreDelta}
            </span>
            <span className="rounded-full bg-success/15 px-2.5 py-1 text-success">{cmp.resolved.length} مشکل حل شد</span>
            <span className="rounded-full bg-danger/15 px-2.5 py-1 text-danger-soft">{cmp.added.length} مشکل جدید</span>
          </div>
          {!cmp.comparable && (
            <p className="text-xs leading-6 text-warning">
              کلمه‌ی کلیدی یا نوع رندر صفحه در دو تحلیل فرق دارد و مقایسه ممکن است دقیق نباشد.
            </p>
          )}
          {cmp.resolved.length > 0 && (
            <div>
              <p className="mb-1 text-sm font-medium text-success">حل‌شده</p>
              <ul className="list-disc space-y-1 pr-5 text-sm leading-7">{cmp.resolved.map((i) => <li key={i.id}>{i.message}</li>)}</ul>
            </div>
          )}
          {cmp.added.length > 0 && (
            <div>
              <p className="mb-1 text-sm font-medium text-danger-soft">جدید</p>
              <ul className="list-disc space-y-1 pr-5 text-sm leading-7">{cmp.added.map((i) => <li key={i.id}>{i.message}</li>)}</ul>
            </div>
          )}
        </div>
      )}

      <div className="surface scroll-thin overflow-x-auto">
        <table className="w-full min-w-[460px] text-sm">
          <thead className="text-muted">
            <tr className="border-b border-line">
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
                <tr key={e.id} className="border-b border-line/60 last:border-0">
                  <td className="p-3">{when(e.at)}</td>
                  <td className="p-3 font-semibold">{e.score}</td>
                  <td className="p-3">
                    {d === null ? (
                      <span className="text-muted">—</span>
                    ) : d > 0 ? (
                      <span className="inline-flex items-center gap-1 text-success"><TrendingUp size={14} aria-hidden />{d}</span>
                    ) : d < 0 ? (
                      <span className="inline-flex items-center gap-1 text-danger-soft"><TrendingDown size={14} aria-hidden />{Math.abs(d)}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-muted"><Minus size={14} aria-hidden />بدون تغییر</span>
                    )}
                  </td>
                  <td className="p-3">{e.counts.critical} / {e.counts.important} / {e.counts.improvement}</td>
                  <td className="p-3 text-left">
                    <button onClick={() => act({ action: "delete", id: e.id })} className="icon-btn" aria-label="حذف این تحلیل">
                      <Trash2 size={14} aria-hidden />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => window.confirm("تاریخچه‌ی این آدرس پاک شود؟") && act({ action: "deleteUrl", url })}
          className="btn btn-ghost"
        >
          <Trash2 size={15} aria-hidden /> پاک کردن تاریخچه‌ی این آدرس
        </button>
        <button
          onClick={() => window.confirm("کل تاریخچه‌ی همه‌ی آدرس‌ها پاک شود؟") && act({ action: "clear" })}
          className="btn btn-ghost text-danger-soft"
        >
          <Trash2 size={15} aria-hidden /> پاک کردن کل تاریخچه
        </button>
      </div>
    </section>
  );
}