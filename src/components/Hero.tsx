"use client";

import { useEffect, useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { orbitItems, type OrbitItem } from "@/data/orbit-items";
import { OrbitScene, type OrbitState } from "./orbit/OrbitScene";

interface HeroProps {
  items?: OrbitItem[];
}

export function Hero({ items = orbitItems }: HeroProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const orbitState = useRef<OrbitState>({ y: 0 });
  const rotationTweenRef = useRef<gsap.core.Tween | null>(null);

  useGSAP(
    () => {
      const rotationTween = gsap.to(orbitState.current, {
        y: Math.PI * 2,
        duration: 60,
        ease: "none",
        repeat: -1,
      });
      rotationTweenRef.current = rotationTween;

      return () => {
        rotationTween.kill();
      };
    },
    { scope: rootRef, dependencies: [items] }
  );

  useEffect(() => {
    let idleTimeout: ReturnType<typeof setTimeout>;

    const BOOST_VALUE = 6; // ← kecepatan tetap saat scroll aktif, atur sesuka hati

    const triggerBoost = () => {
      const tween = rotationTweenRef.current;
      if (!tween) return;

      gsap.to(tween, {
        timeScale: BOOST_VALUE,
        duration: 0.3,
        overwrite: true,
      });

      clearTimeout(idleTimeout);
      idleTimeout = setTimeout(() => {
        gsap.to(tween, { timeScale: 1, duration: 1.2 });
      }, 150);
    };

    const handleWheel = () => {
      triggerBoost();
    };

    const handleTouchMove = () => {
      triggerBoost();
    };

    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });

    return () => {
      clearTimeout(idleTimeout);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, []);

  return (
    <section
      ref={rootRef}
      className="relative flex h-screen w-full items-center justify-center overflow-hidden"
    >
      <div className="h-[280px] w-[280px] md:h-full md:w-full">
        <OrbitScene
          orbitState={orbitState}
          count={items.length}
          centerOffset={[-0.2, 0.7, 0]}
          radius={6}
          cardHeight={2.6}
          orbitTiltX={28}
          orbitTiltZ={18}
          zoom={2.7}
          // cornerRadius={0.25}
        />
      </div>
    </section>
  );
}