export default function SectionLabel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <h2 className={`text-[13px] font-semibold uppercase tracking-[.6px] text-ink-secondary ${className}`}>
      {children}
    </h2>
  );
}
