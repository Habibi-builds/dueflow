"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

type Props = { text: string; charsPerSecond?: number; className?: string };

/**
 * Types text out (default ~40 chars/sec). Tap or click to show it all at once.
 * Shows the full text straight away when the user prefers reduced motion.
 * Screen readers get the full text, not the animation.
 */
export default function TypedText({ text, charsPerSecond = 40, className = "" }: Props) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    setSkipped(false);
    if (reduce) {
      setShown(text.length);
      return;
    }
    setShown(0);
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const n = Math.min(text.length, Math.floor(((now - start) / 1000) * charsPerSecond));
      setShown(n);
      if (n < text.length) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [text, charsPerSecond, reduce]);

  const done = skipped || shown >= text.length;

  return (
    <div
      onClick={() => setSkipped(true)}
      title={done ? undefined : "Click to show the full reply"}
      className={`${done ? "" : "cursor-pointer"} ${className}`}
    >
      <p aria-hidden="true" className="whitespace-pre-wrap">
        {done ? text : text.slice(0, shown)}
        {!done && <span className="ml-px inline-block h-[1em] w-[2px] translate-y-[2px] bg-ink-secondary" />}
      </p>
      <p className="sr-only">{text}</p>
      {!done && <p className="mt-2 text-[12px] text-ink-secondary">Tap to show it all</p>}
    </div>
  );
}
