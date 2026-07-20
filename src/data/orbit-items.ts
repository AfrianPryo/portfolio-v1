export interface OrbitItem {
  id: string;
  src: string;
  alt: string;
  /** Judul yang ditampilkan di list view. Fallback ke `alt` kalau kosong. */
  title?: string;
  /** Label kategori kecil di list view, mis. "Web Design", "Branding". */
  category?: string;
  /** Tahun project, ditampilkan di ujung kanan row list view. */
  year?: string;
  /** Kalau diisi, row jadi link. Path internal ("/...") pakai next/link, selain itu <a target="_blank">. */
  href?: string;
}

export const orbitItems: OrbitItem[] = [
  { id: "profile", src: "/images/orbit/profile.jpg", alt: "Profile", title: "Profile", category: "About" },
  { id: "project-1", src: "/images/orbit/project-1.jpg", alt: "Project 1", title: "Project One", category: "Web Design", year: "2024", href: "/projects/project-1" },
  { id: "project-2", src: "/images/orbit/project-2.jpg", alt: "Project 2", title: "Project Two", category: "Branding", year: "2024", href: "/projects/project-2" },
  { id: "project-3", src: "/images/orbit/project-3.jpg", alt: "Project 3", title: "Project Three", category: "Web Design", year: "2025", href: "/projects/project-3" },
  { id: "project-4", src: "/images/orbit/project-4.jpg", alt: "Project 4", title: "Project Four", category: "UI/UX", year: "2025", href: "/projects/project-4" },
  { id: "project-5", src: "/images/orbit/project-5.jpg", alt: "Project 5", title: "Project Five", category: "Branding", year: "2025", href: "/projects/project-5" },
  { id: "project-6", src: "/images/orbit/project-6.jpg", alt: "Project 6", title: "Project Six", category: "Web Design", year: "2025", href: "/projects/project-6" },
];