"use client";

import { motion, MotionConfig } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { isValidEmail, normalizeWhatsApp } from "@/lib/contact";
import type { DraftRequest, SavedDraft } from "@/lib/draft-types";
import {
  clearPendingReview,
  dealFromAnalysis,
  deliverableLabel,
  getPendingReview,
  markJustAdded,
  saveUserDeal,
  type PendingReview,
} from "@/lib/store";
import SectionLabel from "../SectionLabel";
import DealFields, { type Draft } from "./DealFields";
import NegotiatePanel from "./NegotiatePanel";
import OriginalMessage from "./OriginalMessage";
import RiskCards from "./RiskCards";

const EASE = [0.22, 1, 0.36, 1] as const;
const LANGUAGE = { english: "English", pidgin: "Pidgin", mixed: "Mixed" } as const;

export default function ReviewDeal({ today }: { today: string }) {
  const router = useRouter();
  // undefined while reading storage, null when there's nothing to review.
  const [review, setReview] = useState<PendingReview | null | undefined>(undefined);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [lastDraft, setLastDraft] = useState<SavedDraft | null>(null);
  const closePanel = useCallback(() => setPanelOpen(false), []);

  // Usable contact details: a valid number (normalised for wa.me) and a valid email, else null.
  const phoneCheck = draft?.brand_phone?.trim() ? normalizeWhatsApp(draft.brand_phone) : null;
  const whatsapp = phoneCheck?.ok ? phoneCheck.number : null;
  const email = draft?.brand_email?.trim() && isValidEmail(draft.brand_email) ? draft.brand_email.trim() : null;

  /** "Add their number" in the panel: close it, then take the user to the field. */
  const addNumber = useCallback(() => {
    setPanelOpen(false);
    setTimeout(() => {
      const field = document.getElementById("f-whatsapp");
      field?.scrollIntoView({ block: "center", behavior: "smooth" });
      field?.focus({ preventScroll: true });
    }, 320);
  }, []);

  // What the drafter needs, built from the fields as edited.
  const draftBase = useMemo<Omit<DraftRequest, "kind" | "tone"> | null>(() => {
    if (!draft) return null;
    return {
      deal: {
        brand: draft.brand,
        contact_name: draft.contact_name,
        deliverables: splitDeliverables(draft.deliverablesText),
        fee_total: draft.fee_total,
        upfront_amount: draft.upfront_amount,
        balance_amount: draft.balance_amount,
        deadline_text: draft.deadline_text,
        deadline_date: draft.deadline_date,
        payment_terms_text: draft.payment_terms_text,
        usage_rights_text: draft.usage_rights_text,
        revisions_text: draft.revisions_text,
      },
      risks: draft.risks,
      missing: draft.practice ? [] : draft.missing,
    };
  }, [draft]);

  useEffect(() => {
    const r = getPendingReview();
    setReview(r);
    if (r) {
      setDraft({
        ...r.analysis,
        // Reviews saved before contact fields existed won't have them.
        brand_phone: r.analysis.brand_phone ?? null,
        brand_email: r.analysis.brand_email ?? null,
        deliverablesText: r.analysis.deliverables.map(deliverableLabel).join(", "),
      });
    }
  }, []);

  if (review === undefined) return null;

  if (review === null || !draft) {
    return (
      <div className="mt-6 rounded-tile border border-card-border bg-card p-6 shadow-card">
        <p className="text-[15px] font-semibold text-ink">Nothing to review yet.</p>
        <p className="mt-1 text-[14px] text-ink-secondary">Paste a brand&apos;s message on Deals and tap Analyze deal.</p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover"
        >
          Go to Deals
        </Link>
      </div>
    );
  }

  function save() {
    if (!review || !draft) return;
    if (phoneCheck && !phoneCheck.ok) {
      setSaveError("Fix the WhatsApp number or clear it before saving.");
      document.getElementById("f-whatsapp")?.focus();
      return;
    }
    if (draft.brand_email?.trim() && !email) {
      setSaveError("Fix the email or clear it before saving.");
      document.getElementById("f-email")?.focus();
      return;
    }
    const { deliverablesText, ...analysis } = draft;
    const deal = dealFromAnalysis(analysis, splitDeliverables(deliverablesText), review.message, today, lastDraft, { whatsapp, email });
    if (!saveUserDeal(deal)) {
      setSaveError("Your browser blocked saving. Turn off private mode and try again.");
      return;
    }
    markJustAdded(deal.id);
    clearPendingReview();
    router.push("/");
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <OriginalMessage message={review.message} risks={draft.risks} active={active} onActive={setActive} practice={draft.practice} />

        <div className="flex flex-col gap-6">
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="flex items-start justify-between gap-3 rounded-tile border border-card-border bg-card p-5 shadow-card"
          >
            <p className="text-[15px] leading-relaxed text-ink">{draft.summary}</p>
            <span className="shrink-0 rounded-full bg-app px-2.5 py-0.5 text-[12px] font-semibold text-ink-secondary">
              {LANGUAGE[draft.language] ?? "English"}
            </span>
          </motion.section>

          <DealFields draft={draft} onChange={(patch) => setDraft((d) => (d ? { ...d, ...patch } : d))} />

          <RiskCards risks={draft.risks} active={active} onActive={setActive} practice={draft.practice} />

          <section>
            <SectionLabel>Missing from this deal</SectionLabel>
            {draft.practice ? (
              <p className="mt-3 text-[14px] text-[#92400e]">Not checked in practice mode.</p>
            ) : draft.missing.length === 0 ? (
              <p className="mt-3 text-[14px] text-ink-secondary">Nothing important is missing.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-1.5">
                {draft.missing.map((m) => (
                  <li key={m} className="flex items-center gap-2 text-[14px] text-ink">
                    <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#92400e]" />
                    {m}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="flex flex-col-reverse gap-3 border-t border-card-border pt-5 sm:flex-row sm:items-center sm:justify-end">
            {saveError && <p role="alert" className="text-[14px] font-medium text-[#b91c1c] sm:mr-auto">{saveError}</p>}
            <button
              type="button"
              onClick={() => setPanelOpen(true)}
              className="rounded-lg border border-card-border bg-card px-4 py-2 text-[14px] font-semibold text-ink transition-colors duration-200 hover:bg-app focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Negotiate
            </button>
            <button
              type="button"
              onClick={save}
              className="rounded-lg bg-primary px-4 py-2 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Save as new offer
            </button>
          </div>
          {lastDraft && (
            <p className="-mt-4 text-right text-[12px] text-ink-secondary">Your last reply draft is saved with the deal.</p>
          )}
        </div>
      </div>
      {draftBase && (
        <NegotiatePanel
          open={panelOpen}
          onClose={closePanel}
          brand={draft.brand}
          base={draftBase}
          defaultTone={draft.language === "pidgin" ? "pidgin" : "professional"}
          onDraft={setLastDraft}
          whatsapp={whatsapp}
          email={email}
          onAddNumber={addNumber}
        />
      )}
    </MotionConfig>
  );
}

function splitDeliverables(text: string): string[] {
  return text.split(",").map((s) => s.trim()).filter(Boolean);
}
