import { NextResponse, type NextRequest } from "next/server";
import { balanceKobo, initializeTransaction, KEY_MESSAGE, makeReference, payerEmail, PaystackError, paystackKey } from "@/lib/paystack";
import type { Deal } from "@/lib/sample-deals";

export const dynamic = "force-dynamic";

/**
 * POST { dealId, deal } -> { authorizationUrl, reference, amount }.
 * Deals live in the browser, so the page sends the deal; the server works out the balance itself
 * and records it (in kobo) in the transaction's metadata, which /verify checks against.
 * The page saves the returned reference on the deal.
 */
export async function POST(req: NextRequest) {
  const key = paystackKey();
  if (!key.ok) return NextResponse.json({ error: KEY_MESSAGE[key.reason], code: key.reason }, { status: key.reason === "live" ? 403 : 503 });

  let body: { dealId?: unknown; deal?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Send the deal to pay.", code: "bad_request" }, { status: 400 });
  }
  const deal = body.deal as Deal | undefined;
  if (typeof body.dealId !== "string" || !deal || typeof deal !== "object" || deal.id !== body.dealId || typeof deal.brand !== "string" || !Array.isArray(deal.payments) || !Array.isArray(deal.deliverables)) {
    return NextResponse.json({ error: "Send the deal to pay.", code: "bad_request" }, { status: 400 });
  }
  const due = balanceKobo(deal);
  if (!due) return NextResponse.json({ error: "Nothing to pay on this invoice.", code: "nothing_due" }, { status: 400 });

  const reference = makeReference(due.invoiceNumber);
  try {
    const data = await initializeTransaction(key.key, {
      email: payerEmail(deal),
      kobo: due.kobo,
      reference,
      callbackUrl: `${req.nextUrl.origin}/pay/return`,
      metadata: { deal_id: deal.id, invoice_number: due.invoiceNumber, expected_kobo: due.kobo, brand: deal.brand },
    });
    return NextResponse.json({ authorizationUrl: data.authorization_url, reference: data.reference || reference, amount: due.balance });
  } catch (err) {
    if (err instanceof PaystackError) return NextResponse.json({ error: err.message, code: "paystack" }, { status: 502 });
    console.error("[api/paystack/init] failed:", err);
    return NextResponse.json({ error: "Couldn't create the Paystack link. Try again.", code: "failed" }, { status: 502 });
  }
}
