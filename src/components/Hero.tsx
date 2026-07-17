"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { siteConfig } from "@/data/site-config";
import { SocialIcons } from "./SocialIcons";
import { ScrollRevealText } from "./ScrollRevealText";

export function Hero() {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out", duration: 0.8 } });
      tl.from("[data-hero-item]", {
        y: 20,
        opacity: 0,
        stagger: 0.12,
      });
    },
    { scope: rootRef }
  );

  return (
    <section ref={rootRef} className="px-6 pb-10 pt-12 md:px-12 md:pt-24">
      <ScrollRevealText
        text={siteConfig.bio}
        className="max-w-4xl text-lg font-semibold leading-relaxed md:text-xl"
      />

      <div
        data-hero-item
        className="mt-10 flex flex-wrap items-center justify-between gap-x-10 gap-y-6 pb-8"
      >
        <div className="flex flex-wrap items-center gap-x-10 gap-y-4">
          <a
            href={`mailto:${siteConfig.email}`}
            className="flex items-center gap-2 text-sm text-white/80 underline underline-offset-4 hover:text-white"
          >
            <span className="h-2 w-2 rounded-full bg-accent" />
            {siteConfig.email}
          </a>

          <a
            href={siteConfig.links.linkedin}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 text-sm text-white/80 hover:text-white"
          >
            LinkedIn <span aria-hidden>↗</span>
          </a>

          <a
            href={siteConfig.links.resume}
            className="flex items-center gap-1 text-sm text-white/80 hover:text-white"
          >
            Resume <span aria-hidden>↗</span>
          </a>
        </div>

        <SocialIcons />
      </div>
    </section>
  );
}