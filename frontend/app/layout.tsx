import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SpamGuard | Analisis SMS", template: "%s | SpamGuard" },
  description: "Periksa indikasi penipuan dan promosi dalam SMS berbahasa Indonesia.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id">
    <body>
      <a className="skip" href="#main">Lewati ke konten</a>
      <Nav />
      <main id="main" tabIndex={-1}>{children}</main>
      <footer className="wrap footer"><span>Proyek Akhir Machine Learning</span><Link href="/#tentang" prefetch={false}>Tentang &amp; privasi</Link></footer>
    </body>
  </html>;
}
