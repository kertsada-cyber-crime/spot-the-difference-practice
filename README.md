# SELISIH — Cari Perbedaannya

> ⚠️ **REPO LATIHAN — BUKAN ENTRI KOMPETISI.** Repo ini dibuat sebelum bounty
> make.fun "Make the best spot the difference game" dibuka, sebagai prototipe
> latihan. Repo ini **tidak boleh** dipakai sebagai submission (repo submission
> wajib dibuat setelah bounty dibuka, dan entrinya harus ditulis fresh di sesi
> builder setelah dibuka).

Game spot-the-difference orisinal: dua gambar hampir sama, temukan semua
perbedaannya sebelum waktu habis.

## Cara main

- Klik perbedaan di gambar mana pun (A atau B) — lingkaran emas muncul di kedua gambar.
- 3 level: **Taman Pagi** (5 perbedaan), **Dapur Hangat** (6), **Pantai Senja** (7).
- Timer per level (90 / 90 / 120 detik). Salah klik: waktu −5 detik.
- Tombol **HINT** (3 per level) menunjukkan satu perbedaan yang belum ketemu.
- Bintang 3 = tanpa hint dan ≤1 salah klik. Skor: +100 per perbedaan + bonus waktu.

## Menjalankan

Buka `index.html` langsung di browser, atau lewat server statis:

```sh
python3 -m http.server 8000
# buka http://localhost:8000
```

Tidak ada dependensi, tidak ada build step, tidak ada network. Semua adegan
digambar prosedural (SVG) oleh kode — bukan gambar eksternal.

## Mode screenshot

`index.html?shot=cover|play|found|complete` menampilkan keadaan deterministik
untuk screenshot: cover, tengah permainan level 1, level 2 dengan 3 temuan,
dan layar akhir.

## Uji

```sh
node test/test.mjs
```

Uji menjalankan game di Chrome headless lewat CDP: cek console error,
simulasikan klik (benar/salah), hint, dan penyelesaian semua level, lalu
mengambil 4 screenshot ke `test/shots/`.
