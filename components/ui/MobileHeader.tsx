"use client";

import { Bell, Search } from "lucide-react";
import Link from "next/link";
import Wordmark from "../Wordmark";
import { useUI } from "./UIProvider";

/** Sticky compact header under 768px: wordmark, search and the attention bell. */
export default function MobileHeader() {
  const { setSearchOpen } = useUI();
  return (
    <header data-chrome className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-hairline bg-app px-4 md:hidden">
      <Link href="/" aria-label="dueflow home" className="-ml-1 flex h-11 items-center px-1">
        <Wordmark />
      </Link>
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Search deals"
          className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-quiet"
        >
          <Search size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <Link
          href="/#attention"
          aria-label="Needs attention"
          data-press
          className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-quiet"
        >
          <Bell size={20} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
