# SELISIH — Cari Perbedaannya

> ⚠️ **REPO LATIHAN — BUKAN ENTRI KOMPETISI.** Repo ini dibuat sebelum bounty
> make.fun "Make the best spot the difference game" dibuka, sebagai prototipe
> latihan. Repo ini **tidak boleh** dipakai sebagai submission (repo submission
> wajib dibuat setelah bounty dibuka, dan entrinya harus ditulis fresh di sesi
> builder setelah dibuka).

Game spot-the-difference orisinal: dua gambar hampir sama, temukan semua
perbedaannya sebelum waktu habis.

## v6 — 15 WORLD, 105 adegan, 1041 perbedaan, 12 jenis perbedaan, 8 mode

Setiap world punya tema, palet, dan set objeknya sendiri yang unik — bukan
varian palet/cermin dari adegan yang sama. **15 world × 7 adegan = 105
adegan**, masing-masing dirancang berbeda: 19 adegan lama dipakai satu kali
(dari v5) + 86 adegan baru yang ditulis data-driven (`NEW_DEFS`). Sistem
varian palet/cermin sebagai penghitung adegan **dihapus total** di v6.

Langit didefinisikan eksplisit per world (gradasi warna yang ditulis
langsung, **tanpa hue-rotate** — penyebab langit pantai kuning-hijau kusam
di v5). Langit pantai kini oranye sunset hangat. Palem digambar ulang:
pelepah kurva Bezier menjuntai dengan anak daun berjejer di kedua sisi
tulang, batang melengkung bertekstur sisik, kelapa bulat berdetail.

Tiap adegan baru memakai **lapisan ambient** deterministik (seed dari nama
adegan, identik di panel A dan B): awan berlapis + pita awan + bendera
(world meriah), dua sabuk bukit jauh/dekat di tengah-bawah, deret pinus,
ombak berlapis (laut/pantai), bintang menutupi sudut (angkasa/malam),
bingkai + rak + papan tulis + poster (indoor), rumput/bunga di dasar panel.
Tengah panel terisi objek besar — tidak ada lagi laut/rumput polos lebar di
tengah. Tiap adegan memakai campuran ≥4 dari 12 jenis perbedaan: **hilang,
tambah, warna, ukuran, pindah, rotasi, cermin, bentuk, jumlah, pola,
bayangan, ekspresi**.

| World | 7 adegan |
|---|---|
| 🏖️ Pantai | Pantai Senja, Perahu & Paus, Mercusuar, Penyelam Karang, Pulau Kelapa, Voli Pantai, Memancing Senja |
| 🌳 Hutan | Hutan Hujan, Rumah Pohon, Air Terjun, Sarang Burung, Jamur Raksasa, Sungai Hutan, Kupu-Kupu Malam |
| 🏙️ Kota | Kota Malam, Kafe Roti, Bandara, Toko Mainan, Jembatan Kota, Taman Kota, Bioskop |
| 🚀 Luar Angkasa | Luar Angkasa, Stasiun Orbit, Bulan Purnama, Mars, UFO, Astronot, Komet |
| 🌊 Bawah Laut | Bawah Laut, Kapal Karam, Gurita, Hiu, Kerang Raksasa, Ubur-Ubur, Terumbu Karang |
| 🏜️ Gurun | Piramida, Kaktus Raksasa, Unta & Oasis, Badai Pasir, Sphinx, Kota Gurun, Matahari Gurun |
| ❄️ Kutub | Pegunungan Salju, Igloo, Penguin, Beruang Kutub, Aurora, Anjing Laut, Manusia Salju |
| 🛒 Pasar | Pasar Pagi, Pasar Ikan, Pasar Bunga, Toko Buah, Pasar Malam, Gerobak Sayur, Pedagang Kue |
| 🚂 Kereta | Stasiun Kereta, Kereta Cepat, Terowongan, Peron Hujan, Kereta Uap, Jembatan Rel, Depo Kereta |
| 📚 Perpustakaan | Perpustakaan, Ruang Baca, Rak Buku, Peta Dunia, Sudut Anak, Arsip Lama, Ruang Musik |
| 🐄 Peternakan | Peternakan, Kandang Ayam, Ladang Jagung, Kolam Bebek, Lumbung, Kebun Sayur, Traktor |
| ⛰️ Gunung | Danau Tenang, Puncak Salju, Air Terjun Gunung, Kabin Gunung, Pendaki, Lembah Hijau, Matahari Terbit |
| 🎪 Festival | Festival Lampion, Kembang Api, Sirkus, Pasar Malam Festival, Balon Udara, Tari Tradisional, Kue Festival |
| 🏫 Sekolah | Kelas Sekolah, Lapangan Sekolah, Lab Sains, Ruang Komputer, Kantin, Upacara, Taman Sekolah |
| 🌸 Taman | Taman Pagi, Kebun Bunga, Taman Bermain, Kolam Ikan, Piknik, Sepeda, Layang-Layang |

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
terkunci (siluet 🔒). Progres koleksi = jumlah kartu pos (mis. 12/105), bukan
jumlah perbedaan. Lencana 🏅 SEMPURNA tetap ada per adegan yang selesai
tanpa salah klik dan bintang 3. Progres tersimpan selama sesi bermain.

