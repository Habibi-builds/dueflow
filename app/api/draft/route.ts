import { NextResponse } from "next/server";
import { AnalyzeError, type AnalyzeErrorCode } from "@/lib/analyze";
import { DRAFT_MESSAGES, draftReply, parseDraftRequest } from "@/lib/draft";

const STATUS: Record<AnalyzeErrorCode, number> = { timeout: 504, busy: 503, quota: 429, failed: 502 };

/** POST { kind, tone, deal, risks, missing } -> { message, addresses }. Errors: { error, code }. */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Send JSON with kind, tone, deal, risks and missing.", code: "bad_request" }, { status: 400 });
  }

  const parsed = parseDraftRequest(body);
  if (typeof parsed === "string") return NextResponse.json({ error: parsed, code: "bad_request" }, { status: 400 });

  try {
    const { message, addresses, provider } = await draftReply(parsed);
    // practice: the reply is a mock fixture, not written by the AI.
    return NextResponse.json({ message, addresses, practice: provider === "mock" });
  } catch (err) {
    if (err instanceof AnalyzeError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: STATUS[err.code] });
    }
    console.error("[api/draft] failed:", err);
    return NextResponse.json({ error: DRAFT_MESSAGES.failed, code: "failed" }, { status: 502 });
  }
}
