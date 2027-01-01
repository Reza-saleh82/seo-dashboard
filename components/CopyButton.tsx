"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

export default function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* در مرورگرهایی که اجازه‌ی clipboard نمی‌دهند بی‌صدا رد می‌شود */
    }
  }

  return (
    <button onClick={copy} className="icon-btn shrink-0" aria-label="کپی">
      {copied ? <Check size={14} className="text-success" aria-hidden /> : <Copy size={14} aria-hidden />}
      {copied ? "کپی شد" : "کپی"}
    </button>
  );
}