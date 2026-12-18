"use client";

import { useRef, useState } from "react";
import { SAMPLE_BRIEF } from "@/lib/sample-deals";

const CHIPS = ["WhatsApp", "Instagram", "Email", "Pidgin works"];

export default function PastePanel() {
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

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
        onChange={(e) => setText(e.target.value)}
        placeholder={SAMPLE_BRIEF}
        className="mt-3 w-full resize-y rounded-card max-md:min-h-[156px] border border-sidebar-active bg-sidebar-active px-4 py-3 text-[15px] leading-relaxed text-white placeholder:text-sidebar-faint focus:outline-none focus:ring-2 focus:ring-primary"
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
            onClick={() => {
              setText(SAMPLE_BRIEF);
              ref.current?.focus();
            }}
            className="rounded-lg border border-sidebar-faint px-4 py-2 text-[14px] font-semibold text-sidebar-muted transition-colors duration-200 hover:bg-sidebar-active hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Try a sample
          </button>
          <button
            type="button"
            className="rounded-lg bg-primary px-4 py-2 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
          >
            Analyze deal
          </button>
        </div>
      </div>
    </section>
  );
}
