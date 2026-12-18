/** Says where a drafted message came from: mock fixtures ("practice") or the live AI. */
export default function DraftLabel({ practice, className = "" }: { practice: boolean; className?: string }) {
  return (
    <p className={`text-[12px] text-ink-secondary ${className}`}>
      {practice ? "Practice draft. Written by hand for the demo, not by AI." : "Draft. Review before sending."}
    </p>
  );
}
