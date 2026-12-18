"use client";

import { motion, MotionConfig } from "framer-motion";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatShortDate } from "@/lib/dates";
import { plural } from "@/lib/deals";
import { formatNaira } from "@/lib/format";
import { invoiceRows, invoiceTotals, type InvoiceRow } from "@/lib/invoice-list";
import { getSampleDeals, type Deal } from "@/lib/sample-deals";
import { loadUserDeals, mergeDeals } from "@/lib/store";
import StatTiles from "../StatTiles";
import StatusPill, { type PillTone } from "../StatusPill";

const EASE = [0.22, 1, 0.36, 1] as const;

function pill(r: InvoiceRow): { tone: PillTone; label: string } {
  if (r.status === "paid") return { tone: "paid", label: "Paid" };
  if (r.status === "late") return { tone: "overdue", label: `${plural(r.daysLate, "day")} late` };
  return { tone: "waiting", label: "Due" };
}

const money = (n: number | null) => (n === null ? "Fee not set" : formatNaira(n));

/** Every invoiced and paid deal (samples plus saved), newest problems first. */
export default function InvoicesView({ today, sampleDay }: { today: string; sampleDay: string }) {
  const sample = useMemo(() => getSampleDeals(sampleDay), [sampleDay]);
  const [userDeals, setUserDeals] = useState<Deal[]>([]);
  useEffect(() => setUserDeals(loadUserDeals()), []);

  const rows = useMemo(() => invoiceRows(mergeDeals(sample, userDeals), today), [sample, userDeals, today]);

  return (
    <MotionConfig reducedMotion="user">
      <StatTiles stats={invoiceTotals(rows)} />

      {rows.length === 0 ? (
        <div className="mt-6 rounded-tile border border-card-border bg-card p-6 shadow-card">
          <p className="text-[15px] font-semibold text-ink">No invoices yet.</p>
          <p className="mt-1 text-[14px] text-ink-secondary">
            Finish a deal&apos;s timeline and tap Ready to invoice. It shows up here.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover"
          >
            Go to Deals
          </Link>
        </div>
      ) : (
        <section aria-label="Invoices" className="mt-6 overflow-hidden rounded-tile border border-card-border bg-card shadow-card">
          {/* Column labels, desktop only. Rows stack on mobile. */}
          <div className="hidden grid-cols-[110px_minmax(0,1fr)_130px_100px_100px_120px] gap-4 border-b border-card-border px-5 py-3 text-[13px] font-semibold uppercase tracking-[.6px] text-ink-secondary md:grid">
            <span>Invoice</span>
            <span>Brand</span>
            <span className="text-right">Amount</span>
            <span>Issued</span>
            <span>Due</span>
            <span className="text-right">Status</span>
          </div>
          <motion.ul
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.05 } } }}
            className="divide-y divide-card-border"
          >
            {rows.map((r) => {
              const p = pill(r);
              return (
                <motion.li
                  key={r.id}
                  variants={{ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0, transition: { duration: 0.24, ease: EASE } } }}
                >
                  <Link
                    href={`/deals/${encodeURIComponent(r.id)}/invoice`}
                    aria-label={`${r.number}, ${r.brand}, ${money(r.amount)}, ${p.label}. Open invoice`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 px-5 py-4 transition-colors duration-200 hover:bg-app focus:outline-none focus-visible:bg-app md:grid-cols-[110px_minmax(0,1fr)_130px_100px_100px_120px] md:items-center"
                  >
                    <span className="order-1 truncate text-[15px] font-semibold text-ink md:order-2">{r.brand}</span>
                    <span className="order-2 justify-self-end md:order-6">
                      <StatusPill tone={p.tone}>{p.label}</StatusPill>
                    </span>
                    <span className="order-3 text-[13px] text-ink-secondary md:order-1 md:text-[14px] md:font-medium md:text-ink">{r.number}</span>
                    <span
                      className={`order-4 justify-self-end text-[15px] font-bold tabular-nums md:order-3 ${
                        r.status === "late" ? "text-[#b91c1c]" : r.status === "paid" ? "text-primary" : "text-ink"
                      }`}
                    >
                      {money(r.amount)}
                    </span>
                    <span className="order-5 col-span-2 text-[13px] text-ink-secondary md:order-4 md:col-span-1 md:text-[14px]">
                      <span className="md:hidden">Issued </span>
                      {formatShortDate(r.issuedOn)}
                      <span className="md:hidden">
                        {" "}
                        · {r.status === "paid" ? (r.paidOn ? `Paid ${formatShortDate(r.paidOn)}` : "Paid") : `Due ${formatShortDate(r.dueOn)}`}
                      </span>
                    </span>
                    <span className="order-6 hidden text-[14px] text-ink-secondary md:order-5 md:block">
                      {formatShortDate(r.dueOn)}
                    </span>
                  </Link>
                </motion.li>
              );
            })}
          </motion.ul>
        </section>
      )}
    </MotionConfig>
  );
}
