export type WorkCategory = "work" | "play";

export interface WorkItem {
  id: string;
  title: string;
  subtitle: string;
  category: WorkCategory;
  // Tailwind aspect-ratio class - controls the masonry rhythm
  aspect: string;
  href: string;
}

// Placeholder / lorem-ipsum content, matching the current state of the design file.
// Swap `title`, `subtitle`, `image` and `href` for real project data later.
export const workItems: WorkItem[] = [
  { id: "w1", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "work", aspect: "aspect-[16/9]", href: "#" },
  { id: "w2", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "work", aspect: "aspect-square", href: "#" },
  // id "cta" is reserved for the "Let's work together" card, injected by WorkGrid
  { id: "w4", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "work", aspect: "aspect-[4/5]", href: "#" },
  { id: "w5", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "work", aspect: "aspect-[3/4]", href: "#" },
  { id: "w6", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "work", aspect: "aspect-square", href: "#" },
  { id: "w7", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "work", aspect: "aspect-[3/5]", href: "#" },
  { id: "w8", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "work", aspect: "aspect-[4/5]", href: "#" },
  { id: "w9", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "work", aspect: "aspect-square", href: "#" },
  { id: "w10", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "work", aspect: "aspect-[4/5]", href: "#" },
  { id: "w11", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "work", aspect: "aspect-[4/5]", href: "#" },
  { id: "w12", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "work", aspect: "aspect-[4/5]", href: "#" },
  { id: "w13", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "work", aspect: "aspect-[4/5]", href: "#" },
  { id: "w14", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "work", aspect: "aspect-[4/5]", href: "#" },

  { id: "p1", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "play", aspect: "aspect-[4/5]", href: "#" },
  { id: "p2", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "play", aspect: "aspect-square", href: "#" },
  { id: "p3", title: "Title ipsum", subtitle: "Properti lorem ipsum", category: "play", aspect: "aspect-[3/4]", href: "#" },
];
