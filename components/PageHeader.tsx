import { CalendarDays } from "lucide-react";
import { formatDay } from "@/lib/dates";

/** today: the app's today, which may be a "pretend today" (demo is then true). */
type Props = { title: string; today: string; demo?: boolean };

/** Page title with a quiet date chip. "New deal" lives in the sidebar and the mobile "+" tab. */
export default function PageHeader({ title, today, demo = false }: Props) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-[28px] font-semibold leading-tight text-ink" style={{ letterSpacing: "-0.5px" }}>
        {title}
      </h1>
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] ${
          demo ? "bg-clarify-soft text-clarify" : "bg-card text-ink-secondary shadow-card"
        }`}
      >
        <CalendarDays size={14} strokeWidth={1.75} aria-hidden="true" />
        <span className="font-medium">{demo ? "Pretend today" : "Today"}</span>
        {formatDay(today)}
      </span>
    </header>
  );
}
