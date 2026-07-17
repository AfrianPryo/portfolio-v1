"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import type { WorkCategory } from "@/data/work-items";

interface TabsProps {
  active: WorkCategory;
  onChange: (value: WorkCategory) => void;
}

const TABS: { label: string; value: WorkCategory }[] = [
  { label: "Work", value: "work" },
  { label: "Play", value: "play" },
];

export function Tabs({ active, onChange }: TabsProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.from(rootRef.current, {
      opacity: 0,
      y: 10,
      duration: 0.6,
      delay: 0.3,
      ease: "power3.out",
    });
  }, { scope: rootRef });

  return (
    <div ref={rootRef} className="flex gap-8 px-6 pt-6 pb-4 md:px-12 md:pt-24">
      {TABS.map((tab) => (
        <button
          key={tab.value}
          onClick={() => onChange(tab.value)}
          className={`text-xl font-semibold tracking-tight transition-colors md:text-2xl ${
            active === tab.value ? "text-white" : "text-white/35 hover:text-white/60"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
