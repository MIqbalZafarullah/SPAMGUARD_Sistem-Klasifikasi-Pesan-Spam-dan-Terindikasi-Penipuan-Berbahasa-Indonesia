# Laporan Teknis Exploratory Data Analysis (EDA) & Preprocessing — SpamGuard

**Peran:** Anggota 1 (Data & Masalah)  
**Cakupan:** Audit berkas & kualitas dataset, Exploratory Data Analysis (EDA), implementasi dan evaluasi preprocessing teks SMS berbahasa Indonesia, serta dokumentasi kesiapan data untuk tahap pemodelan (Anggota 2).  
**Notebook & Skrip Terkait:**
- [`notebooks/01_Exploratory_Data_Analysis.ipynb`](../../notebooks/01_Exploratory_Data_Analysis.ipynb)
- [`src/preprocessing.py`](../../src/preprocessing.py)
- [`data/processed/dataset_sms_spam_clean.csv`](../../data/processed/dataset_sms_spam_clean.csv)

---

## 1. Informasi Dataset

Dataset mentah utama yang digunakan adalah **`data/raw/dataset_sms_spam_v1.csv`**, yang diverifikasi kesesuaiannya terhadap **`data/raw/dataset_sms_spam_v2.csv`**:

| Atribut | `dataset_sms_spam_v1.csv` (Utama) | `dataset_sms_spam_v2.csv` (Pembanding) |
| :--- | :--- | :--- |
| Jumlah Baris | `1.143` | `1.143` |
| Jumlah Kolom | `2` | `2` |
| Struktur & Tipe Kolom | `teks` (`object`), `label` (`int64`) | `Teks` (`object`), `label` (`object`) |
| Missing Values (`null`) | `0` | `0` |
| Representasi Label | `0`, `1`, `2` | `normal`, `penipuan`, `promo` |

**Pemetaan Kelas Target:**
- `0` -> **Normal**
- `1` -> **Penipuan** (*Fraud*)
- `2` -> **Promosi** (*Promo*)

**Audit Berkas Pendukung & Pengecualian:**
- `data/reference/key_norm.csv` (`3.720` baris, kolom `_id`, `singkat`, `hasil`): digunakan sebagai dasar kamus normalisasi dengan sanitasi dan aturan kontekstual SMS.
- `data/reference/Klasifikasi_SMS_Spam.ipynb` & `data/reference/clean_data.csv`: digunakan sebagai pembanding kualitas preprocessing sebelumnya.
- Berkas eksternal lain yang diperiksa pada tahap audit (`tweet.csv` berisi 7.652 baris teks emosi berbahasa Inggris, `clean_data_tweet.csv` berisi 400 tweet sentimen acara TV Indonesia, dan `SMSSpamCollection` berisi 5.574 SMS berbahasa Inggris 2 kelas) **tidak relevan** dengan klasifikasi SMS berbahasa Indonesia 3 kelas sehingga **dikecualikan** dari dataset SpamGuard.

---

## 2. Hasil Pemeriksaan Kualitas Data

1. **Konsistensi `v1` vs `v2`:** Seluruh `1.143` baris teks pada `dataset_sms_spam_v1.csv` identik 100% urutan maupun isinya terhadap `dataset_sms_spam_v2.csv`. Tabel silang label menunjukkan pemetaan satu-ke-satu sempurna tanpa konflik (`0 <-> normal = 569`, `1 <-> penipuan = 335`, `2 <-> promo = 239`).
2. **Missing Values:** Terdapat `0` nilai kosong pada `v1`, `v2`, dan `key_norm.csv`. Sebaliknya, berkas referensi lama `clean_data.csv` mengandung `1` baris `NaN` (kosong setelah preprocessing pada indeks `1063`: `"Soalnya yang aku udah ditambahin"`).
3. **Duplikat & Near-Duplicate:**
   - Terdapat `1` baris duplikat persis (`indeks [658, 679]`, keduanya berlabel `0` — Normal), sehingga jumlah teks unik persis adalah `1.142` dari `1.143` baris.
   - Terdapat `2` pasang *near-duplicate* ketika kapitalisasi dan tanda baca diabaikan (`indeks [755, 931]` berlabel `0`; `indeks [0, 178]` berlabel `2` — hanya berbeda penulisan `[PROMO]` vs `PROMO:`).
   - **Konflik label antar teks identik/hampir-identik: `0`.**
