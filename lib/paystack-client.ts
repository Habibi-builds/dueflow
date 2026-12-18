"use client";
// Browser side of Paystack (test mode). Talks only to our own /api/paystack routes.

import { useEffect, useState } from "react";
import { buildInvoice } from "./invoice";
import { markDealPaid } from "./payment-actions";
import type { Deal, PaystackInfo } from "./sample-deals";
import { loadUserDeals, upsertDeal } from "./store";
import { apiErrorText, NETWORK_MESSAGE, ShownError } from "./api-error";

let status: Promise<boolean> | null = null;

/** True when the server has a Paystack test key. Until it answers (or if it fails), false: buttons stay hidden. */
export function usePaystackEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    status ??= fetch("/api/paystack/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { enabled: false }))
      .then((d) => d.enabled === true)
      .catch(() => false);
    let live = true;
    status.then((v) => live && setEnabled(v));
    return () => {
      live = false;
    };
  }, []);
  return enabled;
}

export type PaystackCheck = { paid: boolean; amount: number; paidAt: string | null; channel: string | null; dealId: string | null; reason: string };

async function readError(res: Response, fallback: string): Promise<never> {
  const data = await res.json().catch(() => null);
  throw new ShownError(apiErrorText(data, fallback));
}

/** fetch, but a dropped connection becomes a plain message. */
async function request(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new ShownError(NETWORK_MESSAGE);
  }
}

/**
 * The payment link for this invoice. Reuses the saved one while the balance is unchanged;
 * otherwise asks Paystack for a new one and saves its reference on the deal.
 */
export async function getPaystackLink(deal: Deal, today: string): Promise<Deal> {
  const latest = loadUserDeals().find((d) => d.id === deal.id) ?? deal;
  const balance = buildInvoice(latest, latest.invoicedOn).balance;
  if (latest.paystack && !latest.paystack.confirmedAt && latest.paystack.amount === balance) return latest;

  const res = await request("/api/paystack/init", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dealId: latest.id, deal: latest }),
  });
  if (!res.ok) await readError(res, "Couldn't create the Paystack link. Try again.");
  const data = await res.json().catch(() => null);
  if (!data?.authorizationUrl || !data?.reference) throw new ShownError("Couldn't create the Paystack link. Try again.");
  const paystack: PaystackInfo = { reference: data.reference, url: data.authorizationUrl, amount: data.amount, createdOn: today };
  const updated = { ...latest, paystack };
  if (!upsertDeal(updated)) throw new ShownError("Your browser blocked saving the payment link. Turn off private mode and try again.");
  return updated;
}

export async function verifyPaystack(reference: string): Promise<PaystackCheck> {
  const res = await request(`/api/paystack/verify?reference=${encodeURIComponent(reference)}`, { cache: "no-store" });
  if (!res.ok) await readError(res, "Couldn't check with Paystack. Try again.");
  const data = await res.json().catch(() => null);
  if (!data || typeof data.paid !== "boolean") throw new ShownError("Couldn't check with Paystack. Try again.");
  return data;
}

/** "2026-12-18" in Lagos for Paystack's paid_at timestamp. */
export function lagosDay(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

/**
 * Checks the deal's Paystack payment. If Paystack confirms the full balance, marks the deal paid
 * with the same function as "Mark as paid", and saves when and how it was paid.
 * Returns the check and, when it was marked paid, the updated deal.
 */
export async function confirmPaystack(deal: Deal, today: string, reference = deal.paystack?.reference): Promise<{ check: PaystackCheck; updated: Deal | null; note: string }> {
  if (!reference) throw new ShownError("No Paystack payment link on this invoice yet.");
  const check = await verifyPaystack(reference);
  if (!check.paid) return { check, updated: null, note: check.reason };

  const latest = loadUserDeals().find((d) => d.id === deal.id) ?? deal;
  if (latest.status === "paid") return { check, updated: latest, note: "Payment confirmed by Paystack." };
  const balance = buildInvoice(latest, latest.invoicedOn).balance;
  if (balance === null || Math.round(check.amount * 100) !== Math.round(balance * 100)) {
    return { check, updated: null, note: `Paystack received ₦${check.amount.toLocaleString("en-NG")}, but the balance is now ₦${(balance ?? 0).toLocaleString("en-NG")}. Not marked as paid.` };
  }
  const paidOn = check.paidAt ? lagosDay(check.paidAt) : today;
  const paystack: PaystackInfo = {
    ...(latest.paystack ?? { url: "", amount: balance, createdOn: paidOn }),
    reference,
    confirmedAt: check.paidAt ?? new Date().toISOString(),
    channel: check.channel ?? undefined,
  };
  const updated = markDealPaid(latest, paidOn, { paystack });
  if (!updated) return { check, updated: null, note: "Paystack confirmed it, but your browser blocked saving. Try again." };
  return { check, updated, note: "Payment confirmed by Paystack." };
}

const CHANNEL: Record<string, string> = { card: "card", bank: "bank", bank_transfer: "bank transfer", ussd: "USSD", qr: "QR", mobile_money: "mobile money", apple_pay: "Apple Pay", eft: "EFT" };

/** "Confirmed by Paystack, 18 Dec, card" */
export function confirmedLine(p: PaystackInfo): string {
  const day = p.confirmedAt ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" }).format(new Date(p.confirmedAt)) : "";
  const channel = p.channel ? CHANNEL[p.channel] ?? p.channel.replace(/_/g, " ") : "";
  return ["Confirmed by Paystack", day, channel].filter(Boolean).join(", ");
}
