"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { acceptWhatsAppLink } from "@/lib/accept-message";
import { formatWhatsApp } from "@/lib/contact";
import { apiErrorText } from "@/lib/api-error";
import { formatDay } from "@/lib/dates";
import { amountPaid, daysLate, dealDeadline, dealRisks, STATUS_LABEL } from "@/lib/deals";
import { TONE_LABEL, type DraftRequest, type SavedDraft } from "@/lib/draft-types";
import { formatNaira } from "@/lib/format";
import { buildInvoice } from "@/lib/invoice";
import { reminderStage } from "@/lib/reminders";
import type { PlanStep } from "@/lib/plan-types";
import { getSampleDeals, type Deal, type DealStatus } from "@/lib/sample-deals";
import { getDeal, markAccepted, markMoved, upsertDeal } from "@/lib/store";
import { pill } from "../DealCard";
import SectionLabel from "../SectionLabel";
import DraftLabel from "../DraftLabel";
import Back from "../BackLink";
import Spinner from "../Spinner";
import StatusPill from "../StatusPill";
import NegotiatePanel from "../review/NegotiatePanel";
import OriginalMessage from "../review/OriginalMessage";
import RiskCards from "../review/RiskCards";
import ReminderDraft from "./ReminderDraft";
import { CheckPaystack, PaystackConfirmed } from "../paystack/CheckPaystack";
import Timeline from "./Timeline";

const EASE = [0.22, 1, 0.36, 1] as const;
const PRIMARY_BTN =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70";
const SECONDARY_BTN =
  "inline-flex items-center justify-center rounded-xl border border-card-border bg-card px-4 py-2.5 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app";

