# Ringkasan Pemeriksaan Kualitas Hasil Preprocessing — SpamGuard

Dokumen ini merangkum hasil evaluasi programatik atas pipeline [`src/preprocessing.py`](../../src/preprocessing.py) yang dijalankan pada `data/raw/dataset_sms_spam_v1.csv` (`n = 1.143` pesan) dan dibandingkan terhadap berkas referensi lama `data/reference/clean_data.csv`.

Sumber angka terukur: [`data/processed/preprocessing_quality_summary.json`](../../data/processed/preprocessing_quality_summary.json).

---

## 1. Checklist Pemeriksaan Kualitas

| Kriteria Pemeriksaan | Hasil Pengukuran | Status |
| :--- | :--- | :---: |
| Konsistensi jumlah baris sebelum & sesudah preprocessing | `1.143` baris mentah -> `1.143` baris bersih | Lulus |
| Kesesuaian label kelas terhadap data asli | 100% identik (`0` perbedaan label, `0` label unmapped) | Lulus |
| Teks yang berubah menjadi kosong (`teks_clean` / `teks_normalized`) | `0` baris kosong | Lulus |
| Pelestarian kata negasi (`tidak`, `bukan`, `jangan`, `belum`, dll.) | `186 / 186` baris (**100,0%**) tetap terjaga | Lulus |
| Pencegahan salah konversi `mb` (MegaByte) menjadi `mbak` | `0` kesalahan | Lulus |
| Pelestarian indikator struktural (URL, telepon, USSD) | `263` baris `tok_url`, `171` baris `tok_phone`, `113` baris `tok_ussd` | Lulus |
| Pelestarian angka nominal uang, kuota, dan kode transaksi | `672` baris tetap mempertahankan informasi angka | Lulus |

---

## 2. Perbandingan Pipeline Baru vs Referensi Lama (`clean_data.csv`)

| Metrik Kualitas | Referensi Lama (`clean_data.csv`) | Pipeline Baru (`src/preprocessing.py`) | Keterangan Teknis |
| :--- | :---: | :---: | :--- |
| Baris hasil preprocessing kosong (`NaN`/empty) | `1` (indeks 1063) | **`0`** | Indeks 1063 (`"Soalnya yang aku udah ditambahin"`) kini menjadi `"soalnya saya sudah ditambahkan"`. |
| Salah normalisasi `mb` -> `mbak` | `23` baris | **`0` baris** | Entri ambigu `mb -> mbak` diblokir; `"150 MB"` tetap menjadi `"150 mb"`. |
| Retensi pesan mengandung kata negasi | `0 / 186` (`0,0%`) | **`186 / 186` (`100,0%`)** | Stopword NLTK sebelumnya menghapus `tidak`, `bukan`, `jangan`, `belum`, `tak`, `tanpa`. |
| Baris mempertahankan angka/nominal | `0` baris | **`672` baris** | Nominal rupiah, kapasitas kuota (`gb`/`mb`), dan kode/PIN tetap terjaga. |
| Rata-rata token per pesan | Tidak terstandar (banyak kata menempel akibat penghapusan tanda baca tanpa spasi) | **`16,16` token** (dari `16,69` kata mentah) | Tanda baca diganti spasi sehingga `100mnt/1hr` -> `100 menit 1 hari`. |

---

## 3. Audit Sanitasi Kamus `key_norm.csv`

- Jumlah entri mentah pada `key_norm.csv`: **3.720** baris.
- Entri dibersihkan dari karakter cacat (`\n`, `[`, `]`, `*`, spasi berlebih): **84** entri.
- Entri diblokir pada tahap token karena merusak konteks SMS (`mb`, `b`, `pk`, `ma`, `pg`, `kw`, `g`, `pcr`, `trf`): **9** entri (dengan pemulihan khusus `trf -> transfer` serta aturan frasa kontekstual `u/ -> untuk`, `a/n -> atas nama`, `plg yth -> pelanggan yang terhormat`, `jkt pst -> jakarta pusat`).
- Total kamus aktif setelah sanitasi + override domain SMS: **3.741** entri, menghasilkan **2.961** normalisasi kata di seluruh korpus.
