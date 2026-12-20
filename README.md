# SpamGuard

**Sistem Klasifikasi Pesan SMS Spam dan Terindikasi Penipuan Berbahasa Indonesia**

> Project Akhir Machine Learning - Program Studi Informatika, Fakultas Teknik, Universitas Bengkulu  
> Pendekatan: *Project-Based Learning* dan *Transformative Learning*

![Distribusi Kelas](outputs/figures/01_distribusi_kelas.png)

SpamGuard membantu pengguna mengenali tiga kategori pesan SMS berbahasa Indonesia:

| Label | Kelas | Fungsi |
|---:|---|---|
| `0` | Normal | Pesan percakapan atau transaksi yang tidak terindikasi sebagai penipuan |
| `1` | Terindikasi Penipuan | Pesan yang mengandung tanda upaya penipuan |
| `2` | Promosi | Pesan penawaran, paket, diskon, atau layanan komersial |

Proyek ini membandingkan model Machine Learning, membangun prototipe web lokal dengan Next.js dan FastAPI, serta melengkapi dokumentasi data, evaluasi, pengujian pengguna, revisi, dan keterbatasan.

---

## Daftar Isi

- [Ringkasan Proyek](#ringkasan-proyek)
- [Masalah dan Pengguna](#masalah-dan-pengguna)
- [Anggota dan Pembagian Peran](#anggota-dan-pembagian-peran)
- [Dilema Awal dan Perubahan Asumsi](#dilema-awal-dan-perubahan-asumsi)
- [Alternatif Rancangan](#alternatif-rancangan)
- [Dataset](#dataset)
- [EDA dan Preprocessing](#eda-dan-preprocessing)
- [Eksperimen dan Pemilihan Model](#eksperimen-dan-pemilihan-model)
- [Kontribusi Kontekstual](#kontribusi-kontekstual)
- [Prototipe dan Arsitektur](#prototipe-dan-arsitektur)
- [Cara Menjalankan](#cara-menjalankan)
- [Pengujian](#pengujian)
- [Efektivitas dan Revisi](#efektivitas-dan-revisi)
- [Keterbatasan](#keterbatasan)
- [Struktur Repository](#struktur-repository)
- [Dokumentasi dan Bukti](#dokumentasi-dan-bukti)
- [Penggunaan AI](#penggunaan-ai)

---

## Ringkasan Proyek

Pengguna SMS sering kesulitan membedakan pesan yang sah, promosi komersial, dan penipuan. Penilaian hanya berdasarkan kata kunci dapat menimbulkan kesalahan karena pesan Normal, Penipuan, dan Promosi dapat memiliki nominal, URL, nomor telepon, atau bahasa formal yang sama.

**Tujuan SpamGuard**

1. Mengklasifikasikan isi SMS ke tiga kelas.
2. Membandingkan baseline dengan dua algoritma Machine Learning.
3. Menjelaskan faktor yang mendukung prediksi.
4. Memberikan rekomendasi tindakan kewaspadaan.
5. Membangun prototipe yang dapat dijalankan secara lokal.
6. Menguji efektivitas dan merevisi prototipe berdasarkan bukti.

---

## Masalah dan Pengguna

**Masalah:** peserta menerima pesan berbahasa Indonesia yang berpotensi normal, promosi, atau penipuan, tetapi tidak selalu memiliki waktu atau pengetahuan untuk memeriksa seluruh isinya.

**Pengguna utama:** pengguna SMS umum, mahasiswa, pegawai, dan pengguna yang dapat menerima pesan layanan atau penawaran.

**Solusi saat ini:** pengguna umumnya membaca pesan secara manual, mencari nomor atau URL, atau mengandalkan intuisi. Solusi ini konsisten dengan asumsi awal tetapi bergantung pada penilaian subjektif.

**Kriteria hasil:**

- Pesan dapat dianalisis melalui satu halaman sederhana.
- Prediksi memiliki kategori dan tindakan kewaspadaan.
- Pengguna dapat memahami fitur atau kata yang mendukung prediksi.
- Input kosong, melebihi batas, atau hasil tidak tersedia ditangani secara jelas.
- Prediksi tidak disajikan sebagai kepastian mutlak.

---

## Anggota dan Pembagian Peran

| Anggota | Peran utama | Bukti kontribusi |
|---|---|---|
| Anggota 1 | Analisis kebutuhan, dataset, EDA, preprocessing | Notebook EDA, script preprocessing, data bersih, visualisasi |
| Anggota 2 | Eksperimen, validasi, pemilihan model, analisis kesalahan | Metrik model, confusion matrix, analisis kesalahan |
| Anggota 3 | Desain prototipe, integrasi model, pengujian dan dokumentasi | FastAPI, Next.js, lembar pengujian, README dan laporan |

> Nama dan NPM kelompok harus dilengkapi pada presentasi dan logbook. Semua anggota wajib berkontribusi pada keputusan desain, memahami metodologi, dan dapat menjelaskan keseluruhan kode.

---

## Dilema Awal dan Perubahan Asumsi

| Tahap transformatif | Aktivitas dan bukti |
|---|---|
| Dilema awal | Dicatat asumsi bahwa kata kunci, misalnya “hadiah”, dapat membedakan penipuan secara tunggal. |
| Refleksi kritis | EDA menunjukkan bahwa URL, nomor telepon, nominal, USSD, panjang pesan, dan n-gram saling berinteraksi. |
| Eksplorasi kolaboratif | Dibandingkan aturan kata kunci dengan model teks dan model gabungan teks-fitur pola. |
| Konstruksi pengetahuan | Dilakukan preprocessing, validasi berbasis group, eksperimen baseline, dan dua model. |
| Penciptaan | Dibangun prototipe yang menambahkan penjelasan kontribusi fitur dan rekomendasi tindakan. |
| Reintegrasi | Dilakukan pengujian teknis serta simulasi peserta, revisi validasi, dan pencatatan keterbatasan. |

**Perubahan asumsi utama:**

- Kata tunggal tidak cukup untuk menentukan kelas.
- Menghapus seluruh stopword dapat merusak makna negasi.
- Angka, URL, nomor telepon, dan USSD tidak boleh dihapus secara membabi buta.
- Dataset tidak seimbang, sehingga akurasi tidak boleh menjadi satu-satunya metrik.
- Artefak anonimisasi dan duplikat perlu dikendalikan agar tidak terjadi kebocoran data.

---

## Alternatif Rancangan

### Alternatif A: Aturan kata kunci

Mengklasifikasikan pesan berdasarkan kata seperti “hadiah”, “diskon”, “pin”, atau “transfer”.

- **Keunggulan:** cepat dan mudah dijelaskan.
- **Risiko:** banyak *false positive*, sulit memahami konteks, dan sukar menangani teks baru.
- **Keputusan:** tidak dipakai sebagai model utama.

### Alternatif B: Pembelajaran teks dengan fitur pola

Menggabungkan TF-IDF kata, TF-IDF karakter, dan fitur numerik atau indikator pola SMS.

- **Keunggulan:** mempelajari konteks dan pola struktural sekaligus.
- **Risiko:** perlu validasi yang adil dan analisis kesalahan.
- **Keputusan:** dipakai sebagai model utama.

**Kontribusi kontekstual:** prototipe menampilkan lima fitur/potongan teks dengan kontribusi terbesar, rekomendasi tindakan, dan batasan bahwa identitas pengirim serta keamanan tautan belum diverifikasi.

---

## Dataset

Dataset utama adalah `data/raw/dataset_sms_spam_v1.csv`. Dataset pembanding `dataset_sms_spam_v2.csv` memiliki struktur kategori yang setara.

| Kelas | Jumlah | Persentase |
|---|---:|---:|
| Normal | 569 | 49,78% |
| Penipuan | 335 | 29,31% |
| Promosi | 239 | 20,91% |
| **Total** | **1.143** | **100%** |

Dataset yang diproses berisi 1.143 baris dan 15 kolom, dengan:

- `teks`, `teks_normalized`, `teks_clean`
- `label`, `label_name`
- `char_len`, `word_len`, `token_count_clean`
- `has_url`, `has_phone`, `has_ussd`, `has_money`, `has_digit`
- `has_anonym_nama`, `is_exact_duplicate`

**Pemeriksaan data:**

- Tidak ada nilai kosong pada dataset utama.
- Tidak ada konflik label pada teks identik.
- Ditemukan satu duplikat persis dan dua kelompok *near-duplicate*.
- Artefak `nama1`, `nama2`, dan seterusnya hanya dominan pada kelas Normal dan dikeluarkan dari representasi model.
- Dataset dieksklusi dari penggunaan data pribadi atau identitas individu.

---

## EDA dan Preprocessing

### Visualisasi EDA

![Distribusi Kelas](outputs/figures/01_distribusi_kelas.png)

![Distribusi Panjang Pesan](outputs/figures/02_distribusi_panjang_pesan.png)

![Frekuensi Kata](outputs/figures/03_frekuensi_kata_per_kelas.png)

![Bigram Per Kelas](outputs/figures/04_bigram_per_kelas.png)

![Karakteristik Pola Pesan](outputs/figures/05_karakteristik_pola_pesan.png)

![Perbandingan Preprocessing](outputs/figures/06_perbandingan_preprocessing.png)

**Temuan utama:**

- Pesan Normal lebih pendek dengan median sekitar 59 karakter.
- Pesan Penipuan dan Promosi cenderung mendekati panjang SMS standar.
- Nomor telepon sangat terkonsentrasi pada pesan Penipuan.
- USSD sangat khas pada pesan Promosi.
- URL dan kata pengumuman/pemenang sering muncul pada pesan Penipuan.
- Kata negasi dipertahankan, angka dan nominal tidak dihapus sembarangan.

### Keputusan preprocessing

1. URL menjadi `tok_url`.
2. Nomor telepon menjadi `tok_phone`.
3. USSD menjadi `tok_ussd`.
4. Tanda baca dipisah dengan spasi agar kata tidak menempel.
5. Entitas uang, kuota, PIN, dan kode transaksi dipertahankan.
6. Kamus normalisasi disanitasi dan aturan ambigu dibatasi.
7. Stopword dan stemming konservatif digunakan agar makna negasi tidak hilang.
8. Artefak `nama<angka>` dikeluarkan sebelum representasi model.

Laporan lengkap tersedia di:

- [Hasil EDA](outputs/reports/hasil_eda.md)
- [Ringkasan pemeriksaan preprocessing](outputs/reports/ringkasan_pemeriksaan_preprocessing.md)
- [Notebook EDA](notebooks/01_Exploratory_Data_Analysis.ipynb)

---

## Eksperimen dan Pemilihan Model

Eksperimen membandingkan:

1. **Dummy Majority** sebagai baseline sederhana.
2. **Logistic Regression** sebagai model linear kedua.
3. **Linear SVM** sebagai model utama kandidat.

Validasi menggunakan **Stratified Group K-Fold** berbasis teks kanonis agar duplikat dan *near-duplicate* tidak menyebar lintas data latih dan uji. Dataset pemodelan akhir berisi 1.140 baris setelah penggabungan duplikat. Random seed adalah `42`.

Representasi fitur:

- TF-IDF unigram-bigram kata.
- TF-IDF karakter 3-5 gram.
- Tujuh fitur numerik/pola.

Metrik utama:

- Akurasi.
- Macro F1.
- Weighted F1.
- Precision dan recall per kelas.

| Model | Akurasi | Macro F1 | Weighted F1 | Macro F1 CV |
|---|---:|---:|---:|---:|
| Dummy Majority | 0,5000 | 0,2222 | 0,3333 | - |
| Logistic Regression | 0,9430 | 0,9346 | 0,9429 | 0,9377 ± 0,0261 |
| Linear SVM | 0,9474 | 0,9386 | 0,9468 | 0,9439 ± 0,0264 |

**Model terpilih: Linear SVM dengan `C = 0,25`.**

Alasannya:

- Memiliki akurasi holdout tertinggi.
- Memiliki Macro F1 holdout tertinggi.
- Memiliki rata-rata Macro F1 cross-validation tertinggi.
- Lebih layak untuk data tidak seimbang daripada hanya mengandalkan akurasi.

| Kelas | Precision | Recall | F1 | Support |
|---|---:|---:|---:|---:|
| Normal | 0,9333 | 0,9825 | 0,9573 | 114 |
| Penipuan | 0,9846 | 0,9552 | 0,9697 | 67 |
| Promosi | 0,9302 | 0,8511 | 0,8889 | 47 |

![Confusion Matrix Linear SVM](outputs/figures/12_confusion_chosen_model.png)

![Confusion Matrix Baseline](outputs/figures/11_confusion_dummy.png)

Jalankan ulang eksperimen:

```powershell
python -m src.model_evaluation
```

Artefak hasil:

- [Perbandingan model](outputs/metrics/model_comparison.csv)
- [Classification report](outputs/metrics/chosen_classification_report.csv)
- [Analisis kesalahan](outputs/metrics/error_analysis.csv)
- [Model joblib](outputs/models/spamguard_model.joblib)
- [Laporan modeling](outputs/reports/hasil_modeling.md)

---

## Kontribusi Kontekstual

Kontribusi desain yang orisinal dan relevan adalah:

- Menggabungkan ekstraksi pola struktural dengan representasi teks.
- Menjelaskan hingga lima kontribusi positif prediksi.
- Menyediakan rekomendasi tindakan, bukan hanya label.
- Menampilkan batasan model secara langsung pada antarmuka.
- Mempertahankan privasi karena pesan tidak disimpan.

Penjelasan dihitung dari selisih skor kelas terpilih terhadap kelas dengan skor kedua tertinggi. Nilai intersep, fitur bernilai negatif, dan kontribusi di luar lima terbesar tetap dapat memengaruhi prediksi.

---

## Prototipe dan Arsitektur

```text
Pengguna
  -> Formulir Next.js
  -> /api/predict
  -> FastAPI
  -> SMSPreprocessor
  -> TF-IDF kata + TF-IDF karakter + fitur pola
  -> Linear SVM
  -> Kelas, alasan, rekomendasi, dan batasan
```

Fitur prototipe:

- Beranda menampilkan dataset, performa, cara kerja, privasi, dan eksplorasi 3D.
- Halaman `/analisis` menerima pesan hingga 2.000 karakter.
- Backend memuat model trusted Joblib.
- Respons memuat label, fitur struktural, lima kontribusi, rekomendasi, dan disclaimer.
- Input kosong/spasi dan input terlalu panjang ditolak.
- Tautan dan identitas pengirim tidak diverifikasi.

Dokumentasi:

- [Implementasi web](docs/implementasi-web.md)
- [Pengujian pengguna](docs/pengujian-pengguna.md)

---

## Cara Menjalankan

### Prasyarat

- Python 3.12 atau 3.13
- Node.js 20.9 atau lebih baru
- Windows PowerShell

### Menjalankan backend

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.\.venv\Scripts\python.exe -B -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --no-access-log
```

### Menjalankan frontend

Terminal baru:

```powershell
cd frontend
npm ci
npm run dev
```

Buka `http://127.0.0.1:3000`.

### Menjalankan satu klik di Windows

Setelah dependensi terpasang:

```powershell
cd frontend
npm ci
npm run build
cd ..
Jalankan-SpamGuard.cmd
```

Buka URL lokal yang ditampilkan launcher.

---

## Pengujian

### Pengujian teknis

```powershell
.\.venv\Scripts\python.exe -B -m unittest discover -s tests -v
cd frontend
npm run lint
npm run typecheck
npm run build
npm run test:e2e
```

Verifikasi yang dijalankan:

- 3/3 tes inferensi Python lulus.
- ESLint lulus.
- TypeScript lulus.
- Build Next.js lulus.
- 5/5 skenario Playwright lulus.
- Input kosong/spasi ditolak.
- Input lebih dari 2.000 karakter ditolak.
- Endpoint `/api/health` mengembalikan model Linear SVM dalam status siap.

### Pengujian pengguna

Pengujian dilakukan terhadap dua peserta simulasi ber-ID `SIM-01` dan `SIM-02` menggunakan pesan sintetis.

| Peserta | Tugas berhasil / 4 | Durasi pertama | Kemudahan / 5 |
|---|---:|---:|---:|
| SIM-01 | 4 | 3,58 detik | 5 |
| SIM-02 | 4 | 0,67 detik | 5 |

- Tingkat penyelesaian simulasi: **100% atau 8/8 tugas**.
- Median waktu penyelesaian: **2,13 detik**.
- Pemahaman kategori dan tindakan: **100% dari dua peserta simulasi**.
- Hasil ini bukan bukti dampak umum karena sampel sangat kecil.

Lembar lengkap dan catatan revisi tersedia di [docs/pengujian-pengguna.md](docs/pengujian-pengguna.md).

---

## Efektivitas dan Revisi

**Efektivitas yang diukur:**

- Penyelesaian tugas.
- Waktu menyelesaikan analisis pertama.
- Kemampuan menyebut kategori dan tindakan kewaspadaan.
- Persepsi kemudahan.

**Revisi:**

- Tidak ada revisi fungsional yang dipaksakan karena dua peserta simulasi menyelesaikan semua tugas.
- Validasi input kosong, spasi, dan batas panjang telah diverifikasi pada frontend serta API.
- Disclaimer, halaman batasan, dan rekomendasi kewaspadaan dipertahankan agar prediksi tidak ditafsirkan sebagai kepastian.

Pengujian manusia nyata dari kelompok harus dilaksanakan dan dicatat sebelum laporan final agar bukti pengguna menjadi lebih kuat.

---

## Keterbatasan

- Hasil berasal dari satu holdout dan lima fold cross-validation, belum dijamin pada SMS operator baru atau periode baru.
- Dataset 1.143 SMS tidak mewakili seluruh kanal dan gaya percakapan.
- Beberapa pesan memiliki batas keputusan yang tumpang-tindih.
- Pesan pendek dengan sedikit informasi dapat sulit diklasifikasikan.
- Prototipe tidak memverifikasi identitas pengirim atau keamanan tautan.
- Simulasi dua peserta tidak boleh dijadikan klaim dampak luas.

---

## Struktur Repository

```text
SPAMGUARD/
├── backend/                 # FastAPI dan inferensi model
├── frontend/                # Next.js, UI, visualisasi, dan Playwright
├── data/
│   ├── raw/                 # Dataset mentah
│   ├── processed/           # Dataset bersih
│   └── reference/           # Kamus dan artefak referensi
├── notebooks/               # Notebook EDA
├── outputs/
│   ├── figures/             # Visualisasi EDA, model, dan pengujian
│   ├── metrics/             # CSV evaluasi dan analisis kesalahan
│   ├── models/              # Artefak Linear SVM
│   └── reports/             # Laporan teknis
├── src/                     # Preprocessing dan evaluasi model
├── tests/                   # Tes inferensi
└── docs/                    # Integrasi dan pengujian pengguna
```

---

## Dokumentasi dan Bukti

- [Hasil EDA](outputs/reports/hasil_eda.md)
- [Hasil modeling](outputs/reports/hasil_modeling.md)
- [Pemeriksaan preprocessing](outputs/reports/ringkasan_pemeriksaan_preprocessing.md)
- [Implementasi web](docs/implementasi-web.md)
- [Pengujian pengguna](docs/pengujian-pengguna.md)

---

## Penggunaan AI

AI generatif digunakan sebagai pendukung penyusunan dokumentasi, pemeriksaan struktur, dan pembentukan template laporan. Semua angka, model, hasil pengujian, dan kesimpulan diverifikasi melalui artefak repository, perintah pengujian, dan browser.

AI tidak digunakan untuk merekayasa data, label, hasil eksperimen, atau kontribusi anggota.
