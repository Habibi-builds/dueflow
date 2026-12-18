type Props = { className?: string };

/** Lowercase "due" in ink, "flow" in the accent green. Text only. */
export default function Wordmark({ className = "" }: Props) {
  return (
    <span className={`text-[22px] font-bold leading-none ${className}`} style={{ letterSpacing: "-0.5px" }}>
      <span className="text-ink">due</span>
      <span className="text-logo">flow</span>
    </span>
  );
}
