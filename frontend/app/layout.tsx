import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "./globals.css";
import "./styles/tokens.css";
import "./styles/chrome.css";
import "./styles/landing.css";
import "./styles/explorer.css";
import "./styles/analysis.css";
import "./styles/responsive.css";

export const metadata: Metadata = {
  title: { default: "SpamGuard | Analisis SMS", template: "%s | SpamGuard" },
  description: "Periksa indikasi penipuan dan promosi dalam SMS berbahasa Indonesia.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id" data-scroll-behavior="smooth">
    <body>
      <a className="skip" href="#main">Lewati ke konten</a>
      <Nav />
      <main id="main" tabIndex={-1}>{children}</main>
      <footer className="site-footer">
        <div className="wrap footer">
          <div className="footer-meta">
            <span>SpamGuard · Proyek Akhir Machine Learning</span>
            <span className="footer-sep" aria-hidden="true">/</span>
            <span>Klasifikasi SMS Berbahasa Indonesia</span>
          </div>
          <Link href="/#tentang" prefetch={false}>Tentang &amp; privasi</Link>
        </div>
      </footer>
    </body>
  </html>;
}
