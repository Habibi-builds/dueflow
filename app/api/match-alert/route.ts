import { NextResponse } from "next/server";
import { AnalyzeError, type AnalyzeErrorCode } from "@/lib/analyze";
import { MATCH_MESSAGES, matchPayment } from "@/lib/match-payment";
import type { OpenInvoice } from "@/lib/payments-types";

const STATUS: Record<AnalyzeErrorCode, number> = { timeout: 504, busy: 503, quota: 429, failed: 502 };

/** POST { text, invoices } -> { invoice, amount, reason }. Mock: rule-based matcher. Live: AI, then checked. */
export async function POST(req: Request) {
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Send alert text and open invoices." }, { status: 400 }); }
  if (typeof body?.text !== "string" || !body.text.trim() || body.text.length > 8000 || !Array.isArray(body.invoices) || body.invoices.length > 100 ||
      !body.invoices.every((i: OpenInvoice) => i && typeof i.id === "string" && i.id.length > 0 && i.id.length <= 200 && typeof i.number === "string" && /^INV-\d{4,20}$/.test(i.number) && typeof i.brand === "string" && !!i.brand.trim() && i.brand.length <= 120 && Number.isSafeInteger(i.balance) && i.balance > 0)) {
    return NextResponse.json({ error: "Check the alert text and open invoices (id, number, brand, balance)." }, { status: 400 });
  }
  try {
    return NextResponse.json(await matchPayment(body.text, body.invoices));
  } catch (err) {
    if (err instanceof AnalyzeError) return NextResponse.json({ error: err.message, code: err.code }, { status: STATUS[err.code] });
    console.error("[api/match-alert] failed:", err);
    return NextResponse.json({ error: MATCH_MESSAGES.failed, code: "failed" }, { status: 502 });
  }
}
