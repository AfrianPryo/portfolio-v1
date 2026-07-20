"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { orbitItems, type OrbitItem } from "@/data/orbit-items";
import { orbitItemsPlay } from "@/data/orbit-items-play";
import { OrbitScene, type OrbitState } from "./orbit/OrbitScene";
import { CurvedGridBackground, type GridTiltState } from "./orbit/CurvedGridBackground";
import { OrbitListView } from "./orbit/OrbitListView";
import { OrbitCoreScene } from "./orbit/OrbitCoreScene";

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

// Kecepatan dasar rotasi core: 1 putaran penuh per 60 detik (radian/detik),
// menggantikan pendekatan lama (tween duration:60 + repeat:-1) yang
// terikat batas waktu awal (t=0) dan bisa "mentok" saat di-reverse lama.
const BASE_ROTATION_SPEED = (Math.PI * 2) / 60;

// ──────────────────────────────────────────────────────────

interface HeroProps {
  items?: OrbitItem[];
  visible?: boolean;
}

type OrbitMode = "work" | "play";
type ViewMode = "orbit" | "list";

export function Hero({
  items = orbitItems,
  visible = true,
}: HeroProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current) return;

    if (visible) {
      gsap.fromTo(
        rootRef.current,
        {
          opacity: 0,
          y: 30,
        },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          ease: "power3.out",
          clearProps: "opacity,transform",
        }
      );
    }
  }, [visible]);
  const orbitState = useRef<OrbitState>({ y: 0 });
  // Kecepatan rotasi saat ini (radian/detik, bisa negatif = arah sebaliknya).
  // Di-tween oleh scroll boost, lalu dipakai tiap frame oleh ticker di bawah
  // untuk menambah orbitState.current.y — TANPA batas arah/waktu, jadi tidak
  // akan pernah "mentok" walau di-reverse berkali-kali secara terus-menerus.
  const rotationSpeed = useRef({ value: BASE_ROTATION_SPEED });

  // work/play mode — pindah ke sini dari Navbar. "work" tetap default.
  // Mengganti mode ini akan (1) mengganti list kartu yang di-orbit,
  // (2) me-reset rotasi orbit ke 0, dan (3) me-restart entrance
  // (core lalu kartu satu-per-satu) via remount OrbitScene (key={mode}).
  const [mode, setMode] = useState<OrbitMode>("work");
  const activeItems = mode === "play" ? orbitItemsPlay : items;

  // orbit/list view — mode tampilan terpisah dari work/play.
  // "orbit" = tampilan 3-D orbit seperti sekarang, "list" = tampilan
  // list (implementasi rendering list-nya menyusul, state-nya
  // disiapkan dulu di sini supaya toggle-nya siap dipakai).
  const [viewMode, setViewMode] = useState<ViewMode>("orbit");

    // Crossfade ringan orbit <-> list: saat viewMode berubah, tunda swap
  // komponen yang benar-benar di-render (`renderedView`) sampai fade-out
  // selesai. Ini yang bikin transisi tidak "snap" (Canvas lama tidak
  // langsung unmount tiba-tiba di tengah opacity masih 1).
  const [renderedView, setRenderedView] = useState<ViewMode>("orbit");
  const [isFadingOut, setIsFadingOut] = useState(false);
  const crossfadeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const CROSSFADE_MS = 450;

  useEffect(() => {
    if (viewMode === renderedView) return;
    setIsFadingOut(true);
    crossfadeTimeout.current = setTimeout(() => {
      setRenderedView(viewMode);
      setIsFadingOut(false);
    }, CROSSFADE_MS);
    return () => {
      if (crossfadeTimeout.current) clearTimeout(crossfadeTimeout.current);
    };
  }, [viewMode, renderedView]);

  // Handler toggle di-satukan jadi satu fungsi ber-memo (useCallback) supaya:
  // (1) reference-nya stabil antar render — tidak dibuat ulang tiap kali
  //     Hero re-render, jadi tidak trigger re-render turunannya secara
  //     tidak perlu; (2) satu sumber kebenaran untuk pindah mode, jadi
  //     tidak ada risiko typo/ketidaksimetrisan antara handler tombol
  //     "works" dan "play"; (3) pakai functional update supaya klik
  //     beruntun/cepat tetap konsisten dan tidak "nyangkut" di satu mode.
  const handleModeChange = useCallback((next: OrbitMode) => {
    setMode((current) => (current === next ? current : next));
  }, []);

  // Toggle di-memoize supaya reference-nya stabil antar render —
  // sebelumnya inline arrow function dibuat ulang tiap kali Hero re-render.

  // Handler untuk toggle orbit/list view — sama pola dengan
  // handleModeChange, functional update + toggle sederhana.
  const handleViewModeChange = useCallback(() => {
    setViewMode((current) => (current === "orbit" ? "list" : "orbit"));
  }, []);

  // Parallax target — nilai ini yang di-lerp oleh GSAP
  const parallax = useRef({
    tiltXOffset: 0,
    tiltZOffset: 0,
    translateX: 0,
    translateY: 0,
  });

  
