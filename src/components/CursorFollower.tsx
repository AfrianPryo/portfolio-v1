"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

// ─── Config — ubah sesuka hati ─────────────────────────────
const CURSOR = {
  /** Ukuran default lingkaran (px) */
  size: 20,
  /** Ukuran saat hover elemen interaktif (px) */
  sizeHover: 40,
  /** Warna fill state default */
  color: "#f16001",
  /** Warna border state hover */
  borderColor: "#ffffff",
  /** Ketebalan border saat hover (px) */
  borderWidth: 2,
  /** Blend mode — "difference" membuat efek warna negatif terhadap background */
  blendMode: "difference" as const,
  /** Durasi lerp mengikuti kursor (detik) — lebih besar = lebih lambat */
  lerpDuration: 0.7,
  /** Durasi transisi hover / click (detik) */
  hoverDuration: 0.25,
  /** Elemen yang dianggap interaktif */
  interactiveSelector: 'a, button, [role="button"], input, textarea, select, label, [tabindex]',
};
// ──────────────────────────────────────────────────────────

export function CursorFollower() {
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dot = dotRef.current;
    if (!dot) return;

    const target = { x: -999, y: -999 };
    let isHovering = false;

    gsap.set(dot, { x: -999, y: -999, opacity: 0 });

    // ── Ticker — lerp posisi tiap frame ─────────────────────
    const ticker = gsap.ticker.add(() => {
      gsap.to(dot, {
        x: target.x,
        y: target.y,
        duration: CURSOR.lerpDuration,
        ease: "power3.out",
        overwrite: "auto",
      });
    });

    // ── Helpers: set state visual ────────────────────────────
    const toDefault = (immediate = false) => {
      gsap.to(dot, {
        width: CURSOR.size,
        height: CURSOR.size,
        background: CURSOR.color,
        border: "0px solid transparent",
        opacity: 1,
        duration: immediate ? 0 : CURSOR.hoverDuration,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    const toHover = () => {
      gsap.to(dot, {
        width: CURSOR.sizeHover,
        height: CURSOR.sizeHover,
        background: "transparent",
        border: `${CURSOR.borderWidth}px solid ${CURSOR.borderColor}`,
        opacity: 1,
        duration: CURSOR.hoverDuration,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    // ── Mouse move ───────────────────────────────────────────
    const onMove = (e: MouseEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
      gsap.to(dot, { opacity: 1, duration: 0.3, overwrite: false });
    };

    // ── Hover ────────────────────────────────────────────────
    const onMouseOver = (e: MouseEvent) => {
      if ((e.target as Element).closest(CURSOR.interactiveSelector)) {
        isHovering = true;
        toHover();
      }
    };

    const onMouseOut = (e: MouseEvent) => {
      if ((e.target as Element).closest(CURSOR.interactiveSelector)) {
        isHovering = false;
        toDefault();
      }
    };

    // ── Click — kembali ke default, lalu hover lagi jika masih di atas elemen
    const onClick = (e: MouseEvent) => {
      toDefault();
      // Setelah animasi selesai, cek apakah kursor masih di atas elemen interaktif
      setTimeout(() => {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        if (el && (el as Element).closest(CURSOR.interactiveSelector)) {
          isHovering = true;
          toHover();
        }
      }, CURSOR.hoverDuration * 1000 + 50);
    };

    // ── Sembunyikan saat keluar window ───────────────────────
    const onLeaveWindow = () => gsap.to(dot, { opacity: 0, duration: 0.2 });
    const onEnterWindow = () => {
      gsap.to(dot, {
        opacity: 1,
        duration: 0.2,
      });
      // Pulihkan state yang benar saat kursor masuk kembali
      if (isHovering) toHover(); else toDefault();
    };

    window.addEventListener("mousemove", onMove);
    document.addEventListener("mouseleave", onLeaveWindow);
    document.addEventListener("mouseenter", onEnterWindow);
    document.addEventListener("mouseover", onMouseOver);
    document.addEventListener("mouseout", onMouseOut);
    document.addEventListener("click", onClick);

    return () => {
      gsap.ticker.remove(ticker);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeaveWindow);
      document.removeEventListener("mouseenter", onEnterWindow);
      document.removeEventListener("mouseover", onMouseOver);
      document.removeEventListener("mouseout", onMouseOut);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <div
      ref={dotRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: CURSOR.size,
        height: CURSOR.size,
        borderRadius: "50%",
        background: CURSOR.color,
        border: "0px solid transparent",
        pointerEvents: "none",
        zIndex: 99999,
        translate: "-50% -50%",
        willChange: "transform",
        mixBlendMode: CURSOR.blendMode,
      }}
    />
  );
}