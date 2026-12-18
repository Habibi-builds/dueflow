import { Briefcase, FileText, Settings, Wallet, type LucideIcon } from "lucide-react";

export const NAV: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Deals", href: "/", icon: Briefcase },
  { label: "Invoices", href: "/invoices", icon: FileText },
  { label: "Payments", href: "/payments", icon: Wallet },
  { label: "Settings", href: "/settings", icon: Settings },
];

/** Deals stays active on deal pages; invoice pages count as Deals too (they hang off a deal). */
export function isActive(href: string, pathname: string): boolean {
  return href === "/" ? pathname === "/" || pathname.startsWith("/deals") : pathname.startsWith(href);
}
