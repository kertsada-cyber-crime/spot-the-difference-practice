"use strict";
/* SELISIH — Cari Perbedaannya (REPO LATIHAN) v5
   Game spot-the-difference orisinal. 105 adegan digambar prosedural (SVG):
   21 template dasar × 5 varian (palet hue-rotate + tata letak cermin +
   seed dekorasi berbeda) lewat generator bervariasi dengan seed; perbedaan
   terprogram dan deterministik (12 jenis: hilang, tambah, warna, ukuran,
   pindah, rotasi, cermin, bentuk, jumlah, pola, bayangan, ekspresi).
   Tanpa gambar eksternal. 8 mode: Normal, LENTERA (cari dalam gelap),
   KILAT (60 detik + streak), CERMIN (panel B dicerminkan), HATI (3 nyawa),
   MALAM (adegan versi malam), RUSH (kejar waktu lintas adegan, +5 dtk
   per temuan), ZOOM (kaca pembesar mengikuti kursor).
   Koleksi = 105 kartu pos bergambar (satu per adegan yang selesai). */

const W = 560, H = 360;

/* ---------------- RNG seed (deterministik per adegan) ---------------- */
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* VSEED: seed varian adegan (0 = varian dasar). Diatur render() sebelum
   memanggil scene(); semua elemen seeded (awan, burung, bunga, filler)
   bergeser per varian, sementara elemen perbedaan (koordinat tetap) tidak
   berubah — jadi perbedaan tiap varian tetap valid. */
let VSEED = 0;
function seedOf(s) {
  let h = 2166136261;
  for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  if (VSEED) h ^= Math.imul(VSEED, 2654435761);
  return h >>> 0;
}
const pick = (S, arr) => arr[Math.floor(S() * arr.length)];

/* ---------------- Helper gambar detail (dipakai semua adegan) ---------------- */
/* Awan berdetail: gumpalan berlapis + bayangan bawah + kilau atas. */
function cloud(x, y, s = 1, o = 0.95) {
  return `<g fill="#fff" opacity="${o}">` +
    `<ellipse cx="${x}" cy="${y + 4 * s}" rx="${46 * s}" ry="${16 * s}" fill="#dbeafe"/>` +
    `<ellipse cx="${x}" cy="${y}" rx="${42 * s}" ry="${18 * s}"/>` +
    `<ellipse cx="${x + 30 * s}" cy="${y - 7 * s}" rx="${30 * s}" ry="${15 * s}"/>` +
    `<ellipse cx="${x - 32 * s}" cy="${y + 4 * s}" rx="${26 * s}" ry="${12 * s}"/>` +
    `<ellipse cx="${x + 8 * s}" cy="${y - 12 * s}" rx="${18 * s}" ry="${10 * s}"/>` +
    `<ellipse cx="${x - 10 * s}" cy="${y - 10 * s}" rx="${14 * s}" ry="${8 * s}" fill="#fff" opacity=".9"/></g>`;
}
/* Umbul-umbul segitiga memanjang selebar panel (pemecah pita kosong di
   dinding atas adegan dalam ruangan; tali melengkung + 14 segitiga). */
function bunting(y, c1, c2) {
  let out = `<path d="M0 ${y} Q280 ${y + 26} 560 ${y}" stroke="#8b5a2b" stroke-width="2.5" fill="none"/>`;
  const cols = [c1, c2, "#ffd93b", "#2ec4b6", "#ff9f1c"];
  for (let i = 0; i < 14; i++) {
    const x = 20 + i * 40;
    const yy = y + 52 * (x / 560) * (1 - x / 560);
    out += `<path d="M${x - 11} ${yy.toFixed(1)} L${x + 11} ${yy.toFixed(1)} L${x} ${(yy + 22).toFixed(1)} Z" fill="${cols[i % cols.length]}"/>`;
  }
  return out;
}
/* Burung berdetail: sayap ganda + badan + paruh kecil. */
function bird(x, y, s = 1, c = "#33415c") {
  return `<g stroke="${c}" stroke-width="2.5" fill="none" stroke-linecap="round">` +
    `<path d="M${x} ${y} q${7 * s} ${-8 * s} ${14 * s} 0 q${7 * s} ${-8 * s} ${14 * s} 0"/>` +
    `<path d="M${x + 4 * s} ${y + 3 * s} q${5 * s} ${-5 * s} ${10 * s} 0" stroke-width="1.8" opacity=".7"/>` +
    `<circle cx="${x + 14 * s}" cy="${y - 1 * s}" r="1.8" fill="${c}" stroke="none"/></g>`;
}
/* Layang-layang berdetail: belah ketupat + ekor pita. */
function kite(x, y, s, c1, c2) {
  return `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<path d="M0 -22 L16 0 L0 22 L-16 0 Z" fill="${c1}" stroke="#fff" stroke-width="2"/>` +
    `<path d="M0 -22 L16 0 L0 22 Z" fill="${c2}" opacity=".85"/>` +
    `<path d="M-16 0 L16 0 M0 -22 L0 22" stroke="#fff" stroke-width="1.5"/>` +
    `<path d="M0 22 q-4 12 2 20 q-6 8 0 16" stroke="#8b5a2b" stroke-width="2" fill="none"/>` +
    `<path d="M-2 34 l6 4 -6 4 Z M0 48 l6 4 -6 4 Z" fill="${c2}"/></g>`;
}
/* Pesawat kecil berdetail: badan + jendela + sayap + ekor + asap. */
function plane(x, y, s, c) {
  return `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<ellipse cx="0" cy="0" rx="26" ry="9" fill="${c}"/>` +
    `<circle cx="18" cy="-3" r="4" fill="#bde0fe"/><circle cx="8" cy="-4" r="3" fill="#bde0fe"/><circle cx="-2" cy="-4" r="3" fill="#bde0fe"/>` +
    `<path d="M-4 -6 L-14 -18 L-2 -8 Z" fill="${c}"/><path d="M-20 -2 L-30 -12 L-18 -8 Z" fill="${c}"/>` +
    `<circle cx="26" cy="0" r="2.5" fill="#ffd93b"/>` +
    `<circle cx="-28" cy="2" r="2" fill="#fff" opacity=".8"/><circle cx="-34" cy="4" r="1.5" fill="#fff" opacity=".6"/></g>`;
}
/* Balon udara berdetail: kanvas bergaris + keranjang + tali. */
function balloon(x, y, s, c1, c2) {
  return `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<path d="M0 -30 A26 30 0 0 1 0 10 A26 30 0 0 1 0 -30" fill="${c1}"/>` +
    `<path d="M0 -30 A12 30 0 0 1 0 10 A12 30 0 0 1 0 -30" fill="${c2}"/>` +
    `<path d="M-18 -12 Q0 -4 18 -12 M-24 2 Q0 10 24 2" stroke="#fff" stroke-width="1.5" fill="none" opacity=".7"/>` +
    `<path d="M-10 8 L-8 20 M10 8 L8 20 M0 10 L0 20" stroke="#8b5a2b" stroke-width="2"/>` +
    `<rect x="-10" y="20" width="20" height="12" rx="3" fill="#a67c52"/></g>`;
}
/* Bunga berdetail: kelopak berlapis + urat + daun + bayangan tanah. */
function flower(x, y, c, ctr = "#ffd93b") {
  let p = "";
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    p += `<circle cx="${(x + Math.cos(a) * 7).toFixed(1)}" cy="${(y + Math.sin(a) * 7).toFixed(1)}" r="5.5" fill="${c}"/>` +
      `<circle cx="${(x + Math.cos(a) * 4).toFixed(1)}" cy="${(y + Math.sin(a) * 4).toFixed(1)}" r="2.5" fill="#fff" opacity=".55"/>`;
  }
  return `<g><ellipse cx="${x}" cy="${y + 21}" rx="9" ry="3" fill="#000" opacity=".12"/>` +
    `<line x1="${x}" y1="${y + 6}" x2="${x}" y2="${y + 20}" stroke="#2e9e44" stroke-width="2.5"/>` +
    `<path d="M${x} ${y + 14} q-8 -2 -10 -8 q8 -2 10 8" fill="#37b24d"/>` +
    `<path d="M${x} ${y + 16} q8 -2 10 -8 q-8 -2 -10 8" fill="#2e9e44"/>${p}` +
    `<circle cx="${x}" cy="${y}" r="4" fill="${ctr}"/><circle cx="${x - 1.5}" cy="${y - 1.5}" r="1.5" fill="#8b5a2b"/></g>`;
}
/* Rumpun rumput berdetail: 5 helai + bunga rumput kecil. */
function grassTuft(x, y, s = 1, c = "#2e9e44") {
  return `<g stroke="${c}" stroke-width="2.5" fill="none" stroke-linecap="round">` +
    `<path d="M${x} ${y} q${-4 * s} ${-12 * s} ${-8 * s} ${-16 * s}"/>` +
    `<path d="M${x + 4} ${y} q0 ${-13 * s} ${2 * s} ${-18 * s}"/>` +
    `<path d="M${x + 8} ${y} q${4 * s} ${-11 * s} ${9 * s} ${-15 * s}"/>` +
    `<path d="M${x - 3} ${y} q${-6 * s} ${-8 * s} ${-10 * s} ${-10 * s}" stroke="#37b24d" stroke-width="2"/>` +
    `<path d="M${x + 11} ${y} q${6 * s} ${-8 * s} ${10 * s} ${-11 * s}" stroke="#37b24d" stroke-width="2"/>` +
    `<circle cx="${x + 6 * s}" cy="${y - 19 * s}" r="2" fill="#ffd93b" stroke="none"/></g>`;
}
/* Pohon berdetail: batang bertekstur + tajuk berlapis + bayangan + buah + sarang burung kecil. */
function tree(x, y, s, leaf = "#2e9e44", leaf2 = "#37b24d", fruit = null) {
  return `<g><ellipse cx="${x + 6 * s}" cy="${y + 2 * s}" rx="${30 * s}" ry="${6 * s}" fill="#000" opacity=".15"/>` +
    `<rect x="${x - 7 * s}" y="${y - 40 * s}" width="${14 * s}" height="${44 * s}" fill="#8b5a2b"/>` +
    `<path d="M${x - 4 * s} ${y - 38 * s} q2 ${12 * s} 0 ${24 * s} M${x + 4 * s} ${y - 30 * s} q-2 ${10 * s} 0 ${18 * s}" stroke="#6b4423" stroke-width="2" fill="none"/>` +
    `<circle cx="${x}" cy="${y - 62 * s}" r="${30 * s}" fill="${leaf}"/>` +
    `<circle cx="${x - 24 * s}" cy="${y - 42 * s}" r="${20 * s}" fill="${leaf2}"/>` +
    `<circle cx="${x + 24 * s}" cy="${y - 42 * s}" r="${20 * s}" fill="${leaf2}"/>` +
    `<circle cx="${x - 12 * s}" cy="${y - 72 * s}" r="${10 * s}" fill="${leaf2}" opacity=".8"/>` +
    `<circle cx="${x + 10 * s}" cy="${y - 70 * s}" r="${8 * s}" fill="${leaf}" opacity=".8"/>` +
    `<circle cx="${x - 6 * s}" cy="${y - 56 * s}" r="3" fill="#fff" opacity=".35"/>` +
    (fruit ? `<circle cx="${x - 14 * s}" cy="${y - 52 * s}" r="6" fill="${fruit}"/><circle cx="${x + 16 * s}" cy="${y - 40 * s}" r="6" fill="${fruit}"/><circle cx="${x + 2 * s}" cy="${y - 66 * s}" r="5" fill="${fruit}"/>` : "") + `</g>`;
}
/* Semak berdetail: gumpalan berlapis + beri + kilau daun. */
function bush(x, y, s, c = "#37b24d") {
  return `<g fill="${c}"><ellipse cx="${x}" cy="${y + 8 * s}" rx="${22 * s}" ry="${5 * s}" fill="#000" opacity=".12"/>` +
    `<circle cx="${x}" cy="${y}" r="${16 * s}"/><circle cx="${x - 14 * s}" cy="${y + 4 * s}" r="${12 * s}"/><circle cx="${x + 14 * s}" cy="${y + 4 * s}" r="${12 * s}"/>` +
    `<circle cx="${x - 8 * s}" cy="${y - 8 * s}" r="${7 * s}" fill="#2e9e44" opacity=".8"/>` +
    `<circle cx="${x + 8 * s}" cy="${y - 6 * s}" r="${6 * s}" fill="#7ec850" opacity=".8"/>` +
    `<circle cx="${x - 6 * s}" cy="${y - 2 * s}" r="3" fill="#ff4d6d"/><circle cx="${x + 10 * s}" cy="${y + 2 * s}" r="3" fill="#ff4d6d"/><circle cx="${x + 2 * s}" cy="${y - 10 * s}" r="2.5" fill="#ffd93b"/></g>`;
}
/* Batu berdetail: bayangan + kilau + retakan + lumut. */
function rock(x, y, s, c = "#9c9c9c") {
  return `<g><ellipse cx="${x + 3 * s}" cy="${y + 6 * s}" rx="${18 * s}" ry="${4 * s}" fill="#000" opacity=".15"/>` +
    `<ellipse cx="${x}" cy="${y}" rx="${16 * s}" ry="${10 * s}" fill="${c}"/>` +
    `<ellipse cx="${x - 4 * s}" cy="${y - 3 * s}" rx="${8 * s}" ry="${5 * s}" fill="#bdbdbd"/>` +
    `<path d="M${x - 8 * s} ${y + 2 * s} q${4 * s} ${-4 * s} ${9 * s} ${-1 * s}" stroke="#777" stroke-width="1.5" fill="none"/>` +
    `<circle cx="${x + 8 * s}" cy="${y + 2 * s}" r="3" fill="#7ec850" opacity=".8"/><circle cx="${x + 11 * s}" cy="${y - 1 * s}" r="2" fill="#37b24d"/></g>`;
}
/* Jamur berdetail: batang bergaris + tudung berbintik + bayangan. */
function mush(x, y, s, cap = "#e63946") {
  return `<g><ellipse cx="${x}" cy="${y + 13 * s}" rx="${10 * s}" ry="${3 * s}" fill="#000" opacity=".12"/>` +
    `<rect x="${x - 3 * s}" y="${y}" width="${6 * s}" height="${12 * s}" fill="#fff8e1"/>` +
    `<path d="M${x - 1 * s} ${y + 2} v8 M${x + 1 * s} ${y + 3} v7" stroke="#d9c27a" stroke-width="1" fill="none"/>` +
    `<path d="M${x - 12 * s} ${y + 2} A${12 * s} ${10 * s} 0 0 1 ${x + 12 * s} ${y + 2} Z" fill="${cap}"/>` +
    `<circle cx="${x - 5 * s}" cy="${y - 4 * s}" r="2" fill="#fff"/><circle cx="${x + 5 * s}" cy="${y - 6 * s}" r="2" fill="#fff"/>` +
    `<circle cx="${x + 1 * s}" cy="${y - 2 * s}" r="1.5" fill="#fff"/><circle cx="${x - 8 * s}" cy="${y - 1 * s}" r="1.5" fill="#fff"/></g>`;
}
/* Kupu-kupu berdetail: sayap berpola + bintik + antena melengkung. */
function butterfly(x, y, c, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="-6" cy="0" rx="7" ry="10" fill="${c}" transform="rotate(-25 -6 0)"/>` +
    `<ellipse cx="6" cy="0" rx="7" ry="10" fill="${c}" transform="rotate(25 6 0)"/>` +
    `<ellipse cx="-6" cy="0" rx="3" ry="5" fill="#fff" opacity=".7" transform="rotate(-25 -6 0)"/>` +
    `<ellipse cx="6" cy="0" rx="3" ry="5" fill="#fff" opacity=".7" transform="rotate(25 6 0)"/>` +
    `<circle cx="-7" cy="-5" r="2" fill="#fff" opacity=".8"/><circle cx="7" cy="-5" r="2" fill="#fff" opacity=".8"/>` +
    `<line x1="0" y1="-6" x2="0" y2="8" stroke="#333" stroke-width="2"/>` +
    `<path d="M0 -6 q-3 -5 -6 -6 M0 -6 q3 -5 6 -6" stroke="#333" stroke-width="1.5" fill="none"/></g>`;
}
/* Ikan berdetail: sirip + sisik + ekor berlapis + mata berkilau. */
function fish(x, y, s, c, flip = 1) {
  return `<g transform="translate(${x} ${y}) scale(${flip * s} ${s})"><ellipse cx="0" cy="0" rx="16" ry="9" fill="${c}"/>` +
    `<path d="M14 0 L26 -8 L26 8 Z" fill="${c}"/><path d="M14 0 L22 -5 L22 5 Z" fill="#fff" opacity=".4"/>` +
    `<path d="M-2 -8 q4 -5 8 0 q-4 2 -8 0" fill="#fff" opacity=".5"/>` +
    `<circle cx="-7" cy="-2" r="2.5" fill="#222"/><circle cx="-8" cy="-3" r="1" fill="#fff"/>` +
    `<path d="M2 -4 q3 4 0 8 M7 -4 q3 4 0 8" stroke="#000" stroke-width="1" opacity=".25" fill="none"/></g>`;
}
/* Matahari berwajah: pipi + senyum + sinar berlapis + kilau.
   expr: "smile" (default) atau "frown" (untuk perbedaan jenis ekspresi). */
function sunFace(x, y, r, c, expr) {
  let rays = "";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rays += `<line x1="${x + Math.cos(a) * (r + 5)}" y1="${y + Math.sin(a) * (r + 5)}" x2="${x + Math.cos(a) * (r + 14)}" y2="${y + Math.sin(a) * (r + 14)}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
  }
  const mouth = expr === "frown"
    ? `<path d="M${x - r * 0.3} ${y + r * 0.4} q${r * 0.3} ${-r * 0.3} ${r * 0.6} 0" stroke="#333" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
    : `<path d="M${x - r * 0.3} ${y + r * 0.15} q${r * 0.3} ${r * 0.35} ${r * 0.6} 0" stroke="#333" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  const eyes = expr === "frown"
    ? `<path d="M${x - r * 0.5} ${y - r * 0.35} l${r * 0.28} ${r * 0.12} M${x + r * 0.22} ${y - r * 0.23} l${r * 0.28} ${-r * 0.12}" stroke="#333" stroke-width="2.5" stroke-linecap="round"/>`
    : `<circle cx="${x - r * 0.35}" cy="${y - r * 0.3}" r="2.5" fill="#333"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.3}" r="2.5" fill="#333"/>` +
    `<circle cx="${x - r * 0.35}" cy="${y - r * 0.3}" r="1" fill="#fff"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.3}" r="1" fill="#fff"/>`;
  return `<circle cx="${x}" cy="${y}" r="${r + 8}" fill="${c}" opacity=".22"/>` + rays +
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#e8a100" stroke-width="2.5"/>` +
    eyes +
    `<circle cx="${x - r * 0.55}" cy="${y + r * 0.15}" r="${r * 0.14}" fill="#ff8fa3" opacity=".8"/>` +
    `<circle cx="${x + r * 0.55}" cy="${y + r * 0.15}" r="${r * 0.14}" fill="#ff8fa3" opacity=".8"/>` + mouth;
}
/* Bulan berwajah: kawah + senyum tidur + kilau. */
function moonFace(x, y, r) {
  return `<circle cx="${x}" cy="${y}" r="${r + 6}" fill="#f8f9fa" opacity=".2"/>` +
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#f8f9fa" stroke="#dee2e6" stroke-width="2"/>` +
    `<circle cx="${x - 10}" cy="${y - 6}" r="6" fill="#e9ecef"/><circle cx="${x + 8}" cy="${y + 8}" r="4" fill="#e9ecef"/>` +
    `<circle cx="${x + 10}" cy="${y - 10}" r="3" fill="#e9ecef"/><circle cx="${x - 4}" cy="${y + 12}" r="2.5" fill="#e9ecef"/>` +
    `<path d="M${x - 9} ${y - 2} q4 3 8 0 M${x + 2} ${y - 2} q4 3 8 0" stroke="#495057" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    `<path d="M${x - 4} ${y + 8} q4 3 8 0" stroke="#495057" stroke-width="2" fill="none" stroke-linecap="round"/>`;
}
/* Isi sudut panel: kerikil + rumput + kilau + bunga kecil, seeded identik A/B. */
function filler(S, kind = "grass") {
  let out = "";
  for (let i = 0; i < 20; i++) {
    const x = 12 + S() * 536, y = 300 + S() * 52;
    if (kind === "grass") out += (S() < 0.5 ? grassTuft(x, y, 0.6 + S() * 0.4) : `<circle cx="${x}" cy="${y}" r="${2 + S() * 2}" fill="#fff" opacity=".7"/><circle cx="${x + 8}" cy="${y + 4}" r="1.5" fill="#ffd93b" opacity=".8"/>`);
    else if (kind === "sand") out += `<circle cx="${x}" cy="${y}" r="${2 + S() * 3}" fill="${S() < 0.5 ? "#fff" : "#e8d8a8"}" opacity=".85"/><path d="M${x} ${y} q4 3 8 0" stroke="#d9a05b" stroke-width="1.5" fill="none" opacity=".7"/>`;
    else if (kind === "water") out += `<circle cx="${x}" cy="${20 + S() * 260}" r="${1.5 + S() * 2}" fill="#fff" opacity=".6"/><path d="M${x} ${y - 260 + S() * 20} q6 3 12 0" stroke="#90e0ef" stroke-width="1.5" fill="none" opacity=".6"/>`;
    else out += `<circle cx="${x}" cy="${y}" r="${1.5 + S() * 2}" fill="#ffd93b" opacity=".7"/><circle cx="${x + 10}" cy="${y + 6}" r="1.5" fill="#fff" opacity=".7"/>`;
  }
  return out;
}
/* ---- Objek BESAR berdetail v4 (bukan bentuk dasar) ----
   Setiap adegan wajib punya 4–6 objek besar yang mendominasi panel,
   masing-masing dengan shading + detail internal + bayangan tanah. */
/* Bukit besar berlapis: dua bukit tumpang tindih + semak + bunga di lereng. */
function bigHill(x, y, w, h, c1, c2) {
  return `<g><ellipse cx="${x}" cy="${y + h}" rx="${w * 0.62}" ry="10" fill="#000" opacity=".1"/>` +
    `<path d="M${x - w / 2} ${y + h} Q${x - w * 0.28} ${y - h * 0.7} ${x} ${y} Q${x + w * 0.3} ${y - h * 0.6} ${x + w / 2} ${y + h} Z" fill="${c1}"/>` +
    `<path d="M${x - w * 0.32} ${y + h * 0.55} Q${x - w * 0.12} ${y - h * 0.25} ${x + w * 0.1} ${y + h * 0.4} Q${x - w * 0.05} ${y + h * 0.7} ${x - w * 0.32} ${y + h * 0.55} Z" fill="${c2}" opacity=".85"/>` +
    `<path d="M${x + w * 0.12} ${y + h * 0.2} q10 -8 20 0" stroke="${c2}" stroke-width="2.5" fill="none" opacity=".8"/>` +
    `<circle cx="${x - w * 0.2}" cy="${y + h * 0.42}" r="5" fill="#ff4d6d"/><circle cx="${x + w * 0.24}" cy="${y + h * 0.55}" r="4" fill="#ffd93b"/><circle cx="${x}" cy="${y + h * 0.68}" r="4" fill="#fff"/></g>`;
}
/* Ombak besar berlapis: 3 gelombang + buih + kilau. */
function bigWave(x, y, w, c = "#8ecae6") {
  return `<g><path d="M${x - w / 2} ${y} Q${x - w * 0.25} ${y - 16} ${x} ${y} T${x + w / 2} ${y}" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
    `<path d="M${x - w / 2} ${y + 14} Q${x - w * 0.25} ${y + 2} ${x} ${y + 14} T${x + w / 2} ${y + 14}" stroke="#fff" stroke-width="4" fill="none" opacity=".85" stroke-linecap="round"/>` +
    `<path d="M${x - w / 2} ${y + 26} Q${x - w * 0.25} ${y + 16} ${x} ${y + 26} T${x + w / 2} ${y + 26}" stroke="${c}" stroke-width="4" fill="none" opacity=".6" stroke-linecap="round"/>` +
    `<circle cx="${x - w * 0.3}" cy="${y - 8}" r="4" fill="#fff" opacity=".9"/><circle cx="${x + w * 0.2}" cy="${y - 6}" r="3" fill="#fff" opacity=".9"/><circle cx="${x}" cy="${y + 8}" r="3" fill="#fff" opacity=".7"/></g>`;
}
/* Rumpun rumput BESAR: helai berlapis + bunga rumput + bayangan. */
function bigGrass(x, y, s = 1, c = "#2e9e44") {
  let blades = "";
  const offs = [[-22, -26], [-14, -34], [-6, -28], [0, -38], [7, -30], [14, -36], [21, -26], [-10, -20], [10, -20]];
  for (const [dx, dy] of offs) blades += `<path d="M${x + dx * 0.4} ${y} q${dx * 0.5} ${dy * s} ${dx} ${dy * s}" stroke="${c}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  return `<g><ellipse cx="${x}" cy="${y + 3}" rx="${30 * s}" ry="6" fill="#000" opacity=".12"/>` + blades +
    `<circle cx="${x - 8}" cy="${y - 34 * s}" r="3.5" fill="#ffd93b"/><circle cx="${x + 10}" cy="${y - 30 * s}" r="3" fill="#ff4d6d"/><circle cx="${x + 2}" cy="${y - 40 * s}" r="2.5" fill="#fff"/></g>`;
}
/* Semak BESAR berlapis + beri + daun kilau + bayangan. */
function bigBush(x, y, s = 1, c = "#37b24d") {
  return `<g><ellipse cx="${x}" cy="${y + 14 * s}" rx="${36 * s}" ry="7" fill="#000" opacity=".14"/>` +
    `<circle cx="${x}" cy="${y}" r="${26 * s}" fill="${c}"/><circle cx="${x - 22 * s}" cy="${y + 6 * s}" r="${19 * s}" fill="#2e9e44"/><circle cx="${x + 22 * s}" cy="${y + 6 * s}" r="${19 * s}" fill="#2e9e44"/>` +
    `<circle cx="${x - 12 * s}" cy="${y - 12 * s}" r="${11 * s}" fill="#7ec850" opacity=".85"/><circle cx="${x + 12 * s}" cy="${y - 10 * s}" r="${9 * s}" fill="#7ec850" opacity=".85"/>` +
    `<circle cx="${x - 10 * s}" cy="${y - 2 * s}" r="4.5" fill="#ff4d6d"/><circle cx="${x + 14 * s}" cy="${y + 4 * s}" r="4.5" fill="#ff4d6d"/><circle cx="${x + 2 * s}" cy="${y - 16 * s}" r="4" fill="#ffd93b"/><circle cx="${x - 20 * s}" cy="${y + 8 * s}" r="3.5" fill="#ffd93b"/>` +
    `<path d="M${x - 18 * s} ${y - 6 * s} q6 -6 12 0 M${x + 4 * s} ${y - 14 * s} q6 -5 12 0" stroke="#1b7a3d" stroke-width="2" fill="none" opacity=".7"/></g>`;
}
/* Bunga BESAR: kelopak berlapis + urat + daun besar + bayangan. */
function bigFlower(x, y, c, ctr = "#ffd93b") {
  let p = "";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    p += `<ellipse cx="${(x + Math.cos(a) * 16).toFixed(1)}" cy="${(y + Math.sin(a) * 16).toFixed(1)}" rx="9" ry="13" fill="${c}" transform="rotate(${(i * 45).toFixed(0)} ${(x + Math.cos(a) * 16).toFixed(1)} ${(y + Math.sin(a) * 16).toFixed(1)})"/>` +
      `<path d="M${x} ${y} L${(x + Math.cos(a) * 14).toFixed(1)} ${(y + Math.sin(a) * 14).toFixed(1)}" stroke="#fff" stroke-width="1.5" opacity=".6"/>`;
  }
  return `<g><ellipse cx="${x}" cy="${y + 42}" rx="18" ry="5" fill="#000" opacity=".12"/>` +
    `<path d="M${x} ${y + 10} q-4 16 0 32" stroke="#2e9e44" stroke-width="4" fill="none"/>` +
    `<path d="M${x} ${y + 28} q-16 -4 -20 -16 q16 -4 20 16" fill="#37b24d"/>` +
    `<path d="M${x} ${y + 32} q16 -4 20 -16 q-16 -4 -20 16" fill="#2e9e44"/>` + p +
    `<circle cx="${x}" cy="${y}" r="9" fill="${ctr}"/><circle cx="${x - 3}" cy="${y - 3}" r="3" fill="#8b5a2b"/><circle cx="${x + 3}" cy="${y + 3}" r="2" fill="#8b5a2b"/></g>`;
}
/* Jerapah berdetail: leher melengkung + bercak + osikon + ekor + bayangan. */
function giraffe(x, y, s = 1, spotC = "#8b5a2b", pattern = "a") {
  const spots = pattern === "a"
    ? `<circle cx="-14" cy="-8" r="7" fill="${spotC}"/><circle cx="6" cy="-14" r="6" fill="${spotC}"/><circle cx="-2" cy="8" r="5" fill="${spotC}"/><circle cx="-22" cy="6" r="4" fill="${spotC}"/><circle cx="14" cy="2" r="4" fill="${spotC}"/>`
    : `<circle cx="-8" cy="-14" r="6" fill="${spotC}"/><circle cx="12" cy="-6" r="7" fill="${spotC}"/><circle cx="-18" cy="2" r="5" fill="${spotC}"/><circle cx="2" cy="10" r="4" fill="${spotC}"/><circle cx="-4" cy="-2" r="3" fill="${spotC}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="52" rx="42" ry="7" fill="#000" opacity=".14"/>` +
    `<ellipse cx="0" cy="22" rx="34" ry="24" fill="#ffd93b"/>` + spots +
    `<path d="M-6 -18 q8 -6 16 0 q-6 10 -16 0" fill="#ffd93b"/>` +
    `<path d="M22 6 Q38 -22 30 -52 Q26 -66 14 -66" stroke="#ffd93b" stroke-width="17" fill="none" stroke-linecap="round"/>` +
    `<path d="M26 -2 Q40 -26 32 -54" stroke="#e8b93b" stroke-width="4" fill="none" opacity=".7"/>` +
    `<circle cx="18" cy="-14" r="4" fill="${spotC}"/><circle cx="28" cy="-34" r="4" fill="${spotC}"/>` +
    `<ellipse cx="12" cy="-66" rx="15" ry="12" fill="#ffd93b"/>` +
    /* wajah jerapah v5: bercak dahi + bulu mata + lubang hidung + mulut */
    `<circle cx="6" cy="-74" r="3" fill="${spotC}"/><circle cx="16" cy="-76" r="2.2" fill="${spotC}"/>` +
    `<circle cx="22" cy="-68" r="2.8" fill="#222"/><circle cx="23" cy="-69" r="1.1" fill="#fff"/>` +
    `<path d="M19 -72 l-2 -3 M22 -73 l0 -3 M25 -72 l2 -3" stroke="#222" stroke-width="1.4" stroke-linecap="round"/>` +
    `<path d="M17 -73 q5 -3 10 -1" stroke="#8b5a2b" stroke-width="1.6" fill="none" stroke-linecap="round"/>` +
    `<ellipse cx="26" cy="-62" rx="3" ry="2.2" fill="#c98f2e"/><circle cx="26.5" cy="-62" r="1.1" fill="#5b3a1a"/>` +
    `<path d="M20 -58 q6 3 10 -1" stroke="#8b5a2b" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    `<path d="M2 -60 q4 4 8 2" stroke="#e8b93b" stroke-width="1.5" fill="none"/>` +
    `<ellipse cx="0" cy="-66" rx="4" ry="6" fill="#e8b93b" transform="rotate(-20 0 -66)"/><ellipse cx="0" cy="-66" rx="1.8" ry="3.5" fill="#c98f2e" transform="rotate(-20 0 -66)"/><ellipse cx="24" cy="-66" rx="4" ry="6" fill="#e8b93b" transform="rotate(20 24 -66)"/><ellipse cx="24" cy="-66" rx="1.8" ry="3.5" fill="#c98f2e" transform="rotate(20 24 -66)"/>` +
    `<path d="M4 -78 l-2 -9 M8 -78 l2 -9" stroke="#8b5a2b" stroke-width="3" stroke-linecap="round"/><circle cx="2" cy="-88" r="3.5" fill="#8b5a2b"/><circle cx="10" cy="-88" r="3.5" fill="#8b5a2b"/>` +
    `<path d="M-32 16 q-16 8 -12 24" stroke="#8b5a2b" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="-44" cy="42" r="5" fill="#8b5a2b"/>` +
    `<rect x="-26" y="38" width="9" height="14" fill="#ffd93b"/><rect x="-4" y="40" width="9" height="12" fill="#ffd93b"/><rect x="16" y="38" width="9" height="14" fill="#ffd93b"/><rect x="-26" y="50" width="9" height="4" fill="#8b5a2b"/><rect x="16" y="50" width="9" height="4" fill="#8b5a2b"/></g>`;
}
/* Gajah berdetail: belalai melengkung + telinga besar + gading + kerutan. */
function elephant(x, y, s = 1, earR = 18) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="52" rx="52" ry="8" fill="#000" opacity=".14"/>` +
    `<ellipse cx="0" cy="18" rx="46" ry="30" fill="#9c9c9c"/>` +
    `<path d="M-30 -2 q14 8 28 0 M-24 16 q12 6 24 0" stroke="#777" stroke-width="2" fill="none" opacity=".8"/>` +
    `<path d="M-40 26 q-8 14 2 22" stroke="#777" stroke-width="2" fill="none" opacity=".6"/>` +
    `<circle cx="38" cy="-6" r="${earR}" fill="#bdbdbd"/><circle cx="38" cy="-6" r="${earR - 6}" fill="#d6d6d6"/><path d="M32 -18 q6 10 0 20" stroke="#999" stroke-width="2" fill="none"/><path d="M30 -12 q4 8 0 14 M44 -20 q5 8 2 16" stroke="#999" stroke-width="1.5" fill="none" opacity=".7"/>` +
    `<circle cx="40" cy="-12" r="20" fill="#9c9c9c"/>` +
    /* wajah gajah v5: kerutan dahi + mata berbulu mata + alis */
    `<path d="M28 -26 q6 -3 12 0 M30 -30 q5 -2 10 0" stroke="#777" stroke-width="1.8" fill="none" opacity=".8"/>` +
    `<path d="M52 -4 Q66 6 58 22 Q52 34 44 30 Q54 18 48 4 Q44 -6 52 -4" fill="#9c9c9c"/>` +
    `<path d="M54 2 Q62 12 56 24 M52 10 q5 6 1 12 M50 -2 q4 4 2 8" stroke="#777" stroke-width="2" fill="none"/>` +
    `<ellipse cx="47" cy="28" rx="4" ry="3" fill="#777"/><circle cx="47" cy="28" r="1.2" fill="#444"/>` +
    `<circle cx="44" cy="-16" r="3.4" fill="#222"/><circle cx="43" cy="-17" r="1.2" fill="#fff"/>` +
    `<path d="M40 -20 l-2 -2.5 M43 -21 l-1 -3 M46 -21 l1 -3" stroke="#222" stroke-width="1.4" stroke-linecap="round"/>` +
    `<path d="M39 -22 q5 -3 10 -1" stroke="#777" stroke-width="1.8" fill="none" stroke-linecap="round"/>` +
    `<path d="M34 4 q-4 6 -10 2 M36 -2 q-3 3 -7 2" stroke="#777" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    `<path d="M54 10 q10 6 4 14" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<rect x="-36" y="38" width="11" height="14" fill="#9c9c9c"/><rect x="-8" y="40" width="11" height="12" fill="#9c9c9c"/><rect x="20" y="38" width="11" height="14" fill="#9c9c9c"/>` +
    `<path d="M-46 10 q-12 6 -8 16" stroke="#9c9c9c" stroke-width="9" fill="none" stroke-linecap="round"/></g>`;
}
/* Singa v5: surai BERLAPIS bergelombang (3 lapis + jumbai) + wajah
   berdetail kuat: mata beriris + kilau + alis, hidung segitiga + lubang
   hidung, mulut + dagu, kumis 3 helai tiap sisi, telinga dalam merah muda. */
function lion(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="48" rx="44" ry="7" fill="#000" opacity=".14"/>` +
    `<ellipse cx="0" cy="20" rx="34" ry="22" fill="#e8a87c"/>` +
    /* surai lapis luar: 8 jumbai bergelombang */
    `<circle cx="-30" cy="-34" r="14" fill="#7c3f08"/><circle cx="-52" cy="-22" r="13" fill="#7c3f08"/><circle cx="-52" cy="2" r="13" fill="#7c3f08"/><circle cx="-34" cy="14" r="12" fill="#7c3f08"/><circle cx="-8" cy="-34" r="13" fill="#7c3f08"/><circle cx="-8" cy="12" r="12" fill="#7c3f08"/><circle cx="-46" cy="-32" r="10" fill="#8a4b0f"/><circle cx="-14" cy="-32" r="10" fill="#8a4b0f"/>` +
    /* surai lapis tengah */
    `<circle cx="-30" cy="-26" r="17" fill="#b45309"/><circle cx="-46" cy="-14" r="13" fill="#b45309"/><circle cx="-14" cy="-14" r="13" fill="#b45309"/><circle cx="-30" cy="4" r="13" fill="#b45309"/>` +
    /* surai lapis dalam */
    `<circle cx="-30" cy="-20" r="14" fill="#d97706"/><circle cx="-42" cy="-10" r="10" fill="#d97706"/><circle cx="-18" cy="-10" r="10" fill="#d97706"/>` +
    /* telinga dengan dalam merah muda */
    `<circle cx="-48" cy="-28" r="7" fill="#f4a259"/><circle cx="-48" cy="-28" r="4" fill="#e07a5f"/><circle cx="-12" cy="-28" r="7" fill="#f4a259"/><circle cx="-12" cy="-28" r="4" fill="#e07a5f"/>` +
    /* wajah */
    `<circle cx="-30" cy="-12" r="17" fill="#f4a259"/>` +
    `<ellipse cx="-30" cy="0" rx="11" ry="8" fill="#fde3c8"/>` +
    /* mata: putih + iris cokelat + pupil + kilau + alis */
    `<ellipse cx="-37" cy="-16" rx="4.5" ry="5" fill="#fff"/><ellipse cx="-23" cy="-16" rx="4.5" ry="5" fill="#fff"/>` +
    `<circle cx="-37" cy="-16" r="2.8" fill="#7c3f08"/><circle cx="-23" cy="-16" r="2.8" fill="#7c3f08"/>` +
    `<circle cx="-37" cy="-16" r="1.4" fill="#222"/><circle cx="-23" cy="-16" r="1.4" fill="#222"/>` +
    `<circle cx="-38" cy="-17.5" r="1" fill="#fff"/><circle cx="-24" cy="-17.5" r="1" fill="#fff"/>` +
    `<path d="M-42 -23 q5 -3 10 -1 M-28 -24 q5 -2 10 1" stroke="#7c3f08" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    /* hidung + lubang hidung + mulut + dagu */
    `<path d="M-35 -7 L-25 -7 L-30 -1 Z" fill="#8b5a2b"/>` +
    `<circle cx="-33" cy="-5" r="1.2" fill="#5b3a1a"/><circle cx="-27" cy="-5" r="1.2" fill="#5b3a1a"/>` +
    `<path d="M-30 0 q0 5 -6 6 M-30 0 q0 5 6 6" stroke="#8b5a2b" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    `<path d="M-30 7 q3 3 6 1" stroke="#8b5a2b" stroke-width="1.8" fill="none" stroke-linecap="round"/>` +
    /* pipi + kumis */
    `<circle cx="-42" cy="-4" r="3.5" fill="#ff8fa3" opacity=".55"/><circle cx="-18" cy="-4" r="3.5" fill="#ff8fa3" opacity=".55"/>` +
    `<path d="M-44 -6 l-12 -3 M-44 -2 l-12 1 M-44 2 l-11 4 M-16 -6 l12 -3 M-16 -2 l12 1 M-16 2 l11 4" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>` +
    `<path d="M32 14 q14 6 10 20" stroke="#e8a87c" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="42" cy="36" r="7" fill="#b45309"/>` +
    `<rect x="-24" y="34" width="9" height="14" fill="#e8a87c"/><rect x="6" y="34" width="9" height="14" fill="#e8a87c"/></g>`;
}
/* Zebra v5: belang SAMPAI KE WAJAH (belang dahi + pipi) + telinga dua
   dengan dalam + moncong berhidung + mulut + mata berbulu mata + surai
   belang sepanjang leher. */
