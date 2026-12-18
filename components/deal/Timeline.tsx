"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { daysBetween, formatDay } from "@/lib/dates";
import { plural } from "@/lib/deals";
import type { PlanStep } from "@/lib/plan-types";
import SectionLabel from "../SectionLabel";

const EASE = [0.22, 1, 0.36, 1] as const;
const LINK_RE = /^https?:\/\/[^\s/]+\.[^\s]+$/i;

type Props = {
  steps: PlanStep[];
  today: string;
  onChange: (steps: PlanStep[]) => void;
};

/** The delivery timeline: tick steps off, overdue ones in red, the Post step needs the live link. */
export default function Timeline({ steps, today, onChange }: Props) {
  // The Post step whose link box is open, its text, and any error.
  const [linkFor, setLinkFor] = useState<string | null>(null);
  const [linkText, setLinkText] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);

  const done = steps.filter((s) => s.done).length;
  const pct = steps.length ? Math.round((done / steps.length) * 100) : 0;

  function setStep(id: string, patch: Partial<PlanStep>) {
    onChange(steps.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function toggle(step: PlanStep) {
    if (step.done) {
      setStep(step.id, { done: false, doneOn: undefined });
      return;
    }
    if (step.needsLink && !step.link) {
      setLinkFor(step.id);
      setLinkText("");
      setLinkError(null);
      return;
    }
    setStep(step.id, { done: true, doneOn: today });
  }

  function saveLink(step: PlanStep) {
    const link = linkText.trim();
    if (!LINK_RE.test(link)) {
      setLinkError("Paste the full link to the post, starting with https://");
      return;
    }
    setStep(step.id, { done: true, doneOn: today, link });
    setLinkFor(null);
    setLinkError(null);
  }

  return (
    <section aria-labelledby="timeline-label">
      <div className="flex items-baseline justify-between gap-3">
        <SectionLabel>
          <span id="timeline-label">Timeline</span>
        </SectionLabel>
        <span className="text-[13px] font-medium text-ink-secondary">
          {done} of {steps.length} done
        </span>
      </div>

      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-app"
        role="progressbar"
        aria-label="Timeline progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <motion.div
          className="h-full rounded-full bg-primary"
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.4, ease: EASE }}
        />
      </div>

      <ol className="mt-4 flex flex-col gap-2">
        {steps.map((step) => {
          const late = !step.done ? Math.max(0, daysBetween(step.due, today)) : 0;
          const open = linkFor === step.id && !step.done;
          return (
            <li
              key={step.id}
              className={`rounded-card border bg-card px-4 py-3 transition-colors duration-200 ${
                late > 0 ? "border-[#b91c1c]" : "border-card-border"
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={step.done}
                  aria-label={step.done ? `Untick ${step.title}` : `Tick ${step.title}`}
                  onClick={() => toggle(step)}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                    step.done
                      ? "border-primary bg-primary"
                      : late > 0
                        ? "border-[#b91c1c] bg-card"
                        : "border-[#cbd5e1] bg-card hover:border-primary"
                  }`}
                >
                  <AnimatePresence initial={false}>
                    {step.done && (
                      <motion.svg
                        key="tick"
                        viewBox="0 0 16 16"
                        className="h-3.5 w-3.5 text-white"
                        initial={{ opacity: 0, scale: 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.6 }}
                        transition={{ duration: 0.18, ease: EASE }}
                        aria-hidden="true"
                      >
                        <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      </motion.svg>
                    )}
                  </AnimatePresence>
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span
                      className={`text-[14px] font-medium transition-colors duration-200 ${
                        step.done ? "text-ink-secondary line-through" : "text-ink"
                      }`}
                    >
                      {step.title}
                    </span>
                    <span
                      className={`whitespace-nowrap text-[13px] ${
                        late > 0 ? "font-semibold text-[#b91c1c]" : "text-ink-secondary"
                      }`}
                    >
                      {formatDay(step.due)}
                      {late > 0 && `, ${plural(late, "day")} late`}
                    </span>
                  </div>
                  {step.needsLink && !step.done && !open && (
                    <p className="mt-0.5 text-[13px] text-ink-secondary">Add the live post link to tick this.</p>
                  )}
                  {step.link && (
                    <a
                      href={step.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 block truncate text-[13px] font-medium text-primary hover:text-primary-hover hover:underline"
                    >
                      {step.link}
                    </a>
                  )}

                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.form
                        key="link"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24, ease: EASE }}
                        className="overflow-hidden"
                        noValidate
                        onSubmit={(e) => {
                          e.preventDefault();
                          saveLink(step);
                        }}
                      >
                        <label htmlFor={`link-${step.id}`} className="mt-3 block text-[13px] font-medium text-ink">
                          Live post link
                        </label>
                        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                          <input
                            id={`link-${step.id}`}
                            type="url"
                            inputMode="url"
                            autoFocus
                            value={linkText}
                            onChange={(e) => {
                              setLinkText(e.target.value);
                              setLinkError(null);
                            }}
                            placeholder="https://www.instagram.com/reel/..."
                            aria-invalid={linkError ? true : undefined}
                            aria-describedby={linkError ? `link-error-${step.id}` : undefined}
                            className={`min-w-0 flex-1 rounded-lg border bg-card px-3 py-2 text-[14px] text-ink outline-none transition-colors duration-200 placeholder:text-[#9ca3af] focus:border-primary ${
                              linkError ? "border-[#b91c1c]" : "border-card-border"
                            }`}
                          />
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              className="rounded-lg bg-primary px-3.5 py-2 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover"
                            >
                              Save and tick
                            </button>
                            <button
                              type="button"
                              onClick={() => setLinkFor(null)}
                              className="rounded-lg border border-card-border px-3.5 py-2 text-[14px] font-medium text-ink-secondary transition-colors duration-200 hover:text-ink"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                        {linkError && (
                          <p id={`link-error-${step.id}`} role="alert" className="mt-1.5 text-[13px] text-[#b91c1c]">
                            {linkError}
                          </p>
                        )}
                      </motion.form>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
