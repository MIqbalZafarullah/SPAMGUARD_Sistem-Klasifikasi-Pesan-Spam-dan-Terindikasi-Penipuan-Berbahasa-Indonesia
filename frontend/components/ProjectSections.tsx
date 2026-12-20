import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ResearchSection } from "@/components/ResearchSection";

export function HowItWorksSection() {
  return <ResearchSection
    id="cara-kerja"
    eyebrow="03 / Arsitektur Pipeline"
    title="Dari SMS ke prediksi"
    intro="SpamGuard menilai pola dalam teks SMS dengan model Linear SVM."
  >
    <ol className="process-list">
      <li>
        <div className="process-step-body">
          <h3>Normalisasi pesan</h3>
          <p>Sistem membakukan singkatan dan mempertahankan kata negasi. Tautan, nomor telepon, serta kode USSD ditandai dengan token khusus.</p>
        </div>
      </li>
      <li>
        <div className="process-step-body">
          <h3>Ekstraksi fitur</h3>
          <p>Model menggunakan tiga kelompok fitur.</p>
          <dl>
            <div><dt>TF-IDF kata</dt><dd>Kata tunggal dan pasangan kata.</dd></div>
            <div><dt>TF-IDF karakter</dt><dd>Potongan teks sepanjang 3–5 karakter.</dd></div>
            <div><dt>Fitur struktural</dt><dd>Panjang, jumlah kata, dan pola seperti tautan atau nominal uang.</dd></div>
          </dl>
        </div>
      </li>
      <li>
        <div className="process-step-body">
          <h3>Perbandingan skor</h3>
          <p>Linear SVM memberi skor pada tiga kelas dan memilih skor tertinggi. Panel hasil menunjukkan fitur yang paling mendukung pilihan tersebut dibandingkan kelas dengan skor kedua.</p>
        </div>
      </li>
    </ol>
    <Link className="text-link" href="/analisis">Coba analisis pesan <ArrowRight size={17} aria-hidden="true" /></Link>
  </ResearchSection>;
}

export function AboutSection() {
  return <ResearchSection
    id="tentang"
    eyebrow="04 / Privasi & Batasan"
    title="Tentang dan privasi"
    intro="SpamGuard adalah prototipe proyek akhir Machine Learning untuk klasifikasi SMS berbahasa Indonesia."
  >
    <div className="prose-grid">
      <section className="prose-card">
        <h3>Batasan analisis</h3>
        <p>Model menggunakan isi teks untuk memprediksi kelas Normal, Promosi, atau Terindikasi Penipuan. SpamGuard tidak memeriksa identitas pengirim dan tidak membuka tautan dari pesan. Verifikasi permintaan transfer, data pribadi, atau kode rahasia di kanal resmi.</p>
      </section>
      <section className="prose-card">
        <h3>Penggunaan data</h3>
        <p>Isi pesan dikirim ke server untuk dianalisis dan tidak disimpan atau dicatat secara bawaan. Hapus data pribadi seperti nomor rekening, kata sandi, dan kode OTP sebelum menempelkan pesan.</p>
      </section>
    </div>
  </ResearchSection>;
}