4. **Kualitas Kamus `key_norm.csv`:** Ditemukan `84` entri dengan karakter tidak bersih atau spasi tambahan (mis. `car\n`, `skg `, `*memohon`, `[acar`, `melanggar]`) serta entri yang keliru apabila diterapkan mentah pada SMS (`mb -> mbak` mengubah `"500MB"` menjadi `"mbak"`, `plg -> pulang` mengubah `"Plg Yth"` menjadi `"pulang hormat"`, `pst -> pasti` mengubah `"jkt pst"` menjadi `"jakarta pasti"`, `trf -> tarif` padahal konteks perbankan = `"transfer"`, dan `ma -> sama` pada SMS penipuan `"Ma, belikan pulsa..."`).

---

## 3. Distribusi Kelas

| Kode Label | Kategori | Jumlah Pesan | Persentase |
| :---: | :--- | :---: | :---: |
| `0` | Normal | `569` | `49,78%` |
| `1` | Penipuan | `335` | `29,31%` |
| `2` | Promosi | `239` | `20,91%` |
| **Total** | **Keseluruhan** | **`1.143`** | **`100,00%`** |

![Distribusi Kelas Dataset SpamGuard](../figures/01_distribusi_kelas.png)

**Analisis Ketidakseimbangan Kelas:**  
Dataset mengalami ketidakseimbangan kelas (*moderate class imbalance*). Kelas mayoritas **Normal** mencakup hampir separuh dataset (`49,78%`), sedangkan kelas minoritas **Promosi** hanya `20,91%` dengan rasio **2,38 : 1** (`569 : 239`). Oleh karena itu, pada tahap pemodelan nanti (Anggota 2) diperlukan pembagian data secara terstratifikasi (*stratified split*) serta metrik evaluasi per kelas seperti *Macro F1-Score*, *Precision*, dan *Recall* selain akurasi total.

---

## 4. Hasil Analisis Panjang Pesan

Statistik panjang pesan berdasarkan jumlah karakter dan jumlah kata pada teks mentah disajikan pada tabel berikut:

### Panjang Karakter (`char_len`)

| Kategori | Jumlah | Rata-rata | Std | Min | Q1 (25%) | Median (50%) | Q3 (75%) | Maks |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Keseluruhan** | `1.143` | `108,74` | `59,08` | `13` | `58,0` | `113,0` | `152,0` | `434` |
| **Normal** | `569` | `70,54` | `46,23` | `13` | `42,0` | `59,0` | `84,0` | `434` |
| **Penipuan** | `335` | `150,84` | `49,44` | `46` | `134,5` | `151,0` | `159,0` | `431` |
| **Promosi** | `239` | `140,65` | `34,79` | `50` | `123,0` | `142,0` | `156,0` | `321` |

### Jumlah Kata (`word_len`)

| Kategori | Jumlah | Rata-rata | Std | Min | Q1 (25%) | Median (50%) | Q3 (75%) | Maks |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Keseluruhan** | `1.143` | `16,69` | `8,44` | `2` | `10,0` | `17,0` | `22,0` | `63` |
| **Normal** | `569` | `12,12` | `7,23` | `2` | `7,0` | `11,0` | `14,0` | `63` |
| **Penipuan** | `335` | `21,01` | `7,69` | `5` | `17,0` | `19,0` | `23,5` | `62` |
| **Promosi** | `239` | `21,51` | `5,87` | `8` | `18,0` | `21,0` | `25,0` | `55` |

![Perbandingan Panjang Karakter dan Jumlah Kata Antar Kategori](../figures/02_distribusi_panjang_pesan.png)

**Temuan Utama:**
- Pesan **Normal** jauh lebih pendek (`median = 59` karakter, `11` kata) karena mayoritas berupa percakapan interpersonal sehari-hari, meski memiliki sejumlah *outlier* hingga `434` karakter.
- Pesan **Penipuan** (`median = 151` karakter, `19` kata) dan **Promosi** (`median = 142` karakter, `21` kata) cenderung mendekati batas panjang standar 1 segmen SMS (`~160` karakter) karena memuat ajakan, nominal, instruksi, nomor kontak/USSD, dan URL sekaligus.

---

## 5. Hasil Analisis Frekuensi Kata (Unigram & Bigram)

Analisis frekuensi dilakukan pada token bersih ternormalisasi (dengan pelestarian entitas `tok_url`, `tok_phone`, `tok_ussd`, angka, dan kata negasi):

