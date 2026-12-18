import { NextResponse, type NextRequest } from "next/server";
import { checkTransaction, fetchTransaction, KEY_MESSAGE, PaystackError, paystackKey } from "@/lib/paystack";

export const dynamic = "force-dynamic";

/**
 * GET ?reference= -> { paid, amount, paidAt, channel, dealId, reason }.
 * paid only if Paystack says "success", in NGN, for exactly the balance set when the link was made.
 */
export async function GET(req: NextRequest) {
  const key = paystackKey();
  if (!key.ok) return NextResponse.json({ error: KEY_MESSAGE[key.reason], code: key.reason }, { status: key.reason === "live" ? 403 : 503 });

  const reference = req.nextUrl.searchParams.get("reference")?.trim() ?? "";
  if (!/^[A-Za-z0-9.=-]{1,100}$/.test(reference)) {
    return NextResponse.json({ error: "That payment reference isn't valid.", code: "bad_request" }, { status: 400 });
  }
  try {
    return NextResponse.json(checkTransaction(await fetchTransaction(key.key, reference), reference));
  } catch (err) {
    if (err instanceof PaystackError) return NextResponse.json({ error: err.message, code: "paystack" }, { status: 502 });
    console.error("[api/paystack/verify] failed:", err);
    return NextResponse.json({ error: "Couldn't check with Paystack. Try again.", code: "failed" }, { status: 502 });
  }
}
