// Paystack, TEST MODE ONLY. Server only: the secret key never reaches the browser.
// Uses plain fetch against https://api.paystack.co. Amounts at Paystack are in kobo (₦1 = 100 kobo).

import type { Deal } from "./sample-deals";
import { buildInvoice } from "./invoice";

const API = "https://api.paystack.co";
const TIMEOUT_MS = 15_000;

export type KeyState = { ok: true; key: string } | { ok: false; reason: "missing" | "live" };

/** The secret key, only if it's a test key. A live key (or anything not sk_test_) is refused. */
export function paystackKey(): KeyState {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!key) return { ok: false, reason: "missing" };
  if (!key.startsWith("sk_test_")) return { ok: false, reason: "live" };
  return { ok: true, key };
}

export const KEY_MESSAGE = {
  missing: "Paystack isn't set up. Add a test secret key as PAYSTACK_SECRET_KEY.",
  live: "Only Paystack test keys (sk_test_) are allowed. Dueflow refuses live keys.",
} as const;

export class PaystackError extends Error {}

async function call<T>(key: string, path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API + path, {
      ...init,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    throw new PaystackError("Couldn't reach Paystack. Check your connection and try again.");
  }
  const body = (await res.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
  if (!res.ok || !body?.status || body.data === undefined) {
    // Paystack's own wording goes to the server log; the page gets a plain line.
    console.error(`[paystack] ${path.split("/").slice(0, 3).join("/")} failed: ${res.status} ${body?.message ?? ""}`);
    if (res.status === 404 || /not found/i.test(body?.message ?? "")) throw new PaystackError("Paystack has no payment with this reference.");
    if (res.status === 401) throw new PaystackError("Paystack didn't accept the key. Check PAYSTACK_SECRET_KEY.");
    if (res.status >= 500) throw new PaystackError("Paystack is busy right now. Try again in a minute.");
    throw new PaystackError("Paystack couldn't do that. Try again.");
  }
  return body.data;
}

/** "INV-0005-k3f9a2": the invoice number plus a short random suffix, so each link is unique. */
export function makeReference(invoiceNumber: string): string {
  const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6);
  return `${invoiceNumber.replace(/[^A-Za-z0-9-]/g, "")}-${suffix}`;
}

/**
 * The brand's email if it looks valid, else a made-up billing@<brand>.example.com.
 * Paystack rejects the .example TLD our sample brands use, so those become <name>.example.com:
 * still reserved for examples (RFC 2606), never a real inbox.
 */
export function payerEmail(deal: Pick<Deal, "brand" | "brandEmail">): string {
  const email = deal.brandEmail?.trim().toLowerCase();
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return email.endsWith(".example") ? `${email}.com` : email;
  const slug = deal.brand.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 30) || "brand";
  return `billing@${slug}.example.com`;
}

/** What Paystack would be asked for: the invoice balance in kobo. Null when there's nothing to pay. */
export function balanceKobo(deal: Deal): { invoiceNumber: string; balance: number; kobo: number } | null {
  if (deal.status !== "invoiced") return null;
  const invoice = buildInvoice(deal, deal.invoicedOn);
  if (invoice.balance === null || invoice.balance <= 0) return null;
  return { invoiceNumber: invoice.number, balance: invoice.balance, kobo: Math.round(invoice.balance * 100) };
}

export async function initializeTransaction(
  key: string,
  input: { email: string; kobo: number; reference: string; callbackUrl: string; metadata: Record<string, unknown> }
): Promise<{ authorization_url: string; reference: string }> {
  return call(key, "/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.kobo,
      currency: "NGN",
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
  });
}

export type PaystackTransaction = {
  status?: string;
  reference?: string;
  amount?: number;
  currency?: string;
  paid_at?: string | null;
  channel?: string;
  metadata?: unknown;
};

export async function fetchTransaction(key: string, reference: string): Promise<PaystackTransaction> {
  return call(key, `/transaction/verify/${encodeURIComponent(reference)}`);
}

export type Verification = {
  paid: boolean;
  /** Naira Paystack says it received (0 if nothing). */
  amount: number;
  paidAt: string | null;
  channel: string | null;
  dealId: string | null;
  /** Plain words for the page when it isn't paid. */
  reason: string;
};

function meta(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === "object") return raw as Record<string, unknown>;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

/**
 * The check on Paystack's answer. Paid only if: status is "success", currency is NGN, the
 * reference is the one asked about, and the amount equals the balance (in kobo) that Dueflow set
 * when it made the link (kept in the transaction's metadata as expected_kobo).
 */
export function checkTransaction(t: PaystackTransaction, reference: string): Verification {
  const m = meta(t.metadata);
  const expected = typeof m.expected_kobo === "number" ? m.expected_kobo : Number(m.expected_kobo);
  const amount = typeof t.amount === "number" ? t.amount : 0;
  const base = {
    amount: amount / 100,
    paidAt: t.paid_at ?? null,
    channel: t.channel ?? null,
    dealId: typeof m.deal_id === "string" ? m.deal_id : null,
  };
  const no = (reason: string): Verification => ({ ...base, paid: false, reason });

  if (t.reference !== reference) return no("Paystack returned a different payment.");
  if (t.status !== "success") {
    const status = t.status || "unknown";
    return no(status === "abandoned" ? "Not paid yet. The payment was started but not finished." : `Not paid. Paystack says the payment is ${status}.`);
  }
  if (t.currency !== "NGN") return no(`Not counted. The payment was in ${t.currency ?? "an unknown currency"}, not naira.`);
  if (!Number.isFinite(expected) || expected <= 0) return no("Not counted. This payment wasn't made from a Dueflow link.");
  if (amount !== expected) return no(`Not counted. Paystack received ₦${(amount / 100).toLocaleString("en-NG")} but the balance was ₦${(expected / 100).toLocaleString("en-NG")}.`);
  return { ...base, paid: true, reason: "Payment confirmed by Paystack." };
}
