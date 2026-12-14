# SELISIH — Cari Perbedaannya

> ⚠️ **REPO LATIHAN — BUKAN ENTRI KOMPETISI.** Repo ini dibuat sebelum bounty
> make.fun "Make the best spot the difference game" dibuka, sebagai prototipe
> latihan. Repo ini **tidak boleh** dipakai sebagai submission (repo submission
> wajib dibuat setelah bounty dibuka, dan entrinya harus ditulis fresh di sesi
> builder setelah dibuka).

Game spot-the-difference orisinal: dua gambar hampir sama, temukan semua
perbedaannya sebelum waktu habis.

## Konten: 16 adegan, 151 perbedaan

Setiap adegan digambar prosedural (SVG) oleh generator bervariasi dengan seed
— langit berlapis (gradasi + matahari/bulan + awan + burung), latar, tanah,
tanaman/dekorasi, dan banyak objek kecil detail, jadi tidak ada ruang kosong
yang polos. Perbedaan terprogram dalam 5 jenis: **hilang, tambah, warna,
ukuran, pindah**.

| # | Adegan | Perbedaan |
|---|--------|-----------|
| 1 | Taman Pagi | 8 |
| 2 | Dapur Hangat | 9 |
| 3 | Pantai Senja | 9 |
| 4 | Pasar Pagi | 10 |
| 5 | Hutan Hujan | 10 |
| 6 | Kota Malam | 10 |
| 7 | Luar Angkasa | 9 |
| 8 | Perpustakaan | 10 |
| 9 | Danau Tenang | 9 |
| 10 | Peternakan | 10 |
| 11 | Stasiun Kereta | 9 |
| 12 | Kebun Bunga | 10 |
| 13 | Pegunungan Salju | 9 |
| 14 | Bawah Laut | 10 |
| 15 | Kelas Sekolah | 9 |
| 16 | Kafe Roti | 10 |

## Cara main

- Klik perbedaan di gambar mana pun (A atau B) — lingkaran emas muncul di kedua gambar.
- Timer per level (150 / 180 detik, sesuai jumlah perbedaan). Salah klik: waktu −5 detik.
- Tombol **HINT** (3 per level) menunjukkan satu perbedaan yang belum ketemu.
- Bintang 3 = tanpa hint dan ≤1 salah klik. Skor: +100 per perbedaan + bonus waktu.

## Mode Lentera 🔦

Mode khusus: tombol **LENTERA** di HUD menggelapkan kedua panel — hanya
lingkaran cahaya yang mengikuti kursor yang memperlihatkan adegan. Cahaya di
panel A dan B sinkron (posisi sama), perbedaan tetap bisa ditemukan (klik
di dalam cahaya), cincin temuan dan HUD tetap terbaca. Cocok untuk tantangan
ekstra: cari perbedaan dalam gelap.

## Menjalankan

Buka `index.html` langsung di browser, atau lewat server statis:

```sh
python3 -m http.server 8000
# buka http://localhost:8000
```

Tidak ada dependensi, tidak ada build step, tidak ada network. Semua adegan
digambar prosedural (SVG) oleh kode — bukan gambar eksternal.

## Mode screenshot

`index.html?shot=cover|play|found|complete|lantern` menampilkan keadaan
deterministik untuk screenshot: cover, tengah permainan level 1, level 2
dengan 3 temuan, layar akhir (16 level selesai), dan Mode Lentera aktif.

## Uji

```sh
node test/test.mjs
```

Uji menjalankan game di Chrome headless lewat CDP: validasi data semua level
(8–12 perbedaan per level, 5 jenis perbedaan, tidak ada pusat perbedaan yang
saling menutupi, semua dalam batas), simulasikan klik (benar/salah), hint,
mainkan **semua 16 level sampai selesai**, cek kepadatan scene (≥80 elemen
SVG per panel) dan A ≠ B, uji Mode Lentera (nyala/mati, cahaya sinkron,
menemukan perbedaan dalam gelap, HUD terbaca), lalu mengambil 5 screenshot
ke `test/shots/`. Hasil terakhir: **70 lolos, 0 gagal, 0 console error**.
