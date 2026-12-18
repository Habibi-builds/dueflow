import { CircleAlert, CircleCheck, CircleDot, CircleHelp, Clock, Hourglass, type LucideIcon } from "lucide-react";

export type PillTone = "neutral" | "active" | "waiting" | "paid" | "overdue" | "clarify";

/** Tinted circle + icon + text colour for each status. No heavy pills. */
export const TONE_STYLE: Record<PillTone, { icon: LucideIcon; tint: string; fg: string; text: string }> = {
  neutral: { icon: CircleDot, tint: "bg-quiet", fg: "text-ink-secondary", text: "text-ink-secondary" },
  active: { icon: Clock, tint: "bg-quiet", fg: "text-ink", text: "text-ink" },
  waiting: { icon: Hourglass, tint: "bg-quiet", fg: "text-ink-secondary", text: "text-ink-secondary" },
  paid: { icon: CircleCheck, tint: "bg-primary-soft", fg: "text-primary", text: "text-primary" },
  overdue: { icon: CircleAlert, tint: "bg-late-soft", fg: "text-late", text: "text-late" },
  clarify: { icon: CircleHelp, tint: "bg-clarify-soft", fg: "text-clarify", text: "text-clarify" },
};

/** Status as a small tinted icon and coloured text. */
export default function StatusPill({ tone, children }: { tone: PillTone; children: React.ReactNode }) {
  const s = TONE_STYLE[tone];
  const Icon = s.icon;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium ${s.text}`}>
      <span className={`flex h-5 w-5 items-center justify-center rounded-full ${s.tint}`} aria-hidden="true">
        <Icon size={12} strokeWidth={2.25} className={s.fg} />
      </span>
      {children}
    </span>
  );
}

/** The bigger tinted circle used at the start of list rows. */
export function StatusIcon({ tone, icon, size = 40 }: { tone: PillTone; icon?: LucideIcon; size?: number }) {
  const s = TONE_STYLE[tone];
  const Icon = icon ?? s.icon;
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`flex shrink-0 items-center justify-center rounded-full ${s.tint}`}
    >
      <Icon size={Math.round(size * 0.45)} strokeWidth={1.75} className={s.fg} />
    </span>
  );
}
