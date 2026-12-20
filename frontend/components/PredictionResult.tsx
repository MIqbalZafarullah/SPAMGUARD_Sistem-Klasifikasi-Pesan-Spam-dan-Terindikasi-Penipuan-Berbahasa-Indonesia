import { BadgeCheck, BadgePercent, ShieldAlert, ArrowRight, ChevronDown } from "lucide-react";
import { resultStates, type Prediction, type StructuralFeatures } from "@/lib/api";

const flags: [keyof StructuralFeatures, string][] = [
  ["has_url", "Tautan"], ["has_phone", "Nomor telepon"], ["has_ussd", "Kode USSD"],
  ["has_money", "Nominal uang"], ["has_digit", "Angka"],
];
const featureNames: Record<string, string> = {
  char_len: "Panjang pesan", word_len: "Jumlah kata", has_url: "Tautan", has_phone: "Nomor telepon",
  has_ussd: "Kode USSD", has_money: "Nominal uang", has_digit: "Angka",
};
const icons = { 0: BadgeCheck, 1: ShieldAlert, 2: BadgePercent };

export function PredictionResult({ result, reset }: { result: Prediction; reset: () => void }) {
  const Icon = icons[result.label];
  const features = result.structural_features;
  const detected = flags.filter(([key]) => features[key]);
  return <section className="result" data-state={resultStates[result.label]} aria-labelledby="prediction-title" data-testid="result">
    <header className="result-heading">
      <span className="result-icon"><Icon size={25} aria-hidden="true" /></span>
      <div><p>Prediksi {result.model_name}</p><h2 id="prediction-title" tabIndex={-1}>{result.display_label}</h2></div>
    </header>
    <div className="result-body">
      <div className="result-grid">
        <div><h3>Langkah yang disarankan</h3><p>{result.recommendation}</p></div>
        <div>
          <h3>Pola dalam pesan</h3>
          {detected.length > 0
            ? <ul className="feature-grid">{detected.map(([key, label]) => <li key={key}>{label}</li>)}</ul>
            : <p>Tak ditemukan tautan, nomor telepon, kode USSD, nominal, atau angka.</p>}
        </div>
      </div>
      {result.explanation && result.explanation.contributions.length > 0 && (
        <details className="explain">
          <summary>Mengapa model memilih kategori ini? <ChevronDown size={17} aria-hidden="true" /></summary>
          <p>Fitur di bawah paling mendukung prediksi dibandingkan kelas {result.explanation.comparison_label}. Angka menunjukkan pengaruhnya pada selisih skor model.</p>
          <div className="table-scroll"><table className="data-table"><thead><tr><th>Fitur</th><th>Jenis</th><th>Pengaruh</th></tr></thead><tbody>
            {result.explanation.contributions.map((item) => (
              <tr key={item.kind + item.feature}>
                <td>{item.kind === "structural" ? featureNames[item.feature] : <code>{item.feature}</code>}</td>
                <td>{{ word: "Kata / frasa", character: "Potongan karakter", structural: "Struktur" }[item.kind]}</td>
                <td>+{item.contribution.toLocaleString("id-ID", { maximumFractionDigits: 4 })}</td>
              </tr>
            ))}
          </tbody></table></div>
        </details>
      )}
      <div className="result-foot"><small>{result.disclaimer}</small><button type="button" onClick={reset}>Periksa pesan lain <ArrowRight size={15} aria-hidden="true" /></button></div>
    </div>
  </section>;
}
