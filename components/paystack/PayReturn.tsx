"use client";

import { shownMessage } from "@/lib/api-error";
import { motion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { realTodayInLagos } from "@/lib/clock";
import { formatDay } from "@/lib/dates";
import { getToday } from "@/lib/demo-date";
import { formatNaira } from "@/lib/format";
import { buildInvoice } from "@/lib/invoice";
import { confirmPaystack, lagosDay, verifyPaystack } from "@/lib/paystack-client";
import { getSampleDeals, type Deal } from "@/lib/sample-deals";
import { loadUserDeals, mergeDeals } from "@/lib/store";
import Spinner from "../Spinner";
import { StatusIcon } from "../StatusPill";

const EASE = [0.22, 1, 0.36, 1] as const;
const PRIMARY = "inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover";
const SECONDARY = "inline-flex h-11 items-center justify-center rounded-xl border border-card-border bg-card px-4 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app";

type State =
  | { kind: "checking" }
  | { kind: "paid"; deal: Deal | null; amount: number; paidOn: string | null; channel: string | null; note: string }
  | { kind: "not_paid"; deal: Deal | null; reason: string }
  | { kind: "error"; deal: Deal | null; message: string };

const CHANNEL: Record<string, string> = { card: "by card", bank: "by bank", bank_transfer: "by bank transfer", ussd: "by USSD" };

export default function PayReturn({ reference }: { reference: string }) {
  const [state, setState] = useState<State>({ kind: "checking" });

  const check = useCallback(async () => {
    setState({ kind: "checking" });
    const deals = mergeDeals(getSampleDeals(realTodayInLagos()), loadUserDeals());
    let deal = deals.find((d) => d.paystack?.reference === reference) ?? null;
    if (!reference) {
      setState({ kind: "error", deal: null, message: "This page needs a Paystack payment reference. Open it from the Paystack checkout." });
      return;
    }
    try {
      if (!deal) {
        // Not saved in this browser under this reference: ask Paystack which deal it was for.
        const looked = await verifyPaystack(reference);
        deal = deals.find((d) => d.id === looked.dealId) ?? null;
        if (!deal) {
          setState(looked.paid
            ? { kind: "paid", deal: null, amount: looked.amount, paidOn: looked.paidAt ? lagosDay(looked.paidAt) : null, channel: looked.channel, note: "This deal isn't saved in this browser, so nothing was marked here. Open Dueflow where you made the link and tap Check Paystack." }
            : { kind: "not_paid", deal: null, reason: looked.reason });
          return;
        }
      }
      const { check: result, updated, note } = await confirmPaystack(deal, getToday(), reference);
      if (result.paid && updated) {
        setState({ kind: "paid", deal: updated, amount: result.amount, paidOn: result.paidAt ? lagosDay(result.paidAt) : null, channel: result.channel, note: "" });
      } else {
        setState({ kind: "not_paid", deal, reason: note });
      }
    } catch (err) {
      setState({ kind: "error", deal, message: shownMessage(err, "Couldn't check with Paystack. Try again.") });
    }
  }, [reference]);

  useEffect(() => {
    check();
  }, [check]);

  const deal = state.kind === "checking" ? null : state.deal;
  const invoiceNumber = deal ? buildInvoice(deal, deal.invoicedOn).number : null;

  return (
    <div className="mx-auto max-w-[520px] px-4 py-10 md:py-16">
      {state.kind === "checking" ? (
        <p role="status" className="flex items-center justify-center gap-2 text-[15px] text-ink-secondary">
          <Spinner /> Checking the payment with Paystack…
        </p>
      ) : (
        <motion.section
          key={state.kind}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
          aria-live="polite"
          className="rounded-tile border border-hairline bg-card p-6 text-center shadow-card"
        >
          <div className="flex justify-center">
            <StatusIcon tone={state.kind === "paid" ? "paid" : state.kind === "not_paid" ? "clarify" : "overdue"} size={56} />
          </div>
          {state.kind === "paid" ? (
            <>
              <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.3px] text-ink">Payment confirmed by Paystack</h1>
              <p className="num mt-2 text-[34px] font-semibold text-primary">{formatNaira(state.amount)}</p>
              <p className="mt-1 text-[14px] text-ink-secondary">
                {[deal?.brand ? `${deal.brand} paid` : "Paid", state.channel ? CHANNEL[state.channel] ?? `by ${state.channel.replace(/_/g, " ")}` : "", state.paidOn ? `on ${formatDay(state.paidOn)}` : ""].filter(Boolean).join(" ")}.
                {invoiceNumber && <> <span className="whitespace-nowrap">{invoiceNumber}</span> is marked as paid.</>}
              </p>
              {state.note && <p className="mt-3 text-[14px] text-clarify">{state.note}</p>}
            </>
          ) : state.kind === "not_paid" ? (
            <>
              <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.3px] text-ink">Not paid</h1>
              <p className="mt-2 text-[15px] text-ink-secondary">{state.reason}</p>
              <p className="mt-1 text-[14px] text-ink-muted">{deal ? `${deal.brand} is still marked as unpaid.` : "Nothing was marked as paid."}</p>
            </>
          ) : (
            <>
              <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.3px] text-ink">Couldn&apos;t check the payment</h1>
              <p className="mt-2 text-[15px] text-ink-secondary">{state.message}</p>
            </>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {deal && <Link href={`/deals/${encodeURIComponent(deal.id)}`} className={PRIMARY}>View deal</Link>}
            {deal && <Link href={`/deals/${encodeURIComponent(deal.id)}/invoice`} className={SECONDARY}>View invoice</Link>}
            {state.kind !== "paid" && reference && <button type="button" onClick={check} className={SECONDARY}>Check again</button>}
            {!deal && <Link href="/" className={SECONDARY}>Back to deals</Link>}
          </div>
          <p className="mt-4 text-[12px] text-ink-muted">Paystack test mode. No real money moved.</p>
        </motion.section>
      )}
    </div>
  );
}
