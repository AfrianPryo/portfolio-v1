"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import {
  FaFacebook,
  FaInstagram,
  FaLinkedin,
  FaTwitter,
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
  const containerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const pillLabelRef = useRef<HTMLSpanElement>(null);
  const panelContentRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const isOpenRef = useRef(false);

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

      const container = containerRef.current;
      if (!container) return;

      const { width, height } = getPanelSize();
      gsap.to(container, {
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

  // morph: pill <-> panel
  useGSAP(
    () => {
      const container = containerRef.current;
      const overlay = overlayRef.current;
      const panel = panelContentRef.current;
      const label = pillLabelRef.current;
      if (!container || !overlay || !panel || !label) return;

      const { width: panelWidth, height: panelHeight } = getPanelSize();

      // kill any in-flight tween on the container so rapid clicks don't fight
      gsap.killTweensOf(container);

      if (open) {
        gsap.set(panel, { display: "flex" });
        const tl = gsap.timeline({ defaults: { overwrite: "auto" } });

        // 1. Radius resolves first & fast, so the shape looks "clean"
        //    before it starts stretching into the panel size.
        tl.to(container, { borderRadius: PANEL_RADIUS, duration: 0, ease: "sine.out" }, 0)
          // 2. Size grows with a slight bounce/overshoot on top of the
          //    already-settled radius.
          .to(
            container,
            { width: panelWidth, height: panelHeight, duration: 1.2, ease: "back.out(0.8)" },
            0.04
          )
          .to(label, { opacity: 0, duration: 0.15, ease: "power1.out" }, 0)
          .set(overlay, { pointerEvents: "auto" }, 0)
          .to(overlay, { opacity: 1, duration: 0.5, ease: "power2.out" }, 0.04)
          .to(panel, { opacity: 1, duration: 0.3, ease: "power2.out" }, 0.32)
          .fromTo(
            panel.querySelectorAll("[data-menu-item]"),
            { y: -24,x: 15, opacity: 0 },
            { y: 0,x: 0, opacity: 1, duration: 0.45, stagger: 0.1, ease: "power1.out" },
            0.4
          );
      } else {
        const tl = gsap.timeline({ defaults: { overwrite: "auto" } });

        tl.to(panel, { opacity: 0, duration: 0.18, ease: "power1.in" }, 0)
          // shrink back down with a small bounce...
          .to(
            container,
            { width: PILL_SIZE.width, height: PILL_SIZE.height, duration: 0.55, ease: "back.out(0.8)" },
            0.05
          )
          // ...then let the radius settle into a full pill right as the
          // size lands, so it doesn't look like a rounded blob mid-shrink.
          .to(container, { borderRadius: PILL_RADIUS, duration: 0.3, ease: "power2.out" }, 0.35)
          .to(overlay, { opacity: 0, duration: 0.35, ease: "power2.inOut" }, 0.05)
          .set(overlay, { pointerEvents: "none" }, 0.4)
          .to(label, { opacity: 1, duration: 0.2, ease: "power1.out" }, 0.35)
          .set(panel, { display: "none" });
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

      {/* morphing pill -> panel (same element) */}
      <div
        ref={containerRef}
        style={{ width: PILL_SIZE.width, height: PILL_SIZE.height, borderRadius: PILL_RADIUS }}
        className="fixed top-4 right-4 z-50 overflow-hidden bg-white shadow-2xl md:top-8 md:right-12"
      >
        {/* trigger label, visible only in pill state */}
        <button
          onClick={() => setOpen((v) => !v)}
          className="absolute inset-0 flex items-center justify-center"
          aria-expanded={open}
          aria-controls="site-menu"
        >
          <span ref={pillLabelRef} className="text-lg font-[500] text-black tracking-tight">
            menu
          </span>
        </button>

        {/* panel content, hidden until morph completes */}
        <div
          ref={panelContentRef}
          id="site-menu"
          style={{ display: "none" }}
          className="absolute inset-0 flex-col justify-between p-4 opacity-0 md:p-6"
        >
          <div className="flex justify-end">
            <button
              onClick={() => setOpen(false)}
              data-menu-item
              className="flex items-center gap-3 rounded-full py-2 pl-4 pr-2 text-lg font-[500] text-black tracking-tight"
            >
              close
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black text-white text-3xl">
                ×
              </span>
            </button>
          </div>

          <nav className="flex flex-col gap-1">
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
  );
}