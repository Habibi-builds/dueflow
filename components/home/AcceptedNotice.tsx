"use client";

import { motion } from "framer-motion";
import { CircleCheck, X } from "lucide-react";
import Link from "next/link";
import type { AcceptedNote } from "@/lib/store";

/** Shown once on Deals after a deal is accepted. The WhatsApp link is there in case the browser blocked it. */
export default function AcceptedNotice({ note, onClose }: { note: AcceptedNote; onClose: () => void }) {
  const link = "inline-flex min-h-[44px] items-center text-[14px] font-semibold text-primary hover:text-primary-hover hover:underline";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="mt-5 flex items-start gap-3 rounded-card border border-hairline bg-card py-2 pl-4 pr-2 shadow-card"
    >
      <span aria-hidden="true" className="mt-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F0FDF4] text-primary">
        <CircleCheck size={20} />
      </span>
      <div className="min-w-0 flex-1 pt-1.5">
        <div role="status">
          <p className="text-[15px] font-semibold text-ink">Deal accepted</p>
          <p className="mt-0.5 text-[14px] text-ink-secondary">{note.brand} is now Active. Press send in WhatsApp to tell them.</p>
        </div>
        <div className="flex flex-wrap gap-x-5">
          <a href={note.whatsapp} target="_blank" rel="noopener noreferrer" className={link}>
            Open WhatsApp
          </a>
          <Link href={`/deals/${encodeURIComponent(note.id)}`} className={link}>
            See timeline
          </Link>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-secondary transition-colors duration-200 hover:bg-app"
      >
        <X size={18} aria-hidden="true" />
      </button>
    </motion.div>
  );
}
