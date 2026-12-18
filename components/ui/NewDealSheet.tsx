"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import PastePanel from "../PastePanel";
import Sheet from "./Sheet";
import { useUI } from "./UIProvider";

/** The "+" / New deal sheet: the paste box. Closes when Analyze moves to the review page. */
export default function NewDealSheet() {
  const { newDealOpen, setNewDealOpen } = useUI();
  const pathname = usePathname();
  useEffect(() => setNewDealOpen(false), [pathname, setNewDealOpen]);
  return (
    <Sheet open={newDealOpen} onClose={() => setNewDealOpen(false)} title="New deal">
      <PastePanel bare idPrefix="sheet" />
    </Sheet>
  );
}
