import { NextResponse } from "next/server";
import { activeProvider } from "@/lib/analyze";
import { AnalyzeError, withTimeoutAndRetry } from "@/lib/ai/errors";
import { mockReminder } from "@/lib/ai/reminder-mock";
import { DRAFT_TONES } from "@/lib/draft-types";
import { REMINDER_STAGES } from "@/lib/reminders";
import { isISODate } from "@/lib/demo-date";
import type { ReminderRequest } from "@/lib/payments-types";

export async function POST(req: Request) {
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Send a reminder stage, tone and invoice." }, { status: 400 }); }
  const i = body?.invoice;
  if (!REMINDER_STAGES.includes(body?.stage) || body.stage === "paid" || !DRAFT_TONES.includes(body?.tone) ||
      typeof i?.number !== "string" || !/^INV-\d{4,20}$/.test(i.number) ||
      typeof i.brand !== "string" || !i.brand.trim() || i.brand.length > 120 || /[\r\n\u2014]/.test(i.brand) ||
      typeof i.balance !== "number" || !Number.isFinite(i.balance) || i.balance <= 0 || !Number.isSafeInteger(i.balance) || !isISODate(i.dueOn)) {
    return NextResponse.json({ error: "Check the stage, tone, invoice number, brand, positive balance and due date." }, { status: 400 });
  }
  // This hackathon endpoint intentionally cannot make live calls, even if env changes.
  if (activeProvider().provider !== "mock") return NextResponse.json({ error: "Reminder drafting needs AI_MOCK=true for this demo.", code: "mock_required" }, { status: 503 });
  try {
    const message = await withTimeoutAndRetry("reminder:mock", async () => mockReminder(body as ReminderRequest));
    return NextResponse.json({ message, provider: "mock" });
  } catch (error) {
    if (error instanceof AnalyzeError) return NextResponse.json({ error: error.message, code: error.code }, { status: error.code === "timeout" ? 504 : 502 });
    return NextResponse.json({ error: "Could not draft a reminder. Try again." }, { status: 502 });
  }
}
