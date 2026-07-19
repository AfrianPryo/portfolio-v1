"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import {
  FaFacebook,
  FaInstagram,
  FaLinkedin,
  FaTwitter,
  FaVolumeUp,
  FaVolumeMute,
} from "react-icons/fa";
import { gsap } from "@/lib/gsap";
import { siteConfig } from "@/data/site-config";

const PANEL_MAX_WIDTH = 520;
const PANEL_MAX_HEIGHT = 620;
const PANEL_MIN_WIDTH = 280;
const PANEL_MIN_HEIGHT = 420;
const PANEL_MARGIN_X = 50;
const PANEL_MARGIN_Y = 64;
const PILL_SIZE = { width: 96, height: 48 };
const PANEL_RADIUS = 20;
const PILL_RADIUS = 999;

function getPanelSize() {
  const availableWidth = window.innerWidth - PANEL_MARGIN_X;
  const availableHeight = window.innerHeight - PANEL_MARGIN_Y;

  // nilai minimum tidak boleh melebihi ruang yang benar-benar tersedia,
  // supaya sidebar tidak pernah mendorong keluar dari tepi layar
  const width = Math.max(
    Math.min(availableWidth, PANEL_MAX_WIDTH),
    Math.min(PANEL_MIN_WIDTH, availableWidth)
  );
  const height = Math.max(
    Math.min(availableHeight, PANEL_MAX_HEIGHT),
    Math.min(PANEL_MIN_HEIGHT, availableHeight)
  );
  return { width, height };
}

