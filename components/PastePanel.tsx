"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { DealAnalysis } from "@/lib/analysis-types";
import { SAMPLE_BRIEF } from "@/lib/sample-deals";
import { setPendingReview } from "@/lib/store";
import Spinner from "./Spinner";

const CHIPS = ["WhatsApp", "Instagram", "Email", "Pidgin works"];
const EASE = [0.22, 1, 0.36, 1] as const;
// A little longer than the server's 25s limit, so the server's own message usually wins.
const CLIENT_TIMEOUT_MS = 30_000;

type State = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string };

export default function PastePanel() {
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
        setState({ kind: "error", message: data?.error ?? "Couldn't read the message right now. Try again." });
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

  return (
    <section className="mt-6 rounded-[16px] bg-sidebar p-5 md:p-6">
      <label htmlFor="brand-message" className="block text-[18px] font-semibold text-white">
        Paste a brand&apos;s message
      </label>
      <textarea
        id="brand-message"
        ref={ref}
        rows={4}
        value={text}
        readOnly={loading}
        onChange={(e) => {
          setText(e.target.value);
          if (state.kind === "error") setState({ kind: "idle" });
        }}
        placeholder={SAMPLE_BRIEF}
        className="mt-3 w-full resize-y rounded-card border border-sidebar-active bg-sidebar-active px-4 py-3 text-[15px] leading-relaxed text-white placeholder:text-sidebar-faint focus:outline-none focus:ring-2 focus:ring-primary read-only:opacity-70 max-md:min-h-[156px]"
      />
      <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <ul className="flex flex-wrap gap-2" aria-label="Works with">
            {CHIPS.map((c) => (
              <li
                key={c}
                className="rounded-full border border-sidebar-active px-2.5 py-0.5 text-[12px] font-medium text-sidebar-muted"
              >
                {c}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[14px] text-sidebar-muted">
            Dueflow reads it, flags what to clarify before you accept, and drafts your reply.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setText(SAMPLE_BRIEF);
              setState({ kind: "idle" });
              ref.current?.focus();
            }}
            className="rounded-lg border border-sidebar-faint px-4 py-2 text-[14px] font-semibold text-sidebar-muted transition-colors duration-200 hover:bg-sidebar-active hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
          >
            Try a sample
          </button>
          <button
            type="button"
            onClick={analyze}
            disabled={loading}
            aria-busy={loading}
            className="inline-flex min-w-[132px] items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar disabled:cursor-wait disabled:hover:bg-primary"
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
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#fee2e2] px-4 py-2.5"
            >
              <p className="text-[14px] font-medium text-[#b91c1c]">{state.message}</p>
              {text.trim() && (
                <button
                  type="button"
                  onClick={analyze}
                  className="rounded-lg border border-[#b91c1c] px-3 py-1 text-[13px] font-semibold text-[#b91c1c] transition-colors duration-200 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b91c1c]"
                >
                  Try again
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
