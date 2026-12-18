"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { formatNaira } from "@/lib/format";

// App-wide UI state only (no deal data): hidden amounts, and the New deal and Search sheets.

const HIDE_KEY = "dueflow.ui.hideAmounts.v1";
const MASK = "₦•••••";

type UI = {
  hidden: boolean;
  toggleHidden: () => void;
  /** formatNaira, or a mask while amounts are hidden. */
  money: (n: number) => string;
  /** Masks every ₦ amount inside a sentence while amounts are hidden. */
  mask: (text: string) => string;
  newDealOpen: boolean;
  setNewDealOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
};

const Ctx = createContext<UI | null>(null);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const [newDealOpen, setNewDealOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    try {
      setHidden(window.localStorage.getItem(HIDE_KEY) === "1");
    } catch {
      /* storage blocked: amounts stay visible */
    }
  }, []);

  const toggleHidden = useCallback(() => {
    setHidden((h) => {
      try {
        window.localStorage.setItem(HIDE_KEY, h ? "0" : "1");
      } catch {
        /* not saved, still toggles */
      }
      return !h;
    });
  }, []);

  const value = useMemo<UI>(
    () => ({
      hidden,
      toggleHidden,
      money: (n) => (hidden ? MASK : formatNaira(n)),
      mask: (text) => (hidden ? text.replace(/₦[\d,]+/g, MASK) : text),
      newDealOpen,
      setNewDealOpen,
      searchOpen,
      setSearchOpen,
    }),
    [hidden, toggleHidden, newDealOpen, searchOpen]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useUI(): UI {
  const ui = useContext(Ctx);
  if (!ui) throw new Error("useUI must be used inside UIProvider");
  return ui;
}
