# SELISIH — Cari Perbedaannya

> ⚠️ **REPO LATIHAN — BUKAN ENTRI KOMPETISI.** Repo ini dibuat sebelum bounty
> make.fun "Make the best spot the difference game" dibuka, sebagai prototipe
> latihan. Repo ini **tidak boleh** dipakai sebagai submission (repo submission
> wajib dibuat setelah bounty dibuka, dan entrinya harus ditulis fresh di sesi
> builder setelah dibuka).

Game spot-the-difference orisinal: dua gambar hampir sama, temukan semua
perbedaannya sebelum waktu habis.

## Konten: 105 adegan, 1005 perbedaan, 12 jenis perbedaan, 8 mode

Setiap adegan digambar prosedural (SVG) oleh generator varian dengan seed:
**21 template dasar × 5 varian** (palet hue-rotate berbeda, tata letak cermin
di varian Senja & Rimba, seed dekorasi berbeda) = 105 adegan, masing-masing
dengan 8–10 perbedaan yang jelas dan tidak saling menutupi. Langit berlapis
penuh selebar panel (gradasi 3 lapis + matahari/bulan BERWAJAH + awan
berlapis kiri-tengah-kanan + pita awan + garis cahaya memanjang + burung
tersebar + layang-layang/pesawat/balon sesuai tema), bukit/ombak besar,
tanah, tanaman/dekorasi, dan 4–6 objek BESAR berdetail per panel (bukan
bentuk dasar): jerapah berleher melengkung + bercak + wajah berdetail
(bulu mata, lubang hidung, mulut), gajah berbelalai melengkung + telinga
besar + gading + kerutan wajah, singa bersurai berlapis + mata beriris +
kumis, zebra belang sampai wajah + telinga + moncong, payung berpanel
garis-garis + gagang + bayangan, palem besar berpelepah melengkung menjuntai
+ anak daun di kedua sisi tulang, istana pasir, perahu layar besar. Tidak
ada bidang polos >8% panel (persegi kosong terbesar ≤8%, diuji otomatis
tiap adegan). Perbedaan terprogram dalam 12 jenis: **hilang, tambah, warna,
ukuran, pindah, rotasi, cermin, bentuk, jumlah, pola, bayangan, ekspresi**
— tiap adegan memakai campuran ≥4 jenis yang beragam.

21 template dasar (tiap template punya 5 varian: dasar, Senja, Fajar,
Rimba, Beku):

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

## Koleksi: 105 Kartu Pos 🃏

Setiap adegan yang selesai membuka satu **kartu pos bergambar mini adegan
itu** (thumbnail render adegan + stempel ✓ SELESAI + bintang). Galeri Kartu
Pos dibuka dari tombol **KARTU POS** di HUD atau dari menu pilih adegan:
menampilkan grid 105 kartu pos — yang sudah terbuka bergambar, yang belum
terkunci (siluet 🔒). Progres koleksi = jumlah kartu pos (mis. 3/105), bukan
jumlah perbedaan. Lencana 🏅 SEMPURNA tetap ada per adegan yang selesai
tanpa salah klik dan bintang 3. Progres tersimpan selama sesi bermain.

## Pilih Adegan 🗺

Tombol **ADEGAN** di HUD membuka grid semua 105 adegan dengan nama, jumlah
perbedaan, kartu terkumpul, bintang, dan lencana — klik satu adegan untuk
langsung memainkannya.

## HUD 2 baris

Baris 1: merek + chip info (adegan, timer, skor, temuan, streak & nyawa
hanya saat aktif) — maks 6 pill. Baris 2: tombol **MODE ▾** (dropdown 8
mode), **HINT**, **ADEGAN**, **KARTU POS**, dan menu **⋯** (Ulangi Adegan,
Adegan Acak, Cara Bermain) — maks 5 pill. Tidak ada yang terpotong atau
meluber di lebar 1280.

## Cara main

- Klik perbedaan di gambar mana pun (A atau B) — lingkaran emas muncul di kedua gambar.
- Timer per level (150 / 180 detik, sesuai jumlah perbedaan). Salah klik: waktu −5 detik.
- Tombol **HINT** (3 per level) menunjukkan satu perbedaan yang belum ketemu.
- Bintang 3 = tanpa hint dan ≤1 salah klik. Skor: +250 per perbedaan, dilipat
  streak (×1.00 → ×1.25 → … maks ×3.00) di semua mode — skor akhir puluhan
  ribu dan bervariasi antar adegan (mis. 1.250, 3.400, 7.800), ditampilkan
  dengan pemisah ribuan di HUD.

## Mode Kilat ⚡

Tombol **KILAT** di menu MODE memulai ulang adegan dengan timer 60 detik. Temuan beruntun (streak) melipatgandakan skor:
temuan ke-1 +250, ke-2 +313 (×1.25), naik sampai ×3. Salah klik mereset
streak ke 0. Chip 🔥 di HUD menampilkan pengali dan streak saat ini. Bonus
waktu akhir level di Mode Kilat +10/detik.

## Mode Cermin 🪞

Tombol **CERMIN** di menu MODE mencerminkan panel B secara horizontal — kiri-kanan tertukar, jadi perbedaan posisi jauh lebih sulit
dicari (papan "ZOO" terbaca "OOZ", jerapah pindah sisi). Panel B diberi
bingkai biru penanda. Klik tetap bekerja: koordinat layout tidak berubah di
balik cermin, cincin temuan muncul di posisi yang benar di kedua panel.
Bisa dikombinasikan dengan mode lain.