- **Top-15 Token Keseluruhan:** `anda` (330), `tok_url` (265), `saya` (264), `informasi` (227), `nomor` (214), `tok_phone` (190), `rupiah` (176), `pin` (167), `tidak` (160), `ada` (141), `ribu` (140), `juta` (133), `hari` (132), `mau` (132), `saja` (129).
- **Normal (`0`):** didominasi kosakata percakapan personal dan negasi — `saya` (190), `tidak` (128), `ada` (119), `nama1` (88), `mau` (87), `saja` (79), `sudah` (68), `bisa` (52), `lagi` (49), `juga` (44). Bigram teratas meliputi `tidak ada` (18), `tidak tau` (10), `tidak bisa` (10), `saya tidak` (9), `saya mau` (9), `saya sudah` (9), `terima kasih` (8).
- **Penipuan (`1`):** didominasi rujukan personal formal, identitas pengirim, kontak balik, dan klaim hadiah — `anda` (243), `tok_phone` (189), `nomor` (189), `tok_url` (185), `informasi` (173), `pin` (162), `juta` (130), `hadiah` (121), `klik` (101), `hubungi` (94). Bigram teratas meliputi `klik tok_url` (96), `nomor anda` (56), `informasi klik` (49), `selamat nomor` (46), `pin pemenang` (40), `hubungi tok_phone` (39), `atas nama` (32), `pin anda` (27), `tri care` (27).
- **Promosi (`2`):** didominasi aktivasi USSD, masa aktif, paket data/pulsa, dan nominal harga — `tok_ussd` (103), `hari` (99), `rupiah` (93), `ribu` (88), `gb` (87), `paket` (82), `tok_url` (75), `anda` (60), `kuota` (59), `1` (58). Bigram teratas meliputi `30 hari` (24), `5 gb` (22), `isi ulang` (20), `paket flash` (16), `2 gb` (16), `gb 4g` (16), `hubungi tok_ussd` (16), `beli paket` (15), `syarat ketentuan` (15), `indosat ooredoo` (15).

![Frekuensi Kata Dominan per Kategori SMS](../figures/03_frekuensi_kata_per_kelas.png)

![Pola Bigram Teratas per Kategori SMS](../figures/04_bigram_per_kelas.png)

*Catatan visualisasi:* Dipilih diagram batang horizontal Top-15 Unigram dan Top-12 Bigram dibandingkan WordCloud agar peringkat dan frekuensi absolut masing-masing kata/frasa dapat terbaca presisi tanpa bias luas font.

---

## 6. Temuan Karakteristik Pola Pesan

Pola berikut disajikan **secara objektif berdasarkan kemunculan empiris dalam dataset** (satu fitur/kata tunggal tidak diperlakukan sebagai penentu mutlak penipuan):

| Karakteristik pada Teks Mentah | Total (`n=1.143`) | Normal (`n=569`) | Penipuan (`n=335`) | Promosi (`n=239`) |
| :--- | :---: | :---: | :---: | :---: |
| Mengandung Angka (`0-9`) | `64,83%` (`741`) | `34,80%` | **`98,21%`** | **`89,54%`** |
| Kata Kapital Penuh (`>=3` huruf) | `42,52%` (`486`) | `4,39%` | **`84,78%`** | **`74,06%`** |
| Mengandung URL / Tautan | `23,01%` (`263`) | `0,88%` | **`54,63%`** | `31,38%` |
| Mengandung Nomor Telepon | `14,96%` (`171`) | `0,00%` | **`50,75%`** | `0,42%` |
| Mengandung Kode USSD (`*...#`) | `9,89%` (`113`) | `0,70%` | `2,39%` | **`42,26%`** |
| Menyebut Nominal Uang (`Rp/rb/jt`) | `21,26%` (`243`) | `2,11%` | `37,61%` | **`43,93%`** |
| Kata Kunci Promosi/Diskon/Kuota | `24,50%` (`280`) | `3,34%` | `20,60%` | **`80,33%`** |
| Pola Kata Undian/Hadiah/Rekening | `20,91%` (`239`) | `1,76%` | **`66,87%`** | `2,09%` |
| Mengandung Tanda Seru (`!`) | `11,64%` (`133`) | `0,53%` | `12,54%` | **`36,82%`** |
| Mengandung Tanda Tanya (`?`) | `13,47%` (`154`) | **`19,68%`** | `2,99%` | `13,39%` |
| Artefak Anonimisasi (`nama1`, dll.) | `6,74%` (`77`) | **`13,53%`** | `0,00%` | `0,00%` |

