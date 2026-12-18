export type PillTone = "neutral" | "active" | "waiting" | "paid" | "overdue" | "clarify";

const TONES: Record<PillTone, string> = {
  neutral: "bg-app text-ink-secondary",
  active: "bg-[#eff6ff] text-[#1d4ed8]",
  waiting: "bg-[#fef3c7] text-[#92400e]",
  paid: "bg-[#dcfce7] text-[#166534]",
  overdue: "bg-[#fee2e2] text-[#b91c1c]",
  clarify: "bg-[#fef3c7] text-[#92400e]",
};

export default function StatusPill({ tone, children }: { tone: PillTone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[12px] font-semibold ${TONES[tone]}`}>
      {children}
    </span>
  );
}
