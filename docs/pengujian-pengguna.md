# Lembar pengujian dan evaluasi pengguna

Status pengujian **dua peserta simulasi telah dilakukan** pada 21 Desember 2026. Pengujian manusia nyata belum dilakukan, sehingga hasilnya harus dilaporkan sebagai simulasi terkontrol, bukan bukti dampak pengguna umum. Gunakan pesan sintetis dan ID anonim.

## Tugas peserta

1. Tempel pesan sintetis lalu jalankan analisis.
2. Sebutkan ulang kategori dan satu tindakan kewaspadaan dari hasil.
3. Temukan batasan model pada halaman Tentang.
4. Periksa pesan lain dan jelaskan perubahan status.
5. Isi skala kemudahan 1–5 dan sebutkan bagian yang membingungkan.

| Peserta | Perangkat dan tanggal | Tugas berhasil / 4 | Durasi analisis pertama | Kemudahan / 5 | Catatan |
|---|---|---:|---|---:|---|
| SIM-01 | Desktop / 21-12-2026 | 4 | 3,58 detik | 5 | Menemukan batasan dan menyelesaikan semua tugas |
| SIM-02 | Desktop / 21-12-2026 | 4 | 0,67 detik | 5 | Menemukan batasan dan menyelesaikan semua tugas |

## Pengukuran efektivitas

- Tingkat penyelesaian = jumlah tugas 1–4 yang berhasil tanpa bantuan ÷ jumlah upaya × 100%.
- Waktu penyelesaian = median durasi dari membuka halaman sampai membaca hasil pertama.
- Pemahaman hasil = jumlah peserta yang menyebutkan kategori dan tindakan kewaspadaan dengan benar ÷ jumlah peserta × 100%.
- Persepsi kemudahan = rata-rata penilaian dari skala 1–5.

| Indikator | Sebelum revisi | Setelah revisi |
|---|---|---|
| Tingkat penyelesaian | 100% (8/8 tugas) | Belum ada revisi fungsional |
| Median waktu | 2,13 detik | Belum ada revisi fungsional |
| Pemahaman hasil | 100% (2/2 peserta) | Belum ada revisi fungsional |
| Kemudahan | 5,00 / 5 | Belum ada revisi fungsional |

## Umpan balik dan revisi

| Tanggal | ID peserta | Observasi atau kutipan anonim | Dampak | Perubahan yang diterapkan | Hasil uji ulang |
|---|---|---|---|---|---|
| 21-12-2026 | SIM-01/SIM-02 | Input kosong/spasi dan teks >2.000 karakter ditolak | Menjaga integritas permintaan dan menghindari input tidak valid | Pertahankan validasi frontend dan API | Lulus pada browser/API |
| 21-12-2026 | SIM-01/SIM-02 | Peserta dapat menemukan Tentang & Privasi serta batasan model | Mengurangi risiko interpretasi prediksi sebagai kepastian mutlak | Pertahankan disclaimer dan tautan batasan | Lulus pada 2/2 simulasi |

Isi minimal satu baris setelah pengujian dan revisi produk berdasarkan pengamatan nyata. Laporkan hasil dari peserta yang benar-benar mencoba prototipe.
