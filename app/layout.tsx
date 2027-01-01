import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import "./globals.css";

const vazir = Vazirmatn({ subsets: ["arabic", "latin"], display: "swap", variable: "--font-vazirmatn" });

export const metadata: Metadata = {
  title: "داشبورد تحلیل سئو",
  description: "تحلیل سئوی صفحه و اولویت‌بندی اصلاحات",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0E1624",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={`dark ${vazir.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}