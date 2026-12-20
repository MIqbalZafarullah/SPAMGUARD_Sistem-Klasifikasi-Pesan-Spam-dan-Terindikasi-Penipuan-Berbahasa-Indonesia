import { ChevronDown, LayoutGrid } from "lucide-react";
import { ResearchFigure, ResearchSection } from "@/components/ResearchSection";
import { percent, type getDataset } from "@/lib/experiment";
import { formatNumber, smsColors } from "@/lib/dataset-space";

function median(values: number[]) {
  if (!values.length) return 0;
  values.sort((a, b) => a - b);
  const middle = Math.floor(values.length / 2);
  return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
}

export function DatasetSection({ dataset }: { dataset: Awaited<ReturnType<typeof getDataset>> }) {
  const { counts, modeledRows, totalRows, points } = dataset;
  const summary = counts.map(({ label, count }, index) => {
    const samples = points.filter((point) => point.label === index);
    return {
      label, count,
      medianLength: median(samples.map((point) => point.characters)),
      medianDigits: median(samples.map((point) => point.digitPercent)),
      withSignals: samples.filter((point) => point.signals > 0).length,
    };
  });

  return <ResearchSection
    id="dataset"
    eyebrow="01 / Korpus & Eksplorasi"
    title="Dataset SMS"
    intro={formatNumber(totalRows) + " SMS berbahasa Indonesia. Setelah deduplikasi, " + formatNumber(modeledRows) + " SMS dipakai untuk pemodelan."}
  >
    <details className="dataset-details" open>
      <summary>
        <LayoutGrid size={17} aria-hidden="true" />
        Grafik eksplorasi lengkap
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <div className="research-columns figure-grid">
        <ResearchFigure name="02_distribusi_panjang_pesan.png" alt="Distribusi jumlah kata dan karakter menurut kategori SMS." caption="Panjang pesan per kelas." />
        <ResearchFigure name="05_karakteristik_pola_pesan.png" alt="Proporsi pesan dengan pola seperti tautan, nomor telepon, dan nominal." caption="Karakteristik pola pesan per kelas." />
        <ResearchFigure name="03_frekuensi_kata_per_kelas.png" alt="Kata tunggal yang paling sering muncul di setiap kelas." caption="Frekuensi kata per kelas." />
        <ResearchFigure name="04_bigram_per_kelas.png" alt="Pasangan dua kata yang paling sering muncul di setiap kelas." caption="Frekuensi pasangan kata per kelas." />
      </div>
    </details>

    <section className="research-section" aria-labelledby="ringkasan-dataset">
      <h3 id="ringkasan-dataset">Ringkasan data per kelas</h3>
      <p className="section-intro">Pola yang dihitung meliputi tautan, nomor telepon, kode USSD, dan nominal uang.</p>
      <div className="research-columns dataset-summary">
        <ul className="dataset-bars" aria-label="Distribusi kelas">{counts.map(({ label, count }, index) => (
          <li key={label}>
            <div>
              <span className="bar-label">
                <span className="bar-dot" style={{ background: smsColors[index] }} aria-hidden="true" />
                {label}
              </span>
              <strong>{count} SMS · {percent(count / totalRows)}</strong>
            </div>
            <div className="bar-track" aria-hidden="true">
              <i style={{ width: (100 * count / totalRows) + "%", background: smsColors[index] }} />
            </div>
          </li>
        ))}</ul>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Ringkasan statistik per kelas"><table className="data-table">
          <thead>
            <tr>
              <th>Kelas</th>
              <th className="num-col">Median panjang</th>
              <th className="num-col">Median digit</th>
              <th className="num-col">SMS dengan pola</th>
            </tr>
          </thead>
          <tbody>{summary.map((group) => <tr key={group.label}>
            <th scope="row">{group.label}</th>
            <td className="num-col">{formatNumber(group.medianLength)} karakter</td>
            <td className="num-col">{formatNumber(group.medianDigits)}%</td>
            <td className="num-col">{formatNumber(group.withSignals)} / {formatNumber(group.count)}</td>
          </tr>)}</tbody>
        </table></div>
      </div>
    </section>
  </ResearchSection>;
}
