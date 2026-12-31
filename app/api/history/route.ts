import { NextResponse } from "next/server";
import { z } from "zod";
import { listHistory, deleteEntry, deleteUrl, clearHistory } from "@/lib/history-store";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list"), url: z.string().max(2000).optional() }),
  z.object({ action: z.literal("delete"), id: z.string().max(100) }),
  z.object({ action: z.literal("deleteUrl"), url: z.string().max(2000) }),
  z.object({ action: z.literal("clear") }),
]);

export async function POST(req: Request) {
  if (process.env.HISTORY_DISABLED === "1") {
    return NextResponse.json({ error: "تاریخچه غیرفعال است." }, { status: 403 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ورودی نامعتبر است" }, { status: 400 });

  try {
    const b = parsed.data;
    if (b.action === "delete") await deleteEntry(b.id);
    else if (b.action === "deleteUrl") await deleteUrl(b.url);
    else if (b.action === "clear") await clearHistory();
    return NextResponse.json({ entries: await listHistory(b.action === "list" ? b.url : undefined) });
  } catch (e) {
    console.error("history failed:", e);
    return NextResponse.json({ error: "خطا در خواندن یا نوشتن تاریخچه" }, { status: 500 });
  }
}