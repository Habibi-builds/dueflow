import { NextResponse } from "next/server";
import { analyzeDeal } from "@/lib/analyze";
import { todayInLagos } from "@/lib/dates";

const MAX_CHARS = 6000;

export async function POST(req: Request) {
  let text: unknown;
  try {
    ({ text } = await req.json());
  } catch {
    return NextResponse.json({ error: "Send JSON like { \"text\": \"...\" }." }, { status: 400 });
  }

  if (typeof text !== "string" || !text.trim()) {
    return NextResponse.json({ error: "Paste the brand's message first." }, { status: 400 });
  }
  if (text.length > MAX_CHARS) {
    return NextResponse.json({ error: `That message is too long. Keep it under ${MAX_CHARS} characters.` }, { status: 413 });
  }

  try {
    const { analysis, dropped } = await analyzeDeal(text, todayInLagos());
    if (dropped.length) console.warn(`[api/analyze] Dropped ${dropped.length} risk(s) with quotes not in the message.`);
    return NextResponse.json(analysis);
  } catch (err) {
    console.error("[api/analyze] failed:", err);
    return NextResponse.json({ error: "Couldn't read the message right now. Try again." }, { status: 502 });
  }
}
