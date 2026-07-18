// src/data/orbit-items.ts
export interface OrbitItem {
  id: string;
  src: string;
  alt: string;
}

export const orbitItems: OrbitItem[] = [
  { id: "profile", src: "/images/orbit/profile.jpg", alt: "Profile" },
  { id: "project-1", src: "/images/orbit/project-1.jpg", alt: "Project 1" },
  { id: "project-2", src: "/images/orbit/project-2.jpg", alt: "Project 2" },
  { id: "project-3", src: "/images/orbit/project-3.jpg", alt: "Project 3" },
  { id: "project-4", src: "/images/orbit/project-4.jpg", alt: "Project 4" },
  { id: "project-5", src: "/images/orbit/project-5.jpg", alt: "Project 5" },
  { id: "project-6", src: "/images/orbit/project-6.jpg", alt: "Project " },
];

