"use client";

import { useState } from "react";
import { Hero } from "@/components/Hero";
import { LoadingScreen } from "@/components/LoadingScreen";

export default function Home() {
  const [showHero, setShowHero] = useState(false);

  return (
    <main>
      {!showHero && (
        <LoadingScreen
          onFinish={() => setShowHero(true)}
        />
      )}

      <Hero visible={showHero} />
    </main>
  );
}