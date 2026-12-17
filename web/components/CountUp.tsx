"use client";

import { useEffect, useRef, useState } from "react";

/** Number that counts up from zero when it scrolls into view. */
export default function CountUp({ value, decimals = 0, suffix = "", duration = 750 }: {
  value: number;
  decimals?: number;
  suffix?: string;
  duration?: number;
}) {
  const [shown, setShown] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!el) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (motion.matches) {
        setShown(value);
        return;
      }
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        setShown(value * (1 - Math.pow(1 - p, 3)));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    const finish = () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      setShown(value);
    };
    motion.addEventListener("change", finish);
    observer.observe(el);
    return () => {
      motion.removeEventListener("change", finish);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {shown.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}
