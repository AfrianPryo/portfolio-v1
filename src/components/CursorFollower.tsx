"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/** Nama custom event yang dipakai komponen lain (mis. OrbitCard) untuk mengabari hover card 3D. */
export const ORBIT_CARD_HOVER_EVENT = "orbit-card-hover";
/** Custom event untuk menyembunyikan/menampilkan cursor secara paksa (dipakai LoadingScreen). */
export const CURSOR_VISIBILITY_EVENT = "cursor-visibility";

// ─── Config — ubah sesuka hati ─────────────────────────────
const CURSOR = {
  /** Ukuran default lingkaran (px) */
  size: 20,
  /** Ukuran saat hover elemen interaktif / card orbit (px) */
  sizeHover: 40,
  /** Warna fill state default */
  color: "#ffffff",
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
  /** Teks pill saat hover card orbit 3D */
  cardHoverText: "see detail",
  /** Jarak pill dari tepi kanan lingkaran (px) */
  pillGap: 10,
  /** Warna background pill */
  pillBackground: "#ffffff",
  /** Warna teks pill */
  pillTextColor: "#0a0a0a",
};
// ──────────────────────────────────────────────────────────

export function CursorFollower() {
  const dotRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dot = dotRef.current;
    const pill = pillRef.current;
    if (!dot || !pill) return;

    const target = { x: -999, y: -999 };
    let isHovering = false;
    let isCardHovering = false;
    let isForceHidden = false;
    

    gsap.set(dot, { x: -999, y: -999, opacity: 0 });
    // Posisi vertikal pill dikunci -50% (center) lewat gsap supaya animasi x/scale
    // berikutnya tidak menimpa transform yang sudah ada.
    gsap.set(pill, { yPercent: -50, x: -8, scale: 0.9, opacity: 0 });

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

    // ── Card orbit 3D hover: lingkaran jadi ring + pill "see detail" muncul ──
    const toCardHoverOn = () => {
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
      gsap.to(pill, {
        x: 0,
        scale: 1,
        opacity: 1,
        duration: CURSOR.hoverDuration,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    const toCardHoverOff = () => {
      gsap.to(pill, {
        x: -8,
        scale: 0.9,
        opacity: 0,
        duration: CURSOR.hoverDuration,
        ease: "power2.out",
        overwrite: "auto",
      });
      // Kembali ke state default hanya kalau tidak sedang hover elemen DOM interaktif lain
      if (!isHovering) toDefault();
    };

    // ── Mouse move ───────────────────────────────────────────
    const onMove = (e: MouseEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
      if (!isForceHidden) {
        gsap.to(dot, { opacity: 1, duration: 0.3, overwrite: false });
      }
    };

    // ── Hover (elemen DOM biasa) ───────────────────────────────
    const onMouseOver = (e: MouseEvent) => {
      if ((e.target as Element).closest(CURSOR.interactiveSelector)) {
        isHovering = true;
        if (!isCardHovering) toHover();
      }
    };

    const onMouseOut = (e: MouseEvent) => {
      if ((e.target as Element).closest(CURSOR.interactiveSelector)) {
        isHovering = false;
        if (!isCardHovering) toDefault();
      }
    };

    // ── Hover (card orbit 3D, via custom event dari canvas) ────
    const onOrbitCardHover = (e: Event) => {
      const detail = (e as CustomEvent<{ hovering: boolean }>).detail;
      isCardHovering = detail?.hovering ?? false;
      if (isCardHovering) toCardHoverOn();
      else toCardHoverOff();
    };

    const onCursorVisibility = (e: Event) => {
      const detail = (e as CustomEvent<{ visible: boolean }>).detail;
      isForceHidden = !(detail?.visible ?? true);
      gsap.to(dot, {
        opacity: isForceHidden ? 0 : 1,
        duration: 0.2,
        overwrite: "auto",
      });
    };

    // ── Click — kembali ke default, lalu hover lagi jika masih di atas elemen
    const onClick = (e: MouseEvent) => {
      toDefault();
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
      if (isForceHidden) return;
      gsap.to(dot, { opacity: 1, duration: 0.2 });
      if (isCardHovering) toCardHoverOn();
      else if (isHovering) toHover();
      else toDefault();
    };

    window.addEventListener("mousemove", onMove);
    document.addEventListener("mouseleave", onLeaveWindow);
    document.addEventListener("mouseenter", onEnterWindow);
    document.addEventListener("mouseover", onMouseOver);
    document.addEventListener("mouseout", onMouseOut);
    document.addEventListener("click", onClick);
    window.addEventListener(ORBIT_CARD_HOVER_EVENT, onOrbitCardHover);

    return () => {
      gsap.ticker.remove(ticker);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeaveWindow);
      document.removeEventListener("mouseenter", onEnterWindow);
      document.removeEventListener("mouseover", onMouseOver);
      document.removeEventListener("mouseout", onMouseOut);
      document.removeEventListener("click", onClick);
      window.addEventListener(ORBIT_CARD_HOVER_EVENT, onOrbitCardHover);
      window.addEventListener(CURSOR_VISIBILITY_EVENT, onCursorVisibility);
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
    >
      <div
        ref={pillRef}
        aria-hidden="true"
        style={{
          position: "absolute",
          left: `calc(100% + ${CURSOR.pillGap}px)`,
          top: "50%",
          padding: "8px 16px",
          borderRadius: 999,
          background: CURSOR.pillBackground,
          color: CURSOR.pillTextColor,
          fontSize: 12,
          fontWeight: 500,
          lineHeight: 1,
          whiteSpace: "nowrap",
          pointerEvents: "none",
          // Supaya pill tetap kebaca jelas & tidak ikut ter-invert oleh blend mode lingkaran
          mixBlendMode: "normal",
        }}
      >
        {CURSOR.cardHoverText}
      </div>
    </div>
  );
}