"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return mobile;
}

type Props = { open: boolean; onClose: () => void; title: string; children: React.ReactNode };

/**
 * A bottom sheet under 768px (slides up), a centred dialog on desktop (fade, 8px rise, scale from .97).
 * Escape and the backdrop close it; the page behind doesn't scroll; focus returns where it was.
 */
export default function Sheet({ open, onClose, title, children }: Props) {
  const mobile = useIsMobile();
  const panel = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  // Kept in a ref so a parent re-render (new onClose function) doesn't re-run the open/close effect.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => panel.current?.querySelector<HTMLElement>("textarea, input, button:not([data-close])")?.focus(), 60);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      clearTimeout(t);
      returnTo.current?.focus?.();
    };
  }, [open]);

  const motionProps = mobile
    ? { initial: { y: "100%" }, animate: { y: 0 }, exit: { y: "100%" }, transition: { duration: 0.34, ease: EASE } }
    : {
        initial: { opacity: 0, y: 8, scale: 0.97 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 8, scale: 0.97 },
        transition: { duration: 0.24, ease: EASE },
      };

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <motion.div
            key="sheet"
            data-chrome
            className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:px-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
          >
            <div className="absolute inset-0 bg-[#111111]/30" onClick={onClose} aria-hidden="true" />
            <motion.div
              ref={panel}
              role="dialog"
              aria-modal="true"
              aria-label={title}
              {...motionProps}
              className="pb-safe relative max-h-[92vh] w-full overflow-y-auto rounded-t-[24px] bg-card shadow-sheet md:max-w-[560px] md:rounded-tile md:shadow-panel"
            >
              <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-card-border md:hidden" aria-hidden="true" />
              <div className="flex items-center justify-between px-5 pb-1 pt-3 md:pt-5">
                <h2 className="text-[17px] font-semibold text-ink">{title}</h2>
                <button
                  type="button"
                  data-close
                  onClick={onClose}
                  aria-label="Close"
                  className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-secondary transition-colors duration-200 hover:bg-quiet hover:text-ink"
                >
                  <X size={20} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              <div className="px-5 pb-5">{children}</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
