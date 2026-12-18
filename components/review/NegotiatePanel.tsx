"use client";

import { apiErrorText } from "@/lib/api-error";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Risk } from "@/lib/analysis-types";
import { DRAFT_TONES, TONE_LABEL, type DraftKind, type DraftRequest, type DraftResult, type DraftTone, type SavedDraft } from "@/lib/draft-types";
import SectionLabel from "../SectionLabel";
import Spinner from "../Spinner";
import DraftLabel from "../DraftLabel";
import TypedText from "../TypedText";

const EASE = [0.22, 1, 0.36, 1] as const;
const CLIENT_TIMEOUT_MS = 30_000;

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; result: DraftResult & { practice: boolean } };

type Props = {
  open: boolean;
  onClose: () => void;
  brand: string | null;
  /** Deal, risks and missing items, as edited on the review page. */
  base: Omit<DraftRequest, "kind" | "tone">;
  defaultTone: DraftTone;
  onDraft: (draft: SavedDraft) => void;
  /** Brand's number normalised for wa.me, or null. */
  whatsapp: string | null;
  email: string | null;
  /** Shows "Add their number" when given and there's no number. */
  onAddNumber?: () => void;
};

export default function NegotiatePanel({ open, onClose, brand, base, defaultTone, onDraft, whatsapp, email, onAddNumber }: Props) {
  const [kind, setKind] = useState<DraftKind>("negotiate");
  const [tone, setTone] = useState<DraftTone>(defaultTone);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const draftedFor = useRef<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const baseKey = JSON.stringify(base);

  const generate = useCallback(
    async (k: DraftKind, t: DraftTone) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
      draftedFor.current = baseKey;
      setStatus({ kind: "loading" });
      setCopied(false);

      try {
        const res = await fetch("/api/draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...base, kind: k, tone: t }),
          signal: controller.signal,
        });
        const data = (await res.json().catch(() => null)) as (DraftResult & { error?: string; practice?: boolean }) | null;
        if (controller !== abortRef.current) return; // A newer request replaced this one.
        if (!res.ok || !data?.message) {
          setStatus({ kind: "error", message: apiErrorText(data, "Couldn't write a reply right now. Try again.") });
          return;
        }
        const result = { message: data.message, addresses: data.addresses ?? [], practice: data.practice === true };
        setStatus({ kind: "done", result });
        onDraft({ ...result, kind: k, tone: t, createdAt: new Date().toISOString() });
      } catch (err) {
        if (controller !== abortRef.current) return;
        setStatus({
          kind: "error",
          message: (err as Error).name === "AbortError" ? "Writing the reply took too long. Try again." : "Couldn't reach Dueflow. Check your connection and try again.",
        });
      } finally {
        clearTimeout(timer);
      }
    },
    [base, baseKey, onDraft]
  );

  // Draft on open, and again if the deal was edited since the last draft.
  useEffect(() => {
    if (open && draftedFor.current !== baseKey) generate(kind, tone);
  }, [open, baseKey, generate, kind, tone]);

  // Escape closes; the page behind doesn't scroll while the panel is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const result = status.kind === "done" ? status.result : null;
  const loading = status.kind === "loading";

  function chooseTone(t: DraftTone) {
    if (t === tone && status.kind !== "error") return;
    setTone(t);
    generate(kind, t);
  }

  function switchKind(k: DraftKind) {
    setKind(k);
    generate(k, tone);
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.message);
    } catch {
      const el = document.createElement("textarea");
      el.value = result.message;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const riskFor = (title: string): Risk | undefined => base.risks.find((r) => r.title === title);

  const text = result ? encodeURIComponent(result.message) : "";
  // With a number, wa.me opens that exact chat; without one, WhatsApp asks which chat.
  const whatsappHref = result ? (whatsapp ? `https://wa.me/${whatsapp}?text=${text}` : `https://wa.me/?text=${text}`) : undefined;
  const subject = brand ? `About the ${brand} offer` : "About your offer";
  const mailHref = result && email ? `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${text}` : undefined;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="overlay"
            className="fixed inset-0 z-40 bg-[#111111]/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.aside
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="negotiate-title"
            className="fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-card shadow-panel sm:w-[460px]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <header className="flex items-start justify-between gap-4 border-b border-card-border px-5 py-4">
              <div>
                <h2 id="negotiate-title" className="text-[18px] font-semibold text-ink">
                  Reply to {brand || "the brand"}
                </h2>
                <p className="text-[13px] text-ink-secondary">
                  {kind === "negotiate" ? "Asks about what's worth clarifying." : "Accepts the deal as it is."} Read it before you send.
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                className="rounded-xl px-2 py-1 text-[14px] font-medium text-ink-secondary transition-colors duration-200 hover:bg-app hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Close
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <div role="radiogroup" aria-label="Tone" className="grid grid-cols-4 gap-1 rounded-xl bg-app p-1">
                {DRAFT_TONES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={tone === t}
                    disabled={loading && tone === t}
                    onClick={() => chooseTone(t)}
                    className={`rounded-md px-2 py-1.5 text-[13px] font-semibold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      tone === t ? "bg-card text-ink shadow-card" : "text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {TONE_LABEL[t]}
                  </button>
                ))}
              </div>

              <div className="mt-4 min-h-[180px] rounded-card border border-hairline bg-card p-4 text-[15px] leading-relaxed text-ink" aria-live="polite">
                {status.kind === "loading" || status.kind === "idle" ? (
                  <p className="flex items-center gap-2 text-[14px] text-ink-secondary">
                    <Spinner /> Writing your reply…
                  </p>
                ) : status.kind === "error" ? (
                  <div role="alert" className="rounded-xl bg-late-soft px-3 py-2.5">
                    <p className="text-[14px] font-medium text-late">{status.message}</p>
                    <button
                      type="button"
                      onClick={() => generate(kind, tone)}
                      className="mt-2 rounded-xl border border-late px-3 py-1 text-[13px] font-semibold text-late transition-colors duration-200 hover:bg-card"
                    >
                      Try again
                    </button>
                  </div>
                ) : (
                  <TypedText key={status.result.message} text={status.result.message} />
                )}
              </div>
              {result && <DraftLabel practice={result.practice} className="mt-2" />}

              {result && (
                <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE }} className="mt-5">
                  <SectionLabel>This reply asks about:</SectionLabel>
                  {kind === "accept" ? (
                    <p className="mt-2 text-[14px] text-ink-secondary">Nothing. It accepts the deal as it is.</p>
                  ) : result.addresses.length === 0 ? (
                    <p className="mt-2 text-[14px] text-ink-secondary">None of the flagged risks.</p>
                  ) : (
                    <ul className="mt-2 flex flex-col gap-1.5">
                      {result.addresses.map((title) => (
                        <li key={title} className="flex items-center gap-2 text-[14px] text-ink">
                          <span
                            aria-hidden="true"
                            className={`h-2 w-2 shrink-0 rounded-full ${riskFor(title)?.severity === "high" ? "bg-[#B91C1C]" : "bg-[#B45309]"}`}
                          />
                          {title}
                        </li>
                      ))}
                    </ul>
                  )}
                </motion.section>
              )}
            </div>

            <footer className="border-t border-card-border px-5 py-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copy}
                  disabled={!result}
                  className="rounded-xl border border-card-border bg-card px-4 py-2 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-disabled={!result}
                  className={`rounded-xl bg-primary px-4 py-2 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                    result ? "" : "pointer-events-none opacity-50"
                  }`}
                >
                  {whatsapp ? "Open in WhatsApp" : "Open WhatsApp (choose chat)"}
                </a>
                {email && (
                  <a
                    href={mailHref}
                    aria-disabled={!result}
                    className={`rounded-xl border border-card-border bg-card px-4 py-2 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      result ? "" : "pointer-events-none opacity-50"
                    }`}
                  >
                    Send by email
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => generate(kind, tone)}
                  disabled={loading}
                  className="rounded-xl px-4 py-2 text-[14px] font-semibold text-ink-secondary transition-colors duration-200 hover:bg-app hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Try again
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                <button
                  type="button"
                  onClick={() => switchKind(kind === "negotiate" ? "accept" : "negotiate")}
                  disabled={loading}
                  className="text-[13px] font-medium text-ink-secondary underline underline-offset-2 transition-colors duration-200 hover:text-ink disabled:opacity-50"
                >
                  {kind === "negotiate" ? "Accept as is" : "Negotiate instead"}
                </button>
                {!whatsapp && onAddNumber && (
                  <button
                    type="button"
                    onClick={onAddNumber}
                    className="text-[13px] font-medium text-ink-secondary underline underline-offset-2 transition-colors duration-200 hover:text-ink"
                  >
                    Add their number
                  </button>
                )}
              </div>
            </footer>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
