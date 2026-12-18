import { NextResponse } from "next/server";
import { AnalyzeError, type AnalyzeErrorCode } from "@/lib/analyze";
import { serverToday } from "@/lib/server-today";
import { makePlan, parsePlanRequest, PLAN_MESSAGES } from "@/lib/plan";

const STATUS: Record<AnalyzeErrorCode, number> = { timeout: 504, busy: 503, quota: 429, failed: 502 };

/** POST { deliverables, deadline_date } -> { steps, deadline }. Errors: { error, code }. */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Send JSON with deliverables and deadline_date.", code: "bad_request" }, { status: 400 });
  }
  const parsed = parsePlanRequest(body);
  if (typeof parsed === "string") return NextResponse.json({ error: parsed, code: "bad_request" }, { status: 400 });

  try {
    const { steps, deadline } = await makePlan(parsed, serverToday());
    return NextResponse.json({ steps, deadline });
  } catch (err) {
    if (err instanceof AnalyzeError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: STATUS[err.code] });
    }
    console.error("[api/plan] failed:", err);
    return NextResponse.json({ error: PLAN_MESSAGES.failed, code: "failed" }, { status: 502 });
  }
}
