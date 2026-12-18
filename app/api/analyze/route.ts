import { NextResponse } from "next/server";
import { AnalyzeError, analyzeDeal, type AnalyzeErrorCode } from "@/lib/analyze";
import { serverToday } from "@/lib/server-today";

const MAX_CHARS = 6000;

const STATUS: Record<AnalyzeErrorCode, number> = { timeout: 504, busy: 503, quota: 429, failed: 502 };

/** Errors always come back as { error, code }, where error is short text the UI can show as is. */
export async function POST(req: Request) {
  let text: unknown;
  try {
    ({ text } = await req.json());
  } catch {
    return NextResponse.json({ error: "Send JSON like { \"text\": \"...\" }.", code: "bad_request" }, { status: 400 });
  }

  if (typeof text !== "string" || !text.trim()) {
    return NextResponse.json({ error: "Paste the brand's message first.", code: "empty" }, { status: 400 });
  }
  if (text.length > MAX_CHARS) {
    return NextResponse.json(
      { error: `That message is too long. Keep it under ${MAX_CHARS.toLocaleString("en-NG")} characters.`, code: "too_long" },
      { status: 413 }
    );
  }

  try {
    const { analysis, dropped } = await analyzeDeal(text, serverToday());
    if (dropped.length) console.warn(`[api/analyze] Dropped ${dropped.length} risk(s) with quotes not in the message.`);
    return NextResponse.json(analysis);
  } catch (err) {
    if (err instanceof AnalyzeError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: STATUS[err.code] });
    }
    console.error("[api/analyze] failed:", err);
    return NextResponse.json({ error: "Couldn't read the message right now. Try again.", code: "failed" }, { status: 502 });
  }
}
