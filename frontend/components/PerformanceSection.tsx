import { ResearchFigure, ResearchSection } from "@/components/ResearchSection";
import { getMetrics, percent } from "@/lib/experiment";

export async function PerformanceSection() {
  const { chosen, models, classes, errorsByPair, totalErrors } = await getMetrics();
  const testSize = classes.reduce((total, row) => total + Number(row.support), 0);
  return <ResearchSection id="performa" title="Performa model" intro={"Linear SVM mencapai akurasi " + percent(chosen.accuracy) + " pada " + testSize + " SMS di set uji. Hasil dapat berbeda pada pesan baru atau kanal lain."}>
    <section className="research-section">
      <h3>Perbandingan tiga model</h3>
      <p className="section-intro">Macro F1 memberi bobot yang sama pada ketiga kelas. Linear SVM memperoleh Macro F1 tertinggi pada set uji ini.</p>
      <div className="table-scroll"><table className="data-table">
        <thead><tr><th>Model</th><th>Akurasi</th><th>Macro F1</th><th>Weighted F1</th><th>Macro F1 CV</th></tr></thead>
        <tbody>{models.map((model) => <tr key={model.model} className={model === chosen ? "chosen" : undefined}>
          <th scope="row">{model.model}{model === chosen && <small>Dipakai di aplikasi</small>}</th>
          <td>{percent(model.accuracy)}</td><td>{percent(model.macro_f1)}</td><td>{percent(model.weighted_f1)}</td>
          <td>{model.cv_macro_f1_mean ? percent(model.cv_macro_f1_mean) : "—"}</td>
        </tr>)}</tbody>
      </table></div>
    </section>
    <section className="research-section">
      <h3>Hasil Linear SVM per kelas</h3>
      <div className="table-scroll"><table className="data-table">
        <thead><tr><th>Kelas</th><th>Precision</th><th>Recall</th><th>F1</th><th>Jumlah SMS</th></tr></thead>
        <tbody>{classes.map((row) => <tr key={row.label}>
          <th scope="row">{row.label}</th><td>{percent(row.precision)}</td><td>{percent(row.recall)}</td>
          <td>{percent(row.f1)}</td><td>{row.support}</td>
        </tr>)}</tbody>
      </table></div>
    </section>
    <section className="research-section">
      <h3>Pola kesalahan prediksi</h3>
      <div className="research-columns">
        <ResearchFigure name="12_confusion_chosen_model.png" alt="Confusion matrix Linear SVM. Recall Normal 98%, Penipuan 96%, dan Promosi 85%." caption="Proporsi hasil prediksi per kelas aktual." />
        <div className="error-summary-panel"><h4>{totalErrors} pesan salah diklasifikasikan</h4>
          <ul className="error-list">{[...errorsByPair.entries()].sort((a, b) => b[1] - a[1]).map(([pair, count]) => (
            <li key={pair}><span>{pair}</span><strong>{count}</strong></li>
          ))}</ul>
        </div>
      </div>
    </section>
  </ResearchSection>;
}
