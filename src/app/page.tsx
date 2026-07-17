"use client";

import { useMemo, useState } from "react";
import { Hero } from "@/components/Hero";
import { Tabs } from "@/components/Tabs";
import { WorkGrid } from "@/components/WorkGrid";
import { workItems, type WorkCategory } from "@/data/work-items";

export default function Home() {
  const [category, setCategory] = useState<WorkCategory>("work");

  const filtered = useMemo(
    () => workItems.filter((item) => item.category === category),
    [category]
  );

  return (
    <main>
      <Hero />
      <Tabs active={category} onChange={setCategory} />
      <WorkGrid items={filtered} ctaIndex={2} />
    </main>
  );
}