## Mode Hati ♥

Tombol **HATI** di menu MODE memulai ulang adegan dengan 3 nyawa (chip ♥♥♥ di HUD). Setiap salah klik mengurangi 1 hati (selain
waktu −5 detik); kalau hati habis sebelum semua perbedaan ketemu, muncul
layar **NYAWA HABIS!** dan adegan bisa dicoba lagi dengan hati penuh.

## Mode Malam 🌙

Mode khusus kelima: tombol **MALAM** di menu MODE mengubah adegan jadi
versi malam — langit gelap + bintang + cahaya lampu (veil gelap + filter
redup, bingkai ungu penanda). Perbedaan tetap bisa ditemukan; bisa
dikombinasikan dengan mode lain.

## Mode Rush ⏱

Mode khusus keenam (Timed Rush): tombol **RUSH** di menu MODE memulai
kejar waktu tanpa henti lintas adegan — 60 detik total, tiap temuan +5
detik. Adegan selesai langsung lanjut ke adegan berikut tanpa kartu jeda;
waktu habis (atau semua adegan selesai) menampilkan layar **RUSH
SELESAI!** dengan jumlah adegan yang dituntaskan.

## Mode Zoom 🔍

Mode khusus ketujuh: tombol **ZOOM** di menu MODE menampilkan kaca
pembesar bundar yang mengikuti kursor dan memperbesar area di bawahnya
2× di kedua panel. Klik tetap menembus lensa ke panel.

## Mode Lentera 🔦

Tombol **LENTERA** di menu MODE menggelapkan kedua panel — hanya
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

`index.html?shot=cover|play|found|complete|lantern|gallery|kilat|levels|mirror|hati|night|rush|zoom|zoo|beach`
menampilkan keadaan deterministik untuk screenshot: cover (maskot + angka
besar 105 adegan • 1005 perbedaan • 12 jenis • 8 mode), tengah permainan
Pantai Senja (skor 1.250), Taman Bermain dengan 3 temuan (skor 3.400), layar
akhir (105 level selesai, Si Lensa merayakan, skor 24.750, 105 kartu pos),
Mode Lentera aktif di Hutan Hujan (skor 2.150), Galeri Kartu Pos (3 kartu
terbuka + 102 terkunci), Mode Kilat di Kebun Binatang (skor 7.800, streak 7
×2.5), grid Pilih Adegan (105 adegan), Mode Cermin di Kebun Binatang
(panel B dicerminkan, skor 4.900, streak 4 ×1.75), Mode Hati di Pantai
Senja (2 nyawa tersisa, skor 1.950), Mode Malam di Kebun Binatang (skor
4.900), Mode Rush di Pantai Senja (waktu 0:47, skor 6.300), Mode Zoom di
Taman Bermain (lensa 2×, skor 2.100), Kebun Binatang (wajah hewan
berdetail, skor 1.250), dan Pantai Senja varian Senja (cermin, langit +
palem yang diperbaiki).

## Uji

```sh
node test/test.mjs
```

Uji menjalankan game di Chrome headless lewat CDP: validasi data semua
**105 level** (8–12 perbedaan per level, 12 jenis perbedaan — semua hadir,
tiap adegan memakai ≥4 jenis — tidak ada pusat perbedaan yang saling
menutupi, semua dalam batas), simulasikan klik (benar/salah), hint (+ pose
maskot), mainkan **sampel 10 level sampai selesai** (termasuk 3 varian
cermin), cek kepadatan scene (≥150 elemen SVG per panel), objek besar (≥4
objek besar per panel, bbox ≥40×40 & luas ≥6000), dan bidang polos
(persegi kosong terbesar ≤8% panel, diukur grid 28×18 dengan
`getBoundingClientRect` — bukan `getBBox`, yang mengabaikan transform
grup) dan A ≠ B di semua 105 adegan, uji HUD 2 baris (≤6 pill/baris, tidak
meluber di 1280), uji Mode Lentera (nyala/mati, cahaya sinkron, menemukan
perbedaan dalam gelap, HUD terbaca), uji Mode Kilat (60 detik, streak
melipat skor +250/+313, reset saat salah klik), uji Mode Cermin (panel B
dicerminkan, perbedaan tetap bisa ditemukan, mati kembali normal), uji Mode
Hati (3 nyawa, salah klik kurangi hati, habis = layar NYAWA HABIS, coba lagi
pulih 3 hati), uji Mode Malam (veil tampil, perbedaan bisa ditemukan),
uji Mode Rush (temuan +5 detik, adegan selesai langsung lanjut tanpa kartu
jeda, 1 adegan dituntaskan), uji Mode Zoom (lensa tampil berisi salinan
SVG 2×, mengikuti kursor, perbedaan bisa ditemukan), uji maskot (tampil di
cover + HUD, konsisten, merayakan di layar akhir), uji kartu pos (belum
terbuka 0/105, terbuka 1 per level selesai, 11/105 setelah sampel + rush,
thumbnail + stempel SELESAI ter-render, 94 terkunci), uji skor besar
(format ribuan dengan titik), uji grid pilih adegan (105 sel dengan nama +
jumlah perbedaan + 12 jenis), lalu mengambil 15 screenshot dari adegan
berbeda-beda dengan skor yang jelas berbeda (1.250 / 3.400 / 7.800 / 24.750 /
2.150 / 4.900 / 1.950 / 6.300 / 2.100) ke `screenshots/` dan `test/shots/`.
Hasil terakhir: **164 lolos, 0 gagal, 0 console error**.
