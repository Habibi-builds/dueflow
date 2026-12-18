import { ChevronLeft } from "lucide-react";
import Link from "next/link";

/** Quiet back link with a chevron, 44px tall for touch. */
export default function BackLink({ href = "/", children = "Deals" }: { href?: string; children?: React.ReactNode }) {
  return (
    <Link
      href={href}
      data-press
      className="-ml-2 inline-flex h-11 items-center gap-0.5 rounded-xl pl-1 pr-3 text-[14px] font-medium text-ink-secondary transition-colors duration-200 hover:text-ink"
    >
      <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
      {children}
    </Link>
  );
}
