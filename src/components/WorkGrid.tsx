"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { WorkCard } from "./WorkCard";
import { CTACard } from "./CTACard";
import type { WorkItem } from "@/data/work-items";

interface WorkGridProps {
  items: WorkItem[];
  // index at which to inject the "Let's work together" CTA card, 0-based
  ctaIndex?: number;
}

export function WorkGrid({ items, ctaIndex = 2 }: WorkGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const cards = gsap.utils.toArray<HTMLElement>("[data-card]", gridRef.current!);

      cards.forEach((card, i) => {
        gsap.fromTo(
          card,
          { y: 40, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            ease: "power3.out",
            delay: (i % 3) * 0.08,
            scrollTrigger: {
              trigger: card,
              start: "top 90%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });

      return () => ScrollTrigger.getAll().forEach((t) => t.kill());
    },
    { dependencies: [items], scope: gridRef }
  );

  return (
    <div
      ref={gridRef}
      key={items.map((i) => i.id).join("-")}
      className="columns-1 gap-4 px-4 sm:columns-2 md:columns-3 md:gap-3 md:px-12"
    >
      {items.map((item, i) => (
        <div key={item.id}>
          {/* {i === ctaIndex && <CTACard />} */}
          <WorkCard item={item} />
        </div>
      ))}
    </div>
  );
}
