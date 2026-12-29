"use client";
import { useState } from "react";

export default function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <button onClick={copy} className="shrink-0 rounded border px-2 py-1 text-xs hover:bg-gray-100 dark:hover:bg-gray-800">
      {copied ? "کپی شد" : "کپی"}
    </button>
  );
}