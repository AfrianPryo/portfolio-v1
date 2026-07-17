// Central place for all "real" (non work-item) content on the site.
// Edit these values to update the Navbar, Hero and Footer everywhere at once.

export const siteConfig = {
  name: "Afrian Pryo",
  role: "Digital interface designer",
  bio:
    "I'm a digital interface designer curious about visual interaction and modern aesthetics. I enjoy simplifying complex ideas into delightful digital products through my studies at SMKN 1 Bangsri. This passion for visuals initially sparked and continues to be inspired by my hobbies in fine arts, such as painting and drawing.",
  email: "annosulistyanno@gmail.com",
  links: {
    linkedin: "https://linkedin.com/in/",
    resume: "/resume.pdf",
    instagram: "https://instagram.com/",
    facebook: "https://facebook.com/",
    twitter: "https://x.com/",
  },
  nav: [
    { label: "works", href: "/" },
    { label: "about", href: "/play" },
    { label: "contact", href: "/info" },
  ],
} as const;

export type SiteConfig = typeof siteConfig;
