import { siteConfig } from "@/data/site-config";

export function CTACard() {
  return (
    <div
      data-card
      className="mb-6 flex aspect-square w-full flex-col justify-center break-inside-avoid rounded-2xl border border-white/10 bg-white/[0.03] p-8 md:mb-8"
    >
      <p className="text-2xl font-semibold text-accent md:text-3xl">Let&apos;s work together.</p>
      <a
        href={`mailto:${siteConfig.email}`}
        className="mt-4 text-sm text-white underline underline-offset-4 hover:text-white/80"
      >
        {siteConfig.email} ↗
      </a>
    </div>
  );
}
