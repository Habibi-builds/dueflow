type Props = { title: string };

function todayLabel() {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Africa/Lagos",
  }).format(new Date());
}

export default function PageHeader({ title }: Props) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-[28px] font-bold leading-tight text-ink">{title}</h1>
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-card-border bg-card px-3 py-1.5 text-[13px] text-ink-secondary">
          <span className="font-semibold text-ink">Today</span>
          {todayLabel()}
        </span>
        <button
          type="button"
          className="rounded-lg bg-primary px-4 py-2 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          + New deal
        </button>
      </div>
    </header>
  );
}