function zebra(x, y, s = 1, flip = 1) {
  return `<g transform="translate(${x} ${y}) scale(${flip * s} ${s})"><ellipse cx="0" cy="46" rx="40" ry="7" fill="#000" opacity=".14"/>` +
    `<ellipse cx="0" cy="16" rx="32" ry="22" fill="#fff"/>` +
    `<path d="M-24 -2 l6 34 M-12 -6 l6 38 M0 -6 l4 40 M12 -4 l-2 38 M24 0 l-6 32" stroke="#222" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M20 0 Q32 -20 26 -40 Q22 -52 12 -52" stroke="#fff" stroke-width="13" fill="none" stroke-linecap="round"/>` +
    `<path d="M22 -8 l-4 -10 M24 -22 l-4 -10 M26 -36 l-3 -8 M20 6 l-4 -8" stroke="#222" stroke-width="3.5" stroke-linecap="round"/>` +
    /* telinga: belakang + depan, dalam abu-abu */
    `<ellipse cx="2" cy="-62" rx="4.5" ry="7" fill="#fff" transform="rotate(-18 2 -62)"/><ellipse cx="2" cy="-62" rx="2" ry="4" fill="#999" transform="rotate(-18 2 -62)"/>` +
    `<ellipse cx="16" cy="-64" rx="5" ry="8" fill="#fff" transform="rotate(14 16 -64)"/><ellipse cx="16" cy="-64" rx="2.5" ry="4.5" fill="#999" transform="rotate(14 16 -64)"/>` +
    /* kepala + belang dahi sampai wajah */
    `<ellipse cx="12" cy="-52" rx="13" ry="11" fill="#fff"/>` +
    `<path d="M2 -60 l4 -4 M8 -62 l3 -5 M14 -62 l2 -5 M20 -60 l3 -4" stroke="#222" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M2 -54 q4 -2 6 1 M22 -56 q3 2 2 5" stroke="#222" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>` +
    /* mata: bulu mata + kilau */
    `<circle cx="17" cy="-55" r="3" fill="#222"/><circle cx="16" cy="-56" r="1.2" fill="#fff"/>` +
    `<path d="M13 -59 l-3 -2 M16 -60 l-1 -3 M19 -60 l1 -3" stroke="#222" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M12 -60 q5 -3 10 -1" stroke="#222" stroke-width="1.8" fill="none" stroke-linecap="round"/>` +
    /* moncong: abu gelap + lubang hidung + mulut */
    `<ellipse cx="23" cy="-44" rx="7" ry="5" fill="#444"/>` +
    `<ellipse cx="25" cy="-46" r="1.6" fill="#111"/><ellipse cx="21" cy="-45" r="1.3" fill="#111"/>` +
    `<path d="M18 -40 q5 3 10 0" stroke="#222" stroke-width="1.8" fill="none" stroke-linecap="round"/>` +
    `<path d="M-30 10 q-12 6 -8 18" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="-38" cy="30" r="5" fill="#222"/>` +
    `<rect x="-22" y="32" width="8" height="14" fill="#fff"/><rect x="-2" y="34" width="8" height="12" fill="#fff"/><rect x="16" y="32" width="8" height="14" fill="#fff"/>` +
    `<path d="M-22 40 l8 4 M-2 42 l8 4 M16 40 l8 4" stroke="#222" stroke-width="2.5"/></g>`;
}
/* Kandang besar berdetail: jeruji + atap + papan nama + bayangan. */
function bigCage(x, y, w, h, name) {
  let bars = "";
  for (let bx = x + 14; bx < x + w - 8; bx += 22) bars += `<line x1="${bx}" y1="${y + 8}" x2="${bx}" y2="${y + h}" stroke="#6b4423" stroke-width="4"/>`;
  return `<g><ellipse cx="${x + w / 2}" cy="${y + h + 4}" rx="${w * 0.55}" ry="6" fill="#000" opacity=".14"/>` +
    `<path d="M${x - 8} ${y + 10} L${x + w / 2} ${y - 22} L${x + w + 8} ${y + 10} Z" fill="#a4133c"/>` +
    `<rect x="${x}" y="${y + 6}" width="${w}" height="${h}" fill="#ffe8c2" opacity=".35" stroke="#8b5a2b" stroke-width="4"/>` + bars +
    `<rect x="${x}" y="${y + 6}" width="${w}" height="8" fill="#8b5a2b"/><rect x="${x}" y="${y + h - 4}" width="${w}" height="8" fill="#8b5a2b"/>` +
    `<rect x="${x + w / 2 - 30}" y="${y + h * 0.42}" width="60" height="24" rx="6" fill="#fff" stroke="#8b5a2b" stroke-width="2"/><text x="${x + w / 2}" y="${y + h * 0.42 + 17}" font-size="14" font-weight="900" text-anchor="middle" fill="#2b2118">${name}</text></g>`;
}
/* Pohon palem BESAR v5: pelepah MELENGKUNG MENJUNTAI natural (bukan garis
   lurus kaku seperti tongkat). Tiap pelepah = tulang tengah busur halus
   yang menjuntai ke bawah di ujung + anak daun berjejer di KEDUA sisi
   tulang, makin pendek ke arah ujung. Batang bersisik + kelapa. */
function palmFrond(cx, cy, s, tipX, tipY, c) {
  /* tulang tengah: busur kuadratik dari mahkota ke ujung yang menjuntai */
  const qx = cx + tipX * 0.55, qy = cy + tipY * 0.35 - 24 * s;
  const tx = cx + tipX, ty = cy + tipY;
  let out = `<path d="M${cx} ${cy} Q${qx.toFixed(1)} ${qy.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}" stroke="#1b7a3d" stroke-width="${3.5 * s}" fill="none" stroke-linecap="round"/>`;
  for (let t = 0.28; t < 1; t += 0.15) {
    const mt = 1 - t;
    const px = mt * mt * cx + 2 * mt * t * qx + t * t * tx;
    const py = mt * mt * cy + 2 * mt * t * qy + t * t * ty;
    const ddx = 2 * mt * (qx - cx) + 2 * t * (tx - qx);
    const ddy = 2 * mt * (qy - cy) + 2 * t * (ty - qy);
    const n = Math.hypot(ddx, ddy) || 1, nx = -ddy / n, ny = ddx / n;
    const L = 16 * s * (1.05 - t * 0.45);
    out += `<path d="M${px.toFixed(1)} ${py.toFixed(1)} l${(nx * L).toFixed(1)} ${(ny * L + 5 * s).toFixed(1)}" stroke="${c}" stroke-width="${2.4 * s}" stroke-linecap="round"/>`;
    out += `<path d="M${px.toFixed(1)} ${py.toFixed(1)} l${(-nx * L).toFixed(1)} ${(-ny * L + 5 * s).toFixed(1)}" stroke="${c}" stroke-width="${2.4 * s}" stroke-linecap="round"/>`;
  }
  return out;
}
function palmBig(x, y, s = 1) {
  const cx = x, cy = y - 118 * s;
  /* 8 pelepah: dari menjuntai kiri-bawah sampai kanan-bawah, ujung turun */
  const fr = [
    [-92, -6, "#2e9e44"], [-84, -46, "#37b24d"], [-58, -76, "#2e9e44"],
    [-24, -92, "#37b24d"], [12, -90, "#2e9e44"], [48, -78, "#37b24d"],
    [76, -52, "#2e9e44"], [92, -16, "#37b24d"],
  ];
  let fronds = "";
  for (const [dx, dy, c] of fr) fronds += palmFrond(cx, cy, s, dx * s, dy * s, c);
  return `<g><ellipse cx="${x + 8 * s}" cy="${y + 4}" rx="${34 * s}" ry="7" fill="#000" opacity=".15"/>` +
    `<path d="M${x - 7 * s} ${y + 2} Q${x - 12 * s} ${y - 60 * s} ${x} ${y - 118 * s}" stroke="#8b5a2b" stroke-width="${13 * s}" fill="none" stroke-linecap="round"/>` +
    `<path d="M${x - 8 * s} ${y - 20} h${12 * s} M${x - 9 * s} ${y - 46} h${12 * s} M${x - 8 * s} ${y - 72} h${12 * s} M${x - 6 * s} ${y - 96} h${10 * s}" stroke="#6b4423" stroke-width="2.5"/>` +
    `<path d="M${x - 6 * s} ${y - 30} q${5 * s} ${3 * s} ${10 * s} 0 M${x - 6 * s} ${y - 56} q${5 * s} ${3 * s} ${10 * s} 0 M${x - 6 * s} ${y - 82} q${5 * s} ${3 * s} ${10 * s} 0" stroke="#a67c52" stroke-width="1.5" fill="none" opacity=".8"/>` +
    fronds +
    `<circle cx="${x - 8 * s}" cy="${y - 108 * s}" r="${8 * s}" fill="#6b4423"/><circle cx="${x + 8 * s}" cy="${y - 104 * s}" r="${8 * s}" fill="#6b4423"/><circle cx="${x}" cy="${y - 96 * s}" r="${8 * s}" fill="#7a4a21"/>` +
    `<circle cx="${x - 8 * s}" cy="${y - 110 * s}" r="2.5" fill="#a67c52"/></g>`;
}
/* Payung pantai BESAR berdetail: panel garis-garis + gagang + bayangan + ujung. */
function umbrellaBig(x, y, s, c1, c2) {
  const r = 74 * s, h = r * 0.85;
  return `<g><ellipse cx="${x}" cy="${y + 96 * s}" rx="${r * 0.9}" ry="${9 * s}" fill="#000" opacity=".16"/>` +
    `<line x1="${x}" y1="${y - 8 * s}" x2="${x}" y2="${y + 96 * s}" stroke="#8b5a2b" stroke-width="${6 * s}"/>` +
    `<path d="M${x} ${y - 8 * s} A${r} ${h} 0 0 1 ${x + r} ${y - 8 * s} Z" fill="${c1}"/>` +
    `<path d="M${x} ${y - 8 * s} A${r} ${h} 0 0 0 ${x - r} ${y - 8 * s} L${x} ${y - 8 * s} Z" fill="${c2}"/>` +
    `<path d="M${x} ${y - 8 * s} A${r} ${h} 0 0 1 ${x + r * 0.62} ${y - 8 * s} L${x} ${y - 8 * s} Z" fill="#fff"/>` +
    `<path d="M${x} ${y - 8 * s} A${r} ${h} 0 0 0 ${x - r * 0.3} ${y - 8 * s} L${x} ${y - 8 * s} Z" fill="${c1}" opacity=".8"/>` +
    `<path d="M${x - r} ${y - 8 * s} A${r} ${h} 0 0 1 ${x + r} ${y - 8 * s}" fill="none" stroke="#8b5a2b" stroke-width="2.5"/>` +
    `<path d="M${x} ${y - 8 * s} L${x - r * 0.62} ${y - 8 * s} M${x} ${y - 8 * s} L${x + r * 0.62} ${y - 8 * s} M${x} ${y - 8 * s} L${x - r * 0.3} ${y - 8 * s} M${x} ${y - 8 * s} L${x + r * 0.3} ${y - 8 * s}" stroke="#fff" stroke-width="2.5"/>` +
    `<circle cx="${x}" cy="${y - 8 * s - h}" r="${7 * s}" fill="#ffd93b" stroke="#e8a100" stroke-width="2"/>` +
    `<path d="M${x} ${y - 8 * s - h} v${-12 * s}" stroke="#8b5a2b" stroke-width="3" stroke-linecap="round"/></g>`;
}
/* Istana pasir BESAR berdetail: 3 menara + bendera + kerang + bayangan. */
function sandcastle(x, y, s = 1) {
  return `<g><ellipse cx="${x}" cy="${y + 6}" rx="${58 * s}" ry="7" fill="#000" opacity=".14"/>` +
    `<path d="M${x - 46 * s} ${y + 4} h${92 * s} v${-30 * s} h${-92 * s} Z" fill="#f4d58d"/>` +
    `<path d="M${x - 46 * s} ${y + 4} h${92 * s} v${-8 * s} h${-92 * s} Z" fill="#e8c07a"/>` +
    `<rect x="${x - 52 * s}" y="${y - 58 * s}" width="${20 * s}" height="${62 * s}" fill="#f4d58d" stroke="#d9a05b" stroke-width="2"/>` +
    `<path d="M${x - 56 * s} ${y - 58 * s} L${x - 42 * s} ${y - 74 * s} L${x - 28 * s} ${y - 58 * s} Z" fill="#e63946"/>` +
    `<rect x="${x + 32 * s}" y="${y - 58 * s}" width="${20 * s}" height="${62 * s}" fill="#f4d58d" stroke="#d9a05b" stroke-width="2"/>` +
    `<path d="M${x + 28 * s} ${y - 58 * s} L${x + 42 * s} ${y - 74 * s} L${x + 56 * s} ${y - 58 * s} Z" fill="#4361ee"/>` +
    `<rect x="${x - 12 * s}" y="${y - 70 * s}" width="${24 * s}" height="${74 * s}" fill="#ffe9a8" stroke="#d9a05b" stroke-width="2"/>` +
    `<path d="M${x - 16 * s} ${y - 70 * s} L${x} ${y - 88 * s} L${x + 16 * s} ${y - 70 * s} Z" fill="#ff9f1c"/>` +
    `<line x1="${x}" y1="${y - 88 * s}" x2="${x}" y2="${y - 104 * s}" stroke="#8b5a2b" stroke-width="3"/>` +
    `<path d="M${x} ${y - 104 * s} h${20 * s} l${-5 * s} ${6 * s} ${5 * s} ${6 * s} h${-20 * s} Z" fill="#e63946"/>` +
    `<rect x="${x - 8 * s}" y="${y - 22 * s}" width="${16 * s}" height="${24 * s}" rx="${8 * s}" fill="#8b5a2b"/>` +
    `<circle cx="${x - 30 * s}" cy="${y - 16 * s}" r="5" fill="#fff"/><circle cx="${x + 28 * s}" cy="${y - 14 * s}" r="5" fill="#fff"/><circle cx="${x + 30 * s}" cy="${y - 20 * s}" r="3" fill="#ff4d6d"/>` +
    `<path d="M${x - 40 * s} ${y - 26 * s} q6 -4 12 0 M${x + 18 * s} ${y - 26 * s} q6 -4 12 0" stroke="#d9a05b" stroke-width="2" fill="none"/></g>`;
}
/* Perahu layar BESAR berdetail: lambung + 2 layar + tiang + ombak + bayangan. */
function boatBig(x, y, s = 1, hull = "#8b5a2b") {
  return `<g><ellipse cx="${x}" cy="${y + 26 * s}" rx="${56 * s}" ry="6" fill="#000" opacity=".15"/>` +
    `<path d="M${x - 52 * s} ${y} L${x + 52 * s} ${y} L${x + 38 * s} ${y + 20 * s} L${x - 38 * s} ${y + 20 * s} Z" fill="${hull}"/>` +
    `<path d="M${x - 52 * s} ${y} L${x + 52 * s} ${y} L${x + 48 * s} ${y + 6 * s} L${x - 48 * s} ${y + 6 * s} Z" fill="#a67c52"/>` +
    `<rect x="${x - 2 * s}" y="${y - 62 * s}" width="${5 * s}" height="${64 * s}" fill="#6b4423"/>` +
    `<path d="M${x + 4 * s} ${y - 60 * s} L${x + 4 * s} ${y - 6 * s} L${x + 40 * s} ${y - 6 * s} Z" fill="#fff"/>` +
    `<path d="M${x + 4 * s} ${y - 60 * s} L${x + 4 * s} ${y - 6 * s} L${x + 40 * s} ${y - 6 * s} Z" fill="none" stroke="#d9c27a" stroke-width="1.5"/>` +
    `<path d="M${x - 3 * s} ${y - 56 * s} L${x - 3 * s} ${y - 8 * s} L${x - 32 * s} ${y - 8 * s} Z" fill="#ff9f1c"/>` +
    `<path d="M${x - 3 * s} ${y - 62 * s} h${14 * s} l${-4 * s} ${5 * s} ${4 * s} ${5 * s} h${-14 * s} Z" fill="#e63946"/>` +
    `<circle cx="${x - 20 * s}" cy="${y + 10 * s}" r="4" fill="#ffd93b"/><circle cx="${x + 10 * s}" cy="${y + 10 * s}" r="4" fill="#ffd93b"/><circle cx="${x + 28 * s}" cy="${y + 10 * s}" r="4" fill="#ffd93b"/>` +
    `<path d="M${x - 56 * s} ${y + 24 * s} q10 -5 20 0 M${x + 30 * s} ${y + 24 * s} q10 -5 20 0" stroke="#fff" stroke-width="3" fill="none" opacity=".8"/></g>`;
}
/* ---- Maskot: Si Lensa, burung hantu detektif berkaca pembesar ---- */
function mascotSVG(pose = "idle") {
  const lens = pose === "hint"
    ? `<g transform="rotate(-18 78 58)"><circle cx="78" cy="52" r="17" fill="#bde0fe" opacity=".45" stroke="#8b5a2b" stroke-width="4"/><circle cx="73" cy="47" r="4" fill="#fff" opacity=".8"/><line x1="90" y1="64" x2="102" y2="78" stroke="#8b5a2b" stroke-width="5" stroke-linecap="round"/></g>`
    : `<g><circle cx="78" cy="58" r="15" fill="#bde0fe" opacity=".45" stroke="#8b5a2b" stroke-width="4"/><circle cx="73" cy="53" r="3.5" fill="#fff" opacity=".8"/><line x1="89" y1="69" x2="100" y2="82" stroke="#8b5a2b" stroke-width="5" stroke-linecap="round"/></g>`;
  const wing = pose === "celebrate"
    ? `<path d="M22 62 q-14 -18 -4 -30 q12 4 12 22 Z" fill="#7a4a21"/><path d="M98 62 q14 -18 4 -30 q-12 4 -12 22 Z" fill="#7a4a21"/>`
    : `<ellipse cx="24" cy="66" rx="8" ry="16" fill="#7a4a21" transform="rotate(12 24 66)"/><ellipse cx="96" cy="66" rx="8" ry="16" fill="#7a4a21" transform="rotate(-12 96 66)"/>`;
  return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Si Lensa, burung hantu detektif">` +
    `<ellipse cx="60" cy="112" rx="34" ry="6" fill="#000" opacity=".15"/>` +
    `<path d="M38 22 L34 6 L50 16 Z M82 22 L86 6 L70 16 Z" fill="#8b5a2b"/>` +
    `<ellipse cx="60" cy="66" rx="38" ry="42" fill="#8b5a2b"/>` +
    `<ellipse cx="60" cy="72" rx="26" ry="28" fill="#d9b48a"/>` + wing +
    `<circle cx="44" cy="52" r="13" fill="#fff"/><circle cx="76" cy="52" r="13" fill="#fff"/>` +
    `<circle cx="44" cy="52" r="6" fill="#222"/><circle cx="76" cy="52" r="6" fill="#222"/>` +
    `<circle cx="42" cy="50" r="2" fill="#fff"/><circle cx="74" cy="50" r="2" fill="#fff"/>` +
    `<circle cx="44" cy="52" r="13" fill="none" stroke="#6b4423" stroke-width="2"/>` +
    `<circle cx="76" cy="52" r="13" fill="none" stroke="#6b4423" stroke-width="2"/>` +
    `<path d="M56 66 L64 66 L60 72 Z" fill="#ff9f1c"/>` +
    `<path d="M50 80 q10 7 20 0" stroke="#5b3a1a" stroke-width="2.5" fill="none" stroke-linecap="round"/>` +
    `<path d="M48 96 h24 M52 104 h16" stroke="#5b3a1a" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M34 40 q-6 6 -2 12 M86 40 q6 6 2 12" stroke="#6b4423" stroke-width="2" fill="none"/>` + lens +
    `<path d="M40 26 l6 -4 M80 26 l-6 -4" stroke="#ffd93b" stroke-width="3" stroke-linecap="round"/>` +
    `</svg>`;
}
function star4(x, y, s, c = "#ffd93b") {
  return `<path d="M${x} ${y - 10 * s} L${x + 3 * s} ${y - 3 * s} L${x + 10 * s} ${y} L${x + 3 * s} ${y + 3 * s} L${x} ${y + 10 * s} L${x - 3 * s} ${y + 3 * s} L${x - 10 * s} ${y} L${x - 3 * s} ${y - 3 * s} Z" fill="${c}"/>`;
}
function fish(x, y, s, c, flip = 1) {
  return `<g transform="translate(${x} ${y}) scale(${flip * s} ${s})"><ellipse cx="0" cy="0" rx="16" ry="9" fill="${c}"/>` +
    `<path d="M14 0 L26 -8 L26 8 Z" fill="${c}"/><circle cx="-7" cy="-2" r="2.5" fill="#222"/></g>`;
}
function sparkle(x, y, s, c = "#fff") { return star4(x, y, s, c); }
function gradDef(id, stops) {
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">` +
    stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("") + `</linearGradient></defs>`;
}
/* Langit berlapis v3: gradasi 3 lapis + matahari/bulan BERWAJAH + awan
   berdetail + burung + bintang + layang-layang/pesawat/balon sesuai tema
   (semua seeded, identik A/B). */
function skyLayer(side, S, pal) {
  const id = `sky${side}${pal.key}`;
  const stops = pal.stops.length === 2
    ? [[pal.stops[0][0], pal.stops[0][1]], [0.55, pal.stops[1][1]], [pal.stops[1][0], pal.stops[1][1]]]
    : pal.stops;
  let out = gradDef(id, stops) + `<rect width="560" height="360" fill="url(#${id})"/>`;
  /* lapisan kabut cahaya di kaki langit */
  out += `<ellipse cx="280" cy="200" rx="330" ry="40" fill="#fff" opacity=".12"/>`;
  if (pal.stars) {
    for (let i = 0; i < 26; i++) out += sparkle(20 + S() * 520, 10 + S() * 150, 0.4 + S() * 0.6, "#fff");
  }
  if (pal.moon) out += moonFace(pal.celX, pal.celY, pal.celR);
  else out += sunFace(pal.celX, pal.celY, pal.celR, pal.cel, pal.expr);
  /* v5: langit WAJIB terisi penuh selebar panel — tidak boleh ada bidang
     langit polos besar di sisi mana pun (persegi kosong terbesar ≤8%).
     1) awan berlapis di tiga zona (kiri-tengah-kanan) + awan raksasa;
     2) pita awan tipis memanjang di 3 ketinggian; 3) garis cahaya
     (sinar matahari memanjang / baji cahaya) saat ada matahari;
     4) burung tersebar selebar panel di beberapa ketinggian. */
  const zones = [[30, 170], [200, 360], [390, 540]];
  for (const [x0, x1] of zones) {
    out += cloud(x0 + S() * (x1 - x0), 24 + S() * 46, 0.85 + S() * 0.45, pal.cloudOp ?? 0.95);
    if (S() < 0.6) out += cloud(x0 + 20 + S() * (x1 - x0 - 40), 66 + S() * 40, 0.6 + S() * 0.35, (pal.cloudOp ?? 0.95) * 0.9);
  }
  out += cloud(90 + S() * 380, 26 + S() * 34, 1.7 + S() * 0.4, 0.98);
  /* pita awan tipis memanjang — menutup pita langit tengah */
  for (const [yy, rx] of [[118, 150], [142, 190], [166, 130]]) {
    const cxp = 90 + S() * 380;
    out += `<ellipse cx="${cxp}" cy="${yy + S() * 8}" rx="${rx}" ry="${5 + S() * 3}" fill="#fff" opacity=".5"/>` +
      `<ellipse cx="${cxp + (S() < 0.5 ? -1 : 1) * (rx * 0.55)}" cy="${yy + 6 + S() * 6}" rx="${rx * 0.6}" ry="4" fill="#fff" opacity=".4"/>`;
  }
  /* garis cahaya: baji-baji cahaya memanjang dari matahari ke tepi langit */
  if (!pal.moon) {
    const sx = pal.celX, sy = pal.celY;
    for (const [tx, ty, w] of [[-40, -30, 26], [120, -40, 20], [300, -50, 24], [600, -20, 26], [600, 120, 20], [-40, 110, 18]]) {
      out += `<path d="M${sx} ${sy} L${tx} ${ty - w / 2} L${tx} ${ty + w / 2} Z" fill="#fff" opacity=".13"/>`;
    }
    out += `<circle cx="${sx}" cy="${sy}" r="${pal.celR + 26}" fill="#fff" opacity=".14"/>`;
  }
  /* burung tersebar selebar panel, beberapa ketinggian */
  for (let i = 0; i < 7; i++) {
    out += bird(40 + i * 70 + S() * 30, 36 + (i % 3) * 42 + S() * 22, 0.9 + S() * 0.5, pal.birdC || "#33415c");
  }
  for (let i = 0; i < (pal.birdN ?? 3); i++) {
    out += bird(120 + S() * 340, 40 + S() * 60, 0.8 + S() * 0.5, pal.birdC || "#33415c");
  }
  if (pal.kite) out += kite(pal.kite[0], pal.kite[1], pal.kite[2] || 1, "#e63946", "#ffd93b");
  if (pal.kite2) out += kite(pal.kite2[0], pal.kite2[1], pal.kite2[2] || 0.8, "#4361ee", "#2ec4b6");
  if (pal.plane) out += plane(pal.plane[0], pal.plane[1], pal.plane[2] || 1, "#e63946");
  if (pal.balloon) out += balloon(pal.balloon[0], pal.balloon[1], pal.balloon[2] || 1, pal.balloonC1 || "#ff6b6b", pal.balloonC2 || "#ffd93b");
  /* partikel cahaya / serbuk sari melayang (seeded) */
  for (let i = 0; i < 12; i++) {
    out += `<circle cx="${20 + S() * 520}" cy="${20 + S() * 180}" r="${1 + S() * 1.8}" fill="${S() < 0.5 ? "#fff" : "#ffd93b"}" opacity=".55"/>`;
  }
  return out;
}
/* Bunga/rumput acak di tanah (identik A/B karena seed sama) — lebih padat. */
function meadow(S, y0, y1, n, colors) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = 15 + S() * 530, y = y0 + S() * (y1 - y0);
    out += S() < 0.6 ? flower(x, y, pick(S, colors)) : grassTuft(x, y, 0.8 + S() * 0.5);
  }
  for (let i = 0; i < 6; i++) {
    out += `<circle cx="${15 + S() * 530}" cy="${y0 + S() * (y1 - y0)}" r="${2 + S() * 2}" fill="#fff" opacity=".65"/>`;
  }
  return out;
}

