/** Quiet section heading: sentence case, 15px semibold. */
export default function SectionLabel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`text-[15px] font-semibold text-ink ${className}`}>{children}</h2>;
}
