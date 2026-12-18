"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import type { DealAnalysis } from "@/lib/analysis-types";
import { formatWhatsApp, isValidEmail, normalizeWhatsApp } from "@/lib/contact";
import SectionLabel from "../SectionLabel";

const EASE = [0.22, 1, 0.36, 1] as const;

export type Draft = DealAnalysis & { deliverablesText: string };

const item = {
  hidden: { opacity: 0, x: -12 },
  show: { opacity: 1, x: 0, transition: { duration: 0.3, ease: EASE } },
};

const inputBase =
  "w-full rounded-lg border px-3 py-2 text-[14px] text-ink transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary";
const filled = "border-card-border bg-card";
const empty = "border-[#fef3c7] bg-[#fef3c7] placeholder:text-[#92400e]";

function Field({ id, label, isEmpty, hint, children }: {
  id: string;
  label: string;
  isEmpty: boolean;
  hint?: string | null;
  children: React.ReactNode;
}) {
  return (
    <motion.div variants={item}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-semibold text-ink-secondary">
          {label}
        </label>
        {isEmpty && <span className="text-[12px] font-semibold text-[#92400e]">Not stated</span>}
      </div>
      {children}
      {hint && <p className="mt-1 text-[12px] text-ink-secondary">{hint}</p>}
    </motion.div>
  );
}

function TextField({ id, label, value, onChange, hint }: {
  id: string;
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
  hint?: string | null;
}) {
  const isEmpty = !value?.trim();
  return (
    <Field id={id} label={label} isEmpty={isEmpty} hint={hint}>
      <input
        id={id}
        type="text"
        value={value ?? ""}
        placeholder="Not stated"
        onChange={(e) => onChange(e.target.value || null)}
        className={`${inputBase} ${isEmpty ? empty : filled}`}
      />
    </Field>
  );
}

function MoneyField({ id, label, value, onChange }: {
  id: string;
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
}) {
  const isEmpty = value === null;
  return (
    <Field id={id} label={label} isEmpty={isEmpty}>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[14px] text-ink-secondary">₦</span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          value={value === null ? "" : value.toLocaleString("en-NG")}
          placeholder="Not stated"
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "");
            onChange(digits ? Number(digits) : null);
          }}
          className={`${inputBase} pl-7 tabular-nums ${isEmpty ? empty : filled}`}
        />
      </div>
    </Field>
  );
}

/** Optional contact field: no amber "Not stated"; errors show once the field loses focus. */
function ContactField({ id, label, type, value, onChange, check, placeholder }: {
  id: string;
  label: string;
  type: "tel" | "email";
  value: string | null;
  onChange: (v: string | null) => void;
  check: (v: string) => { error: string | null; hint: string | null };
  placeholder: string;
}) {
  const [focused, setFocused] = useState(false);
  const v = value?.trim() ?? "";
  const { error, hint } = v ? check(v) : { error: null, hint: null };
  const showError = !!error && !focused;

  return (
    <motion.div variants={item}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-semibold text-ink-secondary">
          {label}
        </label>
        <span className="text-[12px] text-ink-secondary">Optional</span>
      </div>
      <input
        id={id}
        type={type}
        inputMode={type === "tel" ? "tel" : "email"}
        autoComplete="off"
        value={value ?? ""}
        placeholder={placeholder}
        aria-invalid={showError}
        aria-describedby={`${id}-note`}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value || null)}
        className={`${inputBase} ${showError ? "border-[#b91c1c] bg-card" : filled} placeholder:text-ink-secondary`}
      />
      <p id={`${id}-note`} className={`mt-1 min-h-[16px] text-[12px] ${showError ? "font-medium text-[#b91c1c]" : "text-ink-secondary"}`}>
        {showError ? error : hint}
      </p>
    </motion.div>
  );
}

const checkPhone = (v: string) => {
  const r = normalizeWhatsApp(v);
  return r.ok ? { error: null, hint: `Opens their chat: ${formatWhatsApp(r.number)}` } : { error: r.error, hint: null };
};
const checkEmail = (v: string) =>
  isValidEmail(v) ? { error: null, hint: null } : { error: "That doesn't look like an email address.", hint: null };

type Props = { draft: Draft; onChange: (patch: Partial<Draft>) => void };

export default function DealFields({ draft, onChange }: Props) {
  const deadlineHint = draft.deadline_text ? `Brand said: “${draft.deadline_text}”` : null;

  return (
    <section className="rounded-tile border border-card-border bg-card p-5 shadow-card">
      <SectionLabel>Deal details</SectionLabel>
      <motion.div
        className="mt-4 flex flex-col gap-4"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.07 } } }}
      >
        <TextField id="f-brand" label="Brand" value={draft.brand} onChange={(brand) => onChange({ brand })} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ContactField
            id="f-whatsapp"
            label="Brand's WhatsApp number"
            type="tel"
            value={draft.brand_phone}
            onChange={(brand_phone) => onChange({ brand_phone })}
            check={checkPhone}
            placeholder="e.g. 0801 234 5678"
          />
          <ContactField
            id="f-email"
            label="Brand's email"
            type="email"
            value={draft.brand_email}
            onChange={(brand_email) => onChange({ brand_email })}
            check={checkEmail}
            placeholder="e.g. name@brand.com"
          />
        </div>
        <TextField
          id="f-deliverables"
          label="Deliverables"
          value={draft.deliverablesText}
          onChange={(v) => onChange({ deliverablesText: v ?? "" })}
          hint="Separate with commas, e.g. 3 reels, 5 stories"
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MoneyField id="f-fee" label="Fee" value={draft.fee_total} onChange={(fee_total) => onChange({ fee_total })} />
          <MoneyField id="f-upfront" label="Upfront" value={draft.upfront_amount} onChange={(upfront_amount) => onChange({ upfront_amount })} />
          <MoneyField id="f-balance" label="Balance" value={draft.balance_amount} onChange={(balance_amount) => onChange({ balance_amount })} />
        </div>
        <Field id="f-deadline" label="Deadline" isEmpty={!draft.deadline_date} hint={deadlineHint}>
          <input
            id="f-deadline"
            type="date"
            value={draft.deadline_date ?? ""}
            onChange={(e) => onChange({ deadline_date: e.target.value || null })}
            className={`${inputBase} ${draft.deadline_date ? filled : empty}`}
          />
        </Field>
        <TextField
          id="f-payment"
          label="Payment terms"
          value={draft.payment_terms_text}
          onChange={(payment_terms_text) => onChange({ payment_terms_text })}
        />
        <TextField
          id="f-usage"
          label="Usage rights"
          value={draft.usage_rights_text}
          onChange={(usage_rights_text) => onChange({ usage_rights_text })}
        />
        <TextField
          id="f-revisions"
          label="Revisions"
          value={draft.revisions_text}
          onChange={(revisions_text) => onChange({ revisions_text })}
        />
      </motion.div>
    </section>
  );
}
