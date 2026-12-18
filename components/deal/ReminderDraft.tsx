"use client";

import { apiErrorText } from "@/lib/api-error";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { DRAFT_TONES, TONE_LABEL, type DraftTone } from "@/lib/draft-types";
import { formatNaira } from "@/lib/format";
import type { ReminderRequest } from "@/lib/payments-types";
import { STAGE_LABEL } from "@/lib/reminders";
import Spinner from "../Spinner";
import DraftLabel from "../DraftLabel";
import TypedText from "../TypedText";

const EASE = [0.22, 1, 0.36, 1] as const;

type Props = {
  stage: ReminderRequest["stage"];
  invoice: ReminderRequest["invoice"];
  /** Brand's number normalised for wa.me, or null. */
  whatsapp: string | null;
};

type Status = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string } | { kind: "done"; message: string; practice: boolean };

/** "Draft reminder" for an overdue deal: tone choice, typed-out reminder, Copy and WhatsApp. */
export default function ReminderDraft({ stage, invoice, whatsapp }: Props) {
  const [tone, setTone] = useState<DraftTone>("friendly");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [copied, setCopied] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function draft(t: DraftTone) {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setTone(t);
    setCopied(false);
    setStatus({ kind: "loading" });
    try {
      const res = await fetch("/api/reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ stage, tone: t, invoice }),
      });
      const data = await res.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!res.ok || typeof data?.message !== "string") {
        setStatus({ kind: "error", message: apiErrorText(data, "Couldn't write a reminder right now. Try again.") });
        return;
      }
      setStatus({ kind: "done", message: data.message, practice: data.practice === true });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setStatus({ kind: "error", message: "Couldn't reach Dueflow. Check your connection and try again." });
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  const message = status.kind === "done" ? status.message : null;
  const text = message ? encodeURIComponent(message) : "";
  const whatsappHref = whatsapp ? `https://wa.me/${whatsapp}?text=${text}` : `https://wa.me/?text=${text}`;

  return (
    <div className="mt-4 border-t border-card-border pt-4">
      {status.kind === "idle" ? (
        <button
          type="button"
          onClick={() => draft(tone)}
          className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover"
        >
          Draft reminder
        </button>
      ) : (
        <>
          <p className="text-[13px] text-ink-secondary">
            {STAGE_LABEL[stage]} for {formatNaira(invoice.balance)}
          </p>
          <div role="radiogroup" aria-label="Reminder tone" className="mt-2 grid grid-cols-4 gap-1 rounded-xl bg-app p-1">
            {DRAFT_TONES.map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={tone === t}
                disabled={status.kind === "loading" && tone === t}
                onClick={() => draft(t)}
                className={`rounded-md px-2 py-1.5 text-[13px] font-semibold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  tone === t ? "bg-card text-ink shadow-card" : "text-ink-secondary hover:text-ink"
                }`}
              >
                {TONE_LABEL[t]}
              </button>
            ))}
          </div>

          <div className="mt-3 min-h-[96px] rounded-card border border-hairline bg-card p-4 text-[15px] leading-relaxed text-ink" aria-live="polite">
            {status.kind === "loading" ? (
              <p className="flex items-center gap-2 text-[14px] text-ink-secondary">
                <Spinner /> Writing the reminder…
              </p>
            ) : status.kind === "error" ? (
              <div role="alert" className="rounded-xl bg-late-soft px-3 py-2.5">
                <p className="text-[14px] font-medium text-late">{status.message}</p>
                <button type="button" onClick={() => draft(tone)} className="mt-1 text-[14px] font-semibold text-late underline">
                  Try again
                </button>
              </div>
            ) : (
              message && <TypedText key={message} text={message} />
            )}
          </div>

          {status.kind === "done" && <DraftLabel practice={status.practice} className="mt-2" />}
          <AnimatePresence>
            {message && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: EASE }}
                className="mt-3 flex flex-col gap-2 sm:flex-row"
              >
                <button
                  type="button"
                  onClick={() => copy(message)}
                  className="rounded-xl border border-card-border bg-card px-4 py-2 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl bg-primary px-4 py-2 text-center text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover"
                >
                  {whatsapp ? "Open in WhatsApp" : "Open WhatsApp (choose chat)"}
                </a>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}
