"use client";

import { useEffect, useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { orbitItems, type OrbitItem } from "@/data/orbit-items";
import { OrbitScene, type OrbitState } from "./orbit/OrbitScene";
import { CurvedGridBackground, type GridTiltState } from "./orbit/CurvedGridBackground";

// ─── Parallax config — ubah sesuka hati ───────────────────
const PARALLAX = {
  /** Maksimum tambahan tilt X dalam derajat (atas/bawah) */
  tiltX: 2,
  /** Maksimum tambahan tilt Z dalam derajat (kiri/kanan) */
  tiltZ: 1,
  /** Maksimum translasi X dalam unit 3-D world */
  translateX: 0.5,
  /** Maksimum translasi Y dalam unit 3-D world */
  translateY: 0.3,
  /** Durasi lerp GSAP (detik) — lebih besar = lebih lambat/lembut */
  ease: 0.6,
};

// ──────────────────────────────────────────────────────────

interface HeroProps {
  items?: OrbitItem[];
}

export function Hero({ items = orbitItems }: HeroProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const orbitState = useRef<OrbitState>({ y: 0 });
  const rotationTweenRef = useRef<gsap.core.Tween | null>(null);

  // Parallax target — nilai ini yang di-lerp oleh GSAP
  const parallax = useRef({
    tiltXOffset: 0,
    tiltZOffset: 0,
    translateX: 0,
    translateY: 0,
  });

  
// Tilt grid — di-drive dari mousemove yang sama dengan parallax
  const gridTilt = useRef<GridTiltState>({ rotateXOffset: 0, rotateYOffset: 0 });

  // ── Auto-rotate (tidak berubah) ──────────────────────────
  useGSAP(
    () => {
      const rotationTween = gsap.to(orbitState.current, {
        y: Math.PI * 2,
        duration: 60,
        ease: "none",
        repeat: -1,
      });
      rotationTweenRef.current = rotationTween;
      return () => rotationTween.kill();
    },
    { scope: rootRef, dependencies: [items] }
  );

  // ── Scroll boost (tidak berubah) ─────────────────────────
// ── Scroll boost (arah kini ikut arah scroll) ────────────
  useEffect(() => {
    let idleTimeout: ReturnType<typeof setTimeout>;
    const BOOST_VALUE = 15;
    let lastTouchY: number | null = null;

    const triggerBoost = (direction: 1 | -1) => {
      const tween = rotationTweenRef.current;
      if (!tween) return;
      gsap.to(tween, {
        timeScale: BOOST_VALUE * direction,
        duration: 0.3,
        overwrite: true,
      });
      clearTimeout(idleTimeout);
      idleTimeout = setTimeout(() => {
        gsap.to(tween, { timeScale: 1, duration: 1.2 });
      }, 150);
    };

    const handleWheel = (e: WheelEvent) => {
      // scroll bawah (deltaY > 0) → kanan (positif)
      // scroll atas  (deltaY < 0) → kiri  (negatif)
      const direction = e.deltaY > 0 ? 1 : -1;
      triggerBoost(direction);
    };

    const handleTouchStart = (e: TouchEvent) => {
      lastTouchY = e.touches[0]?.clientY ?? null;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const currentY = e.touches[0]?.clientY;
      if (currentY == null || lastTouchY == null) return;
      // jari geser ke atas (layar terasa scroll ke bawah) → kanan
      const deltaY = lastTouchY - currentY;
      const direction = deltaY > 0 ? 1 : -1;
      triggerBoost(direction);
      lastTouchY = currentY;
    };

    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    return () => {
      clearTimeout(idleTimeout);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, []);

  // ── Parallax — mouse move di dalam section ───────────────
  useEffect(() => {
    const section = rootRef.current;
    if (!section) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = section.getBoundingClientRect();

      // Normalise ke [-1, 1] relatif terhadap tengah section
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

      // Target akhir (akan di-lerp oleh GSAP)
      gsap.to(parallax.current, {
        tiltXOffset: -ny * PARALLAX.tiltX,   // naik → tilt ke depan
        tiltZOffset:  nx * PARALLAX.tiltZ,   // kanan → tilt kanan
        translateX:   nx * PARALLAX.translateX,
        translateY:  -ny * PARALLAX.translateY,
        duration: PARALLAX.ease * 10,         // gsap duration ≈ ease feel
        ease: "power2.out",
        overwrite: "auto",
      });

      gsap.to(gridTilt.current, {
        rotateXOffset: -ny * 6,   // maks ±6° mengikuti gerak vertikal mouse
        rotateYOffset:  nx * 6,   // maks ±6° mengikuti gerak horizontal mouse
        duration: PARALLAX.ease * 10,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    // Reset saat kursor keluar section
    const handleMouseLeave = () => {
      gsap.to(parallax.current, {
        tiltXOffset: 0,
        tiltZOffset: 0,
        translateX: 0,
        translateY: 0,
        duration: 0.8,
        ease: "power2.out",
        overwrite: "auto",
      });

      gsap.to(gridTilt.current, {
        rotateXOffset: 0,
        rotateYOffset: 0,
        duration: 0.8,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    section.addEventListener("mousemove", handleMouseMove);
    section.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      section.removeEventListener("mousemove", handleMouseMove);
      section.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  return (
    <section
      ref={rootRef}
      className="relative flex h-screen w-full items-center justify-center overflow-hidden"
    >
      <CurvedGridBackground tiltRef={gridTilt} />

      <div className="h-[280px] w-[280px] md:h-full md:w-full">
        <OrbitScene
          orbitState={orbitState}
          parallax={parallax}
          count={items.length}
          centerOffset={[-0.2, 0.4, 0]}
          radius={6}
          cardHeight={2.6}
          orbitTiltX={28}
          orbitTiltZ={18}
          zoom={2.55}
        />
      </div>
      

      {/* Layer 3: Efek Vignette K95 Semesta (Lapisan Paling Depan) */}
      <div 
        className="pointer-events-none absolute inset-0 z-20"
        style={{
          background: `
            radial-gradient(
              circle at 50% 50%, 
              transparent 15%, 
              rgba(31, 29, 29, 0.4) 50%, 
              rgb(0, 0, 0) 90%
            )
          `
        }}
      />

      {/* Layer 4: Grain noise animasi — sangat halus, cuma hidup di hero section ini */}
      <div className="hero-grain-overlay pointer-events-none absolute inset-0 z-30" />
      <style>{`
        .hero-grain-overlay {
          opacity: 1;
          mix-blend-mode: overlay;
          background-image: url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
          background-repeat: repeat;
          background-size: 200px 200px;
        }

      `}</style>
    </section>
  );
}