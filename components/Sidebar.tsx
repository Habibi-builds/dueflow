"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Wordmark from "./Wordmark";

const NAV = [
  { label: "Deals", href: "/" },
  { label: "Invoices", href: "/invoices" },
  { label: "Payments", href: "/payments" },
  { label: "Settings", href: "/settings" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 z-30 bg-sidebar md:fixed md:inset-y-0 md:left-0 md:w-[200px]">
      <div className="flex items-center gap-4 px-4 py-3 md:block md:px-4 md:py-6">
        <div className="shrink-0 md:px-2 md:pb-8">
          <Wordmark />
        </div>
        <nav className="-mx-1 flex min-w-0 gap-1 overflow-x-auto md:mx-0 md:flex-col">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" || pathname.startsWith("/deals") : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-[14px] font-medium transition-colors duration-200 ${
                  active
                    ? "bg-sidebar-active text-white"
                    : "text-sidebar-muted hover:bg-sidebar-active/60 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
