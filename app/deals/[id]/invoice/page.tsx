"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSampleDeals, type Deal } from "@/lib/sample-deals";
import { loadUserDeals, mergeDeals } from "@/lib/store";
import { realTodayInLagos } from "@/lib/clock";
import { formatWhatsApp } from "@/lib/contact";
import { getToday } from "@/lib/demo-date";
import { buildInvoice, invoiceMoney, invoiceText } from "@/lib/invoice";
import PaystackPay from "@/components/paystack/PaystackPay";

const label = "text-[13px] font-semibold uppercase tracking-[.6px] text-[#6b7280]";
const button = "inline-flex h-11 items-center justify-center rounded-xl border border-card-border bg-card px-4 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";
const date = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));

export default function InvoicePage({ params }: { params: { id: string } }) {
  const [deal, setDeal] = useState<Deal | null | undefined>(undefined);
  const [feedback, setFeedback] = useState("");
  const [today, setToday] = useState("");
  useEffect(() => {
    // Sample deals are dated from the real day; "today" may be the pretend date.
    setDeal(mergeDeals(getSampleDeals(realTodayInLagos()), loadUserDeals()).find(d => d.id === params.id) ?? null);
    setToday(getToday());
  }, [params.id]);
  if (deal === undefined) return <p className="p-6 text-sm" role="status">Loading invoice...</p>;
  if (!deal) return <div className="p-6"><h1 className="text-[28px] font-bold">We could not find this deal</h1><p className="my-3 text-sm text-[#6b7280]">It may be saved in another browser. Your other deals are still here.</p><Link className={button} href="/">Back to deals</Link></div>;
  const invoice = buildInvoice(deal, deal.invoicedOn ?? today, today);
  const pill = invoice.status === "Paid" ? "bg-[#dcfce7] text-[#166534]" : invoice.status === "Overdue" ? "bg-[#fee2e2] text-[#b91c1c]" : "bg-[#fef3c7] text-[#92400e]";
  async function copy() {
    try { await navigator.clipboard.writeText(invoiceText(invoice)); setFeedback("Invoice text copied."); }
    catch { setFeedback("Copy did not work. Please try again or download the invoice."); }
  }
  return <div className="invoice-page min-h-screen bg-app px-4 py-6 md:px-8">
    <div className="invoice-controls mx-auto mb-5 max-w-[794px]">
      <div className="flex flex-wrap items-center gap-2">
        <button className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover" onClick={() => window.print()}>Download PDF</button>
        <button className={button} onClick={copy}>Copy invoice text</button>
        <Link className={button} href={`/deals/${encodeURIComponent(deal.id)}`}>Back to deal</Link>
      </div>
      <p className="mt-2 text-[13px] text-ink-secondary">Choose Save as PDF in the print window.</p>
      <p role="status" className="text-sm text-[#6b7280]">{feedback}</p>
      <PaystackPay deal={deal} today={today} onChange={setDeal} />
    </div>
    <article aria-label="Invoice" className="invoice-sheet mx-auto flex min-h-[1000px] max-w-[794px] flex-col rounded-xl border border-[#e5e7eb] bg-white p-5 text-[14px] sm:p-12">
      <header className="flex items-center justify-between gap-3">
        <span className="text-2xl font-bold tracking-[-.5px] text-[#0f172a]">due<span className="text-[#22c55e]">flow</span></span>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${pill}`}>{invoice.status}</span>
      </header>
      <section className="mt-10 border-b border-[#e5e7eb] pb-6">
        <h1 className="text-[28px] font-bold">Invoice</h1>
        <p className="mt-1 break-all text-[#6b7280]">{invoice.number}</p>
        <dl className="mt-5 grid grid-cols-2 gap-4"><div><dt className={label}>Issued</dt><dd className="mt-1">{date(invoice.issuedOn)}</dd></div><div><dt className={label}>Due</dt><dd className="mt-1">{date(invoice.dueOn)}</dd></div></dl>
      </section>
      <section className="my-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div><h2 className={label}>From</h2><p className="mt-2 font-semibold">{invoice.from.name}</p><p className="mt-1 text-[#6b7280]">Fictional creator profile</p></div>
        <div className="min-w-0 break-words"><h2 className={label}>To</h2><p className="mt-2 font-semibold">{invoice.brand}</p>{invoice.contact && <p>{invoice.contact}</p>}{invoice.email && <p className="mt-1 text-[#6b7280]">{invoice.email}</p>}{invoice.phone && <p className="text-[#6b7280]">{formatWhatsApp(invoice.phone)}</p>}</div>
      </section>
      <table className="w-full table-fixed text-left"><colgroup><col /><col className="w-[110px] sm:w-[150px]" /></colgroup><thead><tr className="border-y border-[#e5e7eb]"><th className={`${label} py-3`}>Description</th><th className={`${label} py-3 text-right`}>Amount</th></tr></thead><tbody>{invoice.items.map((item, n) => <tr key={n} className="border-b border-[#e5e7eb]"><td className="break-words py-5 pr-3">{item.description}<p className="mt-2 text-xs text-[#6b7280]">Whole job fee. Item prices were not agreed.</p></td><td className="py-5 text-right align-top tabular-nums">{invoiceMoney(item.amount)}</td></tr>)}</tbody></table>
      <div className="mt-auto pt-8">
        <dl className="ml-auto max-w-[340px] space-y-3"><div className="flex justify-between gap-4"><dt className="text-[#6b7280]">Total fee</dt><dd className="shrink-0 tabular-nums">{invoiceMoney(invoice.fee)}</dd></div><div className="flex justify-between gap-4"><dt className="text-[#6b7280]">{invoice.deductionLabel}</dt><dd className="shrink-0 tabular-nums">{invoiceMoney(invoice.deduction)}</dd></div><div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#e5e7eb] pt-4"><dt className="font-semibold">Balance due</dt><dd className="text-2xl font-bold tabular-nums">{invoiceMoney(invoice.balance)}</dd></div></dl>
        {invoice.terms && <p className="mt-6 break-words text-[#6b7280]">Payment terms: {invoice.terms}</p>}
        <footer className="mt-10 border-t border-[#e5e7eb] pt-5"><h2 className={label}>Sample payout details</h2><p className="mt-2">{invoice.from.name} · {invoice.from.bank} · {invoice.from.account}</p><p className="mt-2 text-xs text-[#6b7280]">Fictional demo invoice. Sample data only. These bank details are fake.</p></footer>
      </div>
    </article>
  </div>;
}