/* ================= ADEGAN 1 — TAMAN PAGI ================= */
function scenePark(side) {
  const B = side === "B";
  const S = rng(seedOf("park"));
  const sun = B ? "#ff8c42" : "#ffd93b";
  const treeR = B ? 46 : 68;
  const cloudX = B ? 372 : 300;
  const benchC = B ? "#4361ee" : "#c08a5e";
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    skyLayer(side, S, { key: "park", stops: [[0, "#7ec8f7"], [1, "#cfeeff"]], cel: sun, celX: 90, celY: 60, celR: 34, expr: B ? "frown" : "smile", cloudN: 2, birdN: 2, kite: [480, 70, 0.9], kite2: [380, 45, 0.7] }) +
    `<g fill="#fff" opacity="0.95"><ellipse cx="${cloudX}" cy="55" rx="42" ry="18"/><ellipse cx="${cloudX + 30}" cy="48" rx="30" ry="15"/></g>` +
    (B ? `<g stroke="#5b7fa6" stroke-width="3" fill="none"><path d="M430 80 q8 -8 16 0 q8 -8 16 0"/><circle cx="438" cy="78" r="3" fill="#5b7fa6" stroke="none"/></g>` : ``) +
    `<path d="M0 250 Q140 210 280 245 T560 240 V360 H0 Z" fill="#7ec850"/>` +
    `<path d="M0 290 Q180 260 360 288 T560 285 V360 H0 Z" fill="#5cb531"/>` +
    `<path d="M250 360 L280 250 L310 360 Z" fill="#e8d8a8" stroke="#c9b078" stroke-width="2"/>` +
    `<path d="M250 360 L280 250 L310 360 Z" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="8 10" opacity=".6"/>` +
    `<g><rect x="452" y="200" width="16" height="90" fill="#8b5a2b"/>` +
    `<circle cx="460" cy="180" r="${treeR}" fill="#2e9e44"/>` +
    `<circle cx="430" cy="200" r="30" fill="#37b24d"/><circle cx="492" cy="200" r="30" fill="#37b24d"/>` +
    `<circle cx="448" cy="168" r="8" fill="#ff6b6b"/><circle cx="476" cy="190" r="8" fill="#ff6b6b"/></g>` +
    `<g><rect x="60" y="270" width="90" height="10" fill="#a67c52"/><rect x="66" y="280" width="8" height="26" fill="#8b5a2b"/><rect x="136" y="280" width="8" height="26" fill="#8b5a2b"/>` +
    `<rect x="60" y="252" width="90" height="10" fill="${benchC}"/></g>` +
    `<g><ellipse cx="400" cy="320" rx="70" ry="14" fill="#4aa8dd"/><ellipse cx="400" cy="318" rx="52" ry="9" fill="#7cc4ea"/>` +
    `<path d="M360 318 q10 -6 20 0 M400 320 q10 -6 20 0" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/></g>` +
    meadow(S, 295, 350, 14, ["#ff4d6d", "#fff", "#b5179e", "#ff9f1c"]) +
    `<g>${B ? `` : `<g transform="translate(180 300)"><circle r="9" fill="#ff4d6d"/><circle cx="-8" cy="6" r="6" fill="#ff4d6d"/><circle cx="8" cy="6" r="6" fill="#ff4d6d"/><circle r="4" fill="#ffd93b"/></g>`}` +
    `<g transform="translate(120 320)"><circle r="8" fill="#fff"/><circle r="3.5" fill="#ffd93b"/></g>` +
    `<g transform="translate(330 315)"><circle r="8" fill="#b5179e"/><circle r="3.5" fill="#ffd93b"/></g>` +
    `<g transform="translate(520 300)"><circle r="8" fill="#ff9f1c"/><circle r="3.5" fill="#fff"/></g></g>` +
    (B ? `<g transform="rotate(120 250 140)">${butterfly(250, 140, "#ff9f1c")}</g>` : butterfly(250, 140, "#ff9f1c")) + butterfly(350, 110, "#b5179e", 0.8) +
    bush(30, 250, 1.1) + bush(530, 255, 0.9) + rock(210, 340, 0.9) + rock(470, 345, 1.1) +
    (B ? mush(520, 330, 1) : ``) + mush(90, 335, 0.9) +
    `<g stroke="#2e9e44" stroke-width="3" fill="none"><path d="M40 330 q10 -14 0 -28 M44 330 q-8 -12 2 -24 M500 335 q10 -12 0 -24"/></g>` +
    `</svg>`;
}

/* ================= ADEGAN 2 — DAPUR HANGAT ================= */
function sceneKitchen(side) {
  const B = side === "B";
  const S = rng(seedOf("kitchen"));
  const kettle = B ? "#4361ee" : "#e63946";
  const curtainH = B ? 120 : 70;
  const jarC = B ? "#ff9f1c" : "#2ec4b6";
  // ubin dinding (identik A/B)
  let tiles = "";
  for (let y = 0; y < 240; y += 30) tiles += `<line x1="0" y1="${y}" x2="560" y2="${y}" stroke="#f5d0a9" stroke-width="1.5"/>`;
  for (let x = 0; x < 560; x += 40) tiles += `<line x1="${x}" y1="0" x2="${x}" y2="240" stroke="#f5d0a9" stroke-width="1.5"/>`;
  // piring hias di dinding
  const plates = [[30, 60, "#b5179e"], [30, 120, "#2ec4b6"], [30, 180, "#ff9f1c"]].map(([x, y, c]) =>
    `<circle cx="${x}" cy="${y}" r="16" fill="${c}" stroke="#fff" stroke-width="2"/><circle cx="${x}" cy="${y}" r="7" fill="#fff" opacity=".6"/>`).join("");
  // peralatan gantung
  const tools = `<g stroke="#6b4423" stroke-width="3" fill="none"><circle cx="330" cy="60" r="10"/><path d="M330 70 v22 M322 92 h16"/><rect x="344" y="52" width="14" height="34" rx="3" fill="#c0c0c0" stroke="none"/><path d="M351 86 v10"/></g>`;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    `<rect width="560" height="360" fill="#ffe8c2"/>${tiles}` + bunting(8, "#e63946", "#4361ee") +
    `<rect y="240" width="560" height="120" fill="#d9a05b"/>` +
    `<rect y="240" width="560" height="6" fill="#b07a3e"/>` +
    `<g><rect x="380" y="40" width="120" height="110" fill="#bde0fe" stroke="#8b5a2b" stroke-width="5"/>` +
    `<circle cx="440" cy="80" r="20" fill="#ffd93b"/><path d="M395 130 Q440 105 485 130" stroke="#7ec850" stroke-width="4" fill="none"/>` +
    `<rect x="372" y="36" width="20" height="${curtainH}" fill="#ff8fa3"/><rect x="488" y="36" width="20" height="${curtainH}" fill="#ff8fa3"/>` +
    `<rect x="368" y="32" width="148" height="8" rx="4" fill="#8b5a2b"/></g>` +
    `<g><circle cx="90" cy="70" r="34" fill="#fff" stroke="#8b5a2b" stroke-width="4"/>` +
    `<line x1="90" y1="70" x2="90" y2="46" stroke="#222" stroke-width="3"/>` +
    `<line x1="90" y1="70" x2="${B ? 108 : 114}" y2="${B ? 82 : 70}" stroke="#222" stroke-width="3"/><circle cx="90" cy="70" r="3" fill="#222"/>` +
    `<circle cx="78" cy="58" r="2" fill="#999"/><circle cx="102" cy="58" r="2" fill="#999"/><circle cx="78" cy="82" r="2" fill="#999"/><circle cx="102" cy="82" r="2" fill="#999"/></g>` +
    plates + tools +
    `<g><rect x="150" y="120" width="160" height="12" fill="#a67c52"/>` +
    `<rect x="170" y="96" width="34" height="24" rx="4" fill="#ffb703"/>` +
    `<rect x="220" y="92" width="30" height="28" rx="4" fill="${jarC}"/>` +
    `<rect x="266" y="98" width="26" height="22" rx="4" fill="#ff8fa3"/></g>` +
    (B ? `` : `<g><rect x="520" y="60" width="34" height="26" rx="4" fill="#e07a5f"/><path d="M528 60 q-6 -18 4 -24 M540 60 q2 -20 12 -22 M548 60 q8 -14 2 -24" stroke="#2e9e44" stroke-width="3" fill="none"/></g>`) +
    `<g><rect x="120" y="240" width="320" height="16" fill="#8b5a2b"/><rect x="140" y="256" width="14" height="80" fill="#6b4423"/><rect x="406" y="256" width="14" height="80" fill="#6b4423"/>` +
    `<rect x="150" y="262" width="260" height="4" fill="#a67c52"/></g>` +
    `<g><ellipse cx="300" cy="238" rx="72" ry="14" fill="#fff" stroke="#ccc" stroke-width="2"/>` +
    `<circle cx="272" cy="226" r="14" fill="#ff4d6d"/><circle cx="300" cy="222" r="14" fill="#ff9f1c"/><circle cx="328" cy="226" r="14" fill="#ff4d6d"/>` +
    (B ? `` : `<circle cx="286" cy="208" r="12" fill="#e63946"/>`) +
    `<path d="M272 214 q4 -6 8 0 M300 210 q4 -6 8 0" stroke="#7a4a21" stroke-width="2" fill="none"/></g>` +
    `<g><ellipse cx="430" cy="236" rx="34" ry="10" fill="#4361ee"/>` +
    `<path d="M398 236 L402 200 Q402 186 430 186 Q458 186 458 200 L462 236 Z" fill="${kettle}"/>` +
    `<path d="M458 196 q22 6 10 26" stroke="#333" stroke-width="5" fill="none"/><rect x="424" y="180" width="12" height="10" fill="#333"/>` +
    `<path d="M424 176 q4 -8 0 -12" stroke="#bbb" stroke-width="3" fill="none"/></g>` +
    `<g><rect x="120" y="196" width="70" height="44" rx="8" fill="#5b7fa6"/><ellipse cx="155" cy="196" rx="36" ry="8" fill="#7fa8c9"/>` +
    (B ? `` : `<ellipse cx="155" cy="192" rx="30" ry="6" fill="#3a5a7c"/>`) +
    `<path d="M120 210 q-16 12 4 20" stroke="#5b7fa6" stroke-width="5" fill="none"/></g>` +
    (B ? `<g><rect x="196" y="214" width="26" height="24" rx="4" fill="#fff" stroke="#ccc" stroke-width="2"/><path d="M222 220 q12 6 0 14" stroke="#ccc" stroke-width="3" fill="none"/></g>` : ``) +
    `<g><rect x="40" y="300" width="120" height="60" rx="10" fill="#ff8fa3"/>` +
    `<circle cx="70" cy="322" r="10" fill="#fff"/><circle cx="70" cy="322" r="4" fill="#222"/>` +
    `<circle cx="100" cy="322" r="10" fill="#fff"/><circle cx="100" cy="322" r="4" fill="#222"/>` +
    `<path d="M70 340 q15 10 30 0" stroke="#222" stroke-width="3" fill="none"/><path d="M150 300 q14 -14 4 -26" stroke="#ff8fa3" stroke-width="8" fill="none"/></g>` +
    (B ? `<g><ellipse cx="500" cy="330" rx="26" ry="12" fill="#ffb703"/><circle cx="486" cy="316" r="12" fill="#ffb703"/><path d="M474 308 l-8 -8 M498 308 l8 -8" stroke="#ffb703" stroke-width="4" stroke-linecap="round"/><circle cx="482" cy="314" r="2" fill="#222"/><circle cx="490" cy="314" r="2" fill="#222"/></g>` : ``) +
    `<g><rect x="470" y="262" width="60" height="30" rx="6" fill="#e9ecef" stroke="#adb5bd" stroke-width="2"/><circle cx="486" cy="277" r="6" fill="#ff9f1c"/><circle cx="506" cy="277" r="6" fill="#ff4d6d"/></g>` +
    filler(S, "dots") + filler(S, "dots") + `</svg>`;
}

/* ================= ADEGAN 3 — PANTAI SENJA ================= */
function sceneBeach(side) {
  const B = side === "B";
  const S = rng(seedOf("beach"));
  const umb = B ? "#4361ee" : "#e63946";
  const ballX = B ? 352 : 300;
  const shell = B ? "#2ec4b6" : "#ff9f1c";
  const sunR = B ? 26 : 36;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    skyLayer(side, S, { key: "beach", stops: [[0, "#ffb703"], [0.55, "#fb8500"], [1, "#ff6b35"]], cel: "#fff3b0", celX: 430, celY: 90, celR: sunR, celStroke: "#ffd93b", cloudN: 1, birdN: 2, kite: [180, 60, 0.9], balloon: [520, 55, 0.7] }) +
    (B ? `` : `<g fill="#fff" opacity="0.9"><ellipse cx="250" cy="50" rx="44" ry="15"/><ellipse cx="280" cy="42" rx="28" ry="12"/></g>`) +
    `<rect y="180" width="560" height="90" fill="#219ebc"/>` +
    bigWave(140, 205, 240) + bigWave(410, 232, 220) +
    `<path d="M0 250 Q140 242 280 250 T560 250" stroke="#8ecae6" stroke-width="2.5" fill="none"/>` +
    fish(200, 210, 0.8, "#ffd93b") + fish(320, 240, 0.7, "#ff9f1c", -1) +
    (B ? `` : boatBig(415, 185, 0.9)) +
    `<rect y="270" width="560" height="90" fill="#f4d58d"/>` +
    palmBig(95, 272, B ? 0.8 : 1.05) +
    umbrellaBig(185, 190, 1, umb, "#fff") +
    `<g><circle cx="${ballX}" cy="300" r="24" fill="#fff" stroke="#ccc" stroke-width="2"/>` +
    `<path d="M${ballX} 276 A24 24 0 0 1 ${ballX + 20} 288 L${ballX} 300 Z" fill="#e63946"/>` +
    `<path d="M${ballX} 276 A24 24 0 0 0 ${ballX - 20} 288 L${ballX} 300 Z" fill="#4361ee"/>` +
    `<path d="M${ballX - 20} 312 A24 24 0 0 0 ${ballX + 20} 312 L${ballX} 300 Z" fill="#ffd93b"/></g>` +
    `<g><path d="M480 310 l7 14 15 2 -11 11 3 15 -14 -7 -14 7 3 -15 -11 -11 15 -2 Z" fill="#ff6b6b"/></g>` +
    (B ? `<g><path d="M60 320 l5 10 11 1 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -1 Z" fill="#e63946"/></g>` : ``) +
    `<g transform="translate(470 250)${B ? " rotate(180)" : ""}"><ellipse cx="0" cy="0" rx="12" ry="9" fill="#e63946"/><circle cx="-14" cy="-4" r="4" fill="#e63946"/><circle cx="-14" cy="4" r="4" fill="#e63946"/><circle cx="14" cy="-4" r="4" fill="#e63946"/><circle cx="14" cy="4" r="4" fill="#e63946"/><circle cx="-5" cy="-3" r="2" fill="#222"/><circle cx="5" cy="-3" r="2" fill="#222"/></g>` +
    `<g><path d="M210 320 q10 -12 20 0 q10 -12 20 0" stroke="${shell}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="M210 330 q10 8 20 0 q10 8 20 0" stroke="${shell}" stroke-width="5" fill="none" stroke-linecap="round"/></g>` +
    `<g fill="#fff" opacity=".8"><circle cx="120" cy="300" r="4"/><circle cx="250" cy="335" r="4"/><circle cx="420" cy="330" r="4"/><circle cx="520" cy="290" r="4"/><circle cx="180" cy="285" r="3"/><circle cx="350" cy="340" r="3"/></g>` +
    `<g><rect x="380" y="300" width="46" height="34" rx="4" fill="#ff9f1c"/><path d="M380 300 h46 l-8 -14 h-30 Z" fill="#e63946"/><circle cx="403" cy="312" r="6" fill="#fff"/></g>` +
    `<g stroke="#d9a05b" stroke-width="2" fill="none" opacity=".7"><path d="M140 290 q6 4 12 0 M160 330 q6 4 12 0 M300 285 q6 4 12 0"/></g>` +
    `<g fill="#fff" opacity=".8"><circle cx="90" cy="310" r="3"/><circle cx="200" cy="290" r="3"/><circle cx="280" cy="340" r="3"/><circle cx="330" cy="290" r="3"/><circle cx="460" cy="345" r="3"/><circle cx="540" cy="330" r="3"/></g>` +
    `<g><path d="M260 305 q8 -10 16 0 q8 -10 16 0" stroke="#ff6b6b" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M260 313 q8 6 16 0 q8 6 16 0" stroke="#ff6b6b" stroke-width="4" fill="none" stroke-linecap="round"/></g>` +
    `<g><path d="M440 285 l4 8 9 1 -6 6 2 9 -9 -4 -9 4 2 -9 -6 -6 9 -1 Z" fill="#b5179e"/></g>` +
    `<g stroke="#d9a05b" stroke-width="2" fill="none" opacity=".7"><path d="M240 300 q6 4 12 0 M260 335 q6 4 12 0 M460 305 q6 4 12 0"/></g>` +
    sandcastle(462, 328, 0.85) +
    filler(S, "sand") + `</svg>`;
}

