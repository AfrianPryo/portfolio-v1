import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
// import { Footer } from "@/components/Footer";
import { siteConfig } from "@/data/site-config";
import { CursorFollower } from "@/components/CursorFollower";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope", 
});

export const metadata: Metadata = {
  title: `${siteConfig.name} — Portfolio`,
  description: siteConfig.bio,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${manrope.variable} font-sans bg-black text-white antialiased`}>
        <CursorFollower />
        {children}
        <Navbar />
        {children}
        {/* <Footer /> */}
      </body>
    </html>
  );
}