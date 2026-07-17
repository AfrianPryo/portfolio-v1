import Link from "next/link";
import type { WorkItem } from "@/data/work-items";

export function WorkCard({ item }: { item: WorkItem }) {
  return (
    <Link
      href={item.href}
      data-card
      className="group mb-6 block break-inside-avoid md:mb-6"
    >
      <div
        className={`${item.aspect} w-full overflow-hidden rounded-[5px] bg-white/90 transition-transform duration-500 ease-out group-hover:scale-[0.98]`}
      />
      <div className="mt-2">
        <h3 className="text-base font-semibold text-white md:text-lg">{item.title}</h3>
        <p className="mt-1 text-sm text-white/50">{item.subtitle}</p>
      </div>
    </Link>
  );
}
