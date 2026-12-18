import { NextResponse } from "next/server";
import { AnalyzeError, type AnalyzeErrorCode } from "@/lib/analyze";
import { draftReminder, parseReminderRequest, REMINDER_MESSAGES } from "@/lib/reminder";

const STATUS: Record<AnalyzeErrorCode, number> = { timeout: 504, busy: 503, quota: 429, failed: 502 };

/** POST { stage, tone, invoice: { number, brand, balance, dueOn } } -> { message }. Errors: { error, code }. */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Send a reminder stage, tone and invoice.", code: "bad_request" }, { status: 400 });
  }
  const parsed = parseReminderRequest(body);
  if (typeof parsed === "string") return NextResponse.json({ error: parsed, code: "bad_request" }, { status: 400 });

  try {
    const { message, provider } = await draftReminder(parsed);
    // practice: the reminder is a mock fixture, not written by the AI.
    return NextResponse.json({ message, provider, practice: provider === "mock" });
  } catch (err) {
    if (err instanceof AnalyzeError) return NextResponse.json({ error: err.message, code: err.code }, { status: STATUS[err.code] });
    console.error("[api/reminder] failed:", err);
    return NextResponse.json({ error: REMINDER_MESSAGES.failed, code: "failed" }, { status: 502 });
  }
}
