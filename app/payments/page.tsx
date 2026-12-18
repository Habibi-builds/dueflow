"use client";

import { useEffect, useRef, useState } from "react";
import { getSampleDeals, type Deal } from "@/lib/sample-deals";
import { loadUserDeals, mergeDeals } from "@/lib/store";
import { realTodayInLagos } from "@/lib/clock";
import { CalendarDays } from "lucide-react";
import { formatDay } from "@/lib/dates";
import { getToday, setDemoDate } from "@/lib/demo-date";
import { buildInvoice } from "@/lib/invoice";
import { formatNaira } from "@/lib/format";
import { markDealPaid } from "@/lib/payment-actions";
import { apiErrorText, NETWORK_MESSAGE } from "@/lib/api-error";
import Spinner from "@/components/Spinner";
import { SAMPLE_ALERTS } from "@/lib/ai/match-alert-mock";
import type { AlertMatch } from "@/lib/payments-types";
import PaymentRow from "./PaymentRow";

const button = "h-11 rounded-xl border border-card-border bg-card px-4 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app disabled:opacity-50 focus-visible:outline-primary";

export default function PaymentsPage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [today, setToday] = useState("");
  const [ready, setReady] = useState(false);
  const [justPaid, setJustPaid] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [match, setMatch] = useState<AlertMatch | null>(null);
  const [matching, setMatching] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [matchError, setMatchError] = useState("");
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    function refresh() { pending.current?.abort(); setMatching(false);
      // Anchor fictional sample due dates to the real date, never the demo override.
      setDeals(mergeDeals(getSampleDeals(realTodayInLagos()), loadUserDeals()));
      setToday(getToday()); setReady(true); setMatch(null);
    }
    refresh();
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener("storage", refresh); pending.current?.abort(); };
  }, []);
  const listed = deals.filter(d => d.status === "invoiced" || d.status === "paid");
  function changeDate(value: string | null) {
    if (!setDemoDate(value)) { setFeedback("Could not save the demo date. Check the date and browser storage."); return; }
    setToday(getToday()); setFeedback(value ? "Pretend date saved. The board, tiles, deal pages and invoices use it too." : "Demo date reset to today in Lagos.");
  }
  /** Paystack confirmed the payment; CheckPaystack already marked it paid. */
  function confirmed(updated: Deal) {
    setDeals(current => current.map(d => d.id === updated.id ? updated : d));
    setJustPaid(updated.id); setMatch(null); setFeedback(`${updated.brand}: payment confirmed by Paystack. Marked as paid.`);
  }
  function paid(deal: Deal) {
    const updated = markDealPaid(deal, today);
    if (!updated) { setFeedback("Payment was not saved. Check the fee and browser storage, then try again."); return; }
    setDeals(current => current.map(d => d.id === updated.id ? updated : d));
    setJustPaid(updated.id); setMatch(null); setFeedback(`${deal.brand} marked as paid. Saved in this browser.`);
    pending.current?.abort(); setMatching(false);
  }
  async function findMatch() {
    pending.current?.abort(); const controller = new AbortController(); pending.current = controller;
    setMatching(true); setMatch(null); setFeedback(""); setMatchError("");
    const invoices = listed.filter(d => d.status === "invoiced").flatMap(d => {
      const invoice = buildInvoice(d, d.invoicedOn);
      return invoice.balance !== null && invoice.balance > 0 ? [{ id: d.id, number: invoice.number, brand: d.brand, balance: invoice.balance }] : [];
    });
    try {
      const response = await fetch("/api/match-alert", { method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal, body: JSON.stringify({ text, invoices }) });
      const data = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!response.ok || !data) { setMatchError(apiErrorText(data, "Couldn't check this alert right now. Try again.")); return; }
      setMatch(data);
    } catch (error) { if (!(error instanceof Error && error.name === "AbortError")) setMatchError(NETWORK_MESSAGE); }
    finally { if (pending.current === controller) setMatching(false); }
  }
  function updateText(value: string) { pending.current?.abort(); setMatching(false); setText(value); setMatch(null); setMatchError(""); }
  return <div className="mx-auto max-w-[1100px] space-y-4 px-4 py-5 md:space-y-5 md:px-8 md:py-8">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-[28px] font-semibold leading-tight text-ink" style={{ letterSpacing: "-0.5px" }}>Payments</h1><p className="mt-1 text-sm text-ink-secondary">Match sample alerts and follow up on money owed.</p></div><span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] ${today && today !== realTodayInLagos() ? "bg-clarify-soft text-clarify" : "bg-card text-ink-secondary shadow-card"}`}><CalendarDays size={14} strokeWidth={1.75} aria-hidden="true" /><span className="font-medium">{today && today !== realTodayInLagos() ? "Pretend today" : "Today"}</span>{today ? formatDay(today) : "..."}</span></header>
    <section className="rounded-tile border border-hairline bg-card p-5 shadow-card"><h2 className="text-[15px] font-semibold text-ink">Paste a bank alert</h2><p className="mt-1 text-sm text-ink-secondary">Demo only. Use fictional bank alerts, never real account details.</p><label htmlFor="bank-alert" className="sr-only">Sample bank alert text</label><textarea id="bank-alert" maxLength={8000} value={text} onChange={event => updateText(event.target.value)} className="mt-4 min-h-[140px] w-full rounded-xl border border-card-border bg-app p-3 text-[16px] text-ink outline-none transition-colors duration-200 placeholder:text-ink-muted focus:border-primary focus:bg-card md:text-[15px]" placeholder="Paste a sample credit alert here" /><div className="mt-3 flex flex-wrap gap-2"><button className="h-11 rounded-xl bg-primary px-5 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover disabled:opacity-50" disabled={!ready || matching || !text.trim()} onClick={findMatch}>{matching ? <span className="flex items-center gap-2"><Spinner />Checking the alert…</span> : "Match"}</button><button className={button} onClick={() => updateText(SAMPLE_ALERTS.matching)}>Try Ajo Circle alert</button><button className={button} onClick={() => updateText(SAMPLE_ALERTS.unmatched)}>Try unmatched alert</button></div>{matchError && <div className="mt-3 flex flex-wrap items-center gap-3" role="alert"><p className="text-[14px] font-medium text-late">{matchError}</p><button className="text-[14px] font-semibold text-primary hover:underline" onClick={findMatch}>Try again</button></div>}
      {match && <div className="mt-4 rounded-xl border border-card-border p-4" role="status">{match.invoice ? <><p className="font-semibold">Matched to {match.invoice.number}, {match.invoice.brand}. Mark as paid?</p><p className="mt-1 text-sm text-ink-secondary">{formatNaira(match.amount!)}. {match.reason}</p><button className="mt-3 h-11 rounded-xl bg-primary px-5 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover" onClick={() => { const deal = deals.find(d => d.id === match.invoice?.id); if (deal) paid(deal); }}>Mark as paid</button></> : <p>{match.reason}</p>}</div>}
    </section>
    <section className="flex flex-wrap items-end gap-3 rounded-tile border border-hairline bg-card p-5 shadow-card"><label htmlFor="demo-date" className="text-sm font-semibold">Pretend today is<input id="demo-date" type="date" value={today} disabled={!ready} onChange={event => { if (event.target.value) changeDate(event.target.value); }} className="mt-2 block rounded-xl border border-card-border bg-card px-3 py-2 text-sm font-normal" /></label><button className={button} disabled={!ready} onClick={() => changeDate(null)}>Reset</button><p className="w-full text-xs text-ink-secondary">Sample due dates stay fixed while you move through reminder stages.</p></section>
    <p role="status" className="text-sm text-ink-secondary">{feedback}</p>
    <section aria-label="Invoiced deals" className="space-y-4"><h2 className="pt-2 text-[15px] font-semibold text-ink">Invoiced deals</h2>{!ready ? <p role="status" className="text-sm">Loading payments...</p> : listed.length === 0 ? <p className="text-sm text-ink-secondary">No invoiced deals yet.</p> : listed.map(deal => <PaymentRow key={`${deal.id}:${today}:${deal.status}`} deal={deal} today={today} onPaid={paid} onConfirmed={confirmed} justPaid={justPaid === deal.id} />)}</section>
  </div>;
}