Selain itu, rata-rata rasio huruf kapital terhadap seluruh huruf alfabet juga kontras: **Normal `3,6%`**, **Promosi `17,5%`**, dan **Penipuan `23,3%`** (dengan rata-rata `15,15` digit angka per pesan pada Penipuan vs `1,13` pada Normal).

![Perbandingan Pola Karakteristik Pesan Antar Kategori](../figures/05_karakteristik_pola_pesan.png)

**Observasi Kualitatif:**
- Keberadaan **nomor telepon kontak balik (`08xx`/`021xx`)** sangat terkonsentrasi pada kategori **Penipuan (`50,75%`)** dan praktis tidak muncul pada **Normal (`0,00%`)** maupun sangat jarang di **Promosi (`0,42%`)**.
- Sebaliknya, **kode USSD (`*363#`, `*123*...#`)** sangat khas pada kategori **Promosi (`42,26%`)** dibandingkan Penipuan (`2,39%`) atau Normal (`0,70%`).
- Pada kategori **Penipuan**, pola URL sering menggunakan domain blog/hosting gratis (`blogspot.com`, `jimdo.com`, `webs.com`, `.tk`), disertai frasa pengumuman pemenang/PIN/hadiah atau permintaan transfer/pinjaman; sedangkan pada **Promosi**, tautan didominasi domain resmi operator/merchant (`tsel.me`, `indosatooredoo.com`, `co.id`).

---

## 7. Hasil Preprocessing & Evaluasi Kualitas

Pipeline preprocessing diimplementasikan pada modul terpisah [`src/preprocessing.py`](../../src/preprocessing.py) (`SMSPreprocessor` & `preprocess_dataframe`) dan menghasilkan berkas [`data/processed/dataset_sms_spam_clean.csv`](../../data/processed/dataset_sms_spam_clean.csv) (`1.143` baris x `15` kolom).

**Keputusan Teknis Preprocessing:**
1. **Pelestarian entitas dengan token khusus:** USSD -> `tok_ussd`, URL -> `tok_url`, Nomor Telepon -> `tok_phone`, sehingga informasi struktural kuat tetap terbaca tanpa ledakan kosakata dari nomor/URL unik.
2. **Angka tidak dihapus sembarangan:** Nominal uang, persentase, kuota (`1 gb`, `500 mb`), dan kode transaksi/PIN tetap dipertahankan (`672` baris tetap mengandung informasi numerik setelah preprocessing).
3. **Pembersihan tanda baca dengan spasi:** Mencegah kata menempel (`100mnt/1hr` -> `100 menit 1 hari`, `kuota&beli` -> `kuota beli`, `SMLT_Anda` -> `selamat anda`).
4. **Normalisasi sadar konteks (`key_norm.csv` tersanitasi):** `84` entri bermasalah pada kamus asli dibersihkan, `9` entri ambigu diblokir (`mb`, `b`, `pk`, `ma`, `pg`, `kw`, `g`, `pcr`, `trf` -> lalu `trf` dipetakan khusus ke `transfer`), dan frasa singkat SMS dinormalkan lebih dahulu (`u/ -> untuk`, `a/n -> atas nama`, `plg yth -> pelanggan yang terhormat`, `jkt pst -> jakarta pusat`).
5. **Stopword konservatif & tanpa stemming agresif secara default:** Kata negasi (`tidak`, `bukan`, `jangan`, `belum`, `tak`, `tanpa`, dll.), kata ganti (`anda`, `saya`, `kamu`, `kami`), dan kata ajakan tidak dihapus. Stemming Sastrawi tidak diaktifkan secara default (namun tersedia sebagai opsi `use_stemming=True`) agar tidak menghilangkan perbedaan semantik kata seperti `pemenang` vs `menang` maupun menyebabkan pemotongan berlebihan pada kosakata gaul SMS.

![Evaluasi Kualitas Pipeline Preprocessing SpamGuard](../figures/06_perbandingan_preprocessing.png)

