"use client";

import { animate, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { formatNaira } from "@/lib/format";

type Props = { value: number; className?: string };

/** Counts a naira amount up or down to `value` over 400ms. */
export default function CountUp({ value, className }: Props) {
  const reduce = useReducedMotion();
  const from = useRef(0);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (reduce) {
      setShown(value);
      from.current = value;
      return;
    }
    const controls = animate(from.current, value, {
      duration: 0.4,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setShown(v),
    });
    from.current = value;
    return () => controls.stop();
  }, [value, reduce]);

  return (
    <span className={className}>
      <span aria-hidden="true">{formatNaira(shown)}</span>
      <span className="sr-only">{formatNaira(value)}</span>
    </span>
  );
}
