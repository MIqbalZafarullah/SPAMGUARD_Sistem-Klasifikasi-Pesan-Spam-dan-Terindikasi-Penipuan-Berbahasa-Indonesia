# Hasil Eksperimen dan Pemilihan Model SpamGuard

## 1. Setup Validasi
- Dataset: `data/processed/dataset_sms_spam_clean.csv`
- Jumlah awal: 1143 baris
- Duplikat persis dan near-duplicate yang digabungkan: 3 baris
- Dataset pemodelan akhir: 1140 baris
- Pembagian: Stratified Group K-Fold holdout 5-fold; teks kanonis dipakai sebagai group.
- Random seed: 42
- Artefak `nama1`, `nama2`, dan seterusnya dihapus dari representasi teks model.
- Fitur: TF-IDF kata unigram-bigram, TF-IDF karakter 3-5 gram, dan 7 fitur numerik/pola.
- Metrik utama: Macro F1, akurasi, precision, recall, dan weighted F1.

## 2. Hasil Perbandingan

| Model | Akurasi | Macro F1 | Weighted F1 | Macro F1 CV (mean ± std) | Parameter terbaik |
|---|---:|---:|---:|---:|---|
| Dummy Majority | 0.5000 | 0.2222 | 0.3333 | - | {"strategy": "most_frequent"} |
| Logistic Regression | 0.9430 | 0.9346 | 0.9429 | 0.9377 ± 0.0261 | {"classifier__C": 2.0} |
| Linear SVM | 0.9474 | 0.9386 | 0.9468 | 0.9439 ± 0.0264 | {"classifier__C": 0.25} |

## 3. Model Terpilih

Model terpilih: **Linear SVM**.

- Akurasi holdout: **0.9474**
- Macro F1 holdout: **0.9386**
- Weighted F1 holdout: **0.9468**
- Parameter: `{"classifier__C": 0.25}`

### Metrik per Kelas

| Kelas | Precision | Recall | F1 | Support |
|---|---:|---:|---:|---:|
| Normal | 0.9333 | 0.9825 | 0.9573 | 114 |
| Penipuan | 0.9846 | 0.9552 | 0.9697 | 67 |
| Promosi | 0.9302 | 0.8511 | 0.8889 | 47 |

## 4. Alasan Pemilihan

Pemilihan didasarkan pada Macro F1 dan akurasi holdout, bukan akurasi saja. Macro F1
diprioritaskan karena dataset tidak seimbang dan performa ketiga kelas harus dilihat
secara setara. Baseline mayoritas digunakan sebagai pembanding sederhana.

## 5. Analisis Kesalahan

Kesalahan pada holdout disimpan di `outputs/metrics/error_analysis.csv`. Confusion
matrix model terpilih tersimpan di `outputs/figures/12_confusion_chosen_model.png`.
Kegagalan yang perlu ditinjau secara kualitatif meliputi:
1. Pesan normal yang menyerupai notifikasi layanan formal.
2. Pesan penipuan yang menggunakan redaksi promosi komersial.
3. Pesan pendek yang memiliki sedikit informasi tekstual.
4. Kesalahan karena pola URL, USSD, atau nominal yang bertumpang-tindih.

## 6. Batasan

- Split berbasis group mengurangi kebocoran tetapi tidak menjamin generalisasi ke SMS
  dari operator atau periode baru.
- Penilaian hanya berasal dari holdout satu fold data yang telah dideduplicasi.
- Sampel pengguna/prototipe belum diuji dalam hasil eksperimen ini.

## 7. Artefak Tersimpan

- Perbandingan model: `outputs/metrics/model_comparison.csv`
- Metrik kelas model terpilih: `outputs/metrics/chosen_classification_report.csv`
- Analisis kesalahan: `outputs/metrics/error_analysis.csv`
- Model final: `outputs/models/spamguard_model.joblib`
- Laporan ini: `outputs/reports/hasil_modeling.md`
