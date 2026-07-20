"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { CURSOR_VISIBILITY_EVENT } from "@/components/CursorFollower";

// ─── Config — ubah sesuka hati ─────────────────────────────
const COUNT_DURATION = 2.5; // detik, lama hitungan 0 → 100
const SYMBOL_SRC = "/images/symbol-black.png"; // ganti ke path simbol asli
const SYMBOL_SIZE = 64; // px

interface LoadingScreenProps {
  onFinish?: () => void;
}

export function LoadingScreen({
  onFinish,
}: LoadingScreenProps) {
  const [count, setCount] = useState(0);
  const [isDone, setIsDone] = useState(false); // true = boleh mulai animasi keluar
  const [isUnmounted, setIsUnmounted] = useState(false); // true = hapus dari DOM total

  const screenRef = useRef<HTMLDivElement>(null); // layer putih + simbol + angka
  const curtainRef = useRef<HTMLDivElement>(null); // layer hitam wipe
  const windowLoadedRef = useRef(false);
  const countReachedRef = useRef(false);

  // Kunci scroll selama loading screen aktif.
useLayoutEffect(() => {
    document.body.style.overflow = "hidden";
    window.dispatchEvent(
      new CustomEvent(CURSOR_VISIBILITY_EVENT, { detail: { visible: false } })
    );
    return () => {
      document.body.style.overflow = "";
      window.dispatchEvent(
        new CustomEvent(CURSOR_VISIBILITY_EVENT, { detail: { visible: true } })
      );
    };
  }, []);

  // Hitung 0 → 100. Setelah sampai 100 DAN window sudah `load`, baru
  // dianggap "done" (memicu animasi curtain hitam).
  useEffect(() => {
    const proxy = { value: 0 };

    const tryFinish = () => {
      if (countReachedRef.current && windowLoadedRef.current) {
        setIsDone(true);
      }
    };

    const handleWindowLoad = () => {
      windowLoadedRef.current = true;
      tryFinish();
    };

    if (document.readyState === "complete") {
      handleWindowLoad();
    } else {
      window.addEventListener("load", handleWindowLoad);
    }

    const tween = gsap.to(proxy, {
      value: 100,
      duration: COUNT_DURATION,
      ease: "power2.inOut",
      onUpdate: () => setCount(Math.round(proxy.value)),
      onComplete: () => {
        countReachedRef.current = true;
        tryFinish();
      },
    });

    return () => {
      tween.kill();
      window.removeEventListener("load", handleWindowLoad);
    };
  }, []);

  // Sequence keluar: curtain hitam masuk dari bawah menutup penuh layar,
  // layer putih dihapus SAAT tertutup penuh (tidak kelihatan), lalu
  // curtain lanjut geser ke atas & keluar layar — meniru transisi
  // halaman ala K95 (wipe hitam bawah → atas).
  useEffect(() => {
    if (!isDone) return;
    const curtain = curtainRef.current;
    if (!curtain) return;

    const tl = gsap.timeline({
    onComplete: () => {
        onFinish?.();        // tampilkan Hero
        setTimeout(() => {
        setIsUnmounted(true);
        }, 250);
    },
    });

    tl.fromTo(
    curtain,
    {
        yPercent: 100,
    },
    {
        yPercent: 0,
        duration: 0.75,
        ease: "power4.inOut",
    }
    )
    .to(
    curtain,
    {
        yPercent: -100,
        duration: 0.75,
        ease: "power4.inOut",
    },
    "+=0.05"
    );

    return () => {
      tl.kill();
    };
  }, [isDone]);

  if (isUnmounted) return null;

  return (
    <div className="fixed inset-0 z-[100000]">
      {/* Layer putih: background + simbol + counter */}
      <div
        ref={screenRef}
        className="absolute inset-0 flex items-center justify-center bg-white"
      >
        <div className="relative" style={{ width: SYMBOL_SIZE, height: SYMBOL_SIZE }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={SYMBOL_SRC}
            alt=""
            aria-hidden
            className="h-full w-full object-contain"
          />
          <span
            className="absolute -right-4 -top-2 translate-x-full font-mono text-sm tabular-nums text-black md:text-base"
            aria-live="polite"
          >
            [{count}]
          </span>
        </div>
      </div>

      {/* Layer hitam: curtain wipe, mulai di luar viewport (bawah) */}
      <div
        ref={curtainRef}
        className="absolute inset-0 bg-black"
        style={{ transform: "translateY(100%)" }}
      />
    </div>
  );
}