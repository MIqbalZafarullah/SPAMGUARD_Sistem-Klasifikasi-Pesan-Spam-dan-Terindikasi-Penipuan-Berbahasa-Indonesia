# Implementasi prototipe SpamGuard

## Arsitektur

- Beranda `/` menampilkan visualisasi dataset, Performa, Cara Kerja, serta Tentang dan Privasi. Formulir dan hasil analisis berada di `/analisis`. Alamat lama diarahkan ke bagian yang terkait di beranda.
- Next.js menerima permintaan dari origin yang sama dan meneruskan `/api/predict` ke FastAPI dengan batas waktu 10 detik. Browser menetapkan batas 12 detik. `GET /api/health` mengembalikan status kesiapan model.
- Saat startup, FastAPI memuat satu `InferenceEngine` dan satu artefak `outputs/models/spamguard_model.joblib` dari repo. Format Joblib harus berasal dari sumber yang dipercaya.
- Backend memakai `SMSPreprocessor` dan `extract_message_characteristics`. Teks model dibentuk dengan menghapus token `nama<angka>` dengan regex yang sama seperti pelatihan. CRLF dinormalisasi menjadi LF agar penghitungan panjang sesuai data yang tersimpan di Git.
- Pipeline menggabungkan word TF-IDF (1–2 gram), character TF-IDF (3–5 gram), dan tujuh fitur numerik. Label 0 berarti Normal, 1 Terindikasi Penipuan, dan 2 Promosi.
- Halaman Performa membaca CSV eksperimen. Halaman Dataset membaca distribusi kelas dari CSV bersih dan jumlah setelah deduplikasi dari laporan. Grafik dilayani dengan daftar nama yang diizinkan dari `outputs/figures`.
- Backend FastAPI menerima `{"text":"Isi pesan"}`. Respons memuat label, nama model, karakteristik struktural, kontribusi fitur, rekomendasi, dan batasan. Pesan kosong, input lebih dari 2.000 karakter, dan JSON yang tidak valid mendapat respons kesalahan terstruktur.

## Interpretasi prediksi

Untuk kelas prediksi c dan kelas dengan skor kedua tertinggi r, kontribusi fitur i dihitung sebagai `x[i] * (w[c,i] - w[r,i])`. Aplikasi menampilkan hingga lima kontribusi positif terbesar. Nilai tersebut merupakan bagian dari selisih skor antara kedua kelas. Intersep, fitur bernilai negatif, serta kontribusi yang berada di luar lima besar ikut memengaruhi skor. Potongan kata dan karakter berasal dari representasi teks hasil prapemrosesan.

Metrik pada halaman Performa adalah metrik satu holdout dari eksperimen. Pemilihan model di kode eksperimen memakai holdout yang sama, sehingga metrik ini berpotensi optimistis sebagai perkiraan kinerja pada data baru. Dataset berisi SMS dan performa untuk kanal lain belum diukur.

## Eksplorasi dataset 3D

Panel **Eksplorasi 3D** langsung tampil di bagian pembuka beranda, dengan **Grafik eksplorasi lengkap** di bagian Dataset. Plot 3D dimuat saat pengguna mendekati bagiannya. Pengguna dapat melipat keduanya. Satu titik mewakili satu SMS. Panjang pesan, persentase digit, dan jumlah jenis pola menjadi tiga sumbu. Jumlah jenis pola berasal dari indikator tautan, nomor telepon, USSD, dan nominal. Grafik dapat difilter per kelas dan diputar. Tabel median dan jumlah SMS berpola tersedia untuk semua pengguna, termasuk pengguna tanpa WebGL. Browser hanya menerima angka fitur dan label kelas.

## Skenario pengujian teknis

| Skenario | Hasil yang diharapkan |
|---|---|
| Tiga contoh sintetis | API menjalankan model asli dan warna serta teks status mengikuti kelas |
| Input kosong, spasi, atau melebihi batas | Validasi frontend dan API menolak permintaan |
| Respons API tertunda | Formulir menampilkan status analisis sampai hasil atau kesalahan |
| Layanan tidak tersedia | Pesan kesalahan dan tombol coba lagi tersedia |
| Hapus atau ganti pesan | Respons lama diabaikan dan status dihitung kembali |
| Mobile, reduced motion, WebGL mati | Formulir, navigasi, dan hasil tetap dapat dipakai |
| Metrik dan dataset | Angka serta grafik cocok dengan artefak eksperimen |
| Konsistensi pelatihan | Tes Python membandingkan fitur inferensi dengan seluruh dataset bersih |

Pengujian teknis memakai pesan sintetis dan dataset dari repo. Pengujian pengguna dicatat terpisah di `pengujian-pengguna.md`.

## Revisi alur antarmuka

Halaman analisis dipusatkan pada input, hasil klasifikasi, dan langkah yang disarankan. Penjelasan teknis tersedia setelah hasil keluar. Visualisasi 3D dipindahkan ke Dataset untuk membandingkan fitur SMS dari data asli. Tabel perbandingan model tetap tersedia tanpa grafik duplikat.