export default function DealDetail({ id, today, sampleDay }: { id: string; today: string; sampleDay: string }) {
  // undefined while reading storage, null when there's no such deal.
  const router = useRouter();
  const [deal, setDeal] = useState<Deal | null | undefined>(undefined);
  const [active, setActive] = useState<number | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [movedTo, setMovedTo] = useState<DealStatus | null>(null);
  const [copied, setCopied] = useState(false);
  const closePanel = useCallback(() => setPanelOpen(false), []);

  useEffect(() => {
    setDeal(getDeal(id, getSampleDeals(sampleDay)));
  }, [id, sampleDay]);

  /** Saves the deal. If the status changed, the board animates the card to its new column. */
  const commit = useCallback((next: Deal, from?: DealStatus) => {
    setDeal(next);
    const saved = upsertDeal(next);
    setSaveError(saved ? null : "Your browser blocked saving. Turn off private mode and try again.");
    if (from && from !== next.status) {
      markMoved(next.id, from);
      setMovedTo(next.status);
    }
    return saved;
  }, []);

  const risks = useMemo(() => (deal ? dealRisks(deal) : []), [deal]);
  const upfront = deal ? deal.upfrontAmount ?? deal.analysis?.upfront_amount ?? null : null;
  const balanceDue = deal ? deal.balanceAmount ?? deal.analysis?.balance_amount ?? null : null;

  const draftBase = useMemo<Omit<DraftRequest, "kind" | "tone"> | null>(() => {
    if (!deal) return null;
    const a = deal.analysis;
    return {
      deal: {
        brand: deal.brand,
        contact_name: a?.contact_name ?? null,
        deliverables: deal.deliverables.map((d) => d.task),
        fee_total: deal.fee,
        upfront_amount: upfront,
        balance_amount: balanceDue,
        deadline_text: a?.deadline_text ?? null,
        deadline_date: dealDeadline(deal),
        payment_terms_text: a?.payment_terms_text ?? null,
        usage_rights_text: a?.usage_rights_text ?? null,
        revisions_text: a?.revisions_text ?? null,
      },
      risks,
      missing: a?.practice ? [] : a?.missing ?? [],
    };
  }, [deal, risks, upfront, balanceDue]);

  const saveDraft = useCallback(
    (draft: SavedDraft) => {
      setDeal((d) => {
        if (!d) return d;
        const next = { ...d, draft };
        upsertDeal(next);
        return next;
      });
    },
    []
  );

  /** Asks the planner for a timeline. Returns the steps, or null after setting an error. */
  async function fetchPlan(d: Deal): Promise<PlanStep[] | null> {
    setPlanError(null);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deliverables: d.deliverables.map((x) => x.task), deadline_date: dealDeadline(d) }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(data?.steps)) {
        setPlanError(apiErrorText(data, "Couldn't make the timeline. Try again."));
        return null;
      }
      return data.steps as PlanStep[];
    } catch {
      setPlanError("Couldn't reach Dueflow. Check your connection and try again.");
      return null;
    }
  }

  /** Opens WhatsApp with the acceptance ready, plans the timeline, then goes back to Deals. */
  async function accept() {
    if (!deal || planning) return;
    setPlanning(true);
    const accepted: Deal = { ...deal, status: "active", acceptedOn: today };
    // Saved first: on a phone, WhatsApp takes over the screen and this page may be paused.
    upsertDeal(accepted);
    const whatsapp = acceptWhatsAppLink(deal);
    // Must happen on the tap itself, or the browser blocks it.
    const chat = window.open(whatsapp, "_blank");
    if (chat) chat.opener = null;
    const plan = await fetchPlan(deal);
    setPlanning(false);
    // The deal is accepted even if the timeline failed; it can be made again below.
    const saved = commit({ ...accepted, plan: plan ?? undefined }, deal.status);
    // Stay here if something needs fixing, so the error and Try again are visible.
    if (!plan || !saved) return;
    markAccepted({ id: deal.id, brand: deal.brand, whatsapp });
    router.push("/");
  }

  async function retryPlan() {
    if (!deal || planning) return;
    setPlanning(true);
    const plan = await fetchPlan(deal);
    setPlanning(false);
    if (plan) commit({ ...deal, plan });
  }

  /** Moves the deal to Invoiced with its payment due date, then opens the invoice. */
  function readyToInvoice() {
    if (!deal) return;
    const { dueOn } = buildInvoice(deal, today, today);
    commit({ ...deal, status: "invoiced", invoicedOn: today, paymentDueOn: deal.paymentDueOn ?? dueOn }, deal.status);
    router.push(`/deals/${encodeURIComponent(deal.id)}/invoice`);
  }

  async function copyDraft(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  if (deal === undefined) return null;

  if (deal === null) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-5 md:px-8 md:py-8">
        <BackLink />
        <div className="mt-4 rounded-tile border border-hairline bg-card p-6 shadow-card">
          <h1 className="text-[15px] font-semibold text-ink">We can&apos;t find this deal.</h1>
          <p className="mt-1 text-[14px] text-ink-secondary">It may have been saved in another browser.</p>
        </div>
      </div>
    );
  }

  const late = daysLate(deal, today);
  const p = pill(deal, late);
  const invoice = deal.status === "invoiced" || deal.status === "paid" ? buildInvoice(deal, deal.invoicedOn ?? today, today) : null;
  // Overdue: the scheduled stage, or a polite first reminder on days 1-2 late.
  const stage = invoice && late > 0 ? reminderStage(deal, invoice, today) ?? "late_3" : null;
  const paid = amountPaid(deal);
  const allDone = !!deal.plan?.length && deal.plan.every((s) => s.done);
  const practice = deal.analysis?.practice ?? false;

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto max-w-[1200px] px-4 py-5 md:px-8 md:py-8">
        <BackLink />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] font-semibold leading-tight text-ink">{deal.brand}</h1>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={p.label}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: EASE }}
            >
              <StatusPill tone={p.tone}>{p.label}</StatusPill>
            </motion.span>
          </AnimatePresence>
        </div>
        <p className="mt-1 text-[14px] text-ink-secondary">
          Offered {formatDay(deal.receivedOn)}
          {deal.channel !== "Unknown" && ` on ${deal.channel}`}
          {deal.acceptedOn && `. Accepted ${formatDay(deal.acceptedOn)}`}
        </p>

        <AnimatePresence>
          {movedTo && (
            <motion.p
              role="status"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: EASE }}
              className="mt-3 text-[14px] text-ink"
            >
              Moved to {STATUS_LABEL[movedTo]}.{" "}
              <Link href="/" className="font-semibold text-primary hover:text-primary-hover hover:underline">
                See it on your board
              </Link>
            </motion.p>
          )}
        </AnimatePresence>
        {saveError && (
          <p role="alert" className="mt-3 text-[14px] text-late">
            {saveError}
          </p>
        )}

        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {deal.message ? (
            <OriginalMessage message={deal.message} risks={risks} active={active} onActive={setActive} practice={practice} />
          ) : (
            <section className="rounded-tile border border-hairline bg-card p-5 shadow-card">
              <SectionLabel>Original message</SectionLabel>
              <p className="mt-3 text-[14px] text-ink-secondary">No message saved with this deal.</p>
            </section>
          )}

          <div className="flex flex-col gap-6">
            {/* What to do next, by status */}
            <section className="rounded-tile border border-hairline bg-card p-5 shadow-card">
              {deal.status === "new_offer" && (
                <>
                  <p className="text-[15px] font-semibold text-ink">Happy with the terms?</p>
                  <p className="mt-1 text-[14px] text-ink-secondary">
                    Accept and Dueflow plans your timeline and opens WhatsApp with your reply ready to send. Or ask the brand to fix something first.
                  </p>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <button type="button" onClick={accept} disabled={planning} className={PRIMARY_BTN}>
                      {planning && <Spinner />}
                      {planning ? "Planning your timeline…" : "Accept deal"}
                    </button>
                    <button type="button" onClick={() => setPanelOpen(true)} disabled={planning} className={SECONDARY_BTN}>
                      Negotiate
                    </button>
                  </div>
                </>
              )}

              {deal.status === "active" &&
                (deal.plan?.length ? (
                  <>
                    <Timeline steps={deal.plan} today={today} onChange={(plan) => commit({ ...deal, plan })} />
                    <AnimatePresence>
                      {allDone && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8 }}
                          transition={{ duration: 0.3, ease: EASE }}
                          className="mt-4 flex flex-col gap-3 border-t border-card-border pt-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <p className="text-[14px] text-ink">All done. Time to get paid.</p>
                          <button type="button" onClick={readyToInvoice} className={PRIMARY_BTN}>
                            Ready to invoice
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                ) : (
                  <>
                    <SectionLabel>Timeline</SectionLabel>
                    <p className="mt-3 text-[14px] text-ink-secondary">No timeline yet for this deal.</p>
                    {planError && (
                      <p role="alert" className="mt-2 text-[14px] text-late">
                        {planError}
                      </p>
                    )}
                    <button type="button" onClick={retryPlan} disabled={planning} className={`${PRIMARY_BTN} mt-4`}>
                      {planning && <Spinner />}
                      {planning ? "Planning your timeline…" : planError ? "Try again" : "Make a timeline"}
                    </button>
                  </>
                ))}

              {deal.status === "invoiced" && invoice && (
                <>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className={`text-[15px] font-semibold ${late > 0 ? "text-late" : "text-ink"}`}>
                        {late > 0
                          ? `${deal.brand} owes you ${formatNaira(invoice.balance ?? 0)}. ${late} ${late === 1 ? "day" : "days"} late.`
                          : `Invoiced${deal.invoicedOn ? ` ${formatDay(deal.invoicedOn)}` : ""}.`}
                      </p>
                      <p className="mt-1 text-[14px] text-ink-secondary">
                        {invoice.number}. Payment due {formatDay(invoice.dueOn)}.
                      </p>
                    </div>
                    <Link href={`/deals/${encodeURIComponent(deal.id)}/invoice`} className={SECONDARY_BTN}>
                      View invoice
                    </Link>
                  </div>
                  <CheckPaystack
                    deal={deal}
                    today={today}
                    className="mt-4"
                    onPaid={(updated) => {
                      setDeal(updated);
                      setMovedTo("paid");
                    }}
                  />
                  {stage && stage !== "paid" && invoice.balance !== null && invoice.balance > 0 && (
                    <ReminderDraft
                      stage={stage}
                      invoice={{ number: invoice.number, brand: deal.brand, balance: invoice.balance, dueOn: invoice.dueOn }}
                      whatsapp={deal.brandWhatsApp ?? null}
                    />
                  )}
                </>
              )}

              {deal.status === "paid" && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[15px] font-semibold text-ink">Paid in full. Nice one.</p>
                    <PaystackConfirmed deal={deal} className="mt-1" />
                  </div>
                  <Link href={`/deals/${encodeURIComponent(deal.id)}/invoice`} className={SECONDARY_BTN}>
                    View invoice
                  </Link>
                </div>
              )}
            </section>

            <section className="rounded-tile border border-hairline bg-card p-5 shadow-card">
              <SectionLabel>Deliverables</SectionLabel>
              {deal.deliverables.length ? (
                <ul className="mt-3 flex flex-col divide-y divide-hairline">
                  {deal.deliverables.map((d, i) => (
                    <li key={i} className="flex items-baseline justify-between gap-3 py-2 text-[14px]">
                      <span className="text-ink">{d.task}</span>
                      <span className="whitespace-nowrap text-ink-secondary">
                        {d.due ? `Due ${formatDay(d.due)}` : "No date"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-[14px] text-ink-secondary">None listed.</p>
              )}

              <SectionLabel className="mt-6">Money</SectionLabel>
              <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Money label="Fee" value={deal.fee} />
                <Money label="Upfront" value={upfront} />
                <Money label="Balance" value={balanceDue} />
                <Money label="Paid so far" value={paid} green={paid > 0} />
              </dl>

              <SectionLabel className="mt-6">Contact</SectionLabel>
              <dl className="mt-3 grid grid-cols-1 gap-3 text-[14px] sm:grid-cols-2">
                <div>
                  <dt className="text-[13px] text-ink-secondary">WhatsApp</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {deal.brandWhatsApp ? (
                      <a
                        href={`https://wa.me/${deal.brandWhatsApp}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-primary hover:underline"
                      >
                        {formatWhatsApp(deal.brandWhatsApp)}
                      </a>
                    ) : (
                      <span className="text-ink-secondary">Not saved</span>
                    )}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[13px] text-ink-secondary">Email</dt>
                  <dd className="mt-0.5 truncate font-medium text-ink">
                    {deal.brandEmail ? (
                      <a href={`mailto:${deal.brandEmail}`} className="hover:text-primary hover:underline">
                        {deal.brandEmail}
                      </a>
                    ) : (
                      <span className="text-ink-secondary">Not saved</span>
                    )}
                  </dd>
                </div>
              </dl>
            </section>

            {(deal.status === "new_offer" || risks.length > 0) && (
              <RiskCards risks={risks} active={active} onActive={setActive} practice={practice} />
            )}

            {deal.draft && (
              <section>
                <SectionLabel>Saved reply</SectionLabel>
                <div className="mt-3 rounded-card border border-hairline bg-card p-4 shadow-card">
                  <p className="text-[13px] text-ink-secondary">
                    {deal.draft.kind === "accept" ? "Accept reply" : "Negotiation reply"}, {TONE_LABEL[deal.draft.tone]}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-ink">{deal.draft.message}</p>
                  <DraftLabel practice={deal.draft.practice === true} className="mt-2" />
                  <button
                    type="button"
                    onClick={() => copyDraft(deal.draft!.message)}
                    className="mt-3 rounded-xl border border-card-border px-3 py-1.5 text-[13px] font-semibold text-ink transition-colors duration-200 hover:bg-app"
                  >
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>

      {draftBase && deal.status === "new_offer" && (
        <NegotiatePanel
          open={panelOpen}
          onClose={closePanel}
          brand={deal.brand}
          base={draftBase}
          defaultTone={deal.analysis?.language === "pidgin" ? "pidgin" : "professional"}
          onDraft={saveDraft}
          whatsapp={deal.brandWhatsApp ?? null}
          email={deal.brandEmail ?? null}
        />
      )}
    </MotionConfig>
  );
}

function BackLink() {
  return <Back>Back to Deals</Back>;
}

function Money({ label, value, green = false }: { label: string; value: number | null; green?: boolean }) {
  return (
    <div>
      <dt className="text-[13px] text-ink-secondary">{label}</dt>
      <dd
        className={`mt-0.5 ${
          value === null ? "text-[13px] font-medium text-clarify" : `text-[18px] font-semibold ${green ? "text-primary" : "text-ink"}`
        }`}
      >
        {value === null ? "Not stated" : formatNaira(value)}
      </dd>
    </div>
  );
}