// Tilt grid — di-drive dari mousemove yang sama dengan parallax
  const gridTilt = useRef<GridTiltState>({ rotateXOffset: 0, rotateYOffset: 0 });

  // ── Auto-rotate (reset ke 0 tiap ganti mode) ─────────────
  useGSAP(
    () => {
      orbitState.current.y = 0;
      rotationSpeed.current.value = BASE_ROTATION_SPEED;

      const tick = (_time: number, deltaTime: number) => {
        // deltaTime dari gsap.ticker dalam milidetik.
        orbitState.current.y += rotationSpeed.current.value * (deltaTime / 1000);
      };

      gsap.ticker.add(tick);
      return () => gsap.ticker.remove(tick);
    },
    { scope: rootRef, dependencies: [mode, items] }
  );

  // ── Scroll boost (tidak berubah) ─────────────────────────
// ── Scroll boost (arah kini ikut arah scroll) ────────────
  useEffect(() => {
    let idleTimeout: ReturnType<typeof setTimeout>;
    const BOOST_MULTIPLIER = 15;
    let lastTouchY: number | null = null;

    const triggerBoost = (direction: 1 | -1) => {
      gsap.to(rotationSpeed.current, {
        value: BASE_ROTATION_SPEED * BOOST_MULTIPLIER * direction,
        duration: 0.3,
        overwrite: true,
      });
      clearTimeout(idleTimeout);
      idleTimeout = setTimeout(() => {
        gsap.to(rotationSpeed.current, {
          value: BASE_ROTATION_SPEED,
          duration: 1.2,
        });
      }, 150);
    };

    const handleWheel = (e: WheelEvent) => {
      const direction = e.deltaY > 0 ? 1 : -1;
      triggerBoost(direction);
    };

    const handleTouchStart = (e: TouchEvent) => {
      lastTouchY = e.touches[0]?.clientY ?? null;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const currentY = e.touches[0]?.clientY;
      if (currentY == null || lastTouchY == null) return;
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
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

      gsap.to(parallax.current, {
        tiltXOffset: -ny * PARALLAX.tiltX,
        tiltZOffset:  nx * PARALLAX.tiltZ,
        translateX:   nx * PARALLAX.translateX,
        translateY:  -ny * PARALLAX.translateY,
        duration: PARALLAX.ease * 10,
        ease: "power2.out",
        overwrite: "auto",
      });

      gsap.to(gridTilt.current, {
        rotateXOffset: -ny * 6,
        rotateYOffset:  nx * 6,
        duration: PARALLAX.ease * 10,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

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
      style={{
        opacity: visible ? 1 : 0,
      }}
    >
      <CurvedGridBackground tiltRef={gridTilt} />

      {/* work/play toggle — dipindah dari Navbar ke sini. Fixed
          top-center terhadap viewport, tetap terlihat kapan pun.
          Dibungkus dengan `isolate` + z-index tinggi supaya toggle ini
          SELALU membentuk stacking context sendiri di atas Canvas/WebGL
          dan layer-layer lain (vignette, grain), apa pun urutan DOM atau
          transform yang terjadi di section ini. Sebelumnya toggle bisa
          "kejeblos" di belakang elemen lain dan hanya salah satu tombol
          yang menerima klik. */}
      <nav
        aria-label="Mode switch"
        className="fixed top-4 left-1/2 z-30 isolate flex h-12 -translate-x-1/2 items-center justify-center gap-4 px-4 md:top-8"
      >
        {(
          [
            { value: "work", label: "works" },
            { value: "play", label: "play" },
          ] as const
        ).map((option, i) => (
          <span key={option.value} className="contents">
            {i > 0 && (
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white/60" />
            )}
            <button
              type="button"
              onClick={() => handleModeChange(option.value)}
              data-orbit-mode-button
              data-active={mode === option.value}
              className={`pointer-events-auto relative z-[999] cursor-pointer select-none bg-transparent text-base font-[500] tracking-tight transition-colors duration-200 ${
                mode === option.value
                  ? "!text-white"
                  : "!text-white/50 hover:!text-white/70"
              }`}
              aria-label={`Switch to ${option.value} mode`}
              aria-pressed={mode === option.value}
            >
              {option.label}
            </button>
          </span>
        ))}
      </nav>

      <div className="fixed bottom-4 left-4 z-30 isolate md:bottom-8 md:left-8">
        <nav
          aria-label="View mode switch"
          className="pointer-events-auto flex h-12 items-center justify-center gap-4 rounded-full bg-white px-5 shadow-[0_4px_20px_rgba(0,0,0,0.25)] transition-transform duration-300 ease-out hover:scale-[1.06] active:scale-[0.97]"
        >
          {(
            [
              { value: "orbit", label: "orbit" },
              { value: "list", label: "list" },
            ] as const
          ).map((option, i) => (
            <span key={option.value} className="contents">
              {/* Titik pemisah antar opsi, versi hitam transparan agar serasi dengan teks */}
              {i > 0 && (
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-black" />
              )}
              <button
                type="button"
                onClick={handleViewModeChange}
                data-view-mode={viewMode}
                data-active={viewMode === option.value}
                className={`relative cursor-pointer select-none bg-transparent text-base font-semibold tracking-tight transition-colors duration-200 ${
                  viewMode === option.value
                    ? "!text-black"
                    : "!text-black/40 hover:!text-black/70"
                }`}
                aria-label={`Switch to ${option.value} view`}
                aria-pressed={viewMode === option.value}
              >
                {option.label}
              </button>
            </span>
          ))}
        </nav>
      </div>


      <div className="h-full w-full md:h-full md:w-full">
        <div
          className={`flex h-full w-full transition-opacity duration-[450ms] ease-out ${
            isFadingOut ? "opacity-0" : "opacity-100"
          }`}
        >
          {renderedView === "orbit" ? (
            <OrbitScene
              orbitState={orbitState}
              parallax={parallax}
              items={activeItems}
              count={activeItems.length}
              centerOffset={[-0.2, 0.4, 0]}
              radius={6}
              cardHeight={2.6}
              orbitTiltX={28}
              orbitTiltZ={18}
              zoom={2.55}
            />
          ) : (
            <>
              <div className="h-full min-w-0 flex-1">
                <OrbitListView items={activeItems} />
              </div>
              {/* Core mengisi sisi kanan saat list — desktop only, sesuai
                  OrbitListView yang juga desktop-oriented untuk preview image */}
              <div className="hidden h-full w-[46%] max-w-[680px] shrink-0 md:block">
                <OrbitCoreScene orbitState={orbitState} cameraDistance={10} />
              </div>
            </>
          )}
        </div>
      </div>
      

      {/* Layer 3: Efek Vignette K95 Semesta (Lapisan Paling Depan) */}
      <div 
        className="pointer-events-none absolute inset-0 z-20"
        style={{
          background: `
            radial-gradient(
              circle at 50% 50%, 
              transparent 15%, 
              rgba(31, 29, 29, 0.26) 50%, 
              rgba(3, 3, 3, 0.74) 90%
            )
          `
        }}
      />
    </section>
  );
}