Ringkasan lengkap perbandingan numerik terhadap `clean_data.csv` terdokumentasi di [`outputs/reports/ringkasan_pemeriksaan_preprocessing.md`](./ringkasan_pemeriksaan_preprocessing.md):
- Baris kosong setelah preprocessing turun dari `1` -> **`0`**.
- Kesalahan normalisasi `mb -> mbak` turun dari `23` -> **`0`**.
- Retensi kata negasi meningkat dari `0,0%` (`0/186`) -> **`100,0%` (`186/186`)**.
- Label asli dan jumlah baris (`1.143`) terjaga **100% konsisten**.

---

## 8. Potensi Permasalahan Dataset (Catatan Penting untuk Anggota 2)

1. **Artefak Anonimisasi `nama1` (`13,53%` hanya pada kelas Normal):** Sebanyak `77` pesan Normal mengandung placeholder `nama1`, `nama2`, dst., sementara kelas Penipuan dan Promosi tercatat `0%`. Jika tidak diwaspadai pada tahap pemodelan, model berpotensi menjadikan token `nama1` sebagai jalan pintas (*shortcut/data leakage*) yang tidak akan muncul pada SMS dunia nyata saat inferensi.
2. **Ketidakseimbangan Kelas (`2,38 : 1`):** Kelas Promosi berjumlah `239` pesan (`20,91%`) dibanding Normal `569` pesan (`49,78%`). Pemisahan data wajib menggunakan *stratified split*, dan evaluasi tidak boleh hanya mengandalkan akurasi keseluruhan.
3. **Duplikat Persis & Near-Duplicate (`3` kelompok):** Baris `[658, 679]` identik persis, serta `[755, 931]` dan `[0, 178]` hampir identik. Pada dataset bersih tetap dipertahankan seluruh `1.143` baris beserta kolom penanda `is_exact_duplicate`; Anggota 2 disarankan memverifikasi pembuangan duplikat di data latih/validasi agar tidak terjadi kebocoran data (*train-test leakage*).
4. **Kasus Tumpang-Tindih (*Borderline*) Antar Kelas:**
   - Terdapat `18` pesan berlabel **Normal (`0`)** yang berisi notifikasi layanan/OTP/TCash/TOPUP dari operator atau perbankan (mis. indeks `581`, `582`, `944`, `1002`, `1081`, `1091`) yang menggunakan kosakata formal operator (`Plg yth`, `paket`, `poin`, `pin`, `transfer`) namun sah secara transaksional.
   - Terdapat `38` pesan berlabel **Penipuan (`1`)** pada dataset asli yang secara redaksional menyerupai promosi komersial/penawaran KTA atau jual-beli (mis. indeks `240`, `241`, `248`, `260`, `289`, `292`). Label asli tetap dipertahankan agar tidak mengubah ground truth secara sepihak, namun menjadi tantangan batas keputusan (*decision boundary*) yang wajar untuk dicatat saat analisis error model oleh Anggota 2.
5. **Pesan Normal Sangat Singkat (`min = 2` token):** Sejumlah SMS percakapan hanya terdiri dari 2-3 kata setelah pembersihan (mis. `"ada instagram"`, `"saya pt"`, `"sinonim bukan"`), sehingga representasi n-gram (unigram + bigram) atau fitur karakteristik tambahan (`has_phone`, `has_ussd`, `has_url`, `char_len`) berpotensi membantu stabilitas klasifikasi.

---

## 9. Kesimpulan Kesiapan Data untuk Pemodelan

Berdasarkan seluruh proses audit, EDA, implementasi preprocessing, dan pemeriksaan kualitas:
- Dataset utama (`1.143` baris, `0` nilai kosong, `0` konflik label antar `v1` dan `v2`) telah **valid, terstruktur, dan bersih** dalam berkas [`data/processed/dataset_sms_spam_clean.csv`](../../data/processed/dataset_sms_spam_clean.csv).
- Seluruh kelemahan pipeline referensi lama (baris `NaN`, penghapusan 100% kata negasi, penghilangan angka/URL/USSD, salah normalisasi `mb -> mbak`, serta penempelan kata) telah teratasi tanpa menghilangkan baris maupun mengubah label asli.
- Dataset siap diserahkan kepada **Anggota 2** untuk tahap ekstraksi fitur (mis. TF-IDF n-gram atau penggabungan fitur numerik `has_url`, `has_phone`, `has_ussd`, `char_len`) dan eksperimen pelatihan serta evaluasi model Machine Learning, dengan memperhatikan rekomendasi penanganan duplikat, stratifikasi kelas, dan artefak `nama1` di Bagian 8.
