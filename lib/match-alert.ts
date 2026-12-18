import type { AlertMatch, OpenInvoice } from "./payments-types";

/** Only currency-labelled credit amounts count. Balance and reference digits are not payments. */
export function creditedAmounts(text: string): number[] {
  if (!/\bcredit(?:ed)?\b/i.test(text) || /\bdebit(?:ed)?\b/i.test(text)) return [];
  const amounts: number[] = [];
  for (const line of text.split(/[\n;]/)) {
    const creditPart = line.split(/\b(?:available\s+)?bal(?:ance)?\b/i)[0];
    const pattern = /(?:₦|\bNGN\b|\bNaira\b|\bN(?=\s*\d))\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{2}))?(?![\d.,])/gi;
    for (const match of creditPart.matchAll(pattern)) {
      const amount = Number(match[1].replace(/,/g, "")) + Number(match[2] ?? 0) / 100;
      if (Number.isFinite(amount) && amount > 0) amounts.push(amount);
    }
  }
  return [...new Set(amounts)];
}
export function matchAlert(text: string, invoices: OpenInvoice[]): AlertMatch {
  const amounts = creditedAmounts(text);
  const normalized = text.toLowerCase();
  const candidates = invoices.filter(i => i.balance > 0 && amounts.includes(i.balance) &&
    (new RegExp(`(^|[^a-z0-9])${i.number.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`, "i").test(text) || normalized.includes(i.brand.toLowerCase())));
  if (candidates.length !== 1 || amounts.length !== 1) return { invoice: null, amount: null, reason: "No match. Check the credit amount and invoice reference or brand." };
  return { invoice: candidates[0], amount: candidates[0].balance, reason: "Credit amount and invoice reference or brand match one open invoice." };
}
