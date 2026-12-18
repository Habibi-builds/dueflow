"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatDay } from "@/lib/dates";
import { getDemoDate, setDemoDate } from "@/lib/demo-date";
import { SAMPLE_PROFILE } from "@/lib/invoice";
import SectionLabel from "../SectionLabel";
import StatusPill from "../StatusPill";

const EASE = [0.22, 1, 0.36, 1] as const;
const SECONDARY_BTN =
  "rounded-lg border border-card-border bg-card px-4 py-2 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app disabled:opacity-50";

/** Clears every Dueflow key in this browser (saved deals, reviews, pretend date). */
function clearDemoData() {
  for (const store of [window.localStorage, window.sessionStorage]) {
    try {
      Object.keys(store)
        .filter((k) => k.startsWith("dueflow."))
        .forEach((k) => store.removeItem(k));
    } catch {
      /* storage blocked */
    }
  }
  setDemoDate(null);
}

export default function SettingsView({ realToday }: { realToday: string }) {
  const router = useRouter();
  const [demo, setDemo] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [confirming, setConfirming] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setDemo(getDemoDate());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!confirming) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setConfirming(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirming]);

  function changeDate(value: string | null) {
    if (!setDemoDate(value)) {
      setFeedback("Couldn't save that date. Check it and try again.");
      return;
    }
    setDemo(value);
    setFeedback(value ? `Pretending today is ${formatDay(value)}. The whole app uses this date.` : "Back to the real date.");
    router.refresh();
  }

  function resetDemo() {
    clearDemoData();
    window.location.reload();
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <section className="rounded-tile border border-card-border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between gap-3">
            <SectionLabel>Your profile</SectionLabel>
            <StatusPill tone="neutral">Sample</StatusPill>
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-4 text-[14px] sm:grid-cols-3">
            <div>
              <dt className="text-[13px] text-ink-secondary">Name</dt>
              <dd className="mt-0.5 font-medium text-ink">{SAMPLE_PROFILE.name}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-ink-secondary">Bank</dt>
              <dd className="mt-0.5 font-medium text-ink">{SAMPLE_PROFILE.bank}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-ink-secondary">Account number</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-ink">{SAMPLE_PROFILE.account}</dd>
            </div>
          </dl>
          <p className="mt-4 text-[13px] text-ink-secondary">
            Read only. This made-up profile goes on every invoice. The bank details are fake.
          </p>
        </section>

        <section className="rounded-tile border border-card-border bg-card p-5 shadow-card">
          <SectionLabel>Demo controls</SectionLabel>
          <label htmlFor="settings-demo-date" className="mt-4 block text-[14px] font-semibold text-ink">
            Pretend today is
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              id="settings-demo-date"
              type="date"
              disabled={!ready}
              value={demo ?? realToday}
              onChange={(e) => e.target.value && changeDate(e.target.value)}
              className="rounded-lg border border-card-border bg-card px-3 py-2 text-[14px] text-ink outline-none transition-colors duration-200 focus:border-primary"
            />
            <button type="button" disabled={!ready || !demo} onClick={() => changeDate(null)} className={SECONDARY_BTN}>
              Use real date
            </button>
          </div>
          <p className="mt-2 text-[13px] text-ink-secondary">
            Move the date forward to see late payments, overdue steps and firmer reminders. Sample due dates stay fixed.
          </p>

          <div className="mt-5 border-t border-card-border pt-5">
            <p className="text-[14px] font-semibold text-ink">Reset demo data</p>
            <p className="mt-1 text-[13px] text-ink-secondary">
              Removes deals you saved, changes to sample deals and the pretend date from this browser.
            </p>
            <button
              type="button"
              disabled={!ready}
              onClick={() => setConfirming(true)}
              className="mt-3 rounded-lg border border-[#b91c1c] bg-card px-4 py-2 text-[14px] font-semibold text-[#b91c1c] transition-colors duration-200 hover:bg-[#fee2e2] disabled:opacity-50"
            >
              Reset demo data
            </button>
          </div>
          <p role="status" className="mt-3 min-h-[20px] text-[13px] text-ink-secondary">
            {feedback}
          </p>
        </section>

        <section className="rounded-tile border border-card-border bg-card p-5 shadow-card lg:col-span-2">
          <SectionLabel>About</SectionLabel>
          <p className="mt-3 text-[15px] text-ink">
            Dueflow reads a brand&apos;s message, flags what to clarify, drafts your replies, tracks the work and chases the
            payment.
          </p>
          <p className="mt-2 text-[14px] font-medium text-[#92400e]">AI can make mistakes. Check before you send.</p>
        </section>
      </div>

      <AnimatePresence>
        {confirming && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/40 px-5"
            onClick={() => setConfirming(false)}
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="reset-title"
              aria-describedby="reset-body"
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.24, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[420px] rounded-tile border border-card-border bg-card p-5 shadow-panel"
            >
              <h2 id="reset-title" className="text-[17px] font-bold text-ink">
                Reset demo data?
              </h2>
              <p id="reset-body" className="mt-2 text-[14px] text-ink-secondary">
                Your saved deals, changes to sample deals and the pretend date will be cleared from this browser. This
                can&apos;t be undone.
              </p>
              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button ref={cancelRef} type="button" onClick={() => setConfirming(false)} className={SECONDARY_BTN}>
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={resetDemo}
                  className="rounded-lg bg-[#b91c1c] px-4 py-2 text-[14px] font-semibold text-white transition-colors duration-200 hover:opacity-90"
                >
                  Reset and reload
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
