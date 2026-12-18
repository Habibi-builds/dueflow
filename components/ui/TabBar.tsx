"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUI } from "./UIProvider";
import { isActive, NAV } from "./nav";

/** Bottom tab bar under 768px: Deals, Invoices, a round green +, Payments, Settings. */
export default function TabBar() {
  const pathname = usePathname();
  const { setNewDealOpen } = useUI();
  const [left, right] = [NAV.slice(0, 2), NAV.slice(2)];

  const tab = ({ label, href, icon: Icon }: (typeof NAV)[number]) => {
    const active = isActive(href, pathname);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-200 ${
          active ? "text-ink" : "text-ink-muted"
        }`}
      >
        <Icon size={22} strokeWidth={active ? 2 : 1.75} className={active ? "text-primary" : ""} aria-hidden="true" />
        {label}
      </Link>
    );
  };

  return (
    <nav
      data-chrome
      aria-label="Tab bar"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-card md:hidden"
    >
      <div className="mx-auto flex max-w-[520px] items-center px-2">
        {left.map(tab)}
        <div className="flex flex-1 justify-center">
          <button
            type="button"
            onClick={() => setNewDealOpen(true)}
            aria-label="New deal"
            className="-mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-panel transition-colors duration-200 hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <Plus size={26} strokeWidth={2.25} aria-hidden="true" />
          </button>
        </div>
        {right.map(tab)}
      </div>
    </nav>
  );
}
