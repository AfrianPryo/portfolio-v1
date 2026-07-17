"use client";

import { useRef } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { siteConfig } from "@/data/site-config";

const linkColumns = [
  {
    heading: null,
    links: siteConfig.nav.map((n) => ({ label: n.label, href: n.href, external: false })),
  },
  {
    heading: null,
    links: [
      { label: "LinkedIn", href: siteConfig.links.linkedin, external: true },
      { label: "Resume", href: siteConfig.links.resume, external: true },
      { label: "Insta", href: siteConfig.links.instagram, external: true },
      { label: "Facebook", href: siteConfig.links.facebook, external: true },
      { label: "Twitter", href: siteConfig.links.twitter, external: true },
    ],
  },
];

export function Footer() {
  const footerRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.from(footerRef.current, {
        opacity: 0,
        y: 30,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: {
          trigger: footerRef.current,
          start: "top 95%",
        },
      });
    },
    { scope: footerRef }
  );

  return (
    <footer ref={footerRef} className="mt-20 bg-[#141414] px-6 py-14 md:px-12 md:py-16">
      <div className="flex flex-col gap-12 md:flex-row md:items-start md:justify-between">
        <a
          href={`mailto:${siteConfig.email}`}
          className="flex w-fit items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 hover:border-white/40"
        >
          <span className="h-2 w-2 rounded-full bg-accent" />
          Contact me
        </a>

        <div className="flex flex-wrap gap-16">
          {linkColumns.map((col, i) => (
            <ul key={i} className="flex flex-col gap-3">
              {col.links.map((link) => (
                <li key={link.label}>
                  {link.external ? (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-sm text-white/70 hover:text-white"
                    >
                      {link.label} <span aria-hidden>↗</span>
                    </a>
                  ) : (
                    <Link href={link.href} className="text-sm text-white/70 hover:text-white">
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          ))}
        </div>

        <div>
          <p className="text-lg font-semibold text-accent">Let&apos;s work together.</p>
          <a
            href={`mailto:${siteConfig.email}`}
            className="mt-1 block text-sm text-white underline underline-offset-4 hover:text-white/80"
          >
            {siteConfig.email} ↗
          </a>
        </div>
      </div>

      <p className="mt-14 text-xs text-white/30">
        © {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
      </p>
    </footer>
  );
}