export function Navbar() {
  const navRef = useRef<HTMLElement>(null);
  // `frameRef` adalah kotak yang benar-benar menentukan layout & posisi
  // konten (dot, close, panel) — animasinya SENGAJA tanpa overshoot/bounce
  // supaya getBoundingClientRect() yang dipakai untuk FLIP morph selalu
  // stabil dan tidak pernah menghasilkan celah pada klon morph.
  const frameRef = useRef<HTMLDivElement>(null);
  // `bgRef` murni layer visual (bg putih) yang boleh "kenyal"/overshoot;
  // dia duduk persis di bawah frameRef dan tidak pernah dipakai untuk
  // mengukur posisi apa pun, jadi bounce di sini aman sepenuhnya.
  const bgRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const pillLabelRef = useRef<HTMLSpanElement>(null);
  const panelContentRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const closeCircleRef = useRef<HTMLSpanElement>(null);
  const morphRef = useRef<HTMLDivElement>(null);
  const morphGlyphRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const isOpenRef = useRef(false);
  const hasMountedRef = useRef(false);
  const [lang, setLang] = useState<"IDN" | "ENG">("IDN");
  const [soundOn, setSoundOn] = useState(true);
  const [mode, setMode] = useState<"work" | "play">("work");

  useEffect(() => {
    isOpenRef.current = open;
  }, [open]);

  // entrance animation
  useGSAP(
    () => {
      gsap.from(navRef.current, {
        y: -24,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
      });
    },
    { scope: navRef }
  );

  useEffect(() => {
    const handleResize = () => {
      // sidebar tertutup (masih pill) -> jangan diapa-apakan
      if (!isOpenRef.current) return;

      const frame = frameRef.current;
      const bg = bgRef.current;
      if (!frame || !bg) return;

      const { width, height } = getPanelSize();
      // resize live tidak perlu efek bounce, cukup smooth & sinkron
      gsap.to([frame, bg], {
        width,
        height,
        duration: 0.4,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // morph: pill <-> panel (dot <-> close-button morphs along with it)
  useGSAP(
    () => {
      const frame = frameRef.current;
      const bg = bgRef.current;
      const overlay = overlayRef.current;
      const panel = panelContentRef.current;
      const label = pillLabelRef.current;
      const dot = dotRef.current;
      const closeCircle = closeCircleRef.current;
      const morphEl = morphRef.current;
      const morphGlyph = morphGlyphRef.current;
      if (
        !frame ||
        !bg ||
        !overlay ||
        !panel ||
        !label ||
        !dot ||
        !closeCircle ||
        !morphEl ||
        !morphGlyph
      )
        return;

      // lewati run pertama saat mount: style awal sudah sesuai kondisi
      // tertutup, dan lingkaran close belum ter-layout (panel masih
      // display:none) sehingga belum ada apa pun yang valid untuk diukur.
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }

      const { width: panelWidth, height: panelHeight } = getPanelSize();

      // kill any in-flight tween on the frame/bg so rapid clicks don't fight
      gsap.killTweensOf(frame);
      gsap.killTweensOf(bg);
      gsap.killTweensOf(morphEl);
      gsap.killTweensOf(morphGlyph);

      // helper: reposisi & ukur ulang klon morph tiap frame. Posisinya
      // adalah interpolasi LANGSUNG antara koordinat absolut awal & akhir
      // (bukan fraksi dikali ukuran container yang berubah) — dua nilai
      // yang sama-sama bergerak kalau dikalikan bisa menghasilkan lintasan
      // yang belok arah dulu (itu penyebab "titik turun dulu" kemarin).
      // `t` sendiri diambil dari lebar FRAME (bukan bg) yang live — frame
      // tidak pernah overshoot, jadi lintasan klon selalu mulus dan tidak
      // pernah "kejar-kejaran" dengan bounce.
      const trackMorphToFrame =
        (
          startCenterX: number,
          startCenterY: number,
          startSize: number,
          startWidth: number,
          endCenterX: number,
          endCenterY: number,
          endSize: number,
          endWidth: number
        ) =>
        () => {
          const liveWidth = frame.getBoundingClientRect().width;
          const range = endWidth - startWidth || 1;
          const t = (liveWidth - startWidth) / range;
          const lerp = (a: number, b: number) => a + (b - a) * t;
          const cx = lerp(startCenterX, endCenterX);
          const cy = lerp(startCenterY, endCenterY);
          const size = lerp(startSize, endSize);
          gsap.set(morphEl, {
            left: cx - size / 2,
            top: cy - size / 2,
            width: size,
            height: size,
          });
        };

      if (open) {
        gsap.set(panel, { display: "flex" });

        // FLIP: ukur posisi titik saat ini (First, frame di ukuran
        // pill), lalu sesaat loncatkan frame ke ukuran panel akhir
        // untuk mengukur di mana lingkaran close akan berada (Last),
        // lalu kembalikan sebelum animasi jalan.
        const dotRect = dot.getBoundingClientRect();
        gsap.set(frame, {
          width: panelWidth,
          height: panelHeight,
          borderRadius: PANEL_RADIUS,
        });
        const closeRect = closeCircle.getBoundingClientRect();
        gsap.set(frame, {
          width: PILL_SIZE.width,
          height: PILL_SIZE.height,
          borderRadius: PILL_RADIUS,
        });

        const onOpenUpdate = trackMorphToFrame(
          dotRect.left + dotRect.width / 2,
          dotRect.top + dotRect.height / 2,
          dotRect.width,
          PILL_SIZE.width,
          closeRect.left + closeRect.width / 2,
          closeRect.top + closeRect.height / 2,
          closeRect.width,
          panelWidth
        );

        // taruh klon morph tepat di posisi/ukuran titik, lalu sembunyikan
        // titik asli & lingkaran close asli sampai klon selesai berpindah
        gsap.set(morphEl, {
          opacity: 1,
          borderRadius: 9999,
          left: dotRect.left,
          top: dotRect.top,
          width: dotRect.width,
          height: dotRect.height,
          rotate: 40,           // <- tambahkan ini
        });
        gsap.set(morphGlyph, { opacity: 0 });
        gsap.set(closeCircle, { opacity: 0 });

        const tl = gsap.timeline({ defaults: { overwrite: "auto" } });

        // 1. Radius resolves first & fast, so the shape looks "clean"
        //    before it starts stretching into the panel size. Berlaku
        //    untuk frame (clip box) & bg (visual putih) sekaligus.
        tl.to(frame, { borderRadius: PANEL_RADIUS, duration: 0, ease: "sine.out" }, 0)
          .to(bg, { borderRadius: PANEL_RADIUS, duration: 0, ease: "sine.out" }, 0)
          // 2a. Frame (menentukan posisi dot/close/panel) tumbuh mulus
          //     TANPA overshoot, supaya FLIP tetap presisi & tidak ada celah.
          .to(
            frame,
            {
              width: panelWidth,
              height: panelHeight,
              duration: 1.2,
              ease: "power3.out",
              onUpdate: onOpenUpdate,
              
            },
            0.04
          )
          .to(
            morphEl,
            {
              rotate: 90,              // <- besar rotasi, atur sesuka hati
              duration: 1.2,           // samakan dengan durasi size di atas
              ease: "power2.out",      // beda ease dari size supaya rotasi terasa organik
            },
            0.04                        // mulai barengan dengan size tween
          )
          // 2b. Bg (murni visual) boleh bounce/overshoot sebebasnya —
          //     hanya memengaruhi tampilan warna putih, bukan posisi apa pun.
          .to(
            bg,
            {
              width: panelWidth,
              height: panelHeight,
              duration: 1.2,
              ease: "back.out(0.4)",
            },
            0.04
          )
          .to(label, { opacity: 0, duration: 0.15, ease: "power1.out" }, 0)
          .set(overlay, { pointerEvents: "auto" }, 0)
          .to(overlay, { opacity: 1, duration: 0.5, ease: "power2.out" }, 0.04)
          .to(panel, { opacity: 1, duration: 0.3, ease: "power2.out" }, 0.32)
          .fromTo(
            panel.querySelectorAll("[data-menu-item]"),
            { y: -24, x: 15, opacity: 0 },
            { y: 0, x: 0, opacity: 1, duration: 0.45, stagger: 0.1, ease: "power1.out" },
            0.4
          )
          .to(morphGlyph, { opacity: 1, duration: 0.3, ease: "power1.out" }, 0.2)
          .set(closeCircle, { opacity: 1 }, 1.24)
          .set(morphEl, { opacity: 0 }, 1.24);
      } else {
        // FLIP untuk menutup: ukur lingkaran close yang sedang tampil
        // (First, frame di ukuran panel), lalu sesaat loncatkan
        // frame ke ukuran pill untuk mengukur di mana titik akan
        // berada (Last), lalu kembalikan sebelum animasi jalan.
        const closeRect = closeCircle.getBoundingClientRect();
        gsap.set(frame, {
          width: PILL_SIZE.width,
          height: PILL_SIZE.height,
          borderRadius: PILL_RADIUS,
        });
        const dotRect = dot.getBoundingClientRect();
        gsap.set(frame, {
          width: panelWidth,
          height: panelHeight,
          borderRadius: PANEL_RADIUS,
        });

        const onCloseUpdate = trackMorphToFrame(
          closeRect.left + closeRect.width / 2,
          closeRect.top + closeRect.height / 2,
          closeRect.width,
          panelWidth,
          dotRect.left + dotRect.width / 2,
          dotRect.top + dotRect.height / 2,
          dotRect.width,
          PILL_SIZE.width
        );

        gsap.set(morphEl, {
          rotate: 90,
          opacity: 1,
          borderRadius: 9999,
          left: closeRect.left,
          top: closeRect.top,
          width: closeRect.width,
          height: closeRect.height,
        });
        gsap.set(morphGlyph, { opacity: 1 });
        gsap.set(closeCircle, { opacity: 0 });

        const tl = gsap.timeline({ defaults: { overwrite: "auto" } });

        tl.to(panel, { opacity: 0, duration: 0.18, ease: "power1.in" }, 0)
          // shrink back down — frame TANPA bounce (klon morph & posisi
          // dot mengikuti frame ini, jadi harus mulus, tidak boleh
          // "kelewat lalu balik" karena itu penyebab celah).
        .to(
          frame,
          {
            width: PILL_SIZE.width,
            height: PILL_SIZE.height,
            duration: 0.55,
            ease: "power3.out",
            onUpdate: onCloseUpdate,
          },
          0.05
        )
        .to(
          morphEl,
          {
            rotate: 0,           // balik lagi ke 0
            duration: 0.55,
            ease: "power2.out",
          },
          0.05
        )
          // bg (visual putih) boleh tetap mantul kecil seperti sebelumnya.
          .to(
            bg,
            {
              width: PILL_SIZE.width,
              height: PILL_SIZE.height,
              duration: 0.55,
              ease: "back.out(0.8)",
            },
            0.05
          )
          // ...radius menyusul settle jadi pill penuh, untuk frame & bg.
          .to(frame, { borderRadius: PILL_RADIUS, duration: 0.3, ease: "power2.out" }, 0.35)
          .to(bg, { borderRadius: PILL_RADIUS, duration: 0.3, ease: "power2.out" }, 0.35)
          .to(overlay, { opacity: 0, duration: 0.35, ease: "power2.inOut" }, 0.05)
          .set(overlay, { pointerEvents: "none" }, 0.4)
          .to(label, { opacity: 1, duration: 0.2, ease: "power1.out" }, 0.35)
          .set(panel, { display: "none" })
          .to(morphGlyph, { opacity: 0, duration: 0.15, ease: "power1.in" }, 0.05)
          .set(morphEl, { opacity: 0 }, 0.6)
          .set(closeCircle, { opacity: 1 }, 0.6);
      }
    },
    { dependencies: [open], scope: navRef }
  );

  const socialIcons = [
    FaLinkedin,
    FaFacebook,
    FaInstagram,
    FaTwitter,
  ];

  return (
    <>
    <header
      ref={navRef}
      className="fixed top-0 left-0 z-50 flex w-full items-center justify-between px-8 py-5 md:px-12 md:py-8"
    >
      <Link href="/" className="flex items-center gap-1 text-lg font-semibold tracking-tight text-white">
        {siteConfig.name}
        <span aria-hidden className="text-accent">↗</span>
      </Link>

      {/* dark backdrop — covers the FULL viewport (dvh/dvw guards mobile
          toolbar quirks) and blurs everything behind it so focus stays
          on the sidebar */}
      <div
        ref={overlayRef}
        onClick={() => open && setOpen(false)}
        className="fixed inset-0 z-40 h-dvh w-dvw bg-black/10 opacity-0 backdrop-blur-[2px]"
        style={{ pointerEvents: "none" }}
        aria-hidden
      />

      {/* shared morph element: the pill's dot grows into the panel's ×
          close button (and shrinks back) via a FLIP-style position/size
          tween that runs in lockstep with the frame's own animation.
          Lives outside `frame`/`bg` so it isn't clipped mid-flight. */}
      <div
        ref={morphRef}
        aria-hidden
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: 0,
          height: 0,
          opacity: 0,
          borderRadius: 9999,
        }}
        className="pointer-events-none z-[51] flex items-center justify-center bg-black"
      >
        <span
          ref={morphGlyphRef}
          style={{ opacity: 0 }}
          className="text-3xl leading-none text-white"
        >
          ×
        </span>
      </div>

      {/* language switch — sits directly to the left of the menu pill,
          same height (h-12 = 48px) so both stay perfectly aligned */}
      <button
        type="button"
        onClick={() => setLang((prev) => (prev === "IDN" ? "ENG" : "IDN"))}
        className="fixed top-4 right-[124px] z-30 flex h-12 items-center justify-center gap-1 px-4 md:top-8 md:right-[164px]"
        aria-label="Switch language"
      >
        <span
          className={`text-sm font-[500] tracking-tight transition-colors duration-200 ${
            lang === "IDN" ? "text-white" : "text-white/50"
          }`}
        >
          idn
        </span>
        <span className="text-sm text-white/50">/</span>
        <span
          className={`text-sm font-[500] tracking-tight transition-colors duration-200 ${
            lang === "ENG" ? "text-white" : "text-white/50"
          }`}
        >
          eng
        </span>
      </button>

      {/* bg layer — HANYA ini yang boleh "kenyal"/bounce. Murni visual,
          tidak pernah dipakai untuk mengukur posisi apa pun, jadi
          overshoot di sini tidak akan pernah bikin dot/close/label
          melenceng. Duduk persis di bawah frame (z-index sama, urutan
          DOM lebih dulu = di belakang). */}
      <div
        ref={bgRef}
        aria-hidden
        style={{ width: PILL_SIZE.width, height: PILL_SIZE.height, borderRadius: PILL_RADIUS }}
        className="fixed top-4 right-4 z-50 bg-white md:top-8 md:right-12"
      />

      {/* frame — menentukan layout & posisi konten (dot, close, panel),
          dan menjadi acuan FLIP. Animasinya SENGAJA tanpa bounce supaya
          tidak ada lagi celah pada morph titik <-> tombol ×. Transparan
          (tanpa bg sendiri) sehingga warna putih terlihat dari bgRef
          di belakangnya. */}
      <div
        ref={frameRef}
        style={{ width: PILL_SIZE.width, height: PILL_SIZE.height, borderRadius: PILL_RADIUS }}
        className="fixed top-4 right-4 z-50 overflow-hidden md:top-8 md:right-12"
      >
        {/* trigger label, visible only in pill state */}
        <button
          onClick={() => setOpen((v) => !v)}
          className="absolute inset-0 flex items-center justify-center"
          aria-expanded={open}
          aria-controls="site-menu"
        >
          <span
            ref={pillLabelRef}
            className="flex items-center gap-1 text-lg font-[500] text-black tracking-tight"
          >
            menu
            <span ref={dotRef} aria-hidden className="h-1.5 w-1.5 rounded-full bg-black" />
          </span>
        </button>

        {/* panel content, hidden until morph completes */}
        <div
          ref={panelContentRef}
          id="site-menu"
          style={{ display: "none" }}
          className="absolute inset-0 flex-col justify-between p-2 opacity-0 md:py-3 md:pl-7 md:pr-3"
        >
          <div className="flex justify-end">
            <button
              onClick={() => setOpen(false)}
              data-menu-item
              className="flex items-center gap-3 rounded-full py-2 pl-4 pr-2 text-lg font-[500] text-black tracking-tight"
            >
              close
              <span
                ref={closeCircleRef}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-black text-white text-3xl"
              >
                ×
              </span>
            </button>
          </div>

          <nav className="flex items-start flex-col gap-1">
            {siteConfig.nav.map((item) => (
              <Link
                key={item.label}
                data-menu-item
                href={item.href}
                onClick={() => setOpen(false)}
                className="text-5xl font-[500] leading-tight tracking-[-0.08em] text-black transition-colors hover:text-accent md:text-7xl"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div
            data-menu-item
            className="flex flex-col gap-6 pt-6 md:flex-row md:items-center md:justify-between"
          >
            <a
              href={`mailto:${siteConfig.email}`}
              className="text-md font-semibold tracking-[-0.08em] text-black/90"
            >
              {siteConfig.email}
            </a>
            <div className="flex items-center gap-3">
              {socialIcons.map((Icon, i) => (
               <a 
                  key={i}
                  href="#"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-white transition-opacity hover:opacity-80"
                >
                  <Icon size={14} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </header>

      {/* sound toggle — SENGAJA di luar <header>, sebagai sibling, bukan
          child. header (navRef) kena gsap.from({ y: ... }) untuk animasi
          entrance, yang menaruh CSS transform pada header itu sendiri.
          Begitu sebuah ancestor punya transform, semua descendant
          `fixed` di dalamnya jadi diposisikan relatif terhadap ancestor
          itu (bukan viewport) — makanya kalau tombol ini ditaruh di
          dalam header, "bottom-4" akan menempel ke bawah header (yang
          tingginya cuma setinggi navbar), bukan ke bawah viewport.
          Sebagai sibling, tombol ini benar-benar fixed terhadap
          viewport dan tidak terpengaruh animasi/morph header sama
          sekali.

          z-30 (sengaja LEBIH RENDAH dari overlay backdrop z-40 &
          sidebar/pill z-50): supaya saat menu dibuka, overlay blur
          otomatis merender DI ATAS tombol ini — tombol jadi ikut
          ter-blur/redup di belakang backdrop, bukan mengambang di
          atasnya. Overlay saat terbuka juga sudah full-screen dengan
          pointer-events:auto, jadi klik ke tombol otomatis ke-block
          juga tanpa perlu logic tambahan.

          Fungsinya (mute/unmute audio) akan disambungkan belakangan;
          untuk saat ini hanya toggle state ikon. */}
      <button
        type="button"
        onClick={() => setSoundOn((v) => !v)}
        aria-label={soundOn ? "Mute sound" : "Unmute sound"}
        aria-pressed={!soundOn}
        className="fixed bottom-4 right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-white text-black shadow-md transition-transform hover:scale-105 md:bottom-8 md:right-12"
      >
        {soundOn ? <FaVolumeUp size={18} /> : <FaVolumeMute size={18} />}
      </button>

      {/* work/play toggle — top-center, sibling dari <header> (alasan
          sama seperti tombol sound: header kena transform GSAP saat
          entrance animation, jadi elemen fixed di dalamnya akan salah
          posisi). Gaya visual mengikuti language switch: transparan,
          teks putih, label aktif full-opacity & yang tidak aktif
          diredupkan (text-white/50), dipisah oleh titik kecil bulat
          seperti titik di sebelah tulisan "menu" pada pill. Fungsi
          toggle-nya (switch antara mode work/play) akan disambungkan
          belakangan; untuk saat ini hanya mengganti state & tampilan. */}
      <button
        type="button"
        onClick={() => setMode((prev) => (prev === "work" ? "play" : "work"))}
        className="fixed top-4 left-1/2 z-30 flex h-12 -translate-x-1/2 items-center justify-center gap-2 px-4 md:top-8"
        aria-label="Switch work/play mode"
      >
        <span
          className={`text-base font-[500] tracking-tight transition-colors duration-200 ${
            mode === "work" ? "text-white" : "text-white/50"
          }`}
        >
          works
        </span>
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white/60" />
        <span
          className={`text-base font-[500] tracking-tight transition-colors duration-200 ${
            mode === "play" ? "text-white" : "text-white/50"
          }`}
        >
          play
        </span>
      </button>
    </>
  );
}