# SpamGuard — Data, EDA & Text Preprocessing (Anggota 1)

Repositori kerja teknis **Anggota 1 (Data & Masalah)** untuk sistem klasifikasi pesan SMS berbahasa Indonesia ke dalam 3 kategori:
1. `0` — **Normal**
2. `1` — **Penipuan** (*Fraud*)
3. `2` — **Promosi** (*Promo*)

Lingkup pada tahap ini mencakup audit kualitas dataset, Exploratory Data Analysis (EDA), penyusunan modul preprocessing yang reusable, evaluasi hasil preprocessing, serta dokumentasi teknis kesiapan data untuk diserahkan ke Anggota 2 (tahap pemodelan Machine Learning).

---

## Struktur Proyek

```text
SpamGuard/
├── data/
│   ├── raw/
│   │   ├── dataset_sms_spam_v1.csv                # Dataset mentah utama (teks, label numerik)
│   │   └── dataset_sms_spam_v2.csv                # Dataset pembanding (Teks, label kategori)
│   ├── reference/
│   │   ├── key_norm.csv                           # Kamus normalisasi kata tidak baku -> baku
│   │   ├── Klasifikasi_SMS_Spam.ipynb             # Notebook referensi sebelumnya
│   │   └── clean_data.csv                         # Output preprocessing referensi sebelumnya
│   └── processed/
│       ├── dataset_sms_spam_clean.csv             # Dataset bersih siap serah terima (1.143 baris x 15 kolom)
│       ├── preprocessing_comparison_samples.csv   # Contoh perbandingan mentah vs lama vs baru
│       └── preprocessing_quality_summary.json     # Ringkasan metrik audit kualitas preprocessing
├── notebooks/
│   └── 01_Exploratory_Data_Analysis.ipynb         # Notebook EDA lengkap & terverifikasi
├── outputs/
│   ├── figures/
│   │   ├── 01_distribusi_kelas.png
│   │   ├── 02_distribusi_panjang_pesan.png
│   │   ├── 03_frekuensi_kata_per_kelas.png
│   │   ├── 04_bigram_per_kelas.png
│   │   ├── 05_karakteristik_pola_pesan.png
│   │   └── 06_perbandingan_preprocessing.png
│   └── reports/
│       ├── hasil_eda.md                           # Laporan teknis lengkap EDA & kesiapan data
│       └── ringkasan_pemeriksaan_preprocessing.md # Ringkasan evaluasi kualitas preprocessing
├── src/
│   ├── __init__.py
│   └── preprocessing.py                           # Modul preprocessing reusable + CLI
├── requirements.txt
└── README.md
```

---

## Cara Menjalankan

### 1. Menjalankan Preprocessing melalui CLI

```powershell
python -m src.preprocessing
```

Skrip akan membaca `data/raw/dataset_sms_spam_v1.csv` dan `data/reference/key_norm.csv`, lalu menulis dataset bersih ke `data/processed/dataset_sms_spam_clean.csv` beserta ringkasan evaluasi kualitas ke `data/processed/preprocessing_quality_summary.json`.

### 2. Menjalankan Notebook EDA

Buka [`notebooks/01_Exploratory_Data_Analysis.ipynb`](notebooks/01_Exploratory_Data_Analysis.ipynb) di VS Code, atau jalankan ulang seluruh sel dari terminal:

```powershell
python -m jupyter nbconvert --to notebook --execute --inplace "notebooks/01_Exploratory_Data_Analysis.ipynb"
```

---

## Ringkasan Skema Dataset Siap Serah Terima (`data/processed/dataset_sms_spam_clean.csv`)

Dataset berisi tepat **1.143 baris** (konsisten 1:1 dengan `dataset_sms_spam_v1.csv`, tanpa baris kosong/NaN, dengan label identik):

- `teks`, `label`, `label_name`: Teks asli dan label target (`0: Normal`, `1: Penipuan`, `2: Promosi`).
- `teks_normalized`: Teks hasil case folding, pemisahan tanda baca aman, pelestarian token entitas (`tok_url`, `tok_phone`, `tok_ussd`), pelestarian angka, serta normalisasi `key_norm.csv` tersanitasi (sebelum penghapusan stopword).
- `teks_clean`: Kolom utama teks bersih (konservatif, 100% mempertahankan kata negasi, nominal, kode, dan token entitas).
- `token_count_clean`, `char_len`, `word_len`: Panjang token bersih, panjang karakter mentah, dan jumlah kata mentah.
- `has_url`, `has_phone`, `has_ussd`, `has_money`, `has_digit`: Fitur biner indikator pola struktural pesan.
- `has_anonym_nama`, `is_exact_duplicate`: Penanda audit artefak anonimisasi (`nama1`, dll. — hanya ada di kelas Normal) dan duplikat baris persis (untuk mencegah *train-test leakage* pada tahap split Anggota 2).

