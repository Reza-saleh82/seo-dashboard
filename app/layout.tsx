import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import "./globals.css";

const vazir = Vazirmatn({ subsets: ["arabic", "latin"], display: "swap" });

export const metadata: Metadata = {
  title: "داشبورد تحلیل سئو",
  description: "تحلیل سئوی صفحه و اولویت‌بندی اصلاحات",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className={`${vazir.className} bg-gray-50 text-gray-900 antialiased dark:bg-gray-950 dark:text-gray-100`}>
        {children}
      </body>
    </html>
  );
}