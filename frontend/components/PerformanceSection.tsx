import { ResearchFigure, ResearchSection } from "@/components/ResearchSection";
import { getMetrics, percent } from "@/lib/experiment";

export async function PerformanceSection() {
  const { chosen, models, classes, errorsByPair, totalErrors } = await getMetrics();
  const testSize = classes.reduce((total, row) => total + Number(row.support), 0);

  return <ResearchSection
    id="performa"
    eyebrow="02 / Evaluasi Model"
    title="Performa model"
    intro={"Linear SVM mencapai akurasi " + percent(chosen.accuracy) + " pada " + testSize + " SMS di set uji. Hasil dapat berbeda pada pesan baru atau kanal lain."}
  >
    <div className="kpi-strip" aria-label="Ringkasan metrik Linear SVM">
      <div className="kpi-card kpi-card-featured">
        <span className="kpi-label">Akurasi holdout</span>
        <strong className="kpi-value">{percent(chosen.accuracy)}</strong>
        <span className="kpi-sub">Linear SVM · {testSize} SMS uji</span>
      </div>
      <div className="kpi-card">
        <span className="kpi-label">Macro F1</span>
        <strong className="kpi-value">{percent(chosen.macro_f1)}</strong>
        <span className="kpi-sub">Bobot setara 3 kelas</span>
      </div>
      <div className="kpi-card">
        <span className="kpi-label">Weighted F1</span>
        <strong className="kpi-value">{percent(chosen.weighted_f1)}</strong>
        <span className="kpi-sub">Proporsional jumlah kelas</span>
      </div>
      <div className="kpi-card">
        <span className="kpi-label">Salah klasifikasi</span>
        <strong className="kpi-value">{totalErrors} / {testSize}</strong>
        <span className="kpi-sub">Kasus batas antar kelas</span>
      </div>
    </div>

    <section className="research-section">
      <h3>Perbandingan tiga model</h3>
      <p className="section-intro">Macro F1 memberi bobot yang sama pada ketiga kelas. Linear SVM memperoleh Macro F1 tertinggi pada set uji ini.</p>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Tabel perbandingan tiga model"><table className="data-table">
        <thead>
          <tr>
            <th>Model</th>
            <th className="num-col">Akurasi</th>
            <th className="num-col">Macro F1</th>
            <th className="num-col">Weighted F1</th>
            <th className="num-col">Macro F1 CV</th>
          </tr>
        </thead>
        <tbody>{models.map((model) => <tr key={model.model} className={model === chosen ? "chosen" : undefined}>
          <th scope="row">{model.model}{model === chosen && <small>Dipakai di aplikasi</small>}</th>
          <td className="num-col">{percent(model.accuracy)}</td>
          <td className="num-col">{percent(model.macro_f1)}</td>
          <td className="num-col">{percent(model.weighted_f1)}</td>
          <td className="num-col">{model.cv_macro_f1_mean ? percent(model.cv_macro_f1_mean) : "—"}</td>
        </tr>)}</tbody>
      </table></div>
    </section>

    <section className="research-section">
      <h3>Hasil Linear SVM per kelas</h3>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Tabel metrik Linear SVM per kelas"><table className="data-table">
        <thead>
          <tr>
            <th>Kelas</th>
            <th className="num-col">Precision</th>
            <th className="num-col">Recall</th>
            <th className="num-col">F1</th>
            <th className="num-col">Jumlah SMS</th>
          </tr>
        </thead>
        <tbody>{classes.map((row) => <tr key={row.label}>
          <th scope="row">{row.label}</th>
          <td className="num-col">{percent(row.precision)}</td>
          <td className="num-col">{percent(row.recall)}</td>
          <td className="num-col">{percent(row.f1)}</td>
          <td className="num-col">{row.support}</td>
        </tr>)}</tbody>
      </table></div>
    </section>

    <section className="research-section">
      <h3>Pola kesalahan prediksi</h3>
      <div className="research-columns">
        <ResearchFigure name="12_confusion_chosen_model.png" alt="Confusion matrix Linear SVM. Recall Normal 98%, Penipuan 96%, dan Promosi 85%." caption="Proporsi hasil prediksi per kelas aktual." />
        <div className="error-summary-panel">
          <h4>{totalErrors} pesan salah diklasifikasikan</h4>
          <p className="error-summary-sub">Distribusi pasangan label aktual → prediksi model pada set uji holdout.</p>
          <ul className="error-list">{[...errorsByPair.entries()].sort((a, b) => b[1] - a[1]).map(([pair, count]) => (
            <li key={pair}><span>{pair}</span><strong>{count}</strong></li>
          ))}</ul>
        </div>
      </div>
    </section>
  </ResearchSection>;
}
