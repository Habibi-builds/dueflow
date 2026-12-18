import { formatDay } from "@/lib/dates";

/** today: the app's today, which may be a "pretend today" (demo is then true). */
type Props = { title: string; today: string; demo?: boolean; newDeal?: boolean };

export default function PageHeader({ title, today, demo = false, newDeal = true }: Props) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-[28px] font-bold leading-tight text-ink">{title}</h1>
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-card-border bg-card px-3 py-1.5 text-[13px] text-ink-secondary">
          <span className="font-semibold text-ink">{demo ? "Pretend today" : "Today"}</span>
          {formatDay(today)}
        </span>
        {newDeal && (
          <button
            type="button"
            className="rounded-lg bg-primary px-4 py-2 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            + New deal
          </button>
        )}
      </div>
    </header>
  );
}
