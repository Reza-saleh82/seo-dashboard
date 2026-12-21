"use client";
import { useState } from "react";

export default function Home() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    setResult(await res.json());
    setLoading(false);
  }

  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="mb-4 text-2xl font-bold">تحلیل سئو</h1>
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com"
          dir="ltr"
          className="flex-1 rounded border p-2"
        />
        <button disabled={loading} className="rounded bg-black px-4 text-white">
          {loading ? "در حال بررسی..." : "تحلیل"}
        </button>
      </form>
      {result !== null && (
        <pre dir="ltr" className="mt-6 overflow-auto rounded bg-gray-100 p-4 text-sm text-black">
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </main>
  );
}
