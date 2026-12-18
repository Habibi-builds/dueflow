"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatDay } from "@/lib/dates";
import { FLOW_RANGES, getMoneyFlow, type FlowRange } from "@/lib/deals";
import type { Deal } from "@/lib/sample-deals";
import { useUI } from "../ui/UIProvider";

const EASE = [0.22, 1, 0.36, 1] as const;
const H = 168;
const PAD = { top: 14, bottom: 26, x: 6 };

type Pt = { x: number; y: number };

/** Smooth curve through points without overshoot (monotone cubic, Fritsch-Carlson). */
function smoothPath(pts: Pt[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0].x},${pts[0].y}`;
  const n = pts.length;
  const dx = pts.slice(1).map((p, i) => p.x - pts[i].x);
  const m = pts.slice(1).map((p, i) => (p.y - pts[i].y) / (dx[i] || 1));
  const t = pts.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
      continue;
    }
    const a = t[i] / m[i];
    const b = t[i + 1] / m[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      t[i] = k * a * m[i];
      t[i + 1] = k * b * m[i];
    }
  }
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${(pts[i].x + h).toFixed(1)},${(pts[i].y + t[i] * h).toFixed(1)} ${(pts[i + 1].x - h).toFixed(1)},${(pts[i + 1].y - t[i + 1] * h).toFixed(1)} ${pts[i + 1].x.toFixed(1)},${pts[i + 1].y.toFixed(1)}`;
  }
  return d;
}

/**
 * The points a line bends at: the first day, each day the total changes, and the last day.
 * Drawing the monotone curve through these (not every flat day) turns the daily running total
 * into a smooth rise instead of steps, and it still passes through every real total.
 */
function knots(pts: Pt[]): Pt[] {
  return pts.filter((p, i) => i === 0 || i === pts.length - 1 || p.y !== pts[i - 1].y);
}

/** y of a left-to-right path at a given x, found by bisecting along its length. */
function yOnPath(path: SVGPathElement | null, x: number): number | null {
  if (!path) return null;
  const total = path.getTotalLength();
  if (!total) return null;
  let lo = 0;
  let hi = total;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2;
    if (path.getPointAtLength(mid).x < x) lo = mid;
    else hi = mid;
  }
  return path.getPointAtLength(hi).y;
}

/**
 * Money flow: solid green = money paid in (cumulative), dashed grey = expected (open invoices on
 * their due dates). Plain SVG and framer-motion. The green line draws in; switching range redraws.
 */
