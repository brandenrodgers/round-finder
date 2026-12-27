"use client";

import { useEffect, useRef, useState } from "react";

const DURATION_MS = 450;

/**
 * A number that counts to its new value instead of jumping.
 *
 * It writes straight to the DOM so a count doesn't re-render its parent sixty
 * times a second. The digits are for sighted readers only: give assistive
 * technology the final text separately, or it will hear every step.
 */
export default function AnimatedNumber({ value }: { value: number }) {
  const element = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  // React renders the starting text once and then leaves the node alone.
  const [initial] = useState("0");

  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const from = shown.current;
    const show = (n: number) => {
      shown.current = n;
      node.textContent = n.toLocaleString("en-US");
    };
    if (from === value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      show(value);
      return;
    }

    const start = performance.now();
    let frame = 0;
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / DURATION_MS);
      const eased = 1 - (1 - progress) ** 3;
      show(Math.round(from + (value - from) * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span ref={element} style={{ fontVariantNumeric: "tabular-nums" }}>
      {initial}
    </span>
  );
}
