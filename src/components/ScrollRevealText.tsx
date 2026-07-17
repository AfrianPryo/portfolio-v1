"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

interface ScrollRevealTextProps {
  text: string;
  className?: string;
  /** opacity of words before they're revealed, 0-1 */
  dimOpacity?: number;
  /** hex color for words before they're revealed */
  dimColor?: string;
  /** hex color for words once fully revealed */
  activeColor?: string;
  /**
   * Pin the section while the reveal plays, so the user's first scroll
   * is "consumed" finishing the animation before the page scrolls normally.
   * Default: true.
   */
  pin?: boolean;
  /** How much scroll distance (px) it takes to fully reveal the text while pinned. */
  scrollLength?: number;
}

/**
 * Splits `text` into words and progressively reveals them (opacity + color)
 * tied 1:1 to scroll position via GSAP ScrollTrigger `scrub`.
 * While `pin` is true, the section stays fixed on screen and "eats" the
 * user's scroll input until the reveal completes, then releases and the
 * page continues scrolling normally.
 */
export function ScrollRevealText({
  text,
  className = "",
  dimOpacity = 0.25,
  dimColor = "#6b7280", // gray-500
  activeColor = "#ffffff",
  pin = true,
  scrollLength,
}: ScrollRevealTextProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");

  useGSAP(
    () => {
      const wordEls = gsap.utils.toArray<HTMLElement>("[data-word]", containerRef.current!);
      gsap.set(wordEls, { opacity: dimOpacity, color: dimColor });

      const tween = gsap.to(wordEls, {
        opacity: 1,
        color: activeColor,
        stagger: 0.04,
        ease: "none",
      });

      const distance = scrollLength ?? Math.max(500, words.length * 28);

      // Measure how far the wrapper sits below the viewport top *right now*
      // (typically just the navbar's height, since the page loads at scrollY 0).
      // Using this as the pin start means the very first scroll pixel is
      // already consumed by the reveal, instead of waiting for the text to
      // reach the very top of the screen first.
      const initialOffset = wrapperRef.current!.getBoundingClientRect().top;

      const st = ScrollTrigger.create({
        trigger: wrapperRef.current,
        start: `top top+=${initialOffset}`,
        end: `+=${distance}`,
        pin: pin,
        pinSpacing: true,
        scrub: 0.5,
        animation: tween,
      });

      return () => {
        tween.kill();
        st.kill();
      };
    },
    { scope: wrapperRef, dependencies: [text, pin] }
  );

  return (
    <div ref={wrapperRef}>
      <p ref={containerRef} className={className}>
        {words.map((word, i) => (
          <span key={i} data-word className="inline-block will-change-[opacity,color]">
            {word}
            {i < words.length - 1 ? "\u00A0" : ""}
          </span>
        ))}
      </p>
    </div>
  );
}