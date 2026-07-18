"use client";

import { useEffect, useRef } from "react";

export interface GridTiltState {
  rotateXOffset: number;
  rotateYOffset: number;
}

interface CurvedGridBackgroundProps {
  tiltRef: React.MutableRefObject<GridTiltState>;
  /** Kemiringan dasar dome, derajat */
  baseRotateX?: number;
  /** Ukuran sel grid, px */
  cellSize?: number;
  /** Warna garis grid */
  lineColor?: string;
}

export function CurvedGridBackground({
  tiltRef,
  baseRotateX = 55,
  cellSize = 48,
  lineColor = "rgba(255,255,255,0.08)",
}: CurvedGridBackgroundProps) {
  const planeRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const plane = planeRef.current;
      if (plane) {
        const { rotateXOffset, rotateYOffset } = tiltRef.current;
        plane.style.transform = `rotateX(${baseRotateX + rotateXOffset}deg) rotateZ(${rotateYOffset}deg)`;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [tiltRef, baseRotateX]);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        perspective: "800px",
        perspectiveOrigin: "50% 30%",
      }}
    >
      <div
        ref={planeRef}
        className="absolute left-1/2 top-1/2"
        style={{
          width: "220vw",
          height: "220vh",
          marginLeft: "-110vw",
          marginTop: "-110vh",
          backgroundImage: `
            repeating-linear-gradient(0deg, ${lineColor} 0 1px, transparent 1px ${cellSize}px),
            repeating-linear-gradient(90deg, ${lineColor} 0 1px, transparent 1px ${cellSize}px)
          `,
          transformStyle: "preserve-3d",
          maskImage:
            "radial-gradient(ellipse 70% 60% at 50% 40%, black 40%, transparent 60%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 70% 60% at 50% 40%, black 40%, transparent 60%)",
        }}
      />
    </div>
  );
}