/* ================= ADEGAN 4 — PASAR PAGI ================= */
function sceneMarket(side) {
  const B = side === "B";
  const S = rng(seedOf("market"));
  const awn = B ? "#2ec4b6" : "#e63946";
  const awn3 = B ? "#ff6b6b" : "#4361ee";
  const boardTxt = B ? "BUAH" : "SAYUR";
  const banana = "#ffd93b";
  const cartX = B ? 470 : 420;
  const signH = B ? 150 : 120;
  // tenda kios (identik kecuali warna tenda kiri)
  function stall(x, y, aw, wall) {
    return `<g><rect x="${x}" y="${y}" width="120" height="110" fill="${wall}" stroke="#8b5a2b" stroke-width="3"/>` +
      `<path d="M${x - 8} ${y} h136 l-10 -26 h-116 Z" fill="${aw}"/>` +
      `<path d="M${x - 8} ${y} h136" stroke="#fff" stroke-width="2"/>` +
      `<rect x="${x}" y="${y + 60}" width="120" height="10" fill="#a67c52"/></g>`;
  }
  function fruitPile(x, y, c, n) {
    let s = "";
    for (let i = 0; i < n; i++) s += `<circle cx="${x + (i % 3) * 14 - 14}" cy="${y - Math.floor(i / 3) * 13}" r="8" fill="${c}"/>`;
    return `<g>${s}<ellipse cx="${x}" cy="${y + 6}" rx="30" ry="7" fill="#8b5a2b"/></g>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    skyLayer(side, S, { key: "market", stops: [[0, "#a8e0ff"], [1, "#fff3c4"]], cel: "#ffd93b", celX: 500, celY: 55, celR: 30, cloudN: 3, birdN: 3, balloon: [80, 60, 0.8] }) +
    `<path d="M0 210 Q140 170 280 200 T560 195 V360 H0 Z" fill="#8ac926"/>` +
    `<path d="M0 250 Q180 225 360 248 T560 245 V360 H0 Z" fill="#6a994e"/>` +
    `<path d="M0 290 Q200 270 400 292 T560 288 V360 H0 Z" fill="#c9a86a"/>` +
    stall(40, 130, awn, "#ffe8c2") + stall(210, 130, "#ff9f1c", "#e0fbfc") + stall(380, 130, awn3, "#ffe8c2") +
    `<g><rect x="52" y="96" width="96" height="22" rx="6" fill="#fff" stroke="#8b5a2b" stroke-width="2"/><text x="100" y="112" font-size="13" font-weight="900" text-anchor="middle" fill="#c1440e">BUAH SEGAR</text></g>` +
    `<g><rect x="222" y="96" width="96" height="22" rx="6" fill="#fff" stroke="#8b5a2b" stroke-width="2"/><text x="270" y="112" font-size="13" font-weight="900" text-anchor="middle" fill="#c1440e">${boardTxt}</text></g>` +
    fruitPile(80, 196, "#ff4d6d", 6) + (B ? `` : fruitPile(130, 196, "#ff4d6d", 3)) +
    fruitPile(250, 196, "#ff9f1c", 5) + (B ? `` : fruitPile(300, 196, "#2e9e44", 5)) +
    `<g><path d="${B ? "M420 196 q6 -14 12 0 q6 -14 12 0" : "M420 196 q6 -14 12 0 q6 -14 12 0 q6 -14 12 0"}" stroke="${banana}" stroke-width="7" fill="none" stroke-linecap="round"/></g>` +
    fruitPile(450, 196, "#b5179e", 4) +
    `<g><rect x="60" y="240" width="90" height="70" rx="8" fill="#8b5a2b"/><rect x="60" y="240" width="90" height="10" fill="#a67c52"/>` +
    `<circle cx="80" cy="268" r="10" fill="#ff4d6d"/><circle cx="105" cy="268" r="10" fill="#ffd93b"/><circle cx="130" cy="268" r="10" fill="#2e9e44"/></g>` +
    `<g transform="translate(${cartX} 300)"><circle cx="0" cy="0" r="12" fill="#333"/><circle cx="40" cy="0" r="12" fill="#333"/><path d="M-14 -30 h70 l-8 26 h-54 Z" fill="#c0c0c0" stroke="#666" stroke-width="2"/><rect x="-16" y="-44" width="60" height="14" rx="4" fill="#ff9f1c"/></g>` +
    (B ? `<g><circle cx="520" cy="120" r="16" fill="#ff6b6b"/><path d="M520 136 v-16 M512 112 q8 -10 16 0" stroke="#333" stroke-width="2" fill="none"/></g>` : ``) +
    `<g><circle cx="180" cy="320" r="12" fill="#ff9f1c"/><circle cx="172" cy="318" r="2" fill="#222"/><circle cx="188" cy="318" r="2" fill="#222"/><path d="M176 326 q4 3 8 0" stroke="#222" stroke-width="2" fill="none"/><path d="M192 312 l10 -6 M192 312 l10 2" stroke="#ff9f1c" stroke-width="3" stroke-linecap="round"/></g>` +
    `<g><rect x="300" y="280" width="14" height="${signH - 100}" fill="#8b5a2b"/><rect x="272" y="238" width="70" height="34" rx="6" fill="#fff" stroke="#8b5a2b" stroke-width="2"/><text x="307" y="260" font-size="13" font-weight="900" text-anchor="middle" fill="#2b2118">Rp 5rb</text></g>` +
    butterfly(200, 90, "#4361ee", 0.8) + butterfly(340, 70, "#ff9f1c", 0.7) +
    meadow(S, 315, 350, 8, ["#fff", "#ffd93b", "#ff4d6d"]) +
    `</svg>`;
}

/* ================= ADEGAN 5 — HUTAN HUJAN ================= */
function sceneForest(side) {
  const B = side === "B";
  const S = rng(seedOf("forest"));
  const mushC = B ? "#4361ee" : "#e63946";
  const flowerS = B ? 1.6 : 1;
  const sunR = B ? 18 : 26;
  const birdX = B ? 420 : 350;
  // pepohonan latar berlapis
  let back = "";
  for (let i = 0; i < 7; i++) back += tree(40 + i * 80 + S() * 20, 210 + S() * 20, 1.6 + S() * 0.5, "#1b7a3d", "#228b45");
  let vines = "";
  for (let i = 0; i < 5; i++) {
    const x = 60 + i * 110;
    vines += `<path d="M${x} 0 q10 40 -4 80 q-12 40 4 80" stroke="#2e9e44" stroke-width="3" fill="none"/><circle cx="${x - 2}" cy="60" r="5" fill="#37b24d"/><circle cx="${x + 4}" cy="120" r="5" fill="#37b24d"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    gradDef(`sky${side}forest`, [[0, "#b8e986"], [0.6, "#7ec850"], [1, "#4a7c2e"]]) +
    `<rect width="560" height="360" fill="url(#sky${side}forest)"/>` +
    `<circle cx="480" cy="55" r="${sunR}" fill="#fff8c4" opacity=".9"/>` +
    cloud(120, 45, 0.8, 0.8) + cloud(330, 35, 0.7, 0.8) + back + vines +
    `<path d="M0 300 Q180 270 360 298 T560 295 V360 H0 Z" fill="#3d7a2a"/>` +
    `<path d="M0 330 Q200 310 400 332 T560 328 V360 H0 Z" fill="#2c5d1f"/>` +
    `<path d="M180 360 Q240 300 300 280 Q340 300 380 360 Z" fill="#7cc4ea" opacity=".85"/>` +
    `<path d="M200 340 q20 -8 40 0 M240 320 q16 -6 32 0" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>` +
    tree(90, 300, 1.3, "#2e9e44", "#37b24d", B ? null : "#ff6b6b") + tree(480, 310, 1.5, "#1b7a3d", "#2e9e44") +
    bush(200, 320, 1.2) + bush(330, 325, 1) + bush(30, 330, 1) + bush(540, 330, 0.9) +
    mush(150, 330, 1.1, mushC) + mush(170, 334, 0.8, "#ff9f1c") + (B ? `` : mush(420, 332, 0.9)) +
    (B ? `` : `<g transform="translate(280 315)"><ellipse cx="0" cy="0" rx="14" ry="10" fill="#2e9e44"/><circle cx="-14" cy="-8" r="9" fill="#2e9e44"/><circle cx="10" cy="-6" r="2" fill="#222"/><circle cx="17" cy="-6" r="2" fill="#222"/><path d="M-8 8 q8 5 16 0" stroke="#1b7a3d" stroke-width="2" fill="none"/></g>`) +
    `<g transform="translate(${flowerS > 1 ? 240 : 240} 290) scale(${flowerS})"><circle r="9" fill="#ff4d6d"/><circle cx="-8" cy="6" r="6" fill="#ff4d6d"/><circle cx="8" cy="6" r="6" fill="#ff4d6d"/><circle r="4" fill="#ffd93b"/></g>` +
    flower(120, 310, "#fff") + flower(360, 305, "#b5179e") + flower(500, 300, "#ff9f1c") + flower(60, 300, "#ff4d6d") +
    (B ? `<g fill="#ffd93b"><circle cx="200" cy="120" r="3"/><circle cx="260" cy="90" r="3"/><circle cx="320" cy="130" r="3"/><circle cx="380" cy="100" r="3"/></g>` : ``) +
    `<g fill="#ffd93b" opacity=".85"><circle cx="150" cy="150" r="2.5"/><circle cx="230" cy="180" r="2.5"/><circle cx="300" cy="150" r="2.5"/><circle cx="450" cy="170" r="2.5"/></g>` +
    bird(birdX, 80, 1, "#1b4332") + bird(120, 60, 0.8, "#1b4332") +
    butterfly(300, 200, "#ff9f1c") + butterfly(420, 220, "#b5179e", 0.8) +
    (B ? `` : `<g><path d="M200 250 q10 -8 20 0 q10 -8 20 0" stroke="#2e9e44" stroke-width="3" fill="none"/><path d="M200 262 q10 -8 20 0 q10 -8 20 0" stroke="#2e9e44" stroke-width="3" fill="none"/></g>`) +
    rock(250, 345, 1) + rock(390, 348, 0.8) + (B ? rock(320, 345, 0.8) : ``) + grassTuft(180, 345, 1.2) + grassTuft(440, 340, 1) +
    `</svg>`;
}

/* ================= ADEGAN 6 — KOTA MALAM ================= */
function sceneCity(side) {
  const B = side === "B";
  const S = rng(seedOf("city"));
  const lampC = B ? "#ff4d6d" : "#ffd93b";
  const carX = 340;
  const moonR = B ? 20 : 30;
  const pC = B ? "#2ec4b6" : "#4361ee";
  // gedung-gedung dengan jendela menyala
  function building(x, w, h, c) {
    let win = "";
    const rows = Math.floor(h / 34), cols = Math.floor(w / 26);
    for (let r = 0; r < rows; r++) for (let cc = 0; cc < cols; cc++) {
      const lit = S() < 0.65;
      win += `<rect x="${x + 8 + cc * 26}" y="${360 - h + 14 + r * 34}" width="14" height="18" fill="${lit ? "#ffd93b" : "#2b3a67"}"/>`;
    }
    return `<rect x="${x}" y="${360 - h}" width="${w}" height="${h}" fill="${c}"/>${win}`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    gradDef(`sky${side}city`, [[0, "#0d1b3e"], [0.6, "#1d2b53"], [1, "#3a2b5c"]]) +
    `<rect width="560" height="360" fill="url(#sky${side}city)"/>` +
    `<circle cx="470" cy="55" r="${moonR}" fill="#f8f9fa"/><circle cx="462" cy="50" r="5" fill="#e9ecef"/><circle cx="476" cy="62" r="3.5" fill="#e9ecef"/>` +
    (() => { let s = ""; for (let i = 0; i < 26; i++) s += sparkle(20 + S() * 520, 10 + S() * 140, 0.4 + S() * 0.6); return s; })() +
    /* v5: isi langit malam — awan gelap + pesawat melintas + bintang besar */
    `<g fill="#46587a" opacity=".92"><ellipse cx="320" cy="45" rx="46" ry="14"/><ellipse cx="348" cy="38" rx="30" ry="11"/><ellipse cx="296" cy="48" rx="26" ry="10"/><ellipse cx="330" cy="52" rx="20" ry="8" fill="#5a6b8a"/></g>` +
    `<g fill="#46587a" opacity=".88"><ellipse cx="420" cy="85" rx="38" ry="12"/><ellipse cx="442" cy="79" rx="24" ry="9"/><ellipse cx="402" cy="88" rx="20" ry="8"/></g>` +
    plane(340, 112, 0.7, "#ff9f1c") +
    `<g fill="#46587a" opacity=".92"><ellipse cx="90" cy="55" rx="42" ry="13"/><ellipse cx="116" cy="48" rx="28" ry="10"/><ellipse cx="68" cy="58" rx="24" ry="9"/></g>` +
    star4(40, 30, 0.9, "#fff") + star4(100, 90, 0.8, "#fff") + star4(60, 120, 0.9, "#ffd93b") + star4(150, 40, 0.7, "#fff") +
    star4(300, 20, 1, "#fff") + star4(380, 30, 0.8, "#fff") + star4(430, 40, 1, "#ffd93b") + star4(290, 90, 0.7, "#fff") + star4(360, 70, 0.9, "#fff") + star4(250, 55, 0.7, "#fff") +
    (B ? `<g fill="#fff"><circle cx="120" cy="40" r="3"/><circle cx="200" cy="70" r="2.5"/><circle cx="300" cy="30" r="3"/><circle cx="380" cy="55" r="2.5"/></g>` : ``) +
    building(20, 90, 200, "#232a4a") + building(120, 70, 260, "#2b355e") + building(200, 100, 170, "#1e2745") +
    building(310, 80, 240, "#2b355e") + building(400, 70, 180, "#232a4a") + building(480, 60, 230, "#1e2745") +
    (B ? `` : `<g><rect x="225" y="130" width="50" height="30" fill="#ff9f1c"/><circle cx="250" cy="145" r="8" fill="#fff"/></g>`) +
    `<rect y="300" width="560" height="60" fill="#3a3a3a"/>` +
    `<rect y="300" width="560" height="4" fill="#555"/>` +
    `<line x1="0" y1="330" x2="560" y2="330" stroke="#ffd93b" stroke-width="3" stroke-dasharray="24 18"/>` +
    `<g><rect x="90" y="250" width="8" height="55" fill="#222"/><circle cx="94" cy="244" r="14" fill="${lampC}"/><circle cx="94" cy="244" r="20" fill="${lampC}" opacity=".25"/></g>` +
    (B ? `` : `<g><rect x="470" y="250" width="8" height="55" fill="#222"/><circle cx="474" cy="244" r="14" fill="#ffd93b"/><circle cx="474" cy="244" r="20" fill="#ffd93b" opacity=".25"/></g>`) +
    (B ? `` : `<ellipse cx="${carX}" cy="322" rx="44" ry="6" fill="#000" opacity=".3"/>`) +
    `<g transform="translate(${carX} 315)"><rect x="-34" y="-16" width="68" height="18" rx="8" fill="#e63946"/><path d="M-22 -16 L-14 -28 h28 l10 12 Z" fill="#e63946"/><rect x="-18" y="-26" width="16" height="12" fill="#bde0fe"/><rect x="4" y="-26" width="16" height="12" fill="#bde0fe"/><circle cx="-20" cy="4" r="9" fill="#222"/><circle cx="20" cy="4" r="9" fill="#222"/><circle cx="-20" cy="4" r="4" fill="#888"/><circle cx="20" cy="4" r="4" fill="#888"/><circle cx="34" cy="-8" r="4" fill="#ffd93b"/></g>` +
    `<g><rect x="150" y="270" width="10" height="36" fill="#222"/><rect x="138" y="238" width="34" height="34" rx="6" fill="#333"/><circle cx="155" cy="249" r="7" fill="${B ? "#2ec4b6" : "#e63946"}"/><circle cx="155" cy="262" r="7" fill="#ffd93b"/></g>` +
    `<g><rect x="520" y="280" width="24" height="26" rx="4" fill="${pC}"/><text x="532" y="298" font-size="14" font-weight="900" text-anchor="middle" fill="#fff">P</text></g>` +
    (B ? `<g><circle cx="430" cy="292" r="6" fill="#ff9f1c"/><rect x="426" y="298" width="8" height="14" fill="#4361ee"/></g>` : ``) +
    `<g><circle cx="230" cy="300" r="6" fill="#ffb703"/><rect x="226" y="300" width="8" height="14" fill="#4361ee"/><circle cx="250" cy="302" r="5" fill="#ff9f1c"/><rect x="246" y="302" width="8" height="12" fill="#e63946"/></g>` +
    `<g><rect x="60" y="185" width="60" height="30" rx="4" fill="${B ? "#4361ee" : "#ff6b35"}"/><text x="90" y="205" font-size="12" font-weight="900" text-anchor="middle" fill="#fff">KOPI 24J</text></g>` +
    `</svg>`;
}

/* ================= ADEGAN 7 — LUAR ANGKASA ================= */
function sceneSpace(side) {
  const B = side === "B";
  const S = rng(seedOf("space"));
  const planetC = B ? "#2ec4b6" : "#ff6b6b";
  const satX = 385;
  const rocketY = B ? 120 : 150;
  const nebC = B ? "#4361ee" : "#8ecae6";
  const moonR = B ? 12 : 18;
  let stars = "";
  for (let i = 0; i < 40; i++) stars += sparkle(15 + S() * 530, 10 + S() * 330, 0.35 + S() * 0.7, S() < 0.7 ? "#fff" : "#ffd93b");
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    gradDef(`sky${side}space`, [[0, "#050510"], [0.6, "#0d1b3e"], [1, "#1d2b53"]]) +
    `<rect width="560" height="360" fill="url(#sky${side}space)"/>` + stars +
    (B ? `<g fill="#fff"><circle cx="100" cy="60" r="3"/><circle cx="180" cy="120" r="2.5"/><circle cx="480" cy="90" r="3"/><circle cx="300" cy="40" r="2.5"/></g>` : ``) +
    `<g><ellipse cx="150" cy="55" rx="100" ry="28" fill="#8ecae6" opacity=".45"/><ellipse cx="150" cy="55" rx="62" ry="16" fill="#fff" opacity=".35"/><ellipse cx="150" cy="53" rx="30" ry="8" fill="#ffd93b" opacity=".4"/></g>` +
    `<g><ellipse cx="430" cy="310" rx="110" ry="30" fill="#b5179e" opacity=".4"/><ellipse cx="430" cy="310" rx="66" ry="17" fill="#fff" opacity=".3"/><ellipse cx="430" cy="308" rx="34" ry="9" fill="#ff9f1c" opacity=".4"/></g>` +
    `<g><ellipse cx="120" cy="180" rx="90" ry="26" fill="#4361ee" opacity=".45"/><ellipse cx="120" cy="180" rx="54" ry="14" fill="#fff" opacity=".3"/><ellipse cx="120" cy="178" rx="26" ry="7" fill="#2ec4b6" opacity=".4"/></g>` +
    `<g><circle cx="110" cy="280" r="55" fill="#219ebc"/><path d="M70 260 Q110 235 150 260 Q130 285 110 285 Q90 285 70 260" fill="#2a9d8f" opacity=".7"/><path d="M75 300 Q110 285 145 300 Q120 320 100 315 Q85 312 75 300" fill="#2a9d8f" opacity=".7"/></g>` +
    (B ? `<path d="M80 265 q14 -8 28 0 q-10 8 -14 10 q-8 -2 -14 -10" fill="#fff" opacity=".8"/>` : ``) +
    `<g><circle cx="470" cy="70" r="26" fill="${planetC}"/><ellipse cx="470" cy="70" rx="40" ry="10" fill="none" stroke="#ffd93b" stroke-width="3" transform="rotate(-20 470 70)"/></g>` +
    `<g transform="translate(280 ${rocketY})"><path d="M0 -34 Q14 -10 12 14 L-12 14 Q-14 -10 0 -34" fill="#fff" stroke="#ccc" stroke-width="2"/><circle cx="0" cy="-6" r="8" fill="#bde0fe" stroke="#4361ee" stroke-width="2"/><path d="M-12 8 L-24 22 L-12 16 Z" fill="#e63946"/><path d="M12 8 L24 22 L12 16 Z" fill="#e63946"/><path d="M-6 14 Q0 34 6 14 Z" fill="#ff9f1c"/><path d="M-3 14 Q0 26 3 14 Z" fill="#ffd93b"/></g>` +
    (B ? `` : `<g transform="translate(180 200)"><circle cx="0" cy="0" r="14" fill="#fff"/><rect x="-18" y="-6" width="10" height="12" rx="3" fill="#4361ee"/><rect x="8" y="-6" width="10" height="12" rx="3" fill="#4361ee"/><circle cx="-5" cy="-2" r="3" fill="#222"/><circle cx="5" cy="-2" r="3" fill="#222"/><path d="M-4 6 q4 3 8 0" stroke="#222" stroke-width="2" fill="none"/><path d="M-4 14 q-6 10 -2 16 M4 14 q6 10 2 16" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`) +
    `<g transform="translate(${satX} 220)${B ? " rotate(180)" : ""}"><rect x="-16" y="-8" width="32" height="16" rx="3" fill="#c0c0c0"/><rect x="-34" y="-5" width="16" height="10" fill="#4361ee"/><rect x="18" y="-5" width="16" height="10" fill="#4361ee"/><circle cx="0" cy="-14" r="4" fill="#ff9f1c"/></g>` +
    `<g><circle cx="520" cy="300" r="${moonR}" fill="#e9ecef"/><circle cx="514" cy="296" r="4" fill="#ccc"/><circle cx="526" cy="304" r="3" fill="#ccc"/></g>` +
    (B ? `<g><circle cx="60" cy="120" r="12" fill="#ff9f1c"/><ellipse cx="60" cy="120" rx="20" ry="5" fill="none" stroke="#ffd93b" stroke-width="2" transform="rotate(-15 60 120)"/></g>` : ``) +
    `<g><ellipse cx="60" cy="330" rx="40" ry="8" fill="${nebC}" opacity=".5"/><ellipse cx="60" cy="330" rx="24" ry="5" fill="#fff" opacity=".5"/></g>` +
    /* v5: isi pita kosong kiri-tengah — nebula + planet kecil + komet + asteroid */
    `<g><ellipse cx="150" cy="120" rx="90" ry="26" fill="#4361ee" opacity=".45"/><ellipse cx="150" cy="120" rx="54" ry="14" fill="#fff" opacity=".3"/><ellipse cx="150" cy="118" rx="26" ry="7" fill="#2ec4b6" opacity=".4"/></g>` +
    `<g><circle cx="225" cy="130" r="14" fill="#ff9f1c"/><ellipse cx="225" cy="130" rx="24" ry="6" fill="none" stroke="#ffd93b" stroke-width="2" transform="rotate(-15 225 130)"/></g>` +
    `<g><ellipse cx="360" cy="110" rx="80" ry="22" fill="#8ecae6" opacity=".4"/><ellipse cx="360" cy="110" rx="48" ry="12" fill="#fff" opacity=".3"/><ellipse cx="360" cy="108" rx="22" ry="6" fill="#ffd93b" opacity=".35"/></g>` +
    star4(320, 40, 0.9, "#fff") + star4(380, 60, 1, "#ffd93b") + star4(340, 160, 0.8, "#fff") + star4(400, 140, 0.9, "#fff") + star4(420, 90, 0.7, "#fff") +
    `<g fill="#9c9c9c"><circle cx="320" cy="180" r="5"/><circle cx="380" cy="190" r="4"/><circle cx="350" cy="70" r="4"/></g>` +
    `<g><circle cx="260" cy="300" r="28" fill="#2ec4b6"/><ellipse cx="260" cy="300" rx="44" ry="12" fill="none" stroke="#ffd93b" stroke-width="3" transform="rotate(-15 260 300)"/><circle cx="300" cy="268" r="8" fill="#e9ecef"/><path d="M244 288 q16 -8 32 0" stroke="#1b7a3d" stroke-width="2" fill="none" opacity=".7"/></g>` +
    `<g fill="#9c9c9c"><circle cx="220" cy="260" r="5"/><circle cx="290" cy="230" r="4"/><circle cx="320" cy="330" r="5"/></g>` +
    `<g><circle cx="480" cy="180" r="7" fill="#fff"/><path d="M480 180 L440 205 M480 180 L452 152" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/></g>` +
    `<g fill="#9c9c9c"><circle cx="60" cy="150" r="5"/><circle cx="110" cy="155" r="4"/><circle cx="170" cy="150" r="6"/><circle cx="240" cy="155" r="4"/><circle cx="90" cy="90" r="4"/></g>` +
    filler(S, "dots") + filler(S, "dots") + `</svg>`;
}

/* ================= ADEGAN 8 — PERPUSTAKAAN ================= */
function sceneLibrary(side) {
  const B = side === "B";
  const S = rng(seedOf("library"));
  const globeC = "#219ebc";
  const lampX = B ? 400 : 350;
  const ladderH = B ? 190 : 150;
  const clkX = B ? 78 : 84, clkY = B ? 48 : 66;
  // rak buku padat
  function shelf(y, x0, x1) {
    let books = "";
    let x = x0;
    while (x < x1 - 14) {
      const w = 12 + S() * 8, h = 34 + S() * 14, c = pick(S, ["#e63946", "#4361ee", "#2ec4b6", "#ff9f1c", "#b5179e", "#2e9e44"]);
      books += `<rect x="${x.toFixed(0)}" y="${(y - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${c}"/><rect x="${x.toFixed(0)}" y="${(y - h + 5).toFixed(0)}" width="${w.toFixed(0)}" height="3" fill="#fff" opacity=".5"/>`;
      x += w + 2;
    }
    return books + `<rect x="${x0 - 6}" y="${y}" width="${x1 - x0 + 12}" height="8" fill="#8b5a2b"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    `<rect width="560" height="360" fill="#f4d58d"/>` +
    `<rect width="560" height="360" fill="#e8c07a" opacity=".4"/>` +
    `<g><rect x="380" y="20" width="130" height="90" fill="#bde0fe" stroke="#8b5a2b" stroke-width="5"/><circle cx="445" cy="55" r="${B ? 10 : 16}" fill="#ffd93b"/><path d="M390 95 Q445 75 505 95" stroke="#7ec850" stroke-width="4" fill="none"/></g>` +
    (B ? `<g fill="#fff" opacity=".9"><ellipse cx="495" cy="95" rx="14" ry="6"/><ellipse cx="484" cy="90" rx="9" ry="5"/></g>` : ``) +
    shelf(110, 30, 340) + shelf(190, 30, 340) + shelf(270, 30, 340) +
    `<g><rect x="360" y="130" width="14" height="${ladderH}" fill="#a67c52" transform="rotate(8 367 130)"/><rect x="388" y="130" width="14" height="${ladderH}" fill="#a67c52" transform="rotate(8 395 130)"/>` +
    `<line x1="366" y1="180" x2="396" y2="184" stroke="#8b5a2b" stroke-width="4"/><line x1="372" y1="230" x2="402" y2="234" stroke="#8b5a2b" stroke-width="4"/></g>` +
    (B ? `` : `<g><rect x="150" y="120" width="16" height="42" fill="#ffd93b"/><rect x="150" y="126" width="16" height="3" fill="#c1440e"/></g>`) +
    `<g><rect x="40" y="300" width="480" height="60" fill="#8b5a2b"/><rect x="40" y="300" width="480" height="8" fill="#a67c52"/>` +
    `<ellipse cx="280" cy="330" rx="160" ry="16" fill="#b5179e" opacity=".8"/><ellipse cx="280" cy="330" rx="120" ry="10" fill="#e63946" opacity=".6"/></g>` +
    `<g><rect x="120" y="290" width="160" height="12" fill="#6b4423"/><rect x="130" y="302" width="10" height="34" fill="#6b4423"/><rect x="260" y="302" width="10" height="34" fill="#6b4423"/>` +
    `<rect x="150" y="268" width="40" height="22" rx="3" fill="#fff" stroke="#ccc" stroke-width="2"/><rect x="200" y="268" width="40" height="22" rx="3" fill="${B ? "#2ec4b6" : "#ff9f1c"}" stroke="#ccc" stroke-width="2"/>` +
    `<path d="M155 280 h30 M205 280 h30" stroke="#999" stroke-width="2"/></g>` +
    `<g><circle cx="${lampX}" cy="270" r="18" fill="${B ? "#ff4d6d" : "#ffd93b"}"/><path d="M${lampX} 288 v20 M${lampX - 14} 308 h28" stroke="#333" stroke-width="4"/><circle cx="${lampX}" cy="270" r="24" fill="#ffd93b" opacity=".2"/></g>` +
    `<g>${B ? `<ellipse cx="470" cy="285" rx="24" ry="14" fill="${globeC}"/>` : `<circle cx="470" cy="285" r="16" fill="${globeC}"/>`}<path d="M458 278 q12 -8 24 0 q-6 10 -12 12 q-8 -4 -12 -12" fill="#2e9e44"/><path d="M462 292 q8 6 16 0" stroke="#2e9e44" stroke-width="3" fill="none"/><rect x="466" y="300" width="8" height="10" fill="#8b5a2b"/><ellipse cx="470" cy="312" rx="14" ry="4" fill="#6b4423"/></g>` +
    (B ? `<g><ellipse cx="90" cy="330" rx="22" ry="10" fill="#ff9f1c"/><circle cx="78" cy="318" r="11" fill="#ff9f1c"/><path d="M68 310 l-6 -8 M88 310 l6 -8" stroke="#ff9f1c" stroke-width="3" stroke-linecap="round"/><circle cx="74" cy="316" r="2" fill="#222"/><circle cx="82" cy="316" r="2" fill="#222"/></g>` : ``) +
    `<g><circle cx="70" cy="60" r="26" fill="#fff" stroke="#8b5a2b" stroke-width="3"/><line x1="70" y1="60" x2="70" y2="42" stroke="#222" stroke-width="2.5"/><line x1="70" y1="60" x2="${clkX}" y2="${clkY}" stroke="#222" stroke-width="2.5"/><circle cx="70" cy="60" r="2.5" fill="#222"/></g>` +
    (B ? `` : `<g><rect x="520" y="120" width="26" height="40" rx="4" fill="#2e9e44"/><path d="M528 120 q-4 -14 4 -18 M534 120 q4 -12 12 -14" stroke="#2e9e44" stroke-width="3" fill="none"/></g>`) +
    filler(S, "dots") + `</svg>`;
}

/* ================= ADEGAN 9 — DANAU TENANG ================= */
function sceneLake(side) {
  const B = side === "B";
  const S = rng(seedOf("lake"));
  const flowerC = B ? "#ff9f1c" : "#ff4d6d";
  const boatX = B ? 380 : 320;
  const sunR = B ? 22 : 30;
  // pegunungan latar
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    skyLayer(side, S, { key: "lake", stops: [[0, "#8ecae6"], [0.6, "#cfeeff"], [1, "#e0fbfc"]], cel: "#ffd93b", celX: 80, celY: 55, celR: sunR, cloudN: 3, birdN: 3, kite: [480, 55, 0.8] }) +
    `<path d="M0 180 L90 90 L160 170 L240 70 L330 180 Z" fill="#6a994e"/>` +
    `<path d="M240 70 L262 100 L240 108 L218 100 Z" fill="#fff"/>` +
    `<path d="M90 90 L108 116 L90 122 L72 116 Z" fill="#fff"/>` +
    `<path d="M300 180 L400 100 L480 180 Z" fill="#588157"/>` +
    `<rect y="180" width="560" height="120" fill="#219ebc"/>` +
    `<path d="M0 200 Q140 192 280 200 T560 200" stroke="#8ecae6" stroke-width="3" fill="none" opacity=".8"/>` +
    `<path d="M0 240 Q160 230 320 240 T560 240" stroke="#8ecae6" stroke-width="3" fill="none" opacity=".8"/>` +
    `<path d="M0 270 Q140 262 280 270 T560 270" stroke="#8ecae6" stroke-width="2.5" fill="none" opacity=".7"/>` +
    `<g><path d="M${boatX - 40} 210 L${boatX + 40} 210 L${boatX + 28} 226 L${boatX - 28} 226 Z" fill="#8b5a2b"/><rect x="${boatX - 3}" y="170" width="5" height="42" fill="#6b4423"/><path d="M${boatX} 172 L${boatX} 206 L${boatX + 26} 206 Z" fill="#fff"/><path d="M${boatX} 176 L${boatX} 204 L${boatX - 18} 204 Z" fill="#ff9f1c"/></g>` +
    (B ? `` : `<g><ellipse cx="150" cy="215" rx="16" ry="10" fill="#fff"/><circle cx="164" cy="206" r="8" fill="#fff"/><circle cx="166" cy="204" r="1.5" fill="#222"/><path d="M172 206 l8 2 -8 3 Z" fill="#ff9f1c"/><path d="M140 220 q8 4 16 0" stroke="#8ecae6" stroke-width="2" fill="none"/></g>`) +
    (B ? `` : `<g><ellipse cx="220" cy="250" rx="14" ry="9" fill="#fff"/><circle cx="232" cy="242" r="7" fill="#fff"/><circle cx="234" cy="240" r="1.5" fill="#222"/><path d="M239 242 l7 2 -7 3 Z" fill="#ff9f1c"/></g>`) +
    (B ? `<g><path d="M120 260 q8 -10 0 -18 q-8 8 0 18" fill="#4361ee"/><path d="M120 242 q-6 -6 -2 -12" stroke="#8ecae6" stroke-width="2" fill="none"/></g>` : ``) +
    `<rect y="300" width="560" height="60" fill="#588157"/>` +
    `<path d="M0 300 Q140 292 280 300 T560 300" stroke="#7fb069" stroke-width="3" fill="none"/>` +
    `<g><path d="M60 300 q-4 -26 4 -40 M64 300 q2 -24 10 -36 M68 300 q8 -20 16 -30" stroke="#2e9e44" stroke-width="3" fill="none"/>` + (B ? `` : `<path d="M500 300 q-4 -26 4 -40 M504 300 q2 -24 10 -36 M508 300 q8 -20 16 -30" stroke="#2e9e44" stroke-width="3" fill="none"/>`) + `</g>` +
    `<g><circle cx="40" cy="320" r="10" fill="${flowerC}"/><circle cx="32" cy="326" r="6" fill="${flowerC}"/><circle cx="48" cy="326" r="6" fill="${flowerC}"/><circle cx="40" cy="320" r="4" fill="#ffd93b"/></g>` +
    flower(90, 330, "#fff") + flower(460, 325, "#b5179e") + flower(520, 335, "#ff9f1c") + flower(200, 335, flowerC) +
    (B ? `` : `<g fill="#fff" opacity="0.9"><ellipse cx="440" cy="45" rx="38" ry="13"/><ellipse cx="468" cy="38" rx="24" ry="10"/></g>`) +
    rock(150, 345, 1) + rock(350, 348, 0.9) + (B ? rock(300, 345, 0.8) : ``) + grassTuft(260, 340, 1.1) + grassTuft(420, 342, 1) +
    fish(450, 255, 0.7, "#ff9f1c") + fish(90, 285, 0.6, "#ffd93b", -1) +
    `</svg>`;
}

/* ================= ADEGAN 10 — PETERNAKAN ================= */
function sceneFarm(side) {
  const B = side === "B";
  const S = rng(seedOf("farm"));
  const windR = B ? 22 : 34;
  const sunX = B ? 320 : 280;
  const cowSpot = "#222";
  const bwinC = B ? "#ff9f1c" : "#bde0fe";
  const doorC = B ? "#2ec4b6" : "#8b5a2b";
  const bflyC = B ? "#4361ee" : "#ff9f1c";
  // lumbung
  const barn = `<g><path d="M60 200 L110 150 L160 200 Z" fill="#a4133c"/><rect x="60" y="200" width="100" height="80" fill="#c1440e"/><rect x="95" y="230" width="30" height="50" fill="${doorC}"/><path d="M95 230 L125 280 M125 230 L95 280" stroke="#6b4423" stroke-width="3"/><rect x="75" y="212" width="18" height="18" fill="${bwinC}"/><rect x="127" y="212" width="18" height="18" fill="#bde0fe"/></g>`;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    skyLayer(side, S, { key: "farm", stops: [[0, "#7ec8f7"], [1, "#fff3c4"]], cel: "#ffd93b", celX: sunX, celY: 55, celR: 32, cloudN: 3, birdN: 3, kite: [180, 60, 0.9], balloon: [440, 60, 0.7] }) +
    `<path d="M0 230 Q140 200 280 225 T560 220 V360 H0 Z" fill="#8ac926"/>` +
    `<path d="M0 280 Q180 255 360 280 T560 275 V360 H0 Z" fill="#6a994e"/>` +
    `<path d="M0 320 Q200 300 400 322 T560 318 V360 H0 Z" fill="#588157"/>` +
    bigHill(300, 175, 340, 70, "#7ec850", "#5cb531") + bigBush(240, 200, 1.3) + bigGrass(370, 205, 1.3) +
    barn +
    `<g transform="translate(500 200)"><rect x="-4" y="-40" width="8" height="80" fill="#8b5a2b"/><circle cx="0" cy="-46" r="${windR}" fill="none" stroke="#6b4423" stroke-width="3"/><path d="M0 -46 L0 ${-46 - windR} M0 -46 L${windR} -46 M0 -46 L0 ${-46 + windR} M0 -46 L${-windR} -46" stroke="#6b4423" stroke-width="3"/><circle cx="0" cy="-46" r="5" fill="#e63946"/></g>` +
    `<g><ellipse cx="240" cy="300" rx="26" ry="16" fill="#fff"/><circle cx="262" cy="288" r="12" fill="#fff"/><circle cx="266" cy="286" r="2" fill="#222"/><path d="M272 288 l8 3 -8 3 Z" fill="#ff9f1c"/><rect x="226" y="312" width="6" height="12" fill="#fff"/><rect x="244" y="312" width="6" height="12" fill="#fff"/><ellipse cx="240" cy="298" rx="10" ry="7" fill="${cowSpot}"/>${B ? `<ellipse cx="252" cy="306" rx="6" ry="4" fill="#222"/>` : ""}</g>` +
    `<g><ellipse cx="330" cy="330" rx="18" ry="12" fill="#ff8fa3"/><circle cx="346" cy="322" r="9" fill="#ff8fa3"/><path d="M340 314 l-4 -6 M348 314 l4 -6" stroke="#ff8fa3" stroke-width="3" stroke-linecap="round"/><circle cx="350" cy="322" r="4" fill="#e63946"/><circle cx="343" cy="320" r="1.5" fill="#222"/></g>` +
    (B ? `` : `<g><ellipse cx="150" cy="330" rx="10" ry="8" fill="#fff"/><circle cx="158" cy="324" r="6" fill="#fff"/><path d="M162 318 l-3 -5 M158 318 l-3 -5" stroke="#e63946" stroke-width="2"/><circle cx="160" cy="322" r="2" fill="#e63946"/><path d="M144 334 l-6 4 M144 334 l-6 -2" stroke="#ff9f1c" stroke-width="2"/></g>`) +
    `<g><path d="M380 330 q14 -18 28 0 q14 -18 28 0" stroke="#ffd93b" stroke-width="4" fill="none"/><circle cx="394" cy="318" r="12" fill="#ffd93b"/><circle cx="394" cy="318" r="5" fill="#8b5a2b"/>` + (B ? `` : `<circle cx="422" cy="318" r="12" fill="#ffd93b"/><circle cx="422" cy="318" r="5" fill="#8b5a2b"/>`) + `</g>` +
    (B ? `<g><ellipse cx="90" cy="290" rx="18" ry="12" fill="#e8d8a8"/><path d="M78 282 q12 -10 24 0" stroke="#c9b078" stroke-width="3" fill="none"/><path d="M78 292 q12 -10 24 0" stroke="#c9b078" stroke-width="3" fill="none"/></g>` : ``) +
    `<g><path d="M0 260 h560" stroke="#fff" stroke-width="4"/><path d="M0 272 h560" stroke="#fff" stroke-width="4"/>` +
    `<line x1="40" y1="250" x2="40" y2="285" stroke="#8b5a2b" stroke-width="4"/><line x1="140" y1="250" x2="140" y2="285" stroke="#8b5a2b" stroke-width="4"/><line x1="240" y1="250" x2="240" y2="285" stroke="#8b5a2b" stroke-width="4"/>` + (B ? `` : `<line x1="340" y1="250" x2="340" y2="285" stroke="#8b5a2b" stroke-width="4"/>`) + `<line x1="440" y1="250" x2="440" y2="285" stroke="#8b5a2b" stroke-width="4"/><line x1="530" y1="250" x2="530" y2="285" stroke="#8b5a2b" stroke-width="4"/></g>` +
    meadow(S, 290, 350, 10, ["#fff", "#ffd93b", "#ff4d6d"]) +
    butterfly(200, 130, "#4361ee", 0.8) + butterfly(420, 110, bflyC, 0.7) +
    `</svg>`;
}

/* ================= ADEGAN 11 — STASIUN KERETA ================= */
function sceneStation(side) {
  const B = side === "B";
  const S = rng(seedOf("station"));
  const trainC = B ? "#2ec4b6" : "#e63946";
  const signC = B ? "#ff9f1c" : "#4361ee";
  const pigeonX = B ? 420 : 360;
  const lampR = B ? 8 : 12;
  const clkY = B ? 48 : 66;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    skyLayer(side, S, { key: "station", stops: [[0, "#a8e0ff"], [1, "#ffe8c2"]], cel: "#ffd93b", celX: 500, celY: 50, celR: 28, cloudN: 3, birdN: 2, plane: [150, 55, 0.9] }) +
    `<rect x="0" y="120" width="560" height="90" fill="#e9ecef"/>` +
    `<rect x="0" y="120" width="560" height="10" fill="#adb5bd"/>` +
    `<g><rect x="200" y="60" width="160" height="60" fill="${signC}"/><text x="280" y="98" font-size="24" font-weight="900" text-anchor="middle" fill="#fff">STASIUN</text><text x="280" y="116" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">SELISIH • PERON 2</text></g>` +
    `<g><rect x="60" y="150" width="440" height="60" rx="14" fill="${trainC}"/><rect x="60" y="150" width="440" height="60" rx="14" fill="none" stroke="#fff" stroke-width="2"/>` +
    `<rect x="80" y="164" width="40" height="28" rx="4" fill="#bde0fe"/><rect x="140" y="164" width="40" height="28" rx="4" fill="${B ? "#ff9f1c" : "#bde0fe"}"/><rect x="200" y="164" width="40" height="28" rx="4" fill="#bde0fe"/><rect x="260" y="164" width="40" height="28" rx="4" fill="#bde0fe"/><rect x="320" y="164" width="40" height="28" rx="4" fill="#bde0fe"/><rect x="380" y="164" width="40" height="28" rx="4" fill="#bde0fe"/>` +
    `<circle cx="120" cy="210" r="12" fill="#222"/><circle cx="200" cy="210" r="12" fill="#222"/><circle cx="440" cy="210" r="12" fill="#222"/><circle cx="120" cy="210" r="5" fill="#888"/><circle cx="200" cy="210" r="5" fill="#888"/><circle cx="440" cy="210" r="5" fill="#888"/><circle cx="495" cy="168" r="6" fill="#ffd93b"/></g>` +
    `<rect y="210" width="560" height="60" fill="#c9a86a"/>` +
    `<rect y="210" width="560" height="6" fill="#b07a3e"/>` +
    `<rect y="270" width="560" height="90" fill="#5a5a5a"/>` +
    `<line x1="0" y1="300" x2="560" y2="300" stroke="#fff" stroke-width="3"/><line x1="0" y1="320" x2="560" y2="320" stroke="#fff" stroke-width="3"/>` +
    `<line x1="60" y1="285" x2="60" y2="340" stroke="#999" stroke-width="4"/><line x1="180" y1="285" x2="180" y2="340" stroke="#999" stroke-width="4"/><line x1="300" y1="285" x2="300" y2="340" stroke="#999" stroke-width="4"/><line x1="420" y1="285" x2="420" y2="340" stroke="#999" stroke-width="4"/><line x1="520" y1="285" x2="520" y2="340" stroke="#999" stroke-width="4"/>` +
    `<g><rect x="90" y="230" width="70" height="14" fill="#8b5a2b"/><rect x="96" y="244" width="8" height="22" fill="#6b4423"/><rect x="146" y="244" width="8" height="22" fill="#6b4423"/></g>` +
    (B ? `` : `<g><rect x="440" y="230" width="70" height="14" fill="#8b5a2b"/><rect x="446" y="244" width="8" height="22" fill="#6b4423"/><rect x="496" y="244" width="8" height="22" fill="#6b4423"/></g>`) +
    `<g><rect x="250" y="222" width="8" height="48" fill="#222"/><circle cx="254" cy="216" r="${lampR}" fill="#ffd93b"/><circle cx="254" cy="216" r="${lampR + 5}" fill="#ffd93b" opacity=".25"/></g>` +
    `<g><rect x="180" y="246" width="34" height="24" rx="4" fill="#4361ee"/><rect x="188" y="238" width="18" height="10" rx="3" fill="#4361ee"/></g>` +
    (B ? `<g><rect x="300" y="246" width="30" height="22" rx="4" fill="#e63946"/><rect x="307" y="239" width="16" height="9" rx="3" fill="#e63946"/></g>` : ``) +
    (B ? `` : `<g><ellipse cx="${pigeonX}" cy="262" rx="10" ry="7" fill="#6c757d"/><circle cx="${pigeonX + 9}" cy="256" r="5" fill="#6c757d"/><circle cx="${pigeonX + 11}" cy="255" r="1.5" fill="#222"/><path d="M${pigeonX + 14} 256 l5 1 -5 2 Z" fill="#ff9f1c"/></g>`) +
    `<g><circle cx="40" cy="60" r="22" fill="#fff" stroke="#8b5a2b" stroke-width="3"/><line x1="40" y1="60" x2="40" y2="44" stroke="#222" stroke-width="2.5"/><line x1="40" y1="60" x2="52" y2="${clkY}" stroke="#222" stroke-width="2.5"/><circle cx="40" cy="60" r="2" fill="#222"/></g>` +
    `<g><rect x="470" y="90" width="60" height="30" rx="4" fill="#fff" stroke="#8b5a2b" stroke-width="2"/><text x="500" y="110" font-size="13" font-weight="900" text-anchor="middle" fill="#2b2118">→ ${B ? 3 : 2}</text></g>` +
    filler(S, "dots") + filler(S, "dots") + `</svg>`;
}

/* ================= ADEGAN 12 — KEBUN BUNGA ================= */
function sceneGarden(side) {
  const B = side === "B";
  const S = rng(seedOf("garden"));
  const roseC = "#ff4d6d";
  const potS = B ? 1.5 : 1;
  const canX = B ? 420 : 360;
  // barisan bunga padat
  let rows = "";
  const cols = ["#ff4d6d", "#ffd93b", "#b5179e", "#ff9f1c", "#fff", "#4361ee"];
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 9; i++) {
      const x = 40 + i * 60 + (r % 2) * 20, y = 260 + r * 32;
      rows += flower(x, y, cols[(i + r) % cols.length]);
    }
  }
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    skyLayer(side, S, { key: "garden", stops: [[0, "#7ec8f7"], [1, "#e0fbfc"]], cel: "#ffd93b", celX: 90, celY: 55, celR: 32, cloudN: 3, birdN: 3, kite: [460, 60, 0.9], kite2: [380, 40, 0.7] }) +
    `<path d="M0 220 Q140 190 280 215 T560 210 V360 H0 Z" fill="#7ec850"/>` +
    `<path d="M0 250 Q180 230 360 250 T560 245 V360 H0 Z" fill="#5cb531"/>` +
    `<path d="M0 120 h560" stroke="#fff" stroke-width="4"/><path d="M0 132 h560" stroke="#fff" stroke-width="4"/>` +
    (() => { let f = ""; for (let x = 30; x < 560; x += 70) f += `<line x1="${x}" y1="112" x2="${x}" y2="140" stroke="#8b5a2b" stroke-width="4"/>`; return f; })() +
    tree(60, 210, 1.2, "#2e9e44", "#37b24d", B ? null : "#ff6b6b") + tree(510, 215, 1.1, "#1b7a3d", "#2e9e44") +
    bush(140, 225, B ? 0.6 : 1) + bush(430, 228, 1.1) +
    rows +
    `<g transform="translate(280 200) scale(1.2)"><circle r="10" fill="${roseC}"/><circle cx="-9" cy="7" r="7" fill="${roseC}"/><circle cx="9" cy="7" r="7" fill="${roseC}"/><circle r="5" fill="#ffd93b"/>${B ? `<circle r="14" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/><circle cx="-9" cy="7" r="9" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 2"/>` : ""}</g>` +
    (B ? `` : butterfly(200, 150, "#ff9f1c")) + butterfly(330, 120, B ? "#ff9f1c" : "#b5179e", 0.9) +
    (B ? `` : `<g transform="translate(150 170)"><ellipse cx="0" cy="0" rx="7" ry="5" fill="#ffd93b"/><ellipse cx="0" cy="0" rx="10" ry="3" fill="#fff" opacity=".8"/><circle cx="6" cy="-1" r="1.5" fill="#222"/><path d="M-7 0 q-6 -4 -8 0" stroke="#222" stroke-width="1.5" fill="none"/></g>`) +
    (B ? `<g transform="translate(450 160)"><ellipse cx="0" cy="0" rx="7" ry="5" fill="#ff9f1c"/><ellipse cx="0" cy="0" rx="10" ry="3" fill="#fff" opacity=".8"/><circle cx="6" cy="-1" r="1.5" fill="#222"/></g>` : ``) +
    `<g transform="translate(${canX} 320)"><path d="M-16 0 h32 l-4 18 h-24 Z" fill="#2ec4b6"/><path d="M16 -2 q14 -4 10 8" stroke="#2ec4b6" stroke-width="4" fill="none"/><path d="M-14 -2 L-20 -14 M-6 -2 L-10 -16 M2 -2 L0 -16 M10 -2 L8 -14" stroke="#8ecae6" stroke-width="2.5" stroke-linecap="round"/></g>` +
    `<g transform="translate(480 300) scale(${potS})"><path d="M-14 0 h28 l-4 20 h-20 Z" fill="#e63946"/><circle cx="0" cy="-8" r="9" fill="#2e9e44"/><circle cx="-8" cy="-4" r="6" fill="#37b24d"/><circle cx="8" cy="-4" r="6" fill="#37b24d"/></g>` +
    `<g transform="translate(90 310)"><path d="M-14 0 h28 l-4 20 h-20 Z" fill="${B ? "#2ec4b6" : "#4361ee"}"/><circle cx="0" cy="-8" r="9" fill="#2e9e44"/><circle cx="-8" cy="-4" r="6" fill="#37b24d"/><circle cx="8" cy="-4" r="6" fill="#37b24d"/></g>` +
    rock(250, 345, 0.9) + rock(380, 348, 1) + grassTuft(180, 340, 1) + grassTuft(520, 338, 1.1) +
    `</svg>`;
}

/* ================= ADEGAN 13 — PEGUNUNGAN SALJU ================= */
function sceneSnow(side) {
  const B = side === "B";
  const S = rng(seedOf("snow"));
  const cabinC = B ? "#4361ee" : "#c1440e";
  const skiX = B ? 400 : 330;
  const pineS = B ? 0.7 : 1.1;
  const sunR = B ? 18 : 28;
  const cwinC = B ? "#bde0fe" : "#ffd93b";
  // pinus bersalju
  function pine(x, y, s) {
    return `<g><rect x="${x - 4 * s}" y="${y - 14 * s}" width="${8 * s}" height="${16 * s}" fill="#6b4423"/>` +
      `<path d="M${x} ${y - 70 * s} L${x - 22 * s} ${y - 20 * s} L${x + 22 * s} ${y - 20 * s} Z" fill="#1b7a3d"/>` +
      `<path d="M${x} ${y - 52 * s} L${x - 28 * s} ${y - 8 * s} L${x + 28 * s} ${y - 8 * s} Z" fill="#228b45"/>` +
      `<path d="M${x} ${y - 70 * s} L${x - 12 * s} ${y - 48 * s} L${x + 12 * s} ${y - 48 * s} Z" fill="#fff" opacity=".85"/></g>`;
  }
  let flakes = "";
  for (let i = 0; i < 24; i++) flakes += `<circle cx="${20 + S() * 520}" cy="${10 + S() * 200}" r="${1.5 + S() * 2}" fill="#fff" opacity=".9"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    skyLayer(side, S, { key: "snow", stops: [[0, "#a8d8ff"], [0.6, "#dbeeff"], [1, "#fff"]], cel: "#fff3b0", celX: 470, celY: 55, celR: sunR, celStroke: "#ffd93b", cloudN: 3, birdN: 2 }) + flakes +
    `<path d="M0 200 L120 80 L220 200 Z" fill="#e9ecef"/><path d="M120 80 L150 120 L120 130 L92 118 Z" fill="#fff"/>` +
    `<path d="M140 200 L300 60 L460 200 Z" fill="#dee2e6"/><path d="M300 60 L336 108 L300 120 L266 106 Z" fill="#fff"/>` +
    `<path d="M380 200 L480 110 L560 200 Z" fill="#e9ecef"/>` +
    pine(60, 260, 1) + pine(120, 270, 0.8) + pine(500, 265, pineS) + pine(440, 275, 0.85) +
    `<path d="M0 260 Q180 240 360 262 T560 258 V360 H0 Z" fill="#f8f9fa"/>` +
    `<path d="M0 300 Q200 285 400 302 T560 298 V360 H0 Z" fill="#e9ecef"/>` +
    `<g><rect x="180" y="260" width="90" height="60" fill="${cabinC}"/><path d="M170 262 L225 225 L280 262 Z" fill="#6b4423"/><rect x="212" y="285" width="26" height="35" fill="#8b5a2b"/><rect x="190" y="272" width="18" height="18" fill="${cwinC}"/><rect x="240" y="272" width="18" height="18" fill="#bde0fe"/><rect x="258" y="240" width="12" height="24" fill="#8b5a2b"/></g>` +
    (B ? `<g><path d="M264 240 q4 -10 0 -18 q-4 8 0 18" fill="#fff" opacity=".8"/><circle cx="264" cy="216" r="4" fill="#fff" opacity=".8"/><circle cx="264" cy="206" r="3" fill="#fff" opacity=".8"/></g>` : ``) +
    `<g><circle cx="350" cy="320" r="16" fill="#fff"/><circle cx="350" cy="292" r="12" fill="#fff"/><circle cx="350" cy="272" r="9" fill="#fff"/>` +
    (B ? `<path d="M342 268 l7 3 M352 271 l7 -3" stroke="#222" stroke-width="2" stroke-linecap="round"/><path d="M346 278 q4 -3 8 0" stroke="#e63946" stroke-width="2" fill="none"/>`
       : `<circle cx="346" cy="270" r="2" fill="#222"/><circle cx="354" cy="270" r="2" fill="#222"/><path d="M346 276 q4 3 8 0" stroke="#e63946" stroke-width="2" fill="none"/>`) +
    `<path d="M336 288 L326 282 M364 288 L374 282" stroke="#8b5a2b" stroke-width="3" stroke-linecap="round"/><path d="M342 262 h16 l-3 -8 h-10 Z" fill="#e63946"/></g>` +
    `<g transform="translate(${skiX} 300)"><circle cx="0" cy="-14" r="8" fill="#e63946"/><rect x="-6" y="-6" width="12" height="16" rx="4" fill="#4361ee"/><path d="M-14 8 L14 8" stroke="#222" stroke-width="3" stroke-linecap="round"/><path d="M-6 4 L-12 -8 M6 4 L12 -8" stroke="#222" stroke-width="2"/></g>` +
    `<g><circle cx="90" cy="320" r="5" fill="#fff"/>` + (B ? `` : `<circle cx="110" cy="330" r="4" fill="#fff"/>`) + `<circle cx="480" cy="325" r="5" fill="#fff"/><circle cx="520" cy="315" r="4" fill="#fff"/></g>` +
    (B ? `<g fill="#fff" opacity=".9"><ellipse cx="150" cy="326" rx="5" ry="3"/><ellipse cx="162" cy="332" rx="5" ry="3"/><ellipse cx="174" cy="326" rx="5" ry="3"/></g>` : ``) +
    `<g><ellipse cx="430" cy="330" rx="40" ry="8" fill="#bde0fe"/><ellipse cx="430" cy="330" rx="24" ry="5" fill="#8ecae6"/></g>` +
    bird(200, 70, 0.9, "#33415c") + bird(280, 50, 0.8, "#33415c") +
    `</svg>`;
}

/* ================= ADEGAN 14 — BAWAH LAUT ================= */
function sceneOcean(side) {
  const B = side === "B";
  const S = rng(seedOf("ocean"));
  const turtleC = B ? "#ff9f1c" : "#2e9e44";
  const coralS = B ? 1.5 : 1;
  const chestX = B ? 420 : 370;
  const starC = B ? "#2ec4b6" : "#ff9f1c";
  const shellC = B ? "#2ec4b6" : "#ff9f1c";
  const fish2X = 405;
  // kawanan ikan kecil (identik)
  let school = "";
  for (let i = 0; i < 6; i++) school += fish(120 + i * 26, 90 + (i % 3) * 18, 0.55, pick(S, ["#ffd93b", "#ff9f1c", "#ff4d6d"]), i % 2 ? -1 : 1);
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    gradDef(`sky${side}ocean`, [[0, "#0077b6"], [0.5, "#0096c7"], [1, "#48cae4"]]) +
    `<rect width="560" height="360" fill="url(#sky${side}ocean)"/>` +
    `<path d="M0 30 Q140 18 280 30 T560 28" stroke="#90e0ef" stroke-width="3" fill="none" opacity=".6"/>` +
    `<path d="M0 55 Q160 45 320 55 T560 52" stroke="#90e0ef" stroke-width="2.5" fill="none" opacity=".5"/>` +
    `<ellipse cx="280" cy="20" rx="300" ry="14" fill="#fff" opacity=".25"/>` +
    `<path d="M120 0 L180 0 L150 200 L100 200 Z" fill="#fff" opacity=".12"/>` +
    `<path d="M380 0 L440 0 L420 220 L360 220 Z" fill="#fff" opacity=".12"/>` +
    `<g transform="translate(400 80)"><ellipse cx="0" cy="0" rx="55" ry="24" fill="#4361ee"/><ellipse cx="0" cy="8" rx="48" ry="14" fill="#8ecae6"/><path d="M-52 -4 L-72 -18 L-70 2 L-74 14 Z" fill="#4361ee"/><circle cx="38" cy="-6" r="4" fill="#222"/><circle cx="37" cy="-7" r="1.5" fill="#fff"/><path d="M28 -2 q10 6 20 0" stroke="#2b3a67" stroke-width="2" fill="none"/><path d="M-10 -22 q4 -8 0 -12" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/><circle cx="-6" cy="-36" r="3" fill="#fff" opacity=".7"/><circle cx="0" cy="-44" r="2.5" fill="#fff" opacity=".6"/></g>` +
    school +
    /* v5: isi pita tengah — kelp tinggi + kawanan ikan + kolom gelembung */
    `<g stroke="#2e9e44" stroke-width="5" fill="none" stroke-linecap="round"><path d="M240 320 q-8 -20 0 -40 q8 -18 0 -30"/><path d="M460 320 q8 -22 0 -44 q-8 -20 0 -36"/><path d="M150 320 q-6 -18 0 -34 q6 -14 0 -24"/></g>` +
    `<g stroke="#37b24d" stroke-width="3" fill="none" stroke-linecap="round"><path d="M248 320 q-6 -20 0 -38 M452 320 q6 -20 0 -38"/></g>` +
    fish(180, 235, 0.7, "#ffd93b") + fish(280, 245, 0.65, "#ff9f1c", -1) + fish(380, 235, 0.7, "#ff4d6d") + fish(500, 245, 0.6, "#b5179e", -1) +
    `<g fill="#fff" opacity=".7"><circle cx="330" cy="200" r="3"/><circle cx="330" cy="220" r="3.5"/><circle cx="330" cy="240" r="3"/><circle cx="540" cy="205" r="3"/><circle cx="540" cy="225" r="3.5"/><circle cx="540" cy="245" r="3"/></g>` +
    `<g fill="#fff" opacity=".7"><circle cx="200" cy="60" r="4"/><circle cx="210" cy="48" r="3"/><circle cx="260" cy="80" r="4"/><circle cx="330" cy="60" r="3"/><circle cx="420" cy="180" r="4"/><circle cx="430" cy="166" r="3"/><circle cx="150" cy="180" r="3"/><circle cx="160" cy="168" r="2.5"/></g>` +
    fish(520, 160, 0.6, "#ff9f1c") + fish(60, 120, 0.6, "#b5179e", -1) +
    `<g fill="#d9c27a"><circle cx="180" cy="342" r="3"/><circle cx="300" cy="346" r="3"/><circle cx="380" cy="340" r="3"/></g>` +
    `<g><ellipse cx="90" cy="200" rx="34" ry="22" fill="${turtleC}"/><circle cx="122" cy="196" r="12" fill="${turtleC}"/><circle cx="126" cy="193" r="2" fill="#222"/><path d="M60 190 q-14 -6 -20 2 M60 210 q-14 6 -20 -2 M96 178 q-4 -12 4 -16 M96 222 q-4 12 4 16" stroke="${turtleC}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M80 188 q10 -6 20 0 q10 -6 20 0" stroke="#1b7a3d" stroke-width="2" fill="none"/></g>` +
    (B ? `` : fish(300, 150, 1.1, "#ff4d6d")) + fish(fish2X, 120, 0.9, "#4361ee", B ? 1 : -1) + fish(220, 240, 0.8, "#ffd93b") +
    (B ? `<g><circle cx="480" cy="80" r="5" fill="#fff" opacity=".8"/><circle cx="492" cy="66" r="4" fill="#fff" opacity=".8"/><circle cx="500" cy="52" r="3" fill="#fff" opacity=".8"/><circle cx="470" cy="96" r="4" fill="#fff" opacity=".8"/></g>` : `<g><circle cx="480" cy="80" r="5" fill="#fff" opacity=".8"/><circle cx="492" cy="66" r="4" fill="#fff" opacity=".8"/></g>`) +
    `<g transform="translate(60 300) scale(${coralS})"><path d="M0 0 q-6 -24 2 -38 M0 0 q4 -30 14 -40 M0 0 q-12 -16 -20 -22" stroke="#ff6b6b" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M0 0 q-6 -24 2 -38" stroke="#ff8fa3" stroke-width="4" fill="none" stroke-linecap="round"/></g>` +
    (B ? `` : `<g transform="translate(500 310)"><path d="M0 0 q-6 -22 2 -34 M0 0 q4 -26 14 -36" stroke="#b5179e" stroke-width="7" fill="none" stroke-linecap="round"/></g>`) +
    `<g><path d="M180 310 q8 -30 2 -55 M184 310 q10 -24 20 -40" stroke="#2e9e44" stroke-width="5" fill="none" stroke-linecap="round"/>` + (B ? `` : `<path d="M300 315 q-8 -28 -2 -50 M304 315 q-10 -22 -20 -36" stroke="#37b24d" stroke-width="5" fill="none" stroke-linecap="round"/>`) + `</g>` +
    `<g><path d="M250 330 l6 12 13 2 -10 9 3 13 -12 -6 -12 6 3 -13 -10 -9 13 -2 Z" fill="${starC}"/></g>` +
    `<g><path d="M${chestX} 320 h44 l-6 -20 h-32 Z" fill="#8b5a2b"/><path d="M${chestX} 300 h44 l-6 -10 h-32 Z" fill="#a67c52"/><rect x="${chestX + 18}" y="304" width="8" height="10" fill="#ffd93b"/><circle cx="${chestX + 8}" cy="312" r="3" fill="#ffd93b"/><circle cx="${chestX + 36}" cy="312" r="3" fill="#ff9f1c"/></g>` +
    `<rect y="330" width="560" height="30" fill="#e8d8a8"/>` +
    `<g fill="#d9c27a"><circle cx="120" cy="340" r="4"/><circle cx="240" cy="345" r="4"/><circle cx="460" cy="342" r="4"/><circle cx="520" cy="348" r="3"/><circle cx="60" cy="348" r="3"/></g>` +
    `<g><path d="M150 340 q8 -10 16 0 q8 -10 16 0" stroke="${shellC}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M150 348 q8 6 16 0 q8 6 16 0" stroke="${shellC}" stroke-width="4" fill="none" stroke-linecap="round"/></g>` +
    filler(S, "water") + filler(S, "water") + `</svg>`;
}

/* ================= ADEGAN 15 — KELAS SEKOLAH ================= */
function sceneClass(side) {
  const B = side === "B";
  const S = rng(seedOf("class"));
  const clockC = B ? "#2ec4b6" : "#e63946";
  const mapS = B ? 1.4 : 1;
  const pencilX = B ? 420 : 380;
  const globeC = B ? "#ff9f1c" : "#219ebc";
  const pack2C = B ? "#e63946" : "#4361ee";
  // meja-meja
  function desk(x, y) {
    return `<g><rect x="${x}" y="${y}" width="110" height="12" fill="#a67c52"/><rect x="${x + 8}" y="${y + 12}" width="8" height="40" fill="#8b5a2b"/><rect x="${x + 94}" y="${y + 12}" width="8" height="40" fill="#8b5a2b"/>` +
      `<rect x="${x + 16}" y="${y - 18}" width="30" height="18" rx="2" fill="#fff" stroke="#ccc" stroke-width="1.5"/><rect x="${x + 56}" y="${y - 14}" width="26" height="14" rx="2" fill="${B ? "#2ec4b6" : "#ff9f1c"}" stroke="#ccc" stroke-width="1.5"/></g>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    `<rect width="560" height="360" fill="#ffe8c2"/>` + bunting(6, "#e63946", "#2ec4b6") +
    `<rect y="280" width="560" height="80" fill="#d9a05b"/>` +
    `<g><rect x="150" y="30" width="260" height="110" rx="8" fill="#2e5e3f" stroke="#8b5a2b" stroke-width="6"/>` +
    (B ? `` : `<text x="280" y="82" font-size="22" font-weight="900" text-anchor="middle" fill="#fff">2 + 2 = 4</text>`) +
    `<text x="280" y="116" font-size="18" font-weight="700" text-anchor="middle" fill="#ffd93b">SELISIH • KELAS 3</text></g>` +
    `<g transform="translate(450 60) scale(${mapS})"><rect x="0" y="0" width="70" height="50" fill="#bde0fe" stroke="#8b5a2b" stroke-width="3"/><path d="M8 12 q14 -8 26 2 q12 8 24 -2 l-2 30 q-14 6 -24 -2 q-12 -6 -22 2 Z" fill="#7ec850"/><circle cx="30" cy="22" r="4" fill="#e63946"/></g>` +
    `<g><circle cx="70" cy="70" r="30" fill="${clockC}" stroke="#fff" stroke-width="3"/><line x1="70" y1="70" x2="70" y2="48" stroke="#fff" stroke-width="3"/><line x1="70" y1="70" x2="86" y2="76" stroke="#fff" stroke-width="3"/><circle cx="70" cy="70" r="3" fill="#fff"/></g>` +
    `<g><circle cx="470" cy="200" r="18" fill="${globeC}"/><path d="M456 192 q14 -8 28 0 q-6 12 -14 14 q-8 -4 -14 -14" fill="#2e9e44"/><rect x="466" y="216" width="8" height="10" fill="#8b5a2b"/><ellipse cx="470" cy="228" rx="14" ry="4" fill="#6b4423"/></g>` +
    desk(60, 260) + desk(230, 260) + desk(400, 260) + desk(145, 320) + desk(315, 320) +
    `<g><rect x="60" y="300" width="60" height="46" rx="8" fill="${pack2C}"/><rect x="72" y="288" width="36" height="14" rx="6" fill="${pack2C}"/><circle cx="90" cy="322" r="8" fill="#ffd93b"/></g>` +
    (B ? `<g><rect x="480" y="300" width="56" height="42" rx="8" fill="#ff9f1c"/><rect x="490" y="289" width="34" height="13" rx="6" fill="#ff9f1c"/><circle cx="508" cy="320" r="7" fill="#fff"/></g>` : ``) +
    `<g transform="translate(${pencilX} 250) rotate(20)"><rect x="0" y="0" width="34" height="8" rx="3" fill="#ffd93b"/><path d="M34 0 L42 4 L34 8 Z" fill="#f4d58d"/><rect x="0" y="0" width="6" height="8" fill="#e63946"/></g>` +
    `<g><rect x="40" y="170" width="80" height="70" rx="6" fill="#8b5a2b"/><rect x="46" y="176" width="68" height="14" fill="#a67c52"/><rect x="46" y="196" width="68" height="14" fill="#a67c52"/><rect x="46" y="216" width="68" height="14" fill="#a67c52"/><circle cx="106" cy="183" r="3" fill="#ffd93b"/><circle cx="106" cy="203" r="3" fill="#ffd93b"/><circle cx="106" cy="223" r="3" fill="#ffd93b"/></g>` +
    (B ? `` : `<g><rect x="500" y="170" width="40" height="60" rx="4" fill="#e63946"/><path d="M505 170 q-6 -14 4 -18 M515 170 q2 -16 12 -18" stroke="#2e9e44" stroke-width="3" fill="none"/></g>`) +
    `<g><circle cx="280" cy="240" r="8" fill="#fff"/><circle cx="280" cy="240" r="3" fill="#ffd93b"/><circle cx="320" cy="245" r="6" fill="#ff4d6d"/></g>` +
    `<g><rect x="200" y="150" width="16" height="16" rx="3" fill="#e63946"/><text x="208" y="162" font-size="10" font-weight="900" text-anchor="middle" fill="#fff">A</text><rect x="220" y="150" width="16" height="16" rx="3" fill="#4361ee"/><text x="228" y="162" font-size="10" font-weight="900" text-anchor="middle" fill="#fff">B</text><rect x="240" y="150" width="16" height="16" rx="3" fill="#2ec4b6"/><text x="248" y="162" font-size="10" font-weight="900" text-anchor="middle" fill="#fff">C</text><rect x="260" y="150" width="16" height="16" rx="3" fill="#ff9f1c"/><text x="268" y="162" font-size="10" font-weight="900" text-anchor="middle" fill="#fff">D</text><rect x="280" y="150" width="16" height="16" rx="3" fill="#b5179e"/><text x="288" y="162" font-size="10" font-weight="900" text-anchor="middle" fill="#fff">E</text><rect x="300" y="150" width="16" height="16" rx="3" fill="#2e9e44"/><text x="308" y="162" font-size="10" font-weight="900" text-anchor="middle" fill="#fff">F</text></g>` +
    `<g><circle cx="120" cy="240" r="5" fill="#ff4d6d"/><circle cx="340" cy="240" r="5" fill="#4361ee"/><circle cx="500" cy="250" r="5" fill="#ff9f1c"/><circle cx="40" cy="250" r="5" fill="#2ec4b6"/></g>` +
    /* v5: isi pita kosong y160-240 — poster alam + rak buku dinding */
    `<g><rect x="150" y="168" width="110" height="72" rx="6" fill="#fff" stroke="#8b5a2b" stroke-width="3"/><circle cx="205" cy="192" r="14" fill="#ffd93b"/><path d="M165 226 Q205 208 245 226" stroke="#7ec850" stroke-width="5" fill="none"/><path d="M168 230 Q205 216 242 230" stroke="#5cb531" stroke-width="3" fill="none"/><text x="205" y="220" font-size="10" font-weight="900" text-anchor="middle" fill="#2b2118">ALAM</text></g>` +
    `<g><rect x="300" y="176" width="140" height="64" rx="6" fill="#8b5a2b"/><rect x="308" y="184" width="124" height="20" fill="#a67c52"/><rect x="308" y="210" width="124" height="20" fill="#a67c52"/>` +
    `<rect x="310" y="186" width="10" height="18" fill="#e63946"/><rect x="322" y="186" width="10" height="18" fill="#4361ee"/><rect x="334" y="186" width="10" height="18" fill="#2ec4b6"/><rect x="346" y="186" width="10" height="18" fill="#ff9f1c"/><rect x="358" y="186" width="10" height="18" fill="#b5179e"/><rect x="370" y="186" width="10" height="18" fill="#2e9e44"/><rect x="382" y="186" width="10" height="18" fill="#ff4d6d"/><rect x="394" y="186" width="10" height="18" fill="#ffd93b"/>` +
    `<rect x="310" y="212" width="10" height="18" fill="#2ec4b6"/><rect x="322" y="212" width="10" height="18" fill="#ff9f1c"/><rect x="334" y="212" width="10" height="18" fill="#e63946"/><rect x="346" y="212" width="10" height="18" fill="#4361ee"/><rect x="358" y="212" width="10" height="18" fill="#2e9e44"/><rect x="370" y="212" width="10" height="18" fill="#b5179e"/><rect x="382" y="212" width="10" height="18" fill="#ffd93b"/><rect x="394" y="212" width="10" height="18" fill="#ff4d6d"/></g>` +
    filler(S, "dots") + filler(S, "dots") + `</svg>`;
}

/* ================= ADEGAN 16 — KAFE ROTI ================= */
function sceneCafe(side) {
  const B = side === "B";
  const S = rng(seedOf("cafe"));
  const menuC = B ? "#ff9f1c" : "#2e5e3f";
  const plantX = B ? 480 : 440;
  const boardC = B ? "#ff9f1c" : "#ffe9a8";
  const lampC = B ? "#2ec4b6" : "#e63946";
  const clkY = B ? 48 : 66;
  const breadS = B ? 1.4 : 1;
  // rak roti
  function shelfB(y) {
    let items = "";
    const kinds = ["#e8a87c", "#d9a05b", "#f4d58d", "#c68a4b"];
    for (let i = 0; i < 5; i++) {
      const x = 50 + i * 62;
      items += `<ellipse cx="${x + 22}" cy="${y - 8}" rx="20" ry="12" fill="${kinds[i % 4]}"/><path d="M${x + 6} ${y - 12} q16 -8 32 0" stroke="#8b5a2b" stroke-width="2" fill="none"/>`;
    }
    return items + `<rect x="40" y="${y}" width="300" height="8" fill="#8b5a2b"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    `<rect width="560" height="360" fill="#fff3e0"/>` +
    `<rect y="250" width="560" height="110" fill="#d9a05b"/>` +
    `<g><rect x="380" y="30" width="140" height="100" fill="#bde0fe" stroke="#8b5a2b" stroke-width="5"/><circle cx="450" cy="70" r="18" fill="#ffd93b"/><path d="M392 110 Q450 88 508 110" stroke="#7ec850" stroke-width="4" fill="none"/></g>` +
    (B ? `<g fill="#fff" opacity=".9"><ellipse cx="435" cy="70" rx="18" ry="7"/><ellipse cx="450" cy="66" rx="12" ry="6"/></g>` : ``) +
    shelfB(140) + shelfB(210) +
    `<g><rect x="60" y="40" width="150" height="80" rx="8" fill="${menuC}"/><text x="135" y="72" font-size="16" font-weight="900" text-anchor="middle" fill="#fff">MENU</text><text x="135" y="96" font-size="12" font-weight="700" text-anchor="middle" fill="#ffe9a8">Kopi • Roti • Kue</text></g>` +
    `<g><rect x="60" y="250" width="440" height="16" fill="#8b5a2b"/><rect x="80" y="266" width="14" height="80" fill="#6b4423"/><rect x="466" y="266" width="14" height="80" fill="#6b4423"/></g>` +
    `<g><ellipse cx="150" cy="248" rx="40" ry="10" fill="#fff" stroke="#ccc" stroke-width="2"/><ellipse cx="150" cy="244" rx="30" ry="8" fill="#e9ecef"/>` +
    (B ? `` : `<circle cx="140" cy="232" r="9" fill="#ff4d6d"/><circle cx="158" cy="230" r="9" fill="#ff9f1c"/><circle cx="150" cy="222" r="8" fill="#b5179e"/>`) +
    `<path d="M132 240 q6 -4 10 0 M150 238 q6 -4 10 0" stroke="#7a4a21" stroke-width="2" fill="none"/></g>` +
    `<g><rect x="230" y="210" width="60" height="40" rx="6" fill="#333"/><rect x="240" y="192" width="40" height="18" rx="4" fill="#555"/><circle cx="260" cy="201" r="4" fill="${lampC}"/><path d="M240 250 h40" stroke="#888" stroke-width="3"/></g>` +
    (B ? `<g><rect x="330" y="222" width="24" height="26" rx="4" fill="#fff" stroke="#ccc" stroke-width="2"/><path d="M354 228 q12 6 0 14" stroke="#ccc" stroke-width="3" fill="none"/><path d="M336 222 q4 -8 12 -6" stroke="#8b5a2b" stroke-width="2" fill="none"/></g>` : ``) +
    `<g transform="translate(430 240) scale(${breadS})"><ellipse cx="0" cy="0" rx="22" ry="13" fill="#d9a05b"/><path d="M-14 -6 q14 -8 28 0" stroke="#8b5a2b" stroke-width="2.5" fill="none"/></g>` +
    `<g transform="translate(${plantX} 200)"><path d="M-12 0 h24 l-4 18 h-16 Z" fill="#e63946"/><path d="M0 -2 q-8 -16 0 -24 M0 -2 q8 -14 2 -22 M0 -2 q0 -18 -8 -22" stroke="#2e9e44" stroke-width="3" fill="none"/></g>` +
    (B ? `` : `<g><rect x="40" y="300" width="70" height="46" rx="8" fill="#ff8fa3"/><circle cx="62" cy="318" r="8" fill="#fff"/><circle cx="62" cy="318" r="3" fill="#222"/><circle cx="88" cy="318" r="8" fill="#fff"/><circle cx="88" cy="318" r="3" fill="#222"/><path d="M62 332 q13 8 26 0" stroke="#222" stroke-width="3" fill="none"/></g>`) +
    `<g><circle cx="520" cy="60" r="22" fill="#fff" stroke="#8b5a2b" stroke-width="3"/><line x1="520" y1="60" x2="520" y2="44" stroke="#222" stroke-width="2.5"/><line x1="520" y1="60" x2="532" y2="${clkY}" stroke="#222" stroke-width="2.5"/><circle cx="520" cy="60" r="2" fill="#222"/></g>` +
    `<g><rect x="180" y="290" width="120" height="40" rx="8" fill="${boardC}" stroke="#d9a05b" stroke-width="2"/><text x="240" y="315" font-size="14" font-weight="900" text-anchor="middle" fill="#c1440e">ROTI HARI INI</text></g>` +
    `<g><rect x="320" y="172" width="90" height="6" fill="#8b5a2b"/><rect x="320" y="208" width="90" height="6" fill="#8b5a2b"/><rect x="330" y="150" width="20" height="22" rx="3" fill="#fff" stroke="#ccc" stroke-width="2"/><rect x="356" y="150" width="20" height="22" rx="3" fill="#ff9f1c" stroke="#ccc" stroke-width="2"/><rect x="382" y="150" width="20" height="22" rx="3" fill="#2ec4b6" stroke="#ccc" stroke-width="2"/><rect x="330" y="186" width="20" height="22" rx="3" fill="#b5179e" stroke="#ccc" stroke-width="2"/><rect x="356" y="186" width="20" height="22" rx="3" fill="#fff" stroke="#ccc" stroke-width="2"/><rect x="382" y="186" width="20" height="22" rx="3" fill="#ff4d6d" stroke="#ccc" stroke-width="2"/></g>` +
    `<g><circle cx="300" cy="60" r="14" fill="#b5179e" stroke="#fff" stroke-width="2"/><circle cx="300" cy="60" r="6" fill="#fff" opacity=".6"/><circle cx="340" cy="60" r="14" fill="#2ec4b6" stroke="#fff" stroke-width="2"/><circle cx="340" cy="60" r="6" fill="#fff" opacity=".6"/><circle cx="320" cy="95" r="10" fill="#ff9f1c" stroke="#fff" stroke-width="2"/></g>` +
    `<g><ellipse cx="360" cy="250" rx="12" ry="7" fill="#f4d58d"/><ellipse cx="380" cy="250" rx="14" ry="8" fill="#e8a87c"/><ellipse cx="402" cy="250" rx="14" ry="8" fill="#d9a05b"/></g>` +
    filler(S, "dots") + filler(S, "dots") + `</svg>`;
}

/* ================= ADEGAN 17 — TAMAN BERMAIN ================= */
function scenePlayground(side) {
  const B = side === "B";
  const S = rng(seedOf("playground"));
  const slideC = B ? "#2ec4b6" : "#e63946";
  const ballX = B ? 470 : 420;
  const sunR = B ? 24 : 34;
  const cloudX = B ? 300 : 250;
  const flowerS = B ? 1.6 : 1;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    skyLayer(side, S, { key: "play", stops: [[0, "#7ec8f7"], [1, "#fff3c4"]], cel: "#ffd93b", celX: 90, celY: 55, celR: sunR, cloudN: 2, birdN: 3 }) +
    `<g fill="#fff" opacity="0.95"><ellipse cx="${cloudX}" cy="50" rx="42" ry="16"/><ellipse cx="${cloudX + 30}" cy="43" rx="28" ry="12"/><ellipse cx="${cloudX - 28}" cy="54" rx="24" ry="10"/></g>` +
    (B ? `` : `<g transform="translate(480 60)"><path d="M0 -18 L14 0 L0 18 L-14 0 Z" fill="#e63946" stroke="#fff" stroke-width="2"/><path d="M0 -18 L14 0 L0 18 Z" fill="#ffd93b" opacity=".85"/><path d="M0 18 q-4 10 2 16 q-6 8 0 14" stroke="#8b5a2b" stroke-width="2" fill="none"/></g>`) +
    `<path d="M0 230 Q140 200 280 225 T560 220 V360 H0 Z" fill="#8ac926"/>` +
    `<path d="M0 280 Q180 255 360 280 T560 275 V360 H0 Z" fill="#6a994e"/>` +
    `<ellipse cx="280" cy="345" rx="260" ry="12" fill="#000" opacity=".08"/>` +
    `<g><rect x="90" y="150" width="10" height="90" fill="#8b5a2b"/><rect x="150" y="150" width="10" height="90" fill="#8b5a2b"/>` +
    `<path d="M95 150 L155 150 L155 165 L95 165 Z" fill="#a67c52"/><rect x="100" y="140" width="50" height="12" rx="5" fill="${slideC}"/>` +
    `<path d="M100 165 L60 230 L100 230 L140 165 Z" fill="${slideC}"/><path d="M100 165 L60 230 L100 230 Z" fill="#fff" opacity=".25"/>` +
    `<path d="M60 230 h48" stroke="#fff" stroke-width="3"/><circle cx="125" cy="145" r="5" fill="#ffd93b"/></g>` +
    (B ? `` : `<g><rect x="280" y="120" width="8" height="60" fill="#6b4423"/><rect x="330" y="120" width="8" height="60" fill="#6b4423"/>` +
    `<rect x="272" y="112" width="74" height="10" rx="5" fill="#8b5a2b"/>` +
    `<line x1="290" y1="122" x2="290" y2="168" stroke="#333" stroke-width="3"/><line x1="328" y1="122" x2="328" y2="168" stroke="#333" stroke-width="3"/>` +
    `<rect x="278" y="168" width="60" height="10" rx="5" fill="#4361ee"/><circle cx="290" cy="162" r="4" fill="#fff"/><circle cx="326" cy="162" r="4" fill="#fff"/></g>`) +
    `<g><circle cx="380" cy="260" r="10" fill="#8b5a2b"/><rect x="330" y="252" width="100" height="10" rx="5" fill="#ff9f1c" transform="rotate(${B ? 8 : -8} 380 257)"/>` +
    `<circle cx="345" cy="240" r="9" fill="#ff4d6d"/><circle cx="415" cy="272" r="9" fill="#4361ee"/></g>` +
    `<g><rect x="170" y="300" width="120" height="40" rx="8" fill="#e8d8a8" stroke="#c9b078" stroke-width="3"/>` +
    `<path d="M180 300 l10 -14 10 14 Z M210 300 l10 -14 10 14 Z M240 300 l10 -14 10 14 Z" fill="#d9a05b"/>` +
    `<circle cx="200" cy="322" r="9" fill="#e63946"/><circle cx="230" cy="322" r="9" fill="#4361ee"/><circle cx="260" cy="322" r="9" fill="#ffd93b"/>` +
    (B ? `` : `<g><circle cx="215" cy="312" r="8" fill="#ff8fa3"/><circle cx="212" cy="310" r="2" fill="#222"/><circle cx="218" cy="310" r="2" fill="#222"/><path d="M210 316 q5 4 10 0" stroke="#222" stroke-width="2" fill="none"/></g>`) + `</g>` +
    `<g><circle cx="${ballX}" cy="300" r="22" fill="#fff" stroke="#ccc" stroke-width="2"/>` +
    `<path d="M${ballX} 278 A22 22 0 0 1 ${ballX + 18} 290 L${ballX} 300 Z" fill="#e63946"/>` +
    `<path d="M${ballX} 278 A22 22 0 0 0 ${ballX - 18} 290 L${ballX} 300 Z" fill="#4361ee"/>` +
    `<path d="M${ballX - 18} 310 A22 22 0 0 0 ${ballX + 18} 310 L${ballX} 300 Z" fill="#ffd93b"/></g>` +
    tree(520, 210, 1.1, "#2e9e44", "#37b24d", B ? null : "#ff6b6b") +
    `<g transform="translate(60 330) scale(${flowerS})"><circle r="9" fill="#ff4d6d"/><circle cx="-8" cy="6" r="6" fill="#ff4d6d"/><circle cx="8" cy="6" r="6" fill="#ff4d6d"/><circle r="4" fill="#ffd93b"/></g>` +
    flower(120, 335, "#fff") + flower(480, 340, "#b5179e") + flower(300, 345, "#ff9f1c") +
    bush(30, 250, 1) + bush(540, 330, 0.9) + rock(240, 348, 0.9) +
    butterfly(200, 110, "#b5179e", 0.9) + butterfly(430, 130, "#ff9f1c", 0.8) +
    `<g stroke="#fff" stroke-width="3" opacity=".8"><path d="M0 245 h560 M0 255 h560"/></g>` +
    `<g><line x1="30" y1="238" x2="30" y2="262" stroke="#8b5a2b" stroke-width="4"/><line x1="90" y1="238" x2="90" y2="262" stroke="#8b5a2b" stroke-width="4"/><line x1="480" y1="238" x2="480" y2="262" stroke="#8b5a2b" stroke-width="4"/></g>` +
    filler(S, "grass") + `</svg>`;
}

/* ================= ADEGAN 18 — BANDARA ================= */
function sceneAirport(side) {
  const B = side === "B";
  const S = rng(seedOf("airport"));
  const towerC = B ? "#2ec4b6" : "#e63946";
  const planeX = B ? 350 : 300;
  const sunR = B ? 22 : 32;
  const busC = "#ff9f1c";
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    skyLayer(side, S, { key: "airport", stops: [[0, "#a8e0ff"], [1, "#ffe8c2"]], cel: "#ffd93b", celX: 520, celY: 55, celR: sunR, cloudN: 3, birdN: 2 }) +
    (B ? `` : `<g fill="#fff" opacity="0.95"><ellipse cx="200" cy="45" rx="40" ry="14"/><ellipse cx="228" cy="38" rx="26" ry="11"/><ellipse cx="176" cy="49" rx="22" ry="10"/></g>`) +
    `<g transform="translate(${planeX} 80)"><ellipse cx="0" cy="0" rx="30" ry="10" fill="#e63946"/><circle cx="20" cy="-3" r="4" fill="#bde0fe"/><circle cx="10" cy="-4" r="3" fill="#bde0fe"/><circle cx="0" cy="-4" r="3" fill="#bde0fe"/><path d="M-4 -7 L-16 -20 L-2 -9 Z" fill="#e63946"/><path d="M-24 -2 L-34 -13 L-20 -9 Z" fill="#e63946"/><circle cx="30" cy="0" r="2.5" fill="#ffd93b"/><circle cx="-34" cy="2" r="2" fill="#fff" opacity=".8"/></g>` +
    `<g><rect x="70" y="120" width="40" height="140" fill="#c0c0c0" stroke="#888" stroke-width="2"/>` +
    `<rect x="60" y="90" width="60" height="34" rx="8" fill="${towerC}"/><rect x="66" y="96" width="14" height="18" fill="#bde0fe"/><rect x="84" y="96" width="14" height="18" fill="#bde0fe"/><rect x="102" y="96" width="14" height="18" fill="#bde0fe"/>` +
    `<circle cx="90" cy="${B ? 78 : 84}" r="${B ? 5 : 8}" fill="#e63946"/><circle cx="90" cy="84" r="12" fill="#e63946" opacity=".2"/>` +
    `<rect x="76" y="130" width="28" height="20" fill="#fff" opacity=".5"/><rect x="76" y="160" width="28" height="20" fill="#fff" opacity=".4"/></g>` +
    (B ? `` : `<g><rect x="120" y="60" width="8" height="60" fill="#8b5a2b"/><path d="M128 60 h34 l-6 16 h-28 Z" fill="#e63946"/><path d="M128 68 h28" stroke="#fff" stroke-width="2"/><circle cx="132" cy="64" r="2" fill="#ffd93b"/></g>`) +
    `<g><rect x="180" y="180" width="220" height="80" rx="8" fill="#e9ecef" stroke="#adb5bd" stroke-width="3"/>` +
    `<rect x="195" y="195" width="34" height="26" rx="4" fill="#bde0fe"/><rect x="240" y="195" width="34" height="26" rx="4" fill="#bde0fe"/>` +
    (B ? `<rect x="285" y="195" width="34" height="26" rx="4" fill="#ff9f1c"/>` : `<rect x="285" y="195" width="34" height="26" rx="4" fill="#bde0fe"/>`) +
    `<rect x="330" y="195" width="34" height="26" rx="4" fill="#bde0fe"/><text x="290" y="250" font-size="16" font-weight="900" text-anchor="middle" fill="#2b2118">TERMINAL 1</text></g>` +
    `<rect y="260" width="560" height="100" fill="#5a5a5a"/>` +
    `<line x1="0" y1="300" x2="560" y2="300" stroke="#ffd93b" stroke-width="4" stroke-dasharray="28 20"/>` +
    `<line x1="0" y1="330" x2="560" y2="330" stroke="#fff" stroke-width="3" stroke-dasharray="20 16"/>` +
    `<g transform="translate(350 305)"><rect x="-40" y="-14" width="80" height="20" rx="8" fill="${busC}"/>${B ? `<path d="M-30 -14 q30 -14 60 0 Z" fill="${busC}"/>` : ""}<rect x="-32" y="-10" width="14" height="10" fill="#bde0fe"/><rect x="-12" y="-10" width="14" height="10" fill="#bde0fe"/><rect x="8" y="-10" width="14" height="10" fill="#bde0fe"/><circle cx="-22" cy="8" r="7" fill="#222"/><circle cx="22" cy="8" r="7" fill="#222"/><circle cx="36" cy="-6" r="4" fill="#ffd93b"/></g>` +
    (B ? `` : `<g><rect x="100" y="292" width="34" height="22" rx="4" fill="#4361ee"/><rect x="108" y="284" width="18" height="10" rx="3" fill="#4361ee"/><circle cx="104" cy="316" r="4" fill="#222"/><circle cx="130" cy="316" r="4" fill="#222"/></g>`) +
    (B ? `<g><rect x="180" y="300" width="30" height="20" rx="4" fill="#e63946"/><rect x="187" y="293" width="16" height="9" rx="3" fill="#e63946"/><circle cx="184" cy="322" r="4" fill="#222"/><circle cx="204" cy="322" r="4" fill="#222"/></g>` : ``) +
    `<g><circle cx="470" cy="290" r="8" fill="#ff9f1c"/><rect x="464" y="298" width="12" height="16" fill="#4361ee"/><circle cx="474" cy="288" r="2" fill="#222"/></g>` + (B ? `` : `<g><circle cx="520" cy="300" r="8" fill="#ff4d6d"/><rect x="514" y="308" width="12" height="14" fill="#2ec4b6"/></g>`) +
    filler(S, "dots") + filler(S, "dots") + filler(S, "dots") + `</svg>`;
}

/* ================= ADEGAN 19 — KEBUN BINATANG ================= */
function sceneZoo(side) {
  const B = side === "B";
  const S = rng(seedOf("zoo"));
  const spotC = "#8b5a2b";
  const earR = B ? 10 : 18;
  const balC = B ? "#2ec4b6" : "#e63946";
  const signC = B ? "#ff9f1c" : "#2e5e3f";
  const sunX = B ? 430 : 470;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    skyLayer(side, S, { key: "zoo", stops: [[0, "#7ec8f7"], [1, "#fff3c4"]], cel: "#ffd93b", celX: sunX, celY: 55, celR: 30, cloudN: 3, birdN: 3, balloon: [90, 60, 0.7], balloonC1: balC }) +
    `<path d="M0 220 Q140 195 280 215 T560 210 V360 H0 Z" fill="#8ac926"/>` +
    `<path d="M0 270 Q180 250 360 270 T560 265 V360 H0 Z" fill="#6a994e"/>` +
    bigHill(280, 198, 280, 48, "#7ec850", "#5cb531") +
    giraffe(140, 150, 1, spotC, B ? "b" : "a") +
    (B ? `` : `<g><ellipse cx="300" cy="150" rx="16" ry="13" fill="#8b5a2b"/><circle cx="316" cy="140" r="10" fill="#8b5a2b"/><circle cx="320" cy="138" r="2" fill="#222"/><path d="M312 132 l-4 -8 M320 132 l4 -8" stroke="#8b5a2b" stroke-width="3" stroke-linecap="round"/><path d="M286 146 q-8 6 -4 14 M314 158 q4 8 10 6" stroke="#8b5a2b" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="318" cy="144" r="5" fill="#d9b48a"/></g>`) +
    elephant(420, 252, 1, earR) + lion(300, 262, 0.85) + zebra(95, 292, 0.9) +
    bigCage(478, 232, 74, 86, "PANDA") +
    (B ? `<g><ellipse cx="520" cy="320" rx="18" ry="14" fill="#fff"/><circle cx="534" cy="310" r="11" fill="#fff"/><circle cx="530" cy="308" r="2" fill="#222"/><circle cx="538" cy="308" r="2" fill="#222"/><circle cx="526" cy="316" r="4" fill="#222"/><circle cx="542" cy="316" r="4" fill="#222"/></g>` : ``) +
    tree(60, 200, 1.1, "#2e9e44", "#37b24d", B ? null : "#ff6b6b") +
    `<g><ellipse cx="250" cy="305" rx="60" ry="12" fill="#4aa8dd"/><ellipse cx="250" cy="303" rx="44" ry="8" fill="#7cc4ea"/>` +
    (B ? `<g><ellipse cx="250" cy="300" rx="10" ry="6" fill="#ff9f1c"/><path d="M258 300 L266 296 L266 304 Z" fill="#ff9f1c"/><circle cx="244" cy="298" r="1.5" fill="#222"/></g>` : ``) +
    `<path d="M220 303 q10 -5 20 0 M260 305 q10 -5 20 0" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/></g>` +
    `<g><rect x="330" y="200" width="10" height="44" fill="#8b5a2b"/><rect x="312" y="166" width="46" height="34" rx="6" fill="${signC}"/><text x="335" y="188" font-size="13" font-weight="900" text-anchor="middle" fill="#fff">ZOO</text></g>` +
    `<g stroke="#fff" stroke-width="3" opacity=".85"><path d="M0 232 h560 M0 242 h560"/></g>` +
    `<g><line x1="40" y1="226" x2="40" y2="250" stroke="#8b5a2b" stroke-width="4"/><line x1="140" y1="226" x2="140" y2="250" stroke="#8b5a2b" stroke-width="4"/><line x1="240" y1="226" x2="240" y2="250" stroke="#8b5a2b" stroke-width="4"/><line x1="340" y1="226" x2="340" y2="250" stroke="#8b5a2b" stroke-width="4"/>` + (B ? `` : `<line x1="200" y1="226" x2="200" y2="250" stroke="#8b5a2b" stroke-width="4"/>`) + `<line x1="440" y1="226" x2="440" y2="250" stroke="#8b5a2b" stroke-width="4"/><line x1="530" y1="226" x2="530" y2="250" stroke="#8b5a2b" stroke-width="4"/></g>` +
    bigBush(180, 330, 1.1) + bigBush(480, 335, 1) + rock(320, 345, 0.9) + bigGrass(360, 348, 1.2) +
    flower(90, 335, "#ff4d6d") + flower(360, 340, "#fff") + flower(500, 300, "#ff9f1c") +
    butterfly(240, 120, "#ff9f1c", 0.9) + butterfly(380, 100, "#b5179e", 0.8) +
    filler(S, "grass") + `</svg>`;
}

/* ================= ADEGAN 20 — TOKO MAINAN ================= */
function sceneToy(side) {
  const B = side === "B";
  const S = rng(seedOf("toy"));
  const robotC = B ? "#2ec4b6" : "#e63946";
  const trainX = B ? 250 : 200;
  const blockC = "#ff9f1c";
  const lampS = B ? 0.7 : 1.1;
  const rugC = B ? "#4361ee" : "#e63946";
  const winR = B ? 12 : 20;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    `<rect width="560" height="360" fill="#fff3e0"/>` + bunting(6, "#e63946", "#4361ee") +
    `<rect y="280" width="560" height="80" fill="#d9a05b"/>` +
    `<g><rect x="40" y="40" width="120" height="70" fill="#bde0fe" stroke="#8b5a2b" stroke-width="5"/><circle cx="80" cy="65" r="${winR}" fill="#ffd93b"/><circle cx="78" cy="63" r="2" fill="#333"/><circle cx="86" cy="63" r="2" fill="#333"/><path d="M78 70 q4 3 8 0" stroke="#333" stroke-width="2" fill="none"/><path d="M60 100 Q100 80 140 100" stroke="#7ec850" stroke-width="4" fill="none"/></g>` +
    `<g><rect x="200" y="60" width="160" height="40" rx="8" fill="#2e5e3f"/><text x="280" y="86" font-size="18" font-weight="900" text-anchor="middle" fill="#fff">TOKO MAINAN</text></g>` +
    `<g transform="translate(350 60) scale(${lampS})"><circle cx="0" cy="0" r="14" fill="#ffd93b"/><path d="M0 14 v12 M-12 26 h24" stroke="#333" stroke-width="3"/><circle cx="0" cy="0" r="18" fill="#ffd93b" opacity=".2"/></g>` +
    `<g><rect x="40" y="140" width="480" height="8" fill="#8b5a2b"/><rect x="40" y="220" width="480" height="8" fill="#8b5a2b"/>` +
    (B ? `` : `<g><ellipse cx="120" cy="128" rx="22" ry="18" fill="#8b5a2b"/><circle cx="120" cy="100" r="14" fill="#8b5a2b"/><circle cx="114" cy="96" r="3" fill="#222"/><circle cx="126" cy="96" r="3" fill="#222"/><circle cx="112" cy="86" r="5" fill="#8b5a2b"/><circle cx="128" cy="86" r="5" fill="#8b5a2b"/><path d="M114 106 q6 4 12 0" stroke="#222" stroke-width="2" fill="none"/><circle cx="120" cy="124" r="5" fill="#e63946"/></g>`) +
    `<g><rect x="280" y="100" width="40" height="40" rx="6" fill="${robotC}"/><rect x="288" y="84" width="24" height="16" rx="4" fill="${robotC}"/><circle cx="296" cy="92" r="3" fill="#fff"/><circle cx="304" cy="92" r="3" fill="#fff"/><path d="M292 100 h16" stroke="#fff" stroke-width="2"/><rect x="274" y="108" width="8" height="20" fill="${robotC}"/><rect x="318" y="108" width="8" height="20" fill="${robotC}"/><circle cx="300" cy="120" r="5" fill="#ffd93b"/></g>` +
    (B ? `<g><ellipse cx="450" cy="126" rx="18" ry="22" fill="#ff8fa3"/><circle cx="450" cy="100" r="13" fill="#ff8fa3"/><circle cx="445" cy="98" r="2" fill="#222"/><circle cx="455" cy="98" r="2" fill="#222"/><path d="M444 106 q6 4 12 0" stroke="#222" stroke-width="2" fill="none"/><path d="M438 88 q-4 -8 2 -10 M462 88 q4 -8 -2 -10" stroke="#ff8fa3" stroke-width="3" fill="none" stroke-linecap="round"/></g>` : ``) +
    `<g><rect x="60" y="180" width="30" height="30" rx="4" fill="#e63946"/><text x="75" y="200" font-size="16" font-weight="900" text-anchor="middle" fill="#fff">A</text><rect x="95" y="180" width="30" height="30" rx="4" fill="#4361ee"/><text x="110" y="200" font-size="16" font-weight="900" text-anchor="middle" fill="#fff">B</text><rect x="130" y="180" width="30" height="30" rx="4" fill="${blockC}"/><text x="145" y="200" font-size="16" font-weight="900" text-anchor="middle" fill="#fff">C</text><rect x="165" y="180" width="30" height="30" rx="4" fill="#2ec4b6"/><text x="180" y="200" font-size="16" font-weight="900" text-anchor="middle" fill="#fff">D</text>${B ? `<path d="M130 180 l30 30 M130 195 l15 15 M145 180 l15 15" stroke="#fff" stroke-width="2"/>` : ""}</g>` +
    (B ? `` : `<g transform="translate(500 80)"><path d="M0 -16 L12 0 L0 16 L-12 0 Z" fill="#e63946" stroke="#fff" stroke-width="2"/><path d="M0 16 q-4 8 2 12" stroke="#8b5a2b" stroke-width="2" fill="none"/></g>`) +
    `<g><ellipse cx="280" cy="330" rx="120" ry="20" fill="${rugC}"/><ellipse cx="280" cy="330" rx="90" ry="14" fill="#fff" opacity=".5"/><ellipse cx="280" cy="330" rx="60" ry="9" fill="${rugC}"/></g>` +
    `<g transform="translate(${trainX} 300)"><rect x="-30" y="-14" width="60" height="18" rx="6" fill="#4361ee"/><rect x="-20" y="-26" width="20" height="12" rx="4" fill="#4361ee"/><rect x="6" y="-26" width="20" height="12" rx="4" fill="#ff9f1c"/><circle cx="-18" cy="6" r="6" fill="#222"/><circle cx="18" cy="6" r="6" fill="#222"/><circle cx="30" cy="-6" r="3" fill="#ffd93b"/></g>` +
    (B ? `` : `<g><circle cx="480" cy="300" r="16" fill="#ff4d6d"/><path d="M480 284 A16 16 0 0 1 494 292 L480 300 Z" fill="#fff"/><path d="M480 284 A16 16 0 0 0 466 292 L480 300 Z" fill="#ffd93b"/></g>`) +
    `<g><circle cx="90" cy="300" r="12" fill="#b5179e"/><circle cx="90" cy="300" r="5" fill="#fff"/><circle cx="130" cy="305" r="10" fill="#2ec4b6"/><circle cx="130" cy="305" r="4" fill="#fff"/></g>` +
    `<g><rect x="400" y="250" width="70" height="30" rx="6" fill="#fff" stroke="#ccc" stroke-width="2"/><circle cx="420" cy="265" r="7" fill="#ff9f1c"/><circle cx="445" cy="265" r="7" fill="#4361ee"/></g>` +
    filler(S, "dots") + filler(S, "dots") + filler(S, "dots") + `</svg>`;
}

/* ================= ADEGAN 21 — FESTIVAL LAMPION ================= */
function sceneFestival(side) {
  const B = side === "B";
  const S = rng(seedOf("festival"));
  const lanC = B ? "#4361ee" : "#e63946";
  const moonR = B ? 20 : 30;
  const stallX = B ? 300 : 300;
  const treeS = B ? 0.7 : 1.1;
  const foodC = B ? "#2ec4b6" : "#ff9f1c";
  const flagX = 370;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    skyLayer(side, S, { key: "fest", stops: [[0, "#0d1b3e"], [0.6, "#3a2b5c"], [1, "#6d28d9"]], moon: true, celX: 80, celY: 55, celR: moonR, cloudN: 1, birdN: 0, stars: true }) +
    (B ? `` : `<g transform="translate(450 70)"><circle cx="0" cy="0" r="6" fill="#ffd93b"/><path d="M0 6 L-8 22 L-3 20 L0 28 L3 20 L8 22 Z" fill="#ff9f1c"/><path d="M-6 -2 L-14 -8 M6 -2 L14 -8 M-6 2 L-14 6 M6 2 L14 6" stroke="#ffd93b" stroke-width="2" stroke-linecap="round"/></g>`) +
    (B ? `<g transform="translate(250 50)"><circle cx="0" cy="0" r="5" fill="#fff"/><path d="M0 5 L-7 18 L-2 16 L0 24 L2 16 L7 18 Z" fill="#ffd93b"/></g>` : ``) +
    `<g><path d="M0 200 Q140 170 280 195 T560 190 V360 H0 Z" fill="#1b4332"/>` +
    `<path d="M0 260 Q180 240 360 262 T560 258 V360 H0 Z" fill="#14301f"/></g>` +
    `<g><rect x="60" y="180" width="440" height="8" rx="4" fill="#8b5a2b"/>` +
    [110, 190, 270, 350, 430].map((x) => `<g><line x1="${x}" y1="188" x2="${x}" y2="196" stroke="#8b5a2b" stroke-width="2"/><ellipse cx="${x}" cy="208" rx="16" ry="20" fill="${x === 110 ? lanC : (x === 400 ? "#ff9f1c" : "#e63946")}"/><ellipse cx="${x}" cy="208" rx="8" ry="12" fill="#ffd93b" opacity=".7"/><path d="M${x - 6} 190 h12 M${x - 6} 226 h12" stroke="#ffd93b" stroke-width="3"/></g>`).join("") +
    (B ? `` : `<g><line x1="400" y1="188" x2="400" y2="196" stroke="#8b5a2b" stroke-width="2"/><ellipse cx="400" cy="208" rx="16" ry="20" fill="#ff9f1c"/><ellipse cx="400" cy="208" rx="8" ry="12" fill="#ffd93b" opacity=".7"/></g>`) + `</g>` +
    `<g><rect x="240" y="280" width="120" height="60" fill="#8b5a2b"/><path d="M232 280 h136 l-10 -24 h-116 Z" fill="#ff9f1c"/><rect x="260" y="300" width="80" height="20" rx="4" fill="#fff"/><text x="300" y="314" font-size="11" font-weight="900" text-anchor="middle" fill="#c1440e">SATE • ES</text>` +
    (B ? `` : `<g><circle cx="270" cy="290" r="7" fill="${foodC}"/><circle cx="290" cy="290" r="7" fill="${foodC}"/><circle cx="310" cy="290" r="7" fill="${foodC}"/></g>`) + `</g>` +
    `<g><path d="M${flagX} 180 v-50" stroke="#8b5a2b" stroke-width="4"/>${B ? `<path d="M${flagX} 130 h-36 l8 10 -8 10 h36 Z" fill="#2ec4b6"/><circle cx="${flagX - 10}" cy="140" r="4" fill="#ffd93b"/>` : `<path d="M${flagX} 130 h36 l-8 10 8 10 h-36 Z" fill="#2ec4b6"/><circle cx="${flagX + 10}" cy="140" r="4" fill="#ffd93b"/>`}</g>` +
    `<g><ellipse cx="150" cy="320" rx="30" ry="18" fill="#4aa8dd"/><ellipse cx="150" cy="318" rx="20" ry="10" fill="#7cc4ea"/>` +
    (B ? `` : `<path d="M130 318 q10 -6 20 0 M140 322 q10 -5 20 0" stroke="#ffd93b" stroke-width="2" fill="none"/>`) + `</g>` +
    (B ? `` : `<g><circle cx="500" cy="300" r="14" fill="#ff4d6d"/><circle cx="500" cy="282" r="10" fill="#ff4d6d"/><circle cx="496" cy="280" r="2" fill="#222"/><circle cx="504" cy="280" r="2" fill="#222"/><path d="M492 270 l-4 -8 M508 270 l4 -8" stroke="#ff4d6d" stroke-width="3" stroke-linecap="round"/></g>`) +
    `<g transform="translate(520 220) scale(${treeS})"><rect x="-4" y="-14" width="8" height="16" fill="#6b4423"/><path d="M0 -70 L-22 -20 L22 -20 Z" fill="#1b7a3d"/><path d="M0 -52 L-28 -8 L28 -8 Z" fill="#228b45"/><path d="M0 -70 L-12 -48 L12 -48 Z" fill="#fff" opacity=".7"/></g>` +
    `<g fill="#ffd93b"><circle cx="200" cy="240" r="3"/><circle cx="230" cy="250" r="2.5"/><circle cx="420" cy="240" r="3"/><circle cx="460" cy="260" r="2.5"/><circle cx="60" cy="250" r="3"/></g>` +
    `<g><circle cx="90" cy="330" r="5" fill="#ffd93b"/><circle cx="200" cy="340" r="4" fill="#fff"/><circle cx="330" cy="335" r="5" fill="#ffd93b"/><circle cx="450" cy="340" r="4" fill="#fff"/></g>` +
    filler(S, "dots") + filler(S, "dots") + `</svg>`;
}

/* ---------------- Data level: 21 template dasar ---------------- */
const BASE_LEVELS = [
  { name: "Taman Pagi", intro: "Temukan 8 perbedaan di taman pagi ini.", time: 150, scene: scenePark, diffs: [
    { id: "sun", x: 90, y: 60, r: 40, type: "ekspresi", label: "Matahari berubah ekspresi" },
    { id: "flower", x: 180, y: 300, r: 26, type: "hilang", label: "Bunga merah hilang" },
    { id: "bird", x: 438, y: 78, r: 30, type: "tambah", label: "Burung muncul di langit" },
    { id: "tree", x: 460, y: 180, r: 62, type: "ukuran", label: "Pohon mengecil" },
    { id: "cloud", x: 336, y: 52, r: 48, type: "pindah", label: "Awan bergeser" },
    { id: "bench", x: 105, y: 278, r: 40, type: "warna", label: "Bangku berubah warna" },
    { id: "bfly", x: 250, y: 140, r: 24, type: "rotasi", label: "Kupu-kupu berputar" },
    { id: "mush", x: 520, y: 330, r: 22, type: "tambah", label: "Jamur muncul" },
  ]},
  { name: "Dapur Hangat", intro: "Temukan 9 perbedaan di dapur ini.", time: 150, scene: sceneKitchen, diffs: [
    { id: "clock", x: 90, y: 70, r: 40, type: "pindah", label: "Jarum jam bergerak" },
    { id: "apple", x: 286, y: 208, r: 24, type: "hilang", label: "Apel di mangkuk hilang" },
    { id: "kettle", x: 430, y: 210, r: 40, type: "warna", label: "Ceret berubah warna" },
    { id: "mug", x: 209, y: 226, r: 26, type: "tambah", label: "Cangkir muncul di meja" },
    { id: "curtain", x: 382, y: 100, r: 40, type: "ukuran", label: "Tirai memanjang" },
    { id: "lid", x: 155, y: 192, r: 30, type: "hilang", label: "Tutup panci hilang" },
    { id: "cat", x: 500, y: 330, r: 30, type: "tambah", label: "Kucing muncul" },
    { id: "jar", x: 235, y: 106, r: 26, type: "warna", label: "Toples berubah warna" },
    { id: "plant", x: 537, y: 73, r: 28, type: "hilang", label: "Tanaman gantung hilang" },
  ]},
  { name: "Pantai Senja", intro: "Temukan 9 perbedaan di pantai senja ini.", time: 150, scene: sceneBeach, diffs: [
    { id: "boat", x: 415, y: 148, r: 36, type: "hilang", label: "Perahu hilang" },
    { id: "umb", x: 185, y: 180, r: 48, type: "warna", label: "Payung berubah warna" },
    { id: "ball", x: 326, y: 300, r: 40, type: "pindah", label: "Bola pantai bergeser" },
    { id: "star", x: 60, y: 320, r: 24, type: "tambah", label: "Bintang laut muncul" },
    { id: "nut", x: 100, y: 150, r: 22, type: "ukuran", label: "Kelapa mengecil" },
    { id: "cloud", x: 262, y: 48, r: 46, type: "hilang", label: "Awan hilang" },
    { id: "shell", x: 230, y: 322, r: 32, type: "warna", label: "Kerang berubah warna" },
    { id: "crab", x: 470, y: 250, r: 26, type: "rotasi", label: "Kepiting berputar" },
    { id: "sun", x: 430, y: 90, r: 40, type: "ukuran", label: "Matahari mengecil" },
  ]},
  { name: "Pasar Pagi", intro: "Temukan 10 perbedaan di pasar pagi ini.", time: 180, scene: sceneMarket, diffs: [
    { id: "awn", x: 104, y: 117, r: 40, type: "warna", label: "Tenda kios berubah warna" },
    { id: "apples", x: 130, y: 196, r: 26, type: "hilang", label: "Apel di kios hilang" },
    { id: "balloon", x: 520, y: 120, r: 24, type: "tambah", label: "Balon muncul" },
    { id: "cart", x: 445, y: 300, r: 40, type: "pindah", label: "Gerobak bergeser" },
    { id: "sign", x: 307, y: 295, r: 40, type: "ukuran", label: "Papan harga memanjang" },
    { id: "cat", x: 180, y: 320, r: 24, type: "hilang", label: "Kucing oranye hilang" },
    { id: "banana", x: 438, y: 193, r: 26, type: "jumlah", label: "Pisang berkurang jumlahnya" },
    { id: "awn3", x: 440, y: 117, r: 40, type: "warna", label: "Tenda kios biru berubah warna" },
    { id: "veg", x: 300, y: 196, r: 26, type: "hilang", label: "Sayuran hijau hilang" },
    { id: "board", x: 270, y: 104, r: 30, type: "warna", label: "Tulisan papan kios berubah" },
  ]},
  { name: "Hutan Hujan", intro: "Temukan 10 perbedaan di hutan hujan ini.", time: 180, scene: sceneForest, diffs: [
    { id: "mush", x: 150, y: 330, r: 26, type: "warna", label: "Jamur berubah warna" },
    { id: "frog", x: 280, y: 315, r: 30, type: "hilang", label: "Katak hilang" },
    { id: "firefly", x: 290, y: 110, r: 55, type: "tambah", label: "Kunang-kunang muncul" },
    { id: "flower", x: 240, y: 290, r: 30, type: "ukuran", label: "Bunga membesar" },
    { id: "bird", x: 385, y: 80, r: 40, type: "pindah", label: "Burung bergeser" },
    { id: "fern", x: 220, y: 256, r: 28, type: "hilang", label: "Pakis hilang" },
    { id: "mush2", x: 420, y: 332, r: 24, type: "hilang", label: "Jamur kecil hilang" },
    { id: "fruit", x: 82, y: 240, r: 28, type: "hilang", label: "Buah di pohon hilang" },
    { id: "sun", x: 480, y: 55, r: 30, type: "ukuran", label: "Matahari mengecil" },
    { id: "rock", x: 320, y: 345, r: 22, type: "tambah", label: "Batu muncul" },
  ]},
  { name: "Kota Malam", intro: "Temukan 10 perbedaan di kota malam ini.", time: 180, scene: sceneCity, diffs: [
    { id: "lamp", x: 94, y: 244, r: 28, type: "warna", label: "Lampu jalan berubah warna" },
    { id: "car", x: 340, y: 315, r: 48, type: "bayangan", label: "Bayangan mobil hilang" },
    { id: "moon", x: 470, y: 55, r: 36, type: "ukuran", label: "Bulan mengecil" },
    { id: "stars", x: 200, y: 55, r: 55, type: "tambah", label: "Bintang-bintang muncul" },
    { id: "window", x: 250, y: 145, r: 30, type: "hilang", label: "Jendela menyala hilang" },
    { id: "light", x: 155, y: 250, r: 28, type: "warna", label: "Lampu lalu lintas berubah" },
    { id: "person", x: 430, y: 300, r: 26, type: "tambah", label: "Orang muncul di trotoar" },
    { id: "psign", x: 532, y: 293, r: 26, type: "warna", label: "Papan parkir berubah warna" },
    { id: "lamp2", x: 474, y: 244, r: 28, type: "hilang", label: "Lampu jalan kanan hilang" },
    { id: "sign", x: 90, y: 200, r: 30, type: "warna", label: "Papan kopi berubah warna" },
  ]},
  { name: "Luar Angkasa", intro: "Temukan 9 perbedaan di luar angkasa ini.", time: 150, scene: sceneSpace, diffs: [
    { id: "planet", x: 470, y: 70, r: 34, type: "warna", label: "Planet bercincin berubah warna" },
    { id: "astro", x: 180, y: 200, r: 34, type: "hilang", label: "Astronot hilang" },
    { id: "sat", x: 385, y: 220, r: 44, type: "rotasi", label: "Satelit berputar" },
    { id: "rocket", x: 280, y: 135, r: 40, type: "pindah", label: "Roket naik lebih tinggi" },
    { id: "stars", x: 180, y: 80, r: 60, type: "tambah", label: "Bintang-bintang muncul" },
    { id: "nebula", x: 60, y: 330, r: 36, type: "warna", label: "Nebula berubah warna" },
    { id: "ecloud", x: 110, y: 280, r: 30, type: "tambah", label: "Awan muncul di Bumi" },
    { id: "moon", x: 520, y: 300, r: 26, type: "ukuran", label: "Bulan kecil mengecil" },
    { id: "mini", x: 60, y: 120, r: 22, type: "tambah", label: "Planet kecil muncul" },
  ]},
  { name: "Perpustakaan", intro: "Temukan 10 perbedaan di perpustakaan ini.", time: 180, scene: sceneLibrary, diffs: [
    { id: "book", x: 158, y: 141, r: 26, type: "hilang", label: "Buku kuning hilang" },
    { id: "globe", x: 470, y: 285, r: 30, type: "bentuk", label: "Globe berubah bentuk" },
    { id: "lamp", x: 375, y: 270, r: 40, type: "pindah", label: "Lampu meja bergeser" },
    { id: "ladder", x: 381, y: 170, r: 44, type: "ukuran", label: "Tangga memanjang" },
    { id: "cat", x: 90, y: 330, r: 30, type: "tambah", label: "Kucing muncul" },
    { id: "clock", x: 70, y: 60, r: 36, type: "pindah", label: "Jarum jam bergerak" },
    { id: "sun", x: 445, y: 55, r: 24, type: "ukuran", label: "Matahari di jendela mengecil" },
    { id: "plant", x: 533, y: 140, r: 28, type: "hilang", label: "Tanaman di rak hilang" },
    { id: "tbook", x: 220, y: 279, r: 26, type: "warna", label: "Buku di meja berubah warna" },
    { id: "wcloud", x: 495, y: 95, r: 26, type: "tambah", label: "Awan muncul di jendela" },
  ]},
  { name: "Danau Tenang", intro: "Temukan 9 perbedaan di danau ini.", time: 150, scene: sceneLake, diffs: [
    { id: "duck", x: 150, y: 215, r: 28, type: "hilang", label: "Bebek hilang" },
    { id: "fish", x: 120, y: 260, r: 22, type: "tambah", label: "Ikan melompat muncul" },
    { id: "boat", x: 350, y: 210, r: 44, type: "pindah", label: "Perahu bergeser" },
    { id: "flower", x: 40, y: 320, r: 26, type: "warna", label: "Bunga tepi danau berubah warna" },
    { id: "cloud", x: 440, y: 45, r: 40, type: "hilang", label: "Awan hilang" },
    { id: "duck2", x: 220, y: 250, r: 26, type: "hilang", label: "Bebek kedua hilang" },
    { id: "reeds", x: 510, y: 280, r: 30, type: "hilang", label: "Ilalang kanan hilang" },
    { id: "sun", x: 80, y: 55, r: 36, type: "ukuran", label: "Matahari mengecil" },
    { id: "rock", x: 300, y: 345, r: 22, type: "tambah", label: "Batu muncul" },
  ]},
  { name: "Peternakan", intro: "Temukan 10 perbedaan di peternakan ini.", time: 180, scene: sceneFarm, diffs: [
    { id: "wind", x: 500, y: 154, r: 44, type: "ukuran", label: "Kincir mengecil" },
    { id: "sun", x: 300, y: 55, r: 44, type: "pindah", label: "Matahari bergeser" },
    { id: "cow", x: 240, y: 298, r: 30, type: "pola", label: "Bercak sapi bertambah pola" },
    { id: "chicken", x: 150, y: 330, r: 24, type: "hilang", label: "Ayam hilang" },
    { id: "hay", x: 90, y: 290, r: 28, type: "tambah", label: "Jerami muncul" },
    { id: "sunfl", x: 422, y: 318, r: 26, type: "hilang", label: "Bunga matahari hilang" },
    { id: "bwin", x: 84, y: 221, r: 24, type: "warna", label: "Jendela lumbung berubah warna" },
    { id: "door", x: 110, y: 255, r: 30, type: "warna", label: "Pintu lumbung berubah warna" },
    { id: "post", x: 340, y: 255, r: 18, type: "hilang", label: "Tiang pagar hilang" },
    { id: "bfly", x: 420, y: 110, r: 24, type: "warna", label: "Kupu-kupu berubah warna" },
  ]},
  { name: "Stasiun Kereta", intro: "Temukan 9 perbedaan di stasiun ini.", time: 180, scene: sceneStation, diffs: [
    { id: "train", x: 280, y: 180, r: 48, type: "warna", label: "Kereta berubah warna" },
    { id: "sign", x: 280, y: 90, r: 44, type: "warna", label: "Papan stasiun berubah warna" },
    { id: "pigeon", x: 360, y: 262, r: 24, type: "hilang", label: "Merpati hilang" },
    { id: "luggage", x: 315, y: 255, r: 26, type: "tambah", label: "Koper merah muncul" },
    { id: "lamp", x: 254, y: 240, r: 24, type: "ukuran", label: "Lampu peron mengecil" },
    { id: "clock", x: 40, y: 60, r: 30, type: "pindah", label: "Jarum jam bergerak" },
    { id: "bench", x: 475, y: 245, r: 30, type: "hilang", label: "Bangku kanan hilang" },
    { id: "twin", x: 160, y: 178, r: 24, type: "warna", label: "Jendela kereta berubah warna" },
    { id: "arrow", x: 500, y: 105, r: 28, type: "warna", label: "Papan peron berubah" },
  ]},
  { name: "Kebun Bunga", intro: "Temukan 10 perbedaan di kebun bunga ini.", time: 180, scene: sceneGarden, diffs: [
    { id: "rose", x: 280, y: 200, r: 30, type: "pola", label: "Mawar besar berubah pola" },
    { id: "pot", x: 480, y: 300, r: 30, type: "ukuran", label: "Pot bunga membesar" },
    { id: "can", x: 390, y: 320, r: 40, type: "pindah", label: "Kaleng siram bergeser" },
    { id: "bfly", x: 200, y: 150, r: 24, type: "hilang", label: "Kupu-kupu hilang" },
    { id: "bee", x: 450, y: 160, r: 22, type: "tambah", label: "Lebah muncul" },
    { id: "fruit", x: 60, y: 180, r: 28, type: "hilang", label: "Buah di pohon hilang" },
    { id: "bfly2", x: 330, y: 120, r: 24, type: "warna", label: "Kupu-kupu ungu berubah warna" },
    { id: "bee1", x: 150, y: 170, r: 22, type: "hilang", label: "Lebah kuning hilang" },
    { id: "pot2", x: 90, y: 310, r: 28, type: "warna", label: "Pot biru berubah warna" },
    { id: "bush", x: 140, y: 225, r: 30, type: "ukuran", label: "Semak mengecil" },
  ]},
  { name: "Pegunungan Salju", intro: "Temukan 9 perbedaan di pegunungan salju ini.", time: 150, scene: sceneSnow, diffs: [
    { id: "snowman", x: 350, y: 280, r: 34, type: "ekspresi", label: "Manusia salju berubah ekspresi" },
    { id: "smoke", x: 264, y: 225, r: 26, type: "tambah", label: "Asap muncul dari cerobong" },
    { id: "pine", x: 500, y: 230, r: 40, type: "ukuran", label: "Pohon pinus mengecil" },
    { id: "cabin", x: 245, y: 300, r: 36, type: "warna", label: "Kabin berubah warna" },
    { id: "ski", x: 400, y: 300, r: 40, type: "pindah", label: "Pemain ski bergeser" },
    { id: "snowball", x: 110, y: 330, r: 20, type: "hilang", label: "Bola salju hilang" },
    { id: "cwin", x: 199, y: 281, r: 22, type: "warna", label: "Jendela kabin berubah warna" },
    { id: "sun", x: 470, y: 55, r: 34, type: "ukuran", label: "Matahari mengecil" },
    { id: "tracks", x: 150, y: 330, r: 22, type: "tambah", label: "Jejak kaki muncul" },
  ]},
  { name: "Bawah Laut", intro: "Temukan 10 perbedaan di bawah laut ini.", time: 180, scene: sceneOcean, diffs: [
    { id: "turtle", x: 95, y: 200, r: 40, type: "warna", label: "Penyu berubah warna" },
    { id: "fish", x: 300, y: 150, r: 30, type: "hilang", label: "Ikan merah muda hilang" },
    { id: "bubbles", x: 485, y: 75, r: 30, type: "tambah", label: "Gelembung bertambah" },
    { id: "coral", x: 60, y: 300, r: 36, type: "ukuran", label: "Karang membesar" },
    { id: "chest", x: 395, y: 310, r: 44, type: "pindah", label: "Peti harta bergeser" },
    { id: "star", x: 250, y: 330, r: 26, type: "warna", label: "Bintang laut berubah warna" },
    { id: "weed", x: 300, y: 300, r: 30, type: "hilang", label: "Rumput laut hilang" },
    { id: "shell", x: 165, y: 344, r: 26, type: "warna", label: "Kerang berubah warna" },
    { id: "fish2", x: 405, y: 120, r: 36, type: "cermin", label: "Ikan biru bercermin" },
    { id: "coral2", x: 500, y: 310, r: 30, type: "hilang", label: "Karang ungu hilang" },
  ]},
  { name: "Kelas Sekolah", intro: "Temukan 9 perbedaan di kelas ini.", time: 150, scene: sceneClass, diffs: [
    { id: "board", x: 280, y: 82, r: 36, type: "hilang", label: "Tulisan di papan hilang" },
    { id: "clock", x: 70, y: 70, r: 36, type: "warna", label: "Jam dinding berubah warna" },
    { id: "map", x: 485, y: 85, r: 44, type: "ukuran", label: "Peta membesar" },
    { id: "pack", x: 508, y: 320, r: 30, type: "tambah", label: "Tas oranye muncul" },
    { id: "pencil", x: 400, y: 250, r: 36, type: "pindah", label: "Pensil bergeser" },
    { id: "globe", x: 470, y: 200, r: 30, type: "warna", label: "Globe berubah warna" },
    { id: "plant", x: 520, y: 190, r: 28, type: "hilang", label: "Tanaman hilang" },
    { id: "tbook", x: 299, y: 253, r: 24, type: "warna", label: "Buku di meja berubah warna" },
    { id: "pack2", x: 90, y: 320, r: 30, type: "warna", label: "Tas biru berubah warna" },
  ]},
  { name: "Kafe Roti", intro: "Temukan 10 perbedaan di kafe roti ini.", time: 180, scene: sceneCafe, diffs: [
    { id: "cake", x: 150, y: 232, r: 30, type: "hilang", label: "Kue di piring hilang" },
    { id: "menu", x: 135, y: 80, r: 44, type: "warna", label: "Papan menu berubah warna" },
    { id: "cup", x: 342, y: 235, r: 26, type: "tambah", label: "Cangkir muncul" },
    { id: "plant", x: 460, y: 200, r: 36, type: "pindah", label: "Tanaman bergeser" },
    { id: "bread", x: 430, y: 240, r: 30, type: "ukuran", label: "Roti membesar" },
    { id: "clock", x: 520, y: 60, r: 28, type: "pindah", label: "Jarum jam bergerak" },
    { id: "cat", x: 75, y: 322, r: 30, type: "hilang", label: "Kucing hilang" },
    { id: "board", x: 240, y: 310, r: 36, type: "warna", label: "Papan roti berubah warna" },
    { id: "lamp", x: 260, y: 201, r: 20, type: "warna", label: "Lampu mesin kopi berubah" },
    { id: "wcloud", x: 450, y: 70, r: 28, type: "tambah", label: "Awan muncul di jendela" },
  ]},
  { name: "Taman Bermain", intro: "Temukan 10 perbedaan di taman bermain ini.", time: 180, scene: scenePlayground, diffs: [
    { id: "slide", x: 110, y: 195, r: 36, type: "warna", label: "Perosotan berubah warna" },
    { id: "swing", x: 305, y: 145, r: 34, type: "hilang", label: "Ayunan hilang" },
    { id: "ball", x: 420, y: 300, r: 30, type: "pindah", label: "Bola bergeser" },
    { id: "kite", x: 480, y: 60, r: 28, type: "hilang", label: "Layang-layang hilang" },
    { id: "sun", x: 90, y: 55, r: 40, type: "ukuran", label: "Matahari mengecil" },
    { id: "cat", x: 215, y: 312, r: 26, type: "tambah", label: "Kucing muncul di bak pasir" },
    { id: "fruit", x: 520, y: 165, r: 28, type: "hilang", label: "Buah di pohon hilang" },
    { id: "seesaw", x: 380, y: 260, r: 34, type: "rotasi", label: "Jungkat-jungkit berputar" },
    { id: "cloud", x: 275, y: 48, r: 40, type: "pindah", label: "Awan bergeser" },
    { id: "flower", x: 60, y: 330, r: 24, type: "ukuran", label: "Bunga membesar" },
  ]},
  { name: "Bandara", intro: "Temukan 10 perbedaan di bandara ini.", time: 180, scene: sceneAirport, diffs: [
    { id: "tower", x: 90, y: 107, r: 34, type: "warna", label: "Menara kontrol berubah warna" },
    { id: "plane", x: 300, y: 80, r: 40, type: "pindah", label: "Pesawat bergeser" },
    { id: "flag", x: 140, y: 68, r: 24, type: "hilang", label: "Bendera hilang" },
    { id: "luggage", x: 195, y: 310, r: 26, type: "tambah", label: "Koper merah muncul" },
    { id: "sun", x: 520, y: 55, r: 34, type: "ukuran", label: "Matahari mengecil" },
    { id: "bus", x: 350, y: 305, r: 40, type: "bentuk", label: "Bus berubah bentuk" },
    { id: "suitcase", x: 117, y: 300, r: 26, type: "hilang", label: "Koper biru hilang" },
    { id: "cloud", x: 200, y: 45, r: 38, type: "hilang", label: "Awan hilang" },
    { id: "twin", x: 302, y: 208, r: 26, type: "tambah", label: "Jendela terminal muncul" },
    { id: "person", x: 520, y: 300, r: 24, type: "hilang", label: "Penumpang hilang" },
  ]},
  { name: "Kebun Binatang", intro: "Temukan 10 perbedaan di kebun binatang ini.", time: 180, scene: sceneZoo, diffs: [
    { id: "spots", x: 140, y: 180, r: 36, type: "pola", label: "Bercak jerapah berubah pola" },
    { id: "monkey", x: 300, y: 150, r: 30, type: "hilang", label: "Monyet hilang" },
    { id: "ear", x: 448, y: 255, r: 30, type: "ukuran", label: "Telinga gajah mengecil" },
    { id: "panda", x: 520, y: 320, r: 26, type: "tambah", label: "Panda muncul" },
    { id: "balloon", x: 90, y: 60, r: 28, type: "warna", label: "Balon udara berubah warna" },
    { id: "fish", x: 250, y: 300, r: 26, type: "tambah", label: "Ikan muncul di kolam" },
    { id: "fruit", x: 60, y: 170, r: 28, type: "hilang", label: "Buah di pohon hilang" },
    { id: "sun", x: 470, y: 55, r: 36, type: "pindah", label: "Matahari bergeser" },
    { id: "post", x: 200, y: 240, r: 20, type: "hilang", label: "Tiang pagar hilang" },
    { id: "sign", x: 335, y: 183, r: 30, type: "warna", label: "Papan ZOO berubah warna" },
  ]},
  { name: "Toko Mainan", intro: "Temukan 10 perbedaan di toko mainan ini.", time: 180, scene: sceneToy, diffs: [
    { id: "teddy", x: 120, y: 115, r: 30, type: "hilang", label: "Boneka beruang hilang" },
    { id: "robot", x: 300, y: 110, r: 30, type: "warna", label: "Robot berubah warna" },
    { id: "train", x: 200, y: 300, r: 36, type: "pindah", label: "Kereta mainan bergeser" },
    { id: "doll", x: 450, y: 115, r: 26, type: "tambah", label: "Boneka muncul" },
    { id: "block", x: 145, y: 195, r: 28, type: "pola", label: "Balok huruf berubah pola" },
    { id: "kite", x: 500, y: 80, r: 24, type: "hilang", label: "Layang-layang di dinding hilang" },
    { id: "lamp", x: 350, y: 60, r: 26, type: "ukuran", label: "Lampu mengecil" },
    { id: "rug", x: 280, y: 330, r: 36, type: "warna", label: "Karpet berubah warna" },
    { id: "ball", x: 480, y: 300, r: 24, type: "hilang", label: "Bola merah muda hilang" },
    { id: "sun", x: 80, y: 65, r: 30, type: "ukuran", label: "Matahari di jendela mengecil" },
  ]},
  { name: "Festival Lampion", intro: "Temukan 10 perbedaan di festival lampion ini.", time: 180, scene: sceneFestival, diffs: [
    { id: "lantern", x: 110, y: 208, r: 28, type: "warna", label: "Lampion berubah warna" },
    { id: "firework", x: 450, y: 70, r: 30, type: "hilang", label: "Kembang api hilang" },
    { id: "moon", x: 80, y: 55, r: 36, type: "ukuran", label: "Bulan mengecil" },
    { id: "food", x: 290, y: 290, r: 28, type: "warna", label: "Makanan di stan berubah warna" },
    { id: "lantern2", x: 400, y: 208, r: 26, type: "hilang", label: "Lampion kuning hilang" },
    { id: "star", x: 250, y: 50, r: 24, type: "tambah", label: "Bintang muncul" },
    { id: "tree", x: 520, y: 220, r: 36, type: "ukuran", label: "Pohon pinus mengecil" },
    { id: "flag", x: 368, y: 155, r: 30, type: "cermin", label: "Bendera bercermin" },
    { id: "pond", x: 150, y: 318, r: 26, type: "hilang", label: "Pantulan di kolam hilang" },
    { id: "person", x: 500, y: 295, r: 26, type: "hilang", label: "Penonton hilang" },
  ]},
];
/* ---------------- Generator varian prosedural (v5) ----------------
   Tiap template dasar menghasilkan 5 varian lewat seed:
   - palet berbeda (filter hue-rotate + saturasi, diterapkan identik ke
     panel A dan B sehingga semua perbedaan tetap valid),
   - tata letak cermin (varian Senja & Rimba dicerminkan horizontal;
     koordinat perbedaan ikut dicerminkan, teks dibalik balik agar tetap
     terbaca — lihat flipSVG),
   - dekorasi berbeda (VSEED menggeser awan/burung/bunga/filler seeded).
   Hasil: 21 × 5 = 105 adegan, 1005 perbedaan, 105 kartu pos. */
const VARIANTS = [
  { suf: "", hue: "", seed: 0, flip: false },
  { suf: " Senja", hue: "hue-rotate(18deg) saturate(1.25)", seed: 1, flip: true },
  { suf: " Fajar", hue: "hue-rotate(-30deg) saturate(1.15)", seed: 2, flip: false },
  { suf: " Rimba", hue: "hue-rotate(80deg) saturate(1.05)", seed: 3, flip: true },
  { suf: " Beku", hue: "hue-rotate(150deg) saturate(.9) brightness(1.08)", seed: 4, flip: false },
];
const LEVELS = [];
for (const b of BASE_LEVELS) {
  for (const v of VARIANTS) {
    LEVELS.push({
      name: b.name + v.suf,
      intro: `Temukan ${b.diffs.length} perbedaan di ${b.name.toLowerCase()}${v.suf.toLowerCase()} ini.`,
      time: b.time,
      scene: b.scene,
      vseed: v.seed,
      filter: v.hue,
      flip: v.flip,
      diffs: v.flip ? b.diffs.map((d) => ({ ...d, x: W - d.x })) : b.diffs,
    });
  }
}
const TOTAL_DIFFS = LEVELS.reduce((n, L) => n + L.diffs.length, 0);
/* 12 jenis perbedaan v4: hilang, tambah, warna, ukuran, pindah, rotasi,
   cermin, bentuk, jumlah, pola, bayangan, ekspresi. */
const DIFF_TYPES = ["hilang", "tambah", "warna", "ukuran", "pindah", "rotasi", "cermin", "bentuk", "jumlah", "pola", "bayangan", "ekspresi"];
/* Skor ditampilkan besar dengan pemisah ribuan ala Indonesia: 1.250. */
function fmtScore(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }

/* ---------------- State ---------------- */
const state = {
  level: 0, found: new Set(), score: 0, misses: 0, hintsLeft: 3,
  timeLeft: 150, timer: null, phase: "cover", stars: [], shot: false,
  lantern: false, lanternPos: { x: 280, y: 180 },
  mode: "normal", streak: 0, bestStreak: 0,
  mirror: false, hearts: 3, postcards: {},
  collection: {}, badges: {}, mascotPose: "idle",
  night: false, zoom: false, zoomPos: { x: 280, y: 180 }, rushCleared: 0,
};

function postcardCount() {
  return Object.keys(state.postcards).length;
}

function collectionCount() {
  return Object.values(state.collection).reduce((n, arr) => n + arr.length, 0);
}
function collectDiff(li, d) {
  if (!state.collection[li]) state.collection[li] = [];
  if (!state.collection[li].includes(d.id)) state.collection[li].push(d.id);
}
/* Mode Kilat: 60 detik/adegan, streak beruntun melipatgandakan skor. */
function kilatMult() {
  return Math.min(3, 1 + 0.25 * Math.max(0, state.streak - 1));
}

const $ = (id) => document.getElementById(id);
const level = () => LEVELS[state.level];

function fmtTime(s) {
  const m = Math.floor(s / 60), r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function ringSVG(d, cls) {
  return `<circle class="${cls}" cx="${d.x}" cy="${d.y}" r="${d.r}"
    style="transform-origin:${d.x}px ${d.y}px"/>`;
}

/* Cerminkan satu adegan (varian Senja/Rimba): bungkus isi SVG dalam grup
   scale(-1,1); tiap <text> diberi transform penyeimbang agar huruf tetap
   terbaca di posisi cerminnya (tengah teks pindah ke 560-x, glyph tidak
   terbalik). */
function flipSVG(svg) {
  const i = svg.indexOf(">");
  const head = svg.slice(0, i + 1);
  const body = svg.slice(i + 1, svg.lastIndexOf("</svg>"));
  const fixed = body.replace(/<text\b([^>]*?)x="([\d.]+)"([^>]*)>/g, (m, pre, x, post) => {
    const X = parseFloat(x);
    return `<text${pre}x="${x}"${post} transform="translate(${(2 * X).toFixed(1)} 0) scale(-1 1)">`;
  });
  return head + `<g transform="translate(560 0) scale(-1 1)">` + fixed + `</g></svg>`;
}
/* Render satu sisi adegan dengan seed + flip variannya. */
function renderScene(side, L) {
  VSEED = L.vseed || 0;
  const svg = L.scene(side);
  return L.flip ? flipSVG(svg) : svg;
}
/* Filter gabungan: palet varian + redup malam (bila Mode Malam aktif). */
function sceneFilter(L) {
  return ((L.filter || "") + (state.night ? " brightness(.62) saturate(.75) hue-rotate(12deg)" : "")).trim();
}

function modeLabel() {
  const base = { normal: "NORMAL", kilat: "KILAT", hati: "HATI", rush: "RUSH" }[state.mode] || "NORMAL";
  const ov = (state.lantern ? 1 : 0) + (state.mirror ? 1 : 0) + (state.night ? 1 : 0) + (state.zoom ? 1 : 0);
  return ov ? `${base} +${ov}` : base;
}

function render() {
  const L = level();
  let a = renderScene("A", L), b = renderScene("B", L);
  for (const d of L.diffs) {
    if (state.found.has(d.id)) {
      const ring = ringSVG(d, "ring");
      a = a.replace("</svg>", ring + "</svg>");
      b = b.replace("</svg>", ring + "</svg>");
    }
  }
  $("svg-a").innerHTML = a;
  $("svg-b").innerHTML = b;
  const filt = sceneFilter(L);
  for (const pid of ["svg-a", "svg-b"]) {
    const svg = document.querySelector(`#${pid} svg`);
    if (svg) svg.style.filter = filt;
  }
  if (state.zoom) refreshZoom();
  $("chip-level").textContent = `ADEGAN ${state.level + 1}/${LEVELS.length}`;
  $("chip-time").textContent = `⏱ ${fmtTime(Math.max(0, state.timeLeft))}`;
  $("chip-time").classList.toggle("low", state.timeLeft <= 15 && state.phase === "play");
  $("chip-score").textContent = `SKOR ${fmtScore(state.score)}`;
  $("chip-found").textContent = `${state.found.size}/${L.diffs.length}`;
  const streakEl = $("chip-streak");
  streakEl.textContent = `🔥 ×${kilatMult().toFixed(2).replace(/\.?0+$/, "")} • ${state.streak} streak`;
  streakEl.classList.toggle("on", state.mode === "kilat" || state.mode === "rush" || state.streak >= 2);
  const heartsEl = $("chip-hearts");
  heartsEl.textContent = `♥ ${"♥".repeat(Math.max(0, state.hearts))}${"♡".repeat(Math.max(0, 3 - state.hearts))}`;
  heartsEl.classList.toggle("on", state.mode === "hati");
  $("btn-gallery").textContent = `🃏 KARTU POS ${postcardCount()}/${LEVELS.length}`;
  $("mascot-hud").innerHTML = mascotSVG(state.mascotPose);
  $("btn-hint").textContent = `💡 HINT (${state.hintsLeft})`;
  $("btn-hint").disabled = state.hintsLeft <= 0 || state.phase !== "play";
  const modeBtn = $("btn-mode");
  if (modeBtn) modeBtn.textContent = `🎮 MODE: ${modeLabel()} ▾`;
  for (const [id, on, txt] of [
    ["btn-lantern", state.lantern, "🔦 LENTERA"], ["btn-kilat", state.mode === "kilat", "⚡ KILAT"],
    ["btn-hati", state.mode === "hati", "♥ HATI"], ["btn-cermin", state.mirror, "🪞 CERMIN"],
    ["btn-malam", state.night, "🌙 MALAM"], ["btn-rush", state.mode === "rush", "⏱ RUSH"],
    ["btn-zoom", state.zoom, "🔍 ZOOM"], ["btn-normal", state.mode === "normal", "▶ NORMAL"],
  ]) {
    const el = $(id);
    if (!el) continue;
    el.textContent = txt + (on ? " ✓" : "");
    el.classList.toggle("on", !!on);
  }
  const dots = $("dots");
  dots.innerHTML = L.diffs.map((d) =>
    `<div class="dot${state.found.has(d.id) ? " on" : ""}"></div>`).join("");
}

function setMsg(t) { $("msg").textContent = t; }

function showCard(title, sub, stars, scoreText, btnText, onBtn, big, pose) {
  $("card-title").textContent = title;
  $("card-sub").textContent = sub;
  $("card-big").innerHTML = big || "";
  $("card-stars").textContent = stars || "";
  $("card-score").textContent = scoreText || "";
  $("card-btn").textContent = btnText;
  const mc = $("mascot-card");
  mc.innerHTML = mascotSVG(pose || "idle");
  mc.classList.toggle("celebrate", pose === "celebrate");
  mc.classList.toggle("hinting", pose === "hint");
  $("overlay").classList.remove("hidden");
  $("card-btn").onclick = () => { $("overlay").classList.add("hidden"); onBtn && onBtn(); };
}

function stopTimer() { if (state.timer) { clearInterval(state.timer); state.timer = null; } }

function startTimer() {
  stopTimer();
  state.timer = setInterval(() => {
    state.timeLeft -= 1;
    if (state.timeLeft <= 0) { state.timeLeft = 0; render(); levelTimeout(); return; }
    render();
  }, 1000);
}

function startLevel(i) {
  state.level = i;
  state.found = new Set();
  state.misses = 0;
  state.hintsLeft = 3;
  state.streak = 0;
  state.hearts = 3;
  state.mascotPose = "idle";
  state.timeLeft = (state.mode === "kilat" || state.mode === "rush") ? 60 : LEVELS[i].time;
  state.phase = "play";
  const suffix = state.mode === "kilat" ? " ⚡ Mode Kilat: 60 detik! Streak melipatgandakan skor."
    : state.mode === "rush" ? " ⏱ Mode Rush: 60 detik lintas adegan! Tiap temuan +5 detik."
    : state.mode === "hati" ? " ♥ Mode Hati: 3 nyawa, jangan salah klik!"
    : state.night ? " 🌙 Mode Malam: cari perbedaan dalam suasana malam."
    : state.zoom ? " 🔍 Mode Zoom: gerakkan kursor, kaca pembesar mengikuti."
    : "";
  setMsg(LEVELS[i].intro + suffix);
  render();
  startTimer();
}
/* Mode penilaian (saling eksklusif): normal / kilat / hati / rush. */
function setMode(m) {
  state.mode = m;
  state.hearts = 3;
  if (state.mode === "rush") state.rushCleared = 0;
  if (["play", "cover", "leveldone", "timeout", "gameover"].includes(state.phase)) startLevel(state.level);
  render();
  return state.mode;
}
/* Mode Kilat: 60 detik/adegan, streak beruntun melipatgandakan skor. */
function setKilat(on) { return setMode(on ? "kilat" : "normal"); }
/* Mode Hati: 3 nyawa; salah klik mengurangi 1 hati, habis = game over. */
function setHati(on) { return setMode(on ? "hati" : "normal"); }
/* Mode Rush (Timed Rush): 60 detik TOTAL lintas adegan; tiap temuan +5
   detik; adegan selesai langsung lanjut ke adegan berikut tanpa jeda. */
function setRush(on) { return setMode(on ? "rush" : "normal"); }
/* Mode Malam: adegan versi malam — langit gelap + bintang + lampu
   (veil gelap + filter redup, bisa dikombinasi dengan mode lain). */
function setNight(on) {
  state.night = !!on;
  for (const pid of ["panel-a", "panel-b"]) $(pid).classList.toggle("night-on", state.night);
  render();
  setMsg(state.night
    ? "Mode Malam: suasana malam — langit gelap, bintang dan lampu menyala. Cari perbedaannya!"
    : level().intro);
  return state.night ? "night-on" : "night-off";
}
/* Mode Zoom: kaca pembesar mengikuti kursor, memperbesar area 2×. */
function setZoom(on) {
  state.zoom = !!on;
  for (const pid of ["panel-a", "panel-b"]) $(pid).classList.toggle("zoom-on", state.zoom);
  render();
  setMsg(state.zoom
    ? "Mode Zoom: gerakkan kursor — kaca pembesar memperbesar area di bawahnya 2×."
    : level().intro);
  return state.zoom ? "zoom-on" : "zoom-off";
}
function refreshZoom() {
  for (const [pid, zid] of [["panel-a", "zoom-in-a"], ["panel-b", "zoom-in-b"]]) {
    const svg = document.querySelector(`#${pid} svg`);
    const inner = $(zid);
    if (!svg || !inner) continue;
    inner.innerHTML = svg.outerHTML;
    const clone = inner.querySelector("svg");
    if (clone) clone.style.filter = sceneFilter(level());
    zoomMove(state.zoomPos, pid);
  }
}
function zoomMove(p, pid) {
  state.zoomPos = { x: Math.max(0, Math.min(W, p.x)), y: Math.max(0, Math.min(H, p.y)) };
  const lens = $(pid === "panel-a" ? "zoom-a" : "zoom-b");
  const inner = $(pid === "panel-a" ? "zoom-in-a" : "zoom-in-b");
  if (!lens || !inner) return;
  const R = 85; /* jari-jari lensa */
  lens.style.left = (state.zoomPos.x - R) + "px";
  lens.style.top = (state.zoomPos.y - R) + "px";
  inner.style.transform = `translate(${R - 2 * state.zoomPos.x}px, ${R - 2 * state.zoomPos.y}px)`;
}
/* Mode Cermin: panel B dicerminkan horizontal (CSS) — perbedaan posisi
   jadi tantangan karena kiri-kanan tertukar; klik tetap bekerja karena
   koordinat layout tidak berubah di balik cermin. */
function setMirror(on) {
  state.mirror = !!on;
  $("panel-b").classList.toggle("mirror-on", state.mirror);
  render();
  setMsg(state.mirror
    ? "Mode Cermin: gambar B dicerminkan! Kiri-kanan tertukar — perhatikan posisi."
    : level().intro);
  return state.mirror ? "mirror-on" : "mirror-off";
}

function starsFor() {
  if (state.hintsLeft === 3 && state.misses <= 1) return 3;
  if (state.misses <= 3) return 2;
  return 1;
}

function levelComplete() {
  stopTimer();
  state.phase = "leveldone";
  const bonus = state.mode === "rush" ? 0 : state.timeLeft * (state.mode === "kilat" ? 10 : 5);
  state.score += bonus;
  const s = starsFor();
  state.stars[state.level] = s;
  if (state.misses === 0 && s === 3) state.badges[state.level] = true;
  state.postcards[state.level] = true;
  state.mascotPose = "celebrate";
  render();
  const last = state.level === LEVELS.length - 1;
  /* Mode Rush: tanpa kartu jeda — langsung lanjut adegan berikut dengan
     sisa waktu yang sama; habis semua adegan / waktu habis = Rush selesai. */
  if (state.mode === "rush") {
    state.rushCleared += 1;
    if (last) { rushOver(); return; }
    state.level += 1;
    state.found = new Set();
    state.misses = 0;
    state.hintsLeft = 3;
    state.streak = 0;
    state.hearts = 3;
    state.mascotPose = "idle";
    state.phase = "play";
    setMsg(`${level().name} — Rush berlanjut! Sisa waktu ${fmtTime(state.timeLeft)} • Adegan ${state.rushCleared + 1} • Tiap temuan +5 detik.`);
    render();
    startTimer();
    return;
  }
  const badgeTxt = state.badges[state.level] ? " 🏅 Lencana Sempurna!" : "";
  showCard(
    last ? "SEMUA LEVEL SELESAI!" : `Level ${state.level + 1} Selesai!`,
    last ? `Kamu menemukan semua ${TOTAL_DIFFS} perbedaan di ${LEVELS.length} adegan.` : `${level().name} — semua ${level().diffs.length} perbedaan ketemu. Bonus waktu +${fmtScore(bonus)}.${badgeTxt} Kartu pos "${level().name}" terbuka!`,
    "★".repeat(s) + "☆".repeat(3 - s),
    `Skor total: ${fmtScore(state.score)} • Kartu pos: ${postcardCount()}/${LEVELS.length}`,
    last ? "MAIN LAGI" : "LEVEL BERIKUTNYA",
    () => { if (last) { state.score = 0; state.stars = []; startLevel(0); } else startLevel(state.level + 1); },
    last ? `<b>${LEVELS.length}</b> ADEGAN • <b>${TOTAL_DIFFS}</b> PERBEDAAN • <b>${postcardCount()}</b> KARTU POS` : "",
    "celebrate",
  );
}

function rushOver() {
  stopTimer();
  state.phase = "rushover";
  state.mascotPose = "celebrate";
  render();
  showCard(
    "⏱ RUSH SELESAI!",
    `Kamu menuntaskan ${state.rushCleared} adegan tanpa henti dalam Mode Rush!`,
    "★★★",
    `Skor total: ${fmtScore(state.score)} • Kartu pos: ${postcardCount()}/${LEVELS.length}`,
    "RUSH LAGI",
    () => { state.score = 0; state.rushCleared = 0; startLevel(0); },
    `<b>${state.rushCleared}</b> ADEGAN • <b>${fmtScore(state.score)}</b> SKOR • <b>${postcardCount()}</b> KARTU POS`,
    "celebrate",
  );
}

function levelTimeout() {
  stopTimer();
  if (state.mode === "rush") { rushOver(); return; }
  state.phase = "timeout";
  showCard(
    "Waktu Habis!",
    `${level().name} — kamu menemukan ${state.found.size} dari ${level().diffs.length} perbedaan. Coba lagi!`,
    "", `Skor: ${fmtScore(state.score)}`, "COBA LAGI",
    () => startLevel(state.level),
  );
}

function gameOverHearts() {
  stopTimer();
  state.phase = "gameover";
  state.mascotPose = "idle";
  render();
  showCard(
    "NYAWA HABIS!",
    `${level().name} — 3 hati habis karena salah klik. Si Lensa memberimu kesempatan lagi!`,
    "", `Skor: ${fmtScore(state.score)} • Kartu pos: ${postcardCount()}/${LEVELS.length}`, "COBA LAGI",
    () => startLevel(state.level),
  );
}

function clickAt(x, y, panelEl) {
  if (state.phase !== "play") return "not-playing";
  const L = level();
  for (const d of L.diffs) {
    if (state.found.has(d.id)) continue;
    const dx = x - d.x, dy = y - d.y;
    if (dx * dx + dy * dy <= (d.r + 8) * (d.r + 8)) {
      state.found.add(d.id);
      collectDiff(state.level, d);
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      /* v4: skor BESAR — 250 per temuan, dilipat streak ×1.00→×3.00 di
         SEMUA mode (bukan cuma Kilat), jadi skor antar adegan bervariasi
         ribuan: 1.250, 3.400, 7.800, … */
      const pts = Math.round(250 * kilatMult());
      state.score += pts;
      if (state.mode === "rush") state.timeLeft = Math.min(99, state.timeLeft + 5);
      setMsg(`Ketemu! ${d.label} (${state.found.size}/${L.diffs.length}) +${fmtScore(pts)} (streak ${state.streak} ×${kilatMult()})${state.mode === "rush" ? " +5 detik!" : ""}`);
      render();
      if (state.found.size === L.diffs.length) levelComplete();
      return "found:" + d.id;
    }
  }
  state.misses += 1;
  state.streak = 0;
  state.timeLeft = Math.max(0, state.timeLeft - 5);
  if (state.mode === "hati") {
    state.hearts -= 1;
    setMsg(`Salah klik! Nyawa berkurang — sisa ${state.hearts} hati. Waktu −5 detik!`);
  } else {
    setMsg("Bukan itu — salah klik, waktu −5 detik!");
  }
  if (panelEl) {
    panelEl.classList.remove("wrong");
    void panelEl.offsetWidth;
    panelEl.classList.add("wrong");
  }
  render();
  if (state.mode === "hati" && state.hearts <= 0) { gameOverHearts(); return "miss"; }
  if (state.timeLeft <= 0) levelTimeout();
  return "miss";
}

function useHint() {
  if (state.phase !== "play" || state.hintsLeft <= 0) return "no-hint";
  const L = level();
  const d = L.diffs.find((x) => !state.found.has(x.id));
  if (!d) return "none-left";
  state.hintsLeft -= 1;
  state.mascotPose = "hint";
  const mh = $("mascot-hud");
  mh.classList.remove("hinting"); void mh.offsetWidth; mh.classList.add("hinting");
  $("mascot-card").classList.add("hinting");
  setTimeout(() => { if (state.mascotPose === "hint") state.mascotPose = "idle"; render(); }, 1200);
  setMsg(`Si Lensa menunjuk: cari di sekitar ${d.label.toLowerCase()}…`);
  for (const pid of ["panel-a", "panel-b"]) {
    const svg = document.querySelector(`#${pid} svg`);
    if (svg) {
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.innerHTML = ringSVG(d, "hint-ring");
      svg.appendChild(g.firstChild);
      setTimeout(() => { const h = svg.querySelector(".hint-ring"); h && h.remove(); }, 2000);
    }
  }
  render();
  return "hint:" + d.id;
}

function panelCoords(ev, panelEl) {
  const r = panelEl.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
}

/* ---------------- Mode Lentera ---------------- */
/* Layar gelap di kedua panel; hanya lingkaran cahaya mengikuti kursor
   yang memperlihatkan adegan. Posisi cahaya sinkron di panel A dan B. */
function updateLantern() {
  for (const id of ["lan-a", "lan-b"]) {
    const el = $(id);
    if (!el) continue;
    el.style.setProperty("--lx", state.lanternPos.x + "px");
    el.style.setProperty("--ly", state.lanternPos.y + "px");
  }
}
function setLantern(on) {
  state.lantern = !!on;
  for (const pid of ["panel-a", "panel-b"]) $(pid).classList.toggle("lantern-on", state.lantern);
  updateLantern();
  render();
  setMsg(state.lantern
    ? "Mode Lentera: gelap! Gerakkan kursor — cahaya mengikuti. Cari perbedaan dalam gelap."
    : level().intro);
  return state.lantern ? "lantern-on" : "lantern-off";
}
function lanternMove(p) {
  state.lanternPos = { x: Math.max(0, Math.min(W, p.x)), y: Math.max(0, Math.min(H, p.y)) };
  updateLantern();
}

for (const pid of ["panel-a", "panel-b"]) {
  $(pid).addEventListener("click", (ev) => {
    const p = panelCoords(ev, $(pid));
    clickAt(p.x, p.y, $(pid));
  });
  $(pid).addEventListener("mousemove", (ev) => {
    const p = panelCoords(ev, $(pid));
    if (state.lantern) lanternMove(p);
    if (state.zoom) zoomMove(p, pid);
  });
}
/* ---------- Menu MODE (dropdown, 8 mode) + menu ⋯ ---------- */
function closeMenus() {
  $("mode-menu").classList.add("hidden");
  $("more-menu").classList.add("hidden");
}
$("btn-mode").addEventListener("click", (ev) => {
  ev.stopPropagation();
  $("more-menu").classList.add("hidden");
  $("mode-menu").classList.toggle("hidden");
});
$("btn-more").addEventListener("click", (ev) => {
  ev.stopPropagation();
  $("mode-menu").classList.add("hidden");
  $("more-menu").classList.toggle("hidden");
});
document.addEventListener("click", (ev) => {
  if (!ev.target.closest("#mode-menu") && !ev.target.closest("#more-menu")) closeMenus();
});
$("btn-hint").addEventListener("click", useHint);
$("btn-normal").addEventListener("click", () => { setMode("normal"); closeMenus(); });
$("btn-lantern").addEventListener("click", () => { setLantern(!state.lantern); closeMenus(); });
$("btn-kilat").addEventListener("click", () => { setKilat(state.mode !== "kilat"); closeMenus(); });
$("btn-hati").addEventListener("click", () => { setHati(state.mode !== "hati"); closeMenus(); });
$("btn-cermin").addEventListener("click", () => { setMirror(!state.mirror); closeMenus(); });
$("btn-malam").addEventListener("click", () => { setNight(!state.night); closeMenus(); });
$("btn-rush").addEventListener("click", () => { setRush(state.mode !== "rush"); closeMenus(); });
$("btn-zoom").addEventListener("click", () => { setZoom(!state.zoom); closeMenus(); });
$("btn-restart").addEventListener("click", () => { closeMenus(); if (state.phase === "play") startLevel(state.level); });
$("btn-random").addEventListener("click", () => {
  closeMenus();
  if (state.phase !== "play") return;
  let n = Math.floor(Math.random() * LEVELS.length);
  if (n === state.level) n = (n + 1) % LEVELS.length;
  startLevel(n);
});
$("btn-help").addEventListener("click", () => {
  closeMenus();
  if (state.phase !== "play") return;
  showCard("❓ CARA BERMAIN",
    "Bandingkan GAMBAR A dan GAMBAR B — klik perbedaan yang kamu temukan! Salah klik: waktu −5 detik. Hint (💡) menunjuk satu perbedaan. 8 mode ada di tombol MODE: Lentera (gelap), Kilat (60 dtk), Cermin (B dicerminkan), Hati (3 nyawa), Malam (suasana malam), Rush (60 dtk lintas adegan, +5 dtk/temuan), Zoom (kaca pembesar). Selesaikan adegan untuk membuka kartu posnya!",
    "", `${LEVELS.length} adegan • ${TOTAL_DIFFS} perbedaan • 12 jenis perbedaan • 8 mode`, "TUTUP", () => {},
    `<b>${LEVELS.length}</b> ADEGAN • <b>${TOTAL_DIFFS}</b> PERBEDAAN • <b>8</b> MODE`, "hint");
});
$("btn-levels").addEventListener("click", openLevels);
$("btn-gallery").addEventListener("click", openGallery);
$("levels-close").addEventListener("click", () => $("levels-overlay").classList.add("hidden"));
$("levels-gallery").addEventListener("click", () => { $("levels-overlay").classList.add("hidden"); openGallery(); });
$("gallery-close").addEventListener("click", () => $("gallery-overlay").classList.add("hidden"));

/* ---------------- Pilih adegan (grid) + Galeri Koleksi ---------------- */
function openLevels() {
  const grid = $("levels-grid");
  grid.innerHTML = LEVELS.map((L, i) => {
    const st = state.stars[i] ? "★".repeat(state.stars[i]) + "☆".repeat(3 - state.stars[i]) : "☆☆☆";
    const badge = state.badges[i] ? `<div class="lc-badge">🏅 SEMPURNA</div>` : "";
    const got = (state.collection[i] || []).length;
    return `<div class="level-cell" data-level="${i}"><div class="lc-num">${i + 1}</div>` +
      `<div class="lc-name">${L.name}</div><div class="lc-diff">${L.diffs.length} perbedaan</div>` +
      `<div class="lc-diff">${got}/${L.diffs.length} kartu</div><div class="lc-stars">${st}</div>${badge}</div>`;
  }).join("");
  $("levels-sub").textContent = `${LEVELS.length} adegan • ${TOTAL_DIFFS} perbedaan • ${DIFF_TYPES.length} jenis perbedaan • Kartu pos ${postcardCount()}/${LEVELS.length} • Klik satu adegan untuk memainkannya`;
  grid.querySelectorAll(".level-cell").forEach((el) => {
    el.addEventListener("click", () => {
      $("levels-overlay").classList.add("hidden");
      $("overlay").classList.add("hidden");
      startLevel(Number(el.dataset.level));
    });
  });
  $("levels-overlay").classList.remove("hidden");
}
/* ---------------- Galeri Kartu Pos (koleksi VISUAL v4) ----------------
   Tiap adegan yang selesai membuka 1 kartu pos bergambar mini adegan itu
   (thumbnail render adegan + stempel SELESAI). Yang belum selesai tampil
   sebagai siluet terkunci. Progres = jumlah kartu pos (105), bukan jumlah
   perbedaan. */
function openGallery() {
  const grid = $("gallery-grid");
  const badges = Object.keys(state.badges).length;
  $("gallery-sub").textContent = `${postcardCount()}/${LEVELS.length} kartu pos terkumpul • ${badges} lencana sempurna • Selesaikan adegan untuk membuka kartu posnya`;
  let html = "";
  LEVELS.forEach((L, i) => {
    const got = !!state.postcards[i];
    const st = state.stars[i] ? "★".repeat(state.stars[i]) + "☆".repeat(3 - state.stars[i]) : "☆☆☆";
    if (got) {
      html += `<div class="gal-cell got postcard"><div class="pc-thumb">${renderScene("A", L)}</div>` +
        `<div class="pc-stamp">✓ SELESAI</div>` +
        `<div class="gc-label">${L.name}</div><div class="gc-scene">${L.diffs.length} perbedaan • ${st}</div></div>`;
    } else {
      html += `<div class="gal-cell locked postcard"><div class="pc-thumb locked"><div class="pc-silhouette">🔒</div></div>` +
        `<div class="gc-label">???</div><div class="gc-scene">${L.name} • terkunci</div></div>`;
    }
  });
  grid.innerHTML = html;
  $("gallery-overlay").classList.remove("hidden");
}

/* ---------------- Mode screenshot (?shot=) ----------------
   Indeks v5 (105 adegan = 21 template × 5 varian): pantai dasar = 10,
   pantai Senja (cermin) = 11, hutan dasar = 20, bermain dasar = 80,
   kebun binatang dasar = 90. */
function applyShot(shot) {
  state.shot = true;
  if (shot === "cover") {
    state.level = 0; state.found = new Set(); state.timeLeft = LEVELS[0].time; state.phase = "cover";
    render();
    showCard("SELISIH", `Bersama Si Lensa, burung hantu detektif — cari perbedaannya! 8 mode: Lentera • Kilat • Cermin • Hati • Malam • Rush • Zoom.`,
      "", `${LEVELS.length} adegan • Timer • Hint • Bintang • 12 Jenis Perbedaan`, "MULAI MAIN", () => {},
      `<b>${LEVELS.length}</b> ADEGAN • <b>${TOTAL_DIFFS}</b> PERBEDAAN • <b>12</b> JENIS • <b>8</b> MODE`, "idle");
    document.querySelector("#card-btn").onclick = () => {};
    return;
  }
  if (shot === "play") {
    startLevel(10); stopTimer();
    state.found = new Set(["boat", "umb"]); state.collection[10] = ["boat", "umb"];
    state.score = 1250; state.streak = 2; state.phase = "play"; render();
    setMsg("Ketemu! Payung berubah warna (2/9) +313 (streak 2 ×1.25)");
    return;
  }
  if (shot === "found") {
    startLevel(80); stopTimer();
    state.found = new Set(["slide", "swing", "ball"]); state.collection[80] = ["slide", "swing", "ball"];
    state.score = 3400; state.streak = 3; state.timeLeft = 121; state.phase = "play"; render();
    setMsg("Ketemu! Bola bergeser (3/10) +375 (streak 3 ×1.5)");
    return;
  }
  if (shot === "complete") {
    state.level = LEVELS.length - 1; state.score = 24750; state.stars = LEVELS.map(() => 3);
    state.badges = {}; LEVELS.forEach((_, i) => { state.badges[i] = true; state.postcards[i] = true; });
    LEVELS.forEach((L, i) => { state.collection[i] = L.diffs.map((d) => d.id); });
    state.found = new Set(LEVELS[state.level].diffs.map((d) => d.id));
    state.timeLeft = 34; state.phase = "leveldone"; state.mascotPose = "celebrate"; render();
    showCard("SEMUA LEVEL SELESAI!", `Kamu menemukan semua ${TOTAL_DIFFS} perbedaan di ${LEVELS.length} adegan. Si Lensa merayakan!`,
      "★★★", `Skor total: 24.750 • Kartu pos: ${postcardCount()}/${LEVELS.length}`,
      "MAIN LAGI", () => {},
      `<b>${LEVELS.length}</b> ADEGAN • <b>${TOTAL_DIFFS}</b> PERBEDAAN • <b>${postcardCount()}</b> KARTU POS`, "celebrate");
    document.querySelector("#card-btn").onclick = () => {};
    return;
  }
  if (shot === "lantern") {
    startLevel(20); stopTimer();
    state.found = new Set(["mush", "frog"]); state.collection[20] = ["mush", "frog"];
    state.score = 2150; state.streak = 2; state.phase = "play";
    state.lanternPos = { x: 300, y: 180 };
    setLantern(true);
    render();
    setMsg("Mode Lentera: cari perbedaan dalam gelap! (2/10)");
    return;
  }
  if (shot === "gallery") {
    startLevel(0); stopTimer();
    state.collection[0] = LEVELS[0].diffs.slice(0, 5).map((d) => d.id);
    state.collection[5] = LEVELS[5].diffs.slice(0, 3).map((d) => d.id);
    state.collection[10] = LEVELS[10].diffs.slice(0, 2).map((d) => d.id);
    state.badges[0] = true; state.stars[0] = 3;
    state.postcards[0] = true; state.postcards[5] = true; state.postcards[10] = true;
    state.found = new Set(state.collection[0]); state.score = 5600; state.phase = "play"; render();
    openGallery();
    return;
  }
  if (shot === "kilat") {
    setKilat(true);
    startLevel(90); stopTimer();
    state.found = new Set(["spots", "monkey"]); state.collection[90] = ["spots", "monkey"];
    state.streak = 7; state.score = 7800; state.phase = "play"; render();
    setMsg("Ketemu! Monyet hilang (2/10) +625 (streak 7 ×2.5)");
    return;
  }
  if (shot === "mirror") {
    startLevel(90); stopTimer();
    state.found = new Set(["spots", "monkey"]); state.collection[90] = ["spots", "monkey"];
    state.score = 4900; state.streak = 4; state.phase = "play";
    setMirror(true);
    render();
    setMsg("Mode Cermin: gambar B dicerminkan! (2/10) +438 (streak 4 ×1.75)");
    return;
  }
  if (shot === "hati") {
    setHati(true);
    startLevel(10); stopTimer();
    state.found = new Set(["boat"]); state.collection[10] = ["boat"];
    state.hearts = 2; state.misses = 1; state.score = 1950; state.phase = "play"; render();
    setMsg("Salah klik! Nyawa berkurang — sisa 2 hati. Waktu −5 detik!");
    return;
  }
  if (shot === "levels") {
    state.level = 0; state.found = new Set(); state.timeLeft = LEVELS[0].time; state.phase = "cover";
    state.collection[0] = LEVELS[0].diffs.slice(0, 4).map((d) => d.id);
    state.stars[0] = 3; state.badges[0] = true;
    render();
    openLevels();
    return;
  }
  if (shot === "night") {
    setNight(true);
    startLevel(90); stopTimer();
    state.found = new Set(["spots", "monkey"]); state.collection[90] = ["spots", "monkey"];
    state.score = 4900; state.streak = 4; state.phase = "play"; render();
    setMsg("Mode Malam: suasana malam — cari perbedaannya! (2/10)");
    return;
  }
  if (shot === "rush") {
    setRush(true);
    startLevel(10); stopTimer();
    state.found = new Set(["boat", "umb"]); state.collection[10] = ["boat", "umb"];
    state.streak = 5; state.score = 6300; state.timeLeft = 47; state.rushCleared = 2; state.phase = "play"; render();
    setMsg("Ketemu! Payung berubah warna (2/9) +438 (streak 5 ×1.75) +5 detik!");
    return;
  }
  if (shot === "zoom") {
    startLevel(80); stopTimer();
    state.found = new Set(["slide"]); state.collection[80] = ["slide"];
    state.score = 2100; state.streak = 1; state.phase = "play";
    setZoom(true);
    zoomMove({ x: 300, y: 180 }, "panel-a");
    render();
    setMsg("Mode Zoom: kaca pembesar mengikuti kursor! (1/10)");
    return;
  }
  if (shot === "zoo") {
    startLevel(90); stopTimer();
    state.found = new Set(["spots"]); state.collection[90] = ["spots"];
    state.score = 1250; state.streak = 1; state.phase = "play"; render();
    setMsg("Ketemu! Bercak jerapah berubah pola (1/10) +250 (streak 1 ×1)");
    return;
  }
  if (shot === "beach") {
    /* Pantai Senja varian Senja (cermin) — langit + palem yang diperbaiki */
    startLevel(11); stopTimer();
    state.score = 0; state.phase = "play"; render();
    setMsg("Temukan 9 perbedaan di pantai senja ini.");
    return;
  }
}

/* ---------------- Boot ---------------- */
(function boot() {
  const q = new URLSearchParams(location.search);
  const shot = q.get("shot");
  state.level = 0; state.found = new Set(); state.timeLeft = LEVELS[0].time;
  if (shot) { applyShot(shot); return; }
  state.phase = "cover";
  render();
  showCard("SELISIH", `Bersama Si Lensa, burung hantu detektif — cari perbedaannya! 8 mode: Lentera • Kilat • Cermin • Hati • Malam • Rush • Zoom.`,
    "", `${LEVELS.length} adegan • Timer • Hint • Bintang • 12 Jenis Perbedaan`, "MULAI MAIN", () => startLevel(0),
    `<b>${LEVELS.length}</b> ADEGAN • <b>${TOTAL_DIFFS}</b> PERBEDAAN • <b>12</b> JENIS • <b>8</b> MODE`, "idle");
})();

/* API untuk pengujian otomatis */
window.__game = {
  state, LEVELS, BASE_LEVELS, VARIANTS, TOTAL_DIFFS, DIFF_TYPES, mascotSVG, collectionCount,
  postcardCount, fmtScore, flipSVG,
  startLevel, clickAt, useHint, levelComplete, setLantern, lanternMove,
  setKilat, setHati, setMirror, setNight, setRush, setZoom, setMode, zoomMove,
  openLevels, openGallery,
  foundCount: () => state.found.size,
};
