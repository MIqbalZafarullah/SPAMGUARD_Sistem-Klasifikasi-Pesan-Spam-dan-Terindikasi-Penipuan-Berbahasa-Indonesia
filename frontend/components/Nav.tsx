import Link from "next/link";
import { ShieldCheck } from "lucide-react";

const links = [
  ["/#dataset", "Dataset"],
  ["/#performa", "Performa"],
  ["/#cara-kerja", "Cara kerja"],
];

export function Nav() {
  return <header className="topbar">
    <div className="wrap topbar-inner">
      <Link href="/" className="brand" prefetch={false}><span className="brand-symbol"><ShieldCheck size={19} aria-hidden="true" /></span>SpamGuard</Link>
      <nav className="nav-links" aria-label="Navigasi utama">
        {links.map(([href, title]) => <Link key={href} href={href} prefetch={false}>{title}</Link>)}
        <Link href="/analisis" className="nav-cta">Analisis</Link>
      </nav>
    </div>
  </header>;
}
