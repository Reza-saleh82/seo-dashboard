import { Suspense } from "react";
import Analyzer from "@/components/Analyzer";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

// خواندن searchParams باید داخل Suspense باشد (Cache Components)
async function AnalyzerFromParams({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const url = first(sp.url).trim().slice(0, 2000);
  const keyword = first(sp.keyword).trim().slice(0, 100);
  return <Analyzer key={`${url}|${keyword}`} initialUrl={url} initialKeyword={keyword} autoRun={url.length >= 4} />;
}

export default function Home({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<main className="h-dvh" aria-busy="true" />}>
      <AnalyzerFromParams searchParams={searchParams} />
    </Suspense>
  );
}