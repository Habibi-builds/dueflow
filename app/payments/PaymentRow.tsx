"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import type { Deal } from "@/lib/sample-deals";
import { formatDay } from "@/lib/dates";
import { amountPaid } from "@/lib/deals";
import { formatNaira } from "@/lib/format";
import DraftLabel from "@/components/DraftLabel";
import StatusPill, { type PillTone } from "@/components/StatusPill";
import { buildInvoice, invoiceMoney } from "@/lib/invoice";
import { reminderStage, STAGE_LABEL } from "@/lib/reminders";
import { DRAFT_TONES, TONE_LABEL, type DraftTone } from "@/lib/draft-types";
import { CheckPaystack, PaystackConfirmed } from "@/components/paystack/CheckPaystack";
import { apiErrorText, NETWORK_MESSAGE } from "@/lib/api-error";

const button = "inline-flex h-11 items-center rounded-xl border border-card-border bg-card px-4 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app disabled:opacity-50 focus-visible:outline-primary";

/** onConfirmed: Paystack confirmed it and the deal is already marked paid (saved). */
export default function PaymentRow({ deal, today, onPaid, onConfirmed, justPaid }: { deal: Deal; today: string; onPaid: (deal: Deal) => void; onConfirmed: (deal: Deal) => void; justPaid: boolean }) {
  const invoice = buildInvoice(deal, deal.invoicedOn);
  const stage = reminderStage(deal, invoice, today);
  // Paid deals show what came in and when (the last payment), not the zero balance.
  const paidAmount = amountPaid(deal) || (deal.fee ?? 0);
  const paidOn = deal.payments.length ? deal.payments[deal.payments.length - 1].on : null;
  const [tone, setTone] = useState<DraftTone>("friendly");
  const [message, setMessage] = useState("");
  const [practice, setPractice] = useState(false);
  const [visible, setVisible] = useState(0);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [draftError, setDraftError] = useState("");
  const request = useRef<AbortController | null>(null);
  const reduced = useReducedMotion();
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!message || reduced) return;
    const started = performance.now();
    const timer = setInterval(() => {
      const count = Math.floor((performance.now() - started) / 25);
      setVisible(v => Math.max(v, Math.min(message.length, count)));
      if (count >= message.length) clearInterval(timer);
    }, 25);
    return () => clearInterval(timer);
  }, [message, reduced]);
  async function draft() {
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    setBusy(true); setFeedback(""); setDraftError(""); setMessage(""); setVisible(0);
    try {
      const response = await fetch("/api/reminder", { method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
        body: JSON.stringify({ stage, tone, invoice: { number: invoice.number, brand: deal.brand, balance: invoice.balance, dueOn: invoice.dueOn } }) });
      const data = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!response.ok || typeof data?.message !== "string") { setDraftError(apiErrorText(data, "Couldn't write a reminder right now. Try again.")); return; }
      setPractice(data.practice === true); setMessage(data.message);
    } catch (error) { if (!(error instanceof Error && error.name === "AbortError")) setDraftError(NETWORK_MESSAGE); }
    finally { if (request.current === controller) setBusy(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(message); setFeedback("Reminder copied."); }
    catch { setFeedback("Copy did not work. Select the reminder text to copy it."); }
  }
  const rawPhone = invoice.phone?.replace(/\D/g, "");
  const phone = rawPhone && /^\d{10,15}$/.test(rawPhone) ? rawPhone : null;
  const whatsapp = `https://wa.me/${phone || ""}?text=${encodeURIComponent(message)}`;
  const stageTone: PillTone = stage === "paid" ? "paid" : stage?.startsWith("late") ? "overdue" : stage ? "clarify" : "waiting";
  return <motion.article initial={false} animate={{ boxShadow: justPaid && !reduced ? ["0 0 0 0 #16A34A", "0 0 0 2px #16A34A", "0 0 0 0 #16A34A"] : "none" }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="rounded-tile border border-hairline bg-card p-5 shadow-card">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0"><h2 className="break-words text-[15px] font-semibold text-ink">{deal.brand}</h2><Link href={`/deals/${encodeURIComponent(deal.id)}/invoice`} className="mt-0.5 inline-flex items-center gap-1 break-all text-[13px] text-ink-secondary hover:text-ink">{invoice.number}</Link>{stage === "paid" ? <><p className="num mt-2 text-[30px] font-semibold text-primary">{formatNaira(paidAmount)}</p><p className="mt-1 text-sm text-ink-secondary">{paidOn ? `Paid on ${formatDay(paidOn)}` : "Paid"}</p><PaystackConfirmed deal={deal} className="mt-1" /></> : <><p className="num mt-2 text-[30px] font-semibold text-ink">{invoiceMoney(invoice.balance)}</p><p className="mt-1 text-sm text-ink-secondary">Due {formatDay(invoice.dueOn)}</p></>}</div>
      <StatusPill tone={stageTone}>{stage ? STAGE_LABEL[stage] : "Not due yet"}</StatusPill>
    </div>
    {stage !== "paid" && <div className="mt-5 flex flex-wrap items-end gap-2">
      <label className="text-sm text-ink-secondary">Tone<select aria-label={`Reminder tone for ${deal.brand}`} value={tone} disabled={busy} onChange={event => { setTone(event.target.value as DraftTone); setMessage(""); setFeedback(""); }} className="mt-1 block h-11 rounded-xl border border-card-border bg-card px-3 text-[14px] text-ink">{DRAFT_TONES.map(t => <option key={t} value={t}>{TONE_LABEL[t]}</option>)}</select></label>
      {stage && <button className={button} disabled={busy || invoice.balance === null || invoice.balance <= 0} onClick={draft}>{busy ? <span className="flex items-center gap-2"><span aria-hidden="true" className="h-3 w-3 animate-spin rounded-full border-2 border-card-border border-t-primary" />Writing reminder…</span> : "Draft reminder"}</button>}
      <button className="h-11 rounded-xl bg-primary px-4 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover disabled:opacity-50" disabled={deal.fee === null || busy} onClick={() => onPaid(deal)}>Mark as paid</button>
    </div>}
    {draftError && <div className="mt-3 flex flex-wrap items-center gap-3" role="alert"><p className="text-[14px] font-medium text-late">{draftError}</p><button className="text-[14px] font-semibold text-primary hover:underline" onClick={draft}>Try again</button></div>}
    {stage !== "paid" && <CheckPaystack deal={deal} today={today} onPaid={onConfirmed} className="mt-3" />}
    {message && <div className="mt-5 rounded-card border border-hairline bg-app p-4"><DraftLabel practice={practice} className="mb-2" />{!reduced && visible < message.length && <p className="mb-2 text-xs text-ink-secondary">Tap the text to show it all.</p>}<p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed" onClick={() => setVisible(message.length)}>{reduced ? message : message.slice(0, visible)}</p>{!reduced && visible < message.length && <button className="mt-2 text-sm text-primary underline" onClick={() => setVisible(message.length)}>Show full reminder</button>}<div className="mt-4 flex flex-wrap gap-2"><button className={button} onClick={copy}>Copy</button><a className={button} href={whatsapp} target="_blank" rel="noopener noreferrer">{phone ? "Open in WhatsApp" : "Open WhatsApp (choose chat)"}</a></div></div>}
    <p role="status" className="mt-2 text-sm text-ink-secondary">{feedback}</p>
  </motion.article>;
}
