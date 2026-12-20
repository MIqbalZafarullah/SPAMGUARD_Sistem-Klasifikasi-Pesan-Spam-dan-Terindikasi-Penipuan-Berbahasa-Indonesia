"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, ShieldCheck } from "lucide-react";

const links = [
  ["/#dataset", "Dataset"],
  ["/#performa", "Performa"],
  ["/#cara-kerja", "Cara kerja"],
] as const;

export function Nav() {
  const pathname = usePathname();
  const isAnalysis = pathname === "/analisis";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return <header className={scrolled ? "topbar topbar-scrolled" : "topbar"}>
    <div className="wrap topbar-inner">
      <Link href="/" className="brand" prefetch={false}>
        <span className="brand-symbol"><ShieldCheck size={16} strokeWidth={2.3} aria-hidden="true" /></span>
        SpamGuard
      </Link>
      <nav className="nav-shell" aria-label="Navigasi utama">
        <div className="nav-links">
          {links.map(([href, title]) => (
            <Link key={href} href={href} prefetch={false}>{title}</Link>
          ))}
        </div>
        <Link
          href="/analisis"
          className={isAnalysis ? "nav-cta nav-cta-active" : "nav-cta"}
          aria-current={isAnalysis ? "page" : undefined}
        >
          Analisis
          <ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true" />
        </Link>
      </nav>
    </div>
  </header>;
}
