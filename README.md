# SELISIH — Cari Perbedaannya

> ⚠️ **REPO LATIHAN — BUKAN ENTRI KOMPETISI.** Repo ini dibuat sebelum bounty
> make.fun "Make the best spot the difference game" dibuka, sebagai prototipe
> latihan. Repo ini **tidak boleh** dipakai sebagai submission (repo submission
> wajib dibuat setelah bounty dibuka, dan entrinya harus ditulis fresh di sesi
> builder setelah dibuka).

Game spot-the-difference orisinal: dua gambar hampir sama, temukan semua
perbedaannya sebelum waktu habis.

## Konten: 21 adegan, 201 perbedaan, 12 jenis perbedaan, 4 mode

Setiap adegan digambar prosedural (SVG) oleh generator bervariasi dengan seed
— langit berlapis (gradasi 3 lapis + matahari/bulan BERWAJAH + awan RAKSASA
berdetail + burung besar + bintang + layang-layang/pesawat/balon sesuai tema),
bukit/ombak besar, tanah, tanaman/dekorasi, dan 4–6 objek BESAR berdetail per
panel (bukan bentuk dasar): jerapah berleher melengkung + bercak + osikon,
gajah berbelalai melengkung + telinga besar + gading + kerutan, singa bersurai,
zebra belang, payung berpanel garis-garis + gagang + bayangan, palem besar,
istana pasir, perahu layar besar. Tidak ada bidang polos >15% panel
(persegi kosong terbesar ≤15%, diuji otomatis tiap adegan). Perbedaan
terprogram dalam 12 jenis: **hilang, tambah, warna, ukuran, pindah, rotasi,
cermin, bentuk, jumlah, pola, bayangan, ekspresi** — tiap adegan memakai
campuran ≥4 jenis yang beragam.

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
| 17 | Taman Bermain | 10 |
| 18 | Bandara | 10 |
| 19 | Kebun Binatang | 10 |
| 20 | Toko Mainan | 10 |
| 21 | Festival Lampion | 10 |

## Maskot: Si Lensa 🦉

Burung hantu detektif bermata kaca pembesar (digambar SVG prosedural,
konsisten di semua layar): muncul di cover, di kolom tengah saat bermain,
menunjuk/mengangkat kaca pembesar saat hint dipakai (animasi), dan merayakan
(meloncat) di layar akhir.

## Koleksi: 21 Kartu Pos 🃏

Setiap adegan yang selesai membuka satu **kartu pos bergambar mini adegan
itu** (thumbnail render adegan + stempel ✓ SELESAI + bintang). Galeri Kartu
Pos dibuka dari tombol **KARTU POS** di HUD atau dari menu pilih adegan:
menampilkan grid 21 kartu pos — yang sudah terbuka bergambar, yang belum
terkunci (siluet 🔒). Progres koleksi = jumlah kartu pos (mis. 3/21), bukan
jumlah perbedaan. Lencana 🏅 SEMPURNA tetap ada per adegan yang selesai
tanpa salah klik dan bintang 3. Progres tersimpan selama sesi bermain.

## Pilih Adegan 🗺

Tombol **ADEGAN** di HUD membuka grid semua 21 adegan dengan nama, jumlah
perbedaan, kartu terkumpul, bintang, dan lencana — klik satu adegan untuk
langsung memainkannya.

## Cara main

- Klik perbedaan di gambar mana pun (A atau B) — lingkaran emas muncul di kedua gambar.
- Timer per level (150 / 180 detik, sesuai jumlah perbedaan). Salah klik: waktu −5 detik.
- Tombol **HINT** (3 per level) menunjukkan satu perbedaan yang belum ketemu.
- Bintang 3 = tanpa hint dan ≤1 salah klik. Skor: +250 per perbedaan, dilipat
  streak (×1.00 → ×1.25 → … maks ×3.00) di semua mode — skor akhir puluhan
  ribu dan bervariasi antar adegan (mis. 1.250, 3.400, 7.800), ditampilkan
  dengan pemisah ribuan di HUD.

## Mode Kilat ⚡

