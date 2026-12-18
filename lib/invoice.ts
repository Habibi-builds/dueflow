import type { Deal } from "./sample-deals";
import { addDays, todayInLagos } from "./dates";
import { formatNaira } from "./format";
import { PAST_JOB_IDS } from "./sample-deals";

export const SAMPLE_PROFILE = { name: "Tobi Adeyemi", bank: "Sample Bank", account: "0000000000" };

// Sample numbers are fixed. Saved deals use a deterministic ID-derived number,
// independent of localStorage order, reloads or other browsers.
export function invoiceNumber(id: string): string {
  const sampleIds = ["bloom-skincare", "glow-lab", "pocket-plan", "kwara-kicks", "ajo-circle", "tasty-bites-ilorin", ...PAST_JOB_IDS];
  const index = sampleIds.indexOf(id);
  if (index >= 0) return `INV-${String(index + 1).padStart(4, "0")}`;
  let hash = BigInt("14695981039346656037");
  for (const char of id) hash = BigInt.asUintN(64, (hash ^ BigInt(char.codePointAt(0)!)) * BigInt("1099511628211"));
  // 6 digits: short enough to read out or type into a bank transfer narration.
  return `INV-${(hash % BigInt(900000)) + BigInt(100000)}`;
}
/** issuedOn: when the invoice went out. today: for the Overdue status (defaults to issuedOn). */
export function buildInvoice(deal: Deal, issuedOn = todayInLagos(), today = issuedOn) {
  const validDate = (value?: string | null) => value && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) ? value : null;
  const terms = deal.analysis?.payment_terms_text;
  const net = terms?.match(/\bnet\s+(\d{1,3})\b|\bwithin\s+(\d{1,3})\s+days?\s+(?:of|after|from)\s+(?:the\s+)?invoice\b/i);
  const dueOn = validDate(deal.paymentDueOn) || validDate(deal.analysis?.payment_due_date) || addDays(issuedOn, net ? Number(net[1] || net[2]) : 7);
  const fee = deal.fee;
  const paid = deal.payments.reduce((sum, payment) => sum + Math.max(0, payment.amount), 0);
  const upfront = Math.max(0, deal.upfrontAmount ?? deal.analysis?.upfront_amount ?? 0);
  // Recorded receipts may include the agreed upfront. Never subtract both.
  const deduction = Math.max(paid, upfront);
  const balance = fee === null ? null : Math.max(0, fee - deduction);
  const status = fee === null ? "Fee needed" : paid >= fee ? "Paid" : dueOn < today ? "Overdue" : "Awaiting payment";
  return { number: invoiceNumber(deal.id), issuedOn, dueOn, from: SAMPLE_PROFILE,
    brand: deal.brand, contact: deal.analysis?.contact_name, email: "brandEmail" in deal && typeof deal.brandEmail === "string" ? deal.brandEmail : null, phone: "brandWhatsApp" in deal && typeof deal.brandWhatsApp === "string" ? deal.brandWhatsApp : null,
    items: [{ description: deal.deliverables.map(d => d.task).join("; ") || "Creator campaign", amount: fee }],
    fee, paid, upfront, deduction, balance, status, terms,
    deductionLabel: upfront > paid ? "Upfront agreed (not recorded as paid)" : "Payments received",
  };
}

export type Invoice = ReturnType<typeof buildInvoice>;
export const invoiceMoney = (amount: number | null) => amount === null ? "Not agreed" : formatNaira(amount);
export function invoiceText(i: Invoice): string {
  return ["dueflow", `Invoice ${i.number}`, i.status, `Issued: ${i.issuedOn}`, `Due: ${i.dueOn}`,
    `From: ${i.from.name}`, `To: ${i.brand}`, i.contact, i.email, i.phone,
    ...i.items.map(item => `${item.description}: ${invoiceMoney(item.amount)}`),
    `Total fee: ${invoiceMoney(i.fee)}`, `${i.deductionLabel}: ${formatNaira(i.deduction)}`,
    `Balance due: ${invoiceMoney(i.balance)}`, i.terms,
    `Sample payout details: ${i.from.bank}, ${i.from.account}`, "Fictional demo invoice. Sample data only.",
  ].filter(Boolean).join("\n");
}


