import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { AboutSection, HowItWorksSection } from "@/components/ProjectSections";
import { DatasetExplorer } from "@/components/DatasetExplorer";
import { DatasetSection } from "@/components/DatasetSection";
import { PerformanceSection } from "@/components/PerformanceSection";
import { getDataset, getMetrics, percent } from "@/lib/experiment";
import { formatNumber } from "@/lib/dataset-space";

export default async function HomePage() {
  const [dataset, metrics] = await Promise.all([getDataset(), getMetrics()]);

  return <>
    <section className="wrap landing-hero" aria-labelledby="landing-title">
      <div className="landing-intro">
        <h1 id="landing-title">Periksa SMS sebelum merespons.</h1>
        <p>Kenali pesan promosi dan indikasi penipuan sebelum membuka tautan, membalas, atau mengirim uang.</p>
        <div className="landing-actions">
          <Link href="/analisis" className="primary-btn">Analisis SMS <ArrowRight size={17} aria-hidden="true" /></Link>
          <a href="#dataset" className="secondary-btn">Lihat grafik dataset <ArrowDown size={15} aria-hidden="true" /></a>
        </div>
        <dl className="hero-specs" aria-label="Ringkasan sistem">
          <div>
            <dt>Akurasi uji</dt>
            <dd>{percent(metrics.chosen.accuracy)}</dd>
          </div>
          <div>
            <dt>Dataset SMS</dt>
            <dd>{formatNumber(dataset.totalRows)}</dd>
          </div>
          <div>
            <dt>Penyimpanan</dt>
            <dd>0 pesan</dd>
          </div>
        </dl>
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