Mode khusus kedua (selain Lentera): tombol **KILAT** di HUD memulai ulang
adegan dengan timer 60 detik. Temuan beruntun (streak) melipatgandakan skor:
temuan ke-1 +250, ke-2 +313 (×1.25), naik sampai ×3. Salah klik mereset
streak ke 0. Chip 🔥 di HUD menampilkan pengali dan streak saat ini. Bonus
waktu akhir level di Mode Kilat +10/detik.

## Mode Cermin 🪞

Mode khusus ketiga: tombol **CERMIN** di HUD mencerminkan panel B secara
horizontal — kiri-kanan tertukar, jadi perbedaan posisi jauh lebih sulit
dicari (papan "ZOO" terbaca "OOZ", jerapah pindah sisi). Panel B diberi
bingkai biru penanda. Klik tetap bekerja: koordinat layout tidak berubah di
balik cermin, cincin temuan muncul di posisi yang benar di kedua panel.
Bisa dikombinasikan dengan mode lain.

## Mode Hati ♥

Mode khusus keempat: tombol **HATI** di HUD memulai ulang adegan dengan
3 nyawa (chip ♥♥♥ di HUD). Setiap salah klik mengurangi 1 hati (selain
waktu −5 detik); kalau hati habis sebelum semua perbedaan ketemu, muncul
layar **NYAWA HABIS!** dan adegan bisa dicoba lagi dengan hati penuh.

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

`index.html?shot=cover|play|found|complete|lantern|gallery|kilat|levels|mirror|hati`
menampilkan keadaan deterministik untuk screenshot: cover (maskot + angka
besar 21 adegan • 201 perbedaan • 12 jenis • 4 mode), tengah permainan
Pantai Senja (skor 1.250), Taman Bermain dengan 3 temuan (skor 3.400), layar
akhir (21 level selesai, Si Lensa merayakan, skor 24.750, 21 kartu pos),
Mode Lentera aktif di Hutan Hujan (skor 2.150), Galeri Kartu Pos (3 kartu
terbuka + 18 terkunci), Mode Kilat di Kebun Binatang (skor 7.800, streak 7
×2.5), grid Pilih Adegan, Mode Cermin di Kebun Binatang (panel B
dicerminkan, skor 4.900, streak 4 ×1.75), dan Mode Hati di Pantai Senja
(2 nyawa tersisa, skor 1.950).

## Uji

```sh
node test/test.mjs
```

Uji menjalankan game di Chrome headless lewat CDP: validasi data semua level
(8–12 perbedaan per level, 12 jenis perbedaan — semua hadir, tiap adegan
memakai ≥4 jenis — tidak ada pusat perbedaan yang saling menutupi, semua
dalam batas), simulasikan klik (benar/salah), hint (+ pose maskot), mainkan
**semua 21 level sampai selesai**, cek kepadatan scene (≥150 elemen SVG per
panel), objek besar (≥4 objek besar per panel, bbox ≥40×40 & luas ≥6000),
dan bidang polos (persegi kosong terbesar ≤15% panel, diukur grid 28×18
dengan `getBoundingClientRect` — bukan `getBBox`, yang mengabaikan transform
grup) dan A ≠ B, uji Mode Lentera (nyala/mati, cahaya sinkron, menemukan
perbedaan dalam gelap, HUD terbaca), uji Mode Kilat (60 detik, streak
melipat skor +250/+313, reset saat salah klik), uji Mode Cermin (panel B
dicerminkan, perbedaan tetap bisa ditemukan, mati kembali normal), uji Mode
Hati (3 nyawa, salah klik kurangi hati, habis = layar NYAWA HABIS, coba lagi
pulih 3 hati), uji maskot (tampil di cover + HUD, konsisten, merayakan di
layar akhir), uji kartu pos (belum terbuka 0/21, terbuka 1 per level selesai,
21/21 di akhir, thumbnail + stempel SELESAI ter-render), uji skor besar
(format ribuan dengan titik), uji grid pilih adegan (21 sel dengan nama +
jumlah perbedaan + 12 jenis), lalu mengambil 10 screenshot dari adegan
berbeda-beda dengan skor yang jelas berbeda (1.250 / 3.400 / 7.800 / 24.750 /
2.150 / 4.900 / 1.950) ke `screenshots/` dan `test/shots/`. Hasil terakhir:
**176 lolos, 0 gagal, 0 console error**.