## Pilih Adegan 🗺

Tombol **ADEGAN** di HUD membuka grid semua 105 adegan yang dikelompokkan
per world (15 header world) dengan nama, jumlah perbedaan, kartu terkumpul,
bintang, dan lencana — klik satu adegan untuk langsung memainkannya.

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
  ribu dan bervariasi antar adegan (mis. 1.376, 3.400, 7.800), ditampilkan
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

`index.html?shot=cover|play|found|complete|lantern|gallery|kilat|levels|mirror|hati|night|rush|zoom|gurun|beach`
menampilkan keadaan deterministik untuk screenshot — **semua shot play
sudah dimainkan** (skor >0, 3–4 perbedaan ditemukan, ring emas terlihat):
cover (maskot + angka besar 15 WORLD • 105 adegan • 1041 perbedaan •
12 jenis • 8 mode), tengah permainan Pantai Senja (4/9, skor 1.376),
Taman Bermain dengan 4 temuan, layar akhir (105 level selesai, Si Lensa
merayakan, skor 24.750, 105 kartu pos), Mode Lentera aktif di Hutan Hujan
(3 temuan, skor 938), Galeri Kartu Pos (12 kartu terbuka berstempel
SELESAI + 93 terkunci), Mode Kilat di Taman Pagi, grid Pilih Adegan
(15 header world + 105 adegan), Mode Cermin di Taman Pagi, Mode Hati di
Pantai Senja (skor 938), Mode Malam di Taman Pagi, Mode Rush di Pantai
Senja (waktu 0:47), Mode Zoom di Taman Bermain, Piramida gurun (4/10,
skor 1.376), dan Pantai Senja (langit oranye + palem yang diperbaiki,
4/9, skor 1.376).

## Uji

```sh
node test/test.mjs
```

Uji menjalankan game di Chrome headless lewat CDP: validasi data semua
**105 level** (8–12 perbedaan per level, 12 jenis perbedaan — semua hadir,
tiap adegan memakai ≥4 jenis — tidak ada pusat perbedaan yang saling
menutupi, semua dalam batas), simulasikan klik (benar/salah), hint (+ pose
maskot), mainkan **sampel 10 level sampai selesai**, cek kepadatan scene
(≥150 elemen SVG per panel), objek besar (≥4 objek besar per panel, bbox
≥40×40 & luas ≥6000), bidang polos (persegi kosong terbesar ≤8% panel,
**zona tengah terisi ≥40%**, persegi kosong zona tengah ≤16 sel — diukur
grid 28×18 dengan `getBoundingClientRect`, zona tengah x 160–400, y
100–260) dan A ≠ B di semua 105 adegan, uji HUD 2 baris (≤6 pill/baris,
tidak meluber di 1280), uji Mode Lentera (nyala/mati, cahaya sinkron,
menemukan perbedaan dalam gelap, HUD terbaca), uji Mode Kilat (60 detik,
streak melipat skor +250/+313, reset saat salah klik), uji Mode Cermin
(panel B dicerminkan, perbedaan tetap bisa ditemukan, mati kembali
normal), uji Mode Hati (3 nyawa, salah klik kurangi hati, habis = layar
NYAWA HABIS, coba lagi pulih 3 hati), uji Mode Malam (veil tampil,
perbedaan bisa ditemukan), uji Mode Rush (temuan +5 detik, adegan selesai
langsung lanjut tanpa kartu jeda, 1 adegan dituntaskan), uji Mode Zoom
(lensa tampil berisi salinan SVG 2×, mengikuti kursor, perbedaan bisa
ditemukan), uji maskot (tampil di cover + HUD, konsisten, merayakan di
layar akhir), uji kartu pos (belum terbuka 0/105, terbuka 1 per level
selesai, 11/105 setelah sampel + rush, thumbnail + stempel SELESAI
ter-render, 94 terkunci), uji skor besar (format ribuan dengan titik),
uji grid pilih adegan (15 header world + 105 sel dengan nama + jumlah
perbedaan + 12 jenis), lalu mengambil 15 screenshot dari adegan
berbeda-beda yang sudah dimainkan (skor 1.376 / 938 / 24.750) ke
`screenshots/` dan `test/shots/`.
Hasil terakhir: **183 lolos, 0 gagal, 0 console error**.
