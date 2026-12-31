import Link from "next/link";
import GscDashboard from "@/components/gsc/GscDashboard";

export const metadata = { title: "تحلیل داده‌ی Search Console" };

export default function SearchConsolePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <Link href="/" className="mb-4 inline-block text-sm text-blue-700 underline dark:text-blue-400">
        ← تحلیل سئوی یک صفحه
      </Link>
      <GscDashboard />
    </main>
  );
}