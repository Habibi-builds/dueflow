type Props = { onDark?: boolean; className?: string };

export default function Wordmark({ onDark = true, className = "" }: Props) {
  return (
    <span
      className={`text-[22px] font-bold leading-none ${className}`}
      style={{ letterSpacing: "-0.5px" }}
    >
      <span className={onDark ? "text-white" : "text-[#0f172a]"}>due</span>
      <span className="text-logo">flow</span>
    </span>
  );
}
