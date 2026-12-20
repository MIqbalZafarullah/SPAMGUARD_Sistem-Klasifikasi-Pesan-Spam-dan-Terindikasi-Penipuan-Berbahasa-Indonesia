import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { AboutSection, HowItWorksSection } from "@/components/ProjectSections";
import { DatasetExplorer } from "@/components/DatasetExplorer";
import { DatasetSection } from "@/components/DatasetSection";
import { PerformanceSection } from "@/components/PerformanceSection";
import { getDataset } from "@/lib/experiment";

export default async function HomePage() {
  const dataset = await getDataset();

  return <>
    <section className="wrap landing-hero" aria-labelledby="landing-title">
      <div className="landing-intro">
        <h1 id="landing-title">Periksa SMS sebelum merespons.</h1>
        <p>Kenali pesan promosi dan indikasi penipuan sebelum membuka tautan, membalas, atau mengirim uang.</p>
        <div className="landing-actions">
          <Link href="/analisis" className="primary-btn">Analisis SMS <ArrowRight size={17} aria-hidden="true" /></Link>
          <a href="#dataset" className="text-link">Lihat grafik dataset <ArrowDown size={16} aria-hidden="true" /></a>
        </div>
      </div>
      <div className="landing-plot">
        <DatasetExplorer points={dataset.points} />
      </div>
    </section>
    <DatasetSection dataset={dataset} />
    <PerformanceSection />
    <HowItWorksSection />
    <AboutSection />
  </>;
}
