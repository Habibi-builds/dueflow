"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { DealAnalysis } from "@/lib/analysis-types";
import { SAMPLE_BRIEF } from "@/lib/sample-deals";
import { apiErrorText } from "@/lib/api-error";
import { setPendingReview } from "@/lib/store";
import Spinner from "./Spinner";

const CHIPS = ["WhatsApp", "Instagram", "Email", "Pidgin works"];
const EASE = [0.22, 1, 0.36, 1] as const;
// A little longer than the server's 25s limit, so the server's own message usually wins.
const CLIENT_TIMEOUT_MS = 30_000;

type State = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string };

/** bare: no card around it (inside the New deal sheet). idPrefix keeps the field id unique. */
export default function PastePanel({ bare = false, idPrefix }: { bare?: boolean; idPrefix?: string } = {}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const ref = useRef<HTMLTextAreaElement>(null);
  const loading = state.kind === "loading";

  async function analyze() {
    const message = text.trim();
    if (!message) {
      setState({ kind: "error", message: "Paste a brand's message first, or tap Try a sample." });
      ref.current?.focus();
      return;
    }

    setState({ kind: "loading" });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: message }),
        signal: controller.signal,
      });
      const data = (await res.json().catch(() => null)) as (DealAnalysis & { error?: string }) | null;

      if (!res.ok || !data) {
        setState({ kind: "error", message: apiErrorText(data, "Couldn't read the message right now. Try again.") });
        return;
      }
      if (!setPendingReview({ message, analysis: data })) {
        setState({ kind: "error", message: "Your browser blocked saving the result. Turn off private mode and try again." });
        return;
      }
      router.push("/deals/review");
    } catch (err) {
      setState({
        kind: "error",
        message:
          (err as Error).name === "AbortError"
            ? "Reading the chat took too long. Try again."
            : "Couldn't reach Dueflow. Check your connection and try again.",
      });
    } finally {
      clearTimeout(timer);
    }
  }

  const fieldId = idPrefix ? `${idPrefix}-brand-message` : "brand-message";
  const body = (
    <>
      <label htmlFor={fieldId} className="block text-[15px] font-semibold text-ink">
        Paste a brand&apos;s message
      </label>
      <p className="mt-1 text-[13px] text-ink-secondary">
        Dueflow reads it, flags what to clarify before you accept, and drafts your reply.
      </p>
      <textarea
        id={fieldId}
        ref={ref}
        rows={4}
        value={text}
        readOnly={loading}
        onChange={(e) => {
          setText(e.target.value);
          if (state.kind === "error") setState({ kind: "idle" });
        }}
        placeholder={SAMPLE_BRIEF}
        className="mt-3 min-h-[132px] w-full resize-y rounded-xl border border-card-border bg-app px-4 py-3 text-[16px] leading-relaxed text-ink outline-none transition-colors duration-200 placeholder:text-ink-muted focus:border-primary focus:bg-card read-only:opacity-70 md:text-[15px]"
      />
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Works with">
        {CHIPS.map((c) => (
          <li key={c} className="rounded-full bg-quiet px-2.5 py-1 text-[12px] font-medium text-ink-secondary">
            {c}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            setText(SAMPLE_BRIEF);
            setState({ kind: "idle" });
            ref.current?.focus();
          }}
          className="h-11 flex-1 rounded-xl border border-card-border bg-card px-4 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
        >
          Try a sample
        </button>
        <button
          type="button"
          onClick={analyze}
          disabled={loading}
          aria-busy={loading}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-wait disabled:hover:bg-primary sm:ml-auto sm:flex-none"
        >
          {loading ? (
            <>
              <Spinner />
              Reading the chat…
            </>
          ) : (
            "Analyze deal"
          )}
        </button>
      </div>
      <div aria-live="polite">
        <AnimatePresence>
          {state.kind === "error" && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-late-soft px-4 py-2.5"
            >
              <p className="text-[14px] font-medium text-late">{state.message}</p>
              {text.trim() && (
                <button
                  type="button"
                  onClick={analyze}
                  className="rounded-xl border border-late px-3 py-1 text-[13px] font-semibold text-late transition-colors duration-200 hover:bg-card focus:outline-none focus-visible:ring-2 focus-visible:ring-late"
                >
                  Try again
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );

  if (bare) return body;
  return <section className="rounded-tile border border-hairline bg-card p-5 shadow-card">{body}</section>;
}
