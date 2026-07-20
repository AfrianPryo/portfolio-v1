"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { gsap } from "@/lib/gsap";
import type { OrbitItem } from "@/data/orbit-items";

interface OrbitListViewProps {
  items: OrbitItem[];
}

// ─── Config preview image mengikuti kursor ─────────────────
const IMAGE_WIDTH = 260;
const IMAGE_HEIGHT = 340;
const CURSOR_OFFSET_X = 28;

// Seberapa jauh gerakan horizontal kursor diterjemahkan jadi tilt (derajat).
// Dibatasi (clamp) supaya gerakan cepat tidak bikin gambar muter berlebihan.
const TILT_MAX_DEG = 12;
const TILT_VELOCITY_DIVISOR = 12;

export function OrbitListView({ items }: OrbitListViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageWrapperRef = useRef<HTMLDivElement>(null);

  // quickTo GSAP untuk posisi + tilt — masing-masing punya durasi/ease
  // sendiri supaya posisi "mengejar" kursor lebih cepat, sementara tilt
  // meluruh lebih lambat & lembut (kesan "berat"/playful ala Pacôme).
  const quickX = useRef<((value: number) => void) | null>(null);
  const quickY = useRef<((value: number) => void) | null>(null);
  const quickRotate = useRef<((value: number) => void) | null>(null);

  const lastX = useRef<number | null>(null);
  const rotateResetTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const enterTweenRef = useRef<gsap.core.Tween | null>(null);

  // Setup awal: posisi transform + quickTo, dijalankan sekali.
useEffect(() => {
    const wrapper = imageWrapperRef.current;
    if (!wrapper) return;

    gsap.set(wrapper, { opacity: 0, scale: 0.35, rotate: 0, x: 0, y: 0, filter: "blur(6px)" });
    quickX.current = gsap.quickTo(wrapper, "x", { duration: 0.55, ease: "power3.out" });
    quickY.current = gsap.quickTo(wrapper, "y", { duration: 0.55, ease: "power3.out" });
    quickRotate.current = gsap.quickTo(wrapper, "rotate", { duration: 0.7, ease: "power3.out" });
  }, []);

  // Ikuti kursor — posisi + tilt berdasarkan kecepatan horizontal.
  // Listener dipasang di container (bukan per-item) supaya gambar tetap
  // lembut mengikuti kursor selama hover aktif, tapi VISIBILITY-nya
  // (opacity/scale) sepenuhnya dikontrol oleh hover di judul saja.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleMouseMove = (e: MouseEvent) => {
      quickX.current?.(e.clientX + CURSOR_OFFSET_X);
      quickY.current?.(e.clientY - IMAGE_HEIGHT / 2);

      if (lastX.current !== null) {
        const deltaX = e.clientX - lastX.current;
        const tilt = gsap.utils.clamp(
          -TILT_MAX_DEG,
          TILT_MAX_DEG,
          deltaX / TILT_VELOCITY_DIVISOR
        );
        quickRotate.current?.(tilt);

        // Kalau kursor berhenti bergerak, luruskan lagi tilt-nya ke 0
        // supaya gambar tidak "nyangkut" miring saat idle.
        if (rotateResetTimeout.current) clearTimeout(rotateResetTimeout.current);
        rotateResetTimeout.current = setTimeout(() => quickRotate.current?.(0), 100);
      }
      lastX.current = e.clientX;
    };

    container.addEventListener("mousemove", handleMouseMove);
    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
      if (rotateResetTimeout.current) clearTimeout(rotateResetTimeout.current);
    };
  }, []);

const handleTitleEnter = useCallback((index: number) => {
    setHoveredIndex(index);
    const wrapper = imageWrapperRef.current;
    if (!wrapper) return;

    enterTweenRef.current?.kill();

    // Reset paksa ke kondisi awal SEBELUM animasi masuk dijalankan.
    // Ini penting saat pindah hover langsung dari judul lain — tanpa
    // reset ini, tween "leave" milik judul sebelumnya belum sempat
    // mengecilkan wrapper sebelum di-overwrite oleh tween "enter" baru,
    // sehingga animasi "muncul dari kecil" jadi tidak terlihat.
    gsap.set(wrapper, { opacity: 0, scale: 0.35, filter: "blur(6px)" });

    enterTweenRef.current = gsap.to(wrapper, {
      opacity: 1,
      scale: 1,
      filter: "blur(0px)",
      duration: 0.85,
      ease: "expo.out",
      overwrite: "auto",
    });
  }, []);

const handleTitleLeave = useCallback(() => {
    setHoveredIndex(null);
    const wrapper = imageWrapperRef.current;
    if (!wrapper) return;

    enterTweenRef.current?.kill();
    enterTweenRef.current = gsap.to(wrapper, {
      opacity: 0,
      scale: 0.35,
      filter: "blur(6px)",
      duration: 0.45,
      ease: "power3.inOut",
      overwrite: "auto",
    });
  }, []);

  const hoveredItem = hoveredIndex !== null ? items[hoveredIndex] : null;

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full items-center overflow-y-auto py-6 pl-50 pr-6"
    >
      <ul className="flex flex-col gap-1 md:gap-1">
        {items.map((item, index) => {
          const title = item.title ?? item.alt;
          const isHovered = hoveredIndex === index;

          const titleClassName = `inline-block cursor-pointer select-none text-4xl font-[500] uppercase tracking-tighter transition-colors duration-500 ease-out sm:text-5xl md:text-5xl lg:text-6xl ${
            isHovered ? "text-white" : "text-white/35"
          }`;

          const sharedHandlers = {
            onMouseEnter: () => handleTitleEnter(index),
            onMouseLeave: handleTitleLeave,
          };

          return (
            <li key={item.id} className="py-1 md:py-2">
              {item.href ? (
                item.href.startsWith("/") ? (
                  <Link href={item.href} className={titleClassName} {...sharedHandlers}>
                    {title}
                  </Link>
                ) : (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={titleClassName}
                    {...sharedHandlers}
                  >
                    {title}
                  </a>
                )
              ) : (
                <span className={titleClassName} {...sharedHandlers}>
                  {title}
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {/* Preview image — mengikuti kursor + tilt kecepatan, desktop only */}
      <div
        ref={imageWrapperRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-40 hidden overflow-hidden rounded-md opacity-0 shadow-[0_20px_60px_rgba(0,0,0,0.5)] md:block"
        style={{ width: IMAGE_WIDTH, height: IMAGE_HEIGHT }}
      >
        {hoveredItem && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={hoveredItem.id}
            src={hoveredItem.src}
            alt={hoveredItem.alt}
            className="h-full w-full object-cover"
          />
        )}
      </div>
    </div>
  );
}