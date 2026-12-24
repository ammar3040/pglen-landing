"use client";

import { useEffect, useRef } from "react";

/**
 * Large statement whose words light up as the visitor scrolls through it.
 * Without JavaScript, or with reduced motion, every word stays fully lit.
 */
export function ScrollStatement({ lines }: { lines: string[] }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const heading = ref.current;
    if (!heading || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = Array.from(heading.querySelectorAll<HTMLElement>("[data-word]"));
    heading.setAttribute("data-live", "true");
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = heading.getBoundingClientRect();
      const viewport = window.innerHeight;
      const progress = Math.min(1, Math.max(0, (viewport * 0.88 - rect.top) / (viewport * 0.4)));
      const lit = Math.round(progress * words.length);
      words.forEach((word, index) => word.toggleAttribute("data-lit", index < lit));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.cancelAnimationFrame(frame);
      heading.removeAttribute("data-live");
    };
  }, []);

  return (
    <h2 ref={ref}>
      {lines.map((line) => (
        <span key={line}>
          {line.split(" ").map((word, index) => (
            <span data-word key={`${word}-${index}`}>
              {word}{" "}
            </span>
          ))}
        </span>
      ))}
    </h2>
  );
}