Untuk detail lengkap temuan EDA, anomali dataset, dan rekomendasi teknis pemodelan, lihat [`outputs/reports/hasil_eda.md`](outputs/reports/hasil_eda.md).

---

## Eksperimen Pemodelan

Jalankan eksperimen dan buat ulang metrik, confusion matrix, analisis kesalahan, serta model final:

```powershell
python -m src.model_evaluation
```

Eksperimen membandingkan baseline *Dummy Majority*, Logistic Regression, dan Linear SVM.
Pembagian data menggunakan *Stratified Group K-Fold* agar duplikat serta *near-duplicate*
tidak tersebar lintas train/test. Artefak anonimisasi `nama1`, `nama2`, dst. dikeluarkan
dan model dievaluasi dengan akurasi, Macro F1, Weighted F1, precision, serta recall.

Hasil terverifikasi:

| Model | Akurasi Holdout | Macro F1 Holdout | Macro F1 CV |
|---|---:|---:|---:|
| Dummy Majority | 0.5000 | 0.2222 | - |
| Logistic Regression | 0.9430 | 0.9346 | 0.9377 ± 0.0261 |
| Linear SVM | 0.9474 | 0.9386 | 0.9439 ± 0.0264 |

**Linear SVM terpilih** karena memperoleh Macro F1 dan akurasi holdout tertinggi.
Model final, metrik, confusion matrix, dan analisis kesalahan tersedia di:

- `outputs/models/spamguard_model.joblib`
- `outputs/metrics/model_comparison.csv`
- `outputs/metrics/chosen_classification_report.csv`
- `outputs/metrics/error_analysis.csv`
- `outputs/figures/11_confusion_dummy.png`
- `outputs/figures/12_confusion_chosen_model.png`
- `outputs/reports/hasil_modeling.md`

## Prototipe Web SpamGuard

Beranda menampilkan plot 3D, galeri grafik dataset, performa model, cara kerja, dan privasi. Tombol **Analisis SMS** membuka `/analisis`, tempat formulir Next.js memanggil Linear SVM melalui FastAPI. Aplikasi dapat berjalan tanpa akun atau basis data.

### Jalankan secara lokal

Gunakan Python 3.12 atau 3.13 dan Node.js 20.9 atau lebih baru. Jalankan backend dari root repo pada terminal pertama.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.\.venv\Scripts\python.exe -B -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --no-access-log
```

Di terminal kedua, jalankan frontend.

```powershell
Set-Location frontend
npm ci
npm run dev
```

Buka [localhost:3000](http://127.0.0.1:3000). Jika port terpakai, periksa URL lokal yang ditampilkan Next.js. Variabel `SPAMGUARD_BACKEND_URL` dapat digunakan apabila FastAPI berjalan di alamat lain. Jalankan frontend dengan working directory `frontend` dan pertahankan struktur repo saat menjalankan build lokal.

### Menyalakan aplikasi dengan satu klik di Windows

Setelah dependensi backend dan frontend dipasang, jalankan `npm run build` sekali dari folder `frontend`. Klik dua kali `Jalankan-SpamGuard.cmd` dari root repo. Browser akan terbuka di [localhost:3002](http://127.0.0.1:3002) setelah web dan model siap. Jika startup gagal, lihat `.spamguard-local/startup.log`.

Biarkan jendela terminal launcher terbuka untuk menjalankan frontend dan API di luar sesi Codex. Tekan **Ctrl+C** untuk berhenti. Jika port 3002 atau 8000 dipakai server SpamGuard yang sudah berjalan, buka tab server tersebut atau hentikan proses yang lama terlebih dahulu.

### Verifikasi

```powershell
.\.venv\Scripts\python.exe -B -m unittest discover -s tests -v
Set-Location frontend
npm run lint
npm run typecheck
npm run build
npm run test:e2e
```

Pengujian browser memakai Google Chrome dan memerlukan frontend serta backend yang aktif. Atur `SPAMGUARD_TEST_URL` untuk port frontend selain 3000. API menyediakan `GET /api/health` dan `POST /api/predict`.

Baca [dokumentasi integrasi](docs/implementasi-web.md) dan [lembar evaluasi pengguna](docs/pengujian-pengguna.md) untuk arsitektur, metode penjelasan, skenario verifikasi, dan template revisi.