export default function MoneyChart({ deals, today }: { deals: Deal[]; today: string }) {
  const { money } = useUI();
  const [range, setRange] = useState<FlowRange>("3M");
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const paidRef = useRef<SVGPathElement>(null);
  const expRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const points = useMemo(() => getMoneyFlow(deals, today, range), [deals, today, range]);
  const max = Math.max(1, ...points.map((p) => p.expected)) * 1.12;
  const innerW = Math.max(1, width - PAD.x * 2);
  const x = (i: number) => PAD.x + (points.length > 1 ? (i / (points.length - 1)) * innerW : innerW / 2);
  const y = (v: number) => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);

  const todayIndex = points.findIndex((p) => p.date === today);
  const paidPts = points.flatMap((p, i) => (p.paid === null ? [] : [{ x: x(i), y: y(p.paid) }]));
  const expPts = points.map((p, i) => ({ x: x(i), y: y(p.expected) }));
  const paidPath = smoothPath(knots(paidPts));
  const expPath = smoothPath(knots(expPts));
  const end = paidPts[paidPts.length - 1];
  const shown = active !== null ? points[active] : null;

  function pick(clientX: number) {
    const r = box.current?.getBoundingClientRect();
    if (!r || points.length === 0) return;
    const i = Math.round(((clientX - r.left - PAD.x) / innerW) * (points.length - 1));
    setActive(Math.max(0, Math.min(points.length - 1, i)));
  }

  const last = points[todayIndex] ?? points[points.length - 1];
  const summary = last
    ? `Money flow, ${range}. ${money(last.paid ?? 0)} paid in so far, ${money(last.expected)} expected by today.`
    : "Money flow";

  return (
    <div>
      <div ref={box} className="relative mt-4 select-none" style={{ height: H }}>
        {width > 0 && (
          <svg
            width={width}
            height={H}
            role="img"
            aria-label={summary}
            tabIndex={0}
            className="block touch-pan-y overflow-visible outline-none focus-visible:rounded-xl focus-visible:ring-2 focus-visible:ring-primary"
            onPointerMove={(e) => pick(e.clientX)}
            onPointerDown={(e) => pick(e.clientX)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              e.preventDefault();
              const from = active ?? (todayIndex >= 0 ? todayIndex : points.length - 1);
              setActive(Math.max(0, Math.min(points.length - 1, from + (e.key === "ArrowRight" ? 1 : -1))));
            }}
            onBlur={() => setActive(null)}
          >
            <line x1={PAD.x} x2={width - PAD.x} y1={H - PAD.bottom} y2={H - PAD.bottom} stroke="#F1F1F1" />
            {todayIndex >= 0 && (
              <line x1={x(todayIndex)} x2={x(todayIndex)} y1={PAD.top} y2={H - PAD.bottom} stroke="#F1F1F1" strokeDasharray="2 3" />
            )}
            <g key={range}>
              <motion.path
                ref={expRef}
                d={expPath}
                fill="none"
                stroke="#9CA3AF"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                strokeLinecap="round"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4, ease: EASE, delay: 0.2 }}
              />
              <motion.path
                ref={paidRef}
                d={paidPath}
                fill="none"
                stroke="#16A34A"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, ease: EASE }}
              />
              {end && (
                <motion.g initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25, ease: EASE, delay: 0.85 }} style={{ transformOrigin: `${end.x}px ${end.y}px` }}>
                  <circle cx={end.x} cy={end.y} r={7} fill="#16A34A" opacity={0.15} />
                  <circle cx={end.x} cy={end.y} r={3.5} fill="#16A34A" />
                </motion.g>
              )}
            </g>
            {shown && active !== null && (
              <g>
                <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={H - PAD.bottom} stroke="#E5E7EB" />
                <circle cx={x(active)} cy={yOnPath(expRef.current, x(active)) ?? y(shown.expected)} r={3} fill="#FFFFFF" stroke="#9CA3AF" strokeWidth={1.5} />
                {shown.paid !== null && <circle cx={x(active)} cy={yOnPath(paidRef.current, x(active)) ?? y(shown.paid)} r={3.5} fill="#16A34A" stroke="#FFFFFF" strokeWidth={1.5} />}
              </g>
            )}
            {points.length > 0 && (
              <>
                <text x={PAD.x} y={H - 6} fontSize={11} fill="#9CA3AF">
                  {formatDay(points[0].date)}
                </text>
                <text x={width - PAD.x} y={H - 6} fontSize={11} fill="#9CA3AF" textAnchor="end">
                  {formatDay(points[points.length - 1].date)}
                </text>
              </>
            )}
          </svg>
        )}
        <AnimatePresence>
          {shown && active !== null && (
            <motion.div
              key="tip"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15, ease: EASE }}
              role="status"
              className="pointer-events-none absolute top-0 z-10 rounded-xl border border-hairline bg-card px-3 py-2 text-[12px] shadow-panel"
              style={{ left: Math.min(Math.max(x(active) - 70, 0), Math.max(0, width - 140)), width: 140 }}
            >
              <p className="font-medium text-ink">{formatDay(shown.date)}</p>
              {shown.paid !== null && (
                <p className="mt-0.5 flex justify-between gap-2 text-ink-secondary">
                  Paid in <span className="font-semibold tabular-nums text-primary">{money(shown.paid)}</span>
                </p>
              )}
              <p className="flex justify-between gap-2 text-ink-secondary">
                Expected <span className="font-semibold tabular-nums text-ink">{money(shown.expected)}</span>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Chart range" className="flex gap-1">
          {FLOW_RANGES.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={range === r}
              onClick={() => {
                setRange(r);
                setActive(null);
              }}
              className={`h-8 min-w-[40px] rounded-full px-3 text-[12px] font-semibold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                range === r ? "bg-quiet text-ink" : "text-ink-secondary hover:text-ink"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-[12px] text-ink-secondary" aria-hidden="true">
          <span className="flex items-center gap-1.5">
            <span className="h-[2px] w-4 rounded-full bg-primary" />
            Paid in
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 border-t-[1.5px] border-dashed border-ink-muted" />
            Expected
          </span>
        </div>
      </div>
    </div>
  );
}
