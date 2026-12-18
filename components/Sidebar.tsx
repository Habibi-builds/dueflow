"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUI } from "./ui/UIProvider";
import { isActive, NAV } from "./ui/nav";
import Wordmark from "./Wordmark";

/** Desktop navigation (768px and up): white, hairline border, light nav. */
export default function Sidebar() {
  const pathname = usePathname();
  const { setNewDealOpen } = useUI();

  return (
    <aside data-chrome className="fixed inset-y-0 left-0 z-30 hidden w-[220px] flex-col border-r border-hairline bg-card px-4 py-6 md:flex">
      <Link href="/" className="px-2" aria-label="dueflow home">
        <Wordmark />
      </Link>
      <button
        type="button"
        onClick={() => setNewDealOpen(true)}
        className="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        <Plus size={18} strokeWidth={2.25} aria-hidden="true" />
        New deal
      </button>
      <nav className="mt-6 flex flex-col gap-1" aria-label="Main">
        {NAV.map(({ label, href, icon: Icon }) => {
          const active = isActive(href, pathname);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex h-11 items-center gap-3 rounded-xl px-3 text-[14px] font-medium transition-colors duration-200 ${
                active ? "bg-app text-ink" : "text-ink-secondary hover:bg-app hover:text-ink"
              }`}
            >
              <Icon size={18} strokeWidth={1.75} className={active ? "text-primary" : ""} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
