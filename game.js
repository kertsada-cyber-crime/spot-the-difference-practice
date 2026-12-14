"use strict";
/* SELISIH — Cari Perbedaannya (REPO LATIHAN)
   Game spot-the-difference orisinal. 16 adegan digambar prosedural (SVG)
   lewat generator bervariasi dengan seed; perbedaan terprogram dan
   deterministik (jenis: hilang, tambah, warna, ukuran, pindah).
   Tanpa gambar eksternal. Mode khusus: LENTERA (cari dalam gelap). */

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
function seedOf(s) {
  let h = 2166136261;
  for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const pick = (S, arr) => arr[Math.floor(S() * arr.length)];

/* ---------------- Helper gambar kecil (dipakai semua adegan) ---------------- */
function cloud(x, y, s = 1, o = 0.95) {
  return `<g fill="#fff" opacity="${o}"><ellipse cx="${x}" cy="${y}" rx="${42 * s}" ry="${18 * s}"/>` +
    `<ellipse cx="${x + 30 * s}" cy="${y - 7 * s}" rx="${30 * s}" ry="${15 * s}"/>` +
    `<ellipse cx="${x - 32 * s}" cy="${y + 4 * s}" rx="${26 * s}" ry="${12 * s}"/></g>`;
}
function bird(x, y, s = 1, c = "#33415c") {
  return `<path d="M${x} ${y} q${7 * s} ${-8 * s} ${14 * s} 0 q${7 * s} ${-8 * s} ${14 * s} 0" stroke="${c}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
}
function flower(x, y, c, ctr = "#ffd93b") {
  let p = "";
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    p += `<circle cx="${(x + Math.cos(a) * 7).toFixed(1)}" cy="${(y + Math.sin(a) * 7).toFixed(1)}" r="5.5" fill="${c}"/>`;
  }
  return `<g><line x1="${x}" y1="${y + 6}" x2="${x}" y2="${y + 20}" stroke="#2e9e44" stroke-width="2.5"/>${p}<circle cx="${x}" cy="${y}" r="4" fill="${ctr}"/></g>`;
}
function grassTuft(x, y, s = 1, c = "#2e9e44") {
  return `<g stroke="${c}" stroke-width="2.5" fill="none" stroke-linecap="round">` +
    `<path d="M${x} ${y} q${-4 * s} ${-12 * s} ${-8 * s} ${-16 * s}"/>` +
    `<path d="M${x + 4} ${y} q0 ${-13 * s} ${2 * s} ${-18 * s}"/>` +
    `<path d="M${x + 8} ${y} q${4 * s} ${-11 * s} ${9 * s} ${-15 * s}"/></g>`;
}
function tree(x, y, s, leaf = "#2e9e44", leaf2 = "#37b24d", fruit = null) {
  return `<g><rect x="${x - 7 * s}" y="${y - 40 * s}" width="${14 * s}" height="${44 * s}" fill="#8b5a2b"/>` +
    `<circle cx="${x}" cy="${y - 62 * s}" r="${30 * s}" fill="${leaf}"/>` +
    `<circle cx="${x - 24 * s}" cy="${y - 42 * s}" r="${20 * s}" fill="${leaf2}"/>` +
    `<circle cx="${x + 24 * s}" cy="${y - 42 * s}" r="${20 * s}" fill="${leaf2}"/>` +
    (fruit ? `<circle cx="${x - 14 * s}" cy="${y - 52 * s}" r="6" fill="${fruit}"/><circle cx="${x + 16 * s}" cy="${y - 40 * s}" r="6" fill="${fruit}"/>` : "") + `</g>`;
}
function bush(x, y, s, c = "#37b24d") {
  return `<g fill="${c}"><circle cx="${x}" cy="${y}" r="${16 * s}"/><circle cx="${x - 14 * s}" cy="${y + 4 * s}" r="${12 * s}"/><circle cx="${x + 14 * s}" cy="${y + 4 * s}" r="${12 * s}"/></g>`;
}
function rock(x, y, s, c = "#9c9c9c") {
  return `<ellipse cx="${x}" cy="${y}" rx="${16 * s}" ry="${10 * s}" fill="${c}"/><ellipse cx="${x - 4 * s}" cy="${y - 3 * s}" rx="${8 * s}" ry="${5 * s}" fill="#bdbdbd"/>`;
}
function mush(x, y, s, cap = "#e63946") {
  return `<g><rect x="${x - 3 * s}" y="${y}" width="${6 * s}" height="${12 * s}" fill="#fff8e1"/>` +
    `<path d="M${x - 12 * s} ${y + 2} A${12 * s} ${10 * s} 0 0 1 ${x + 12 * s} ${y + 2} Z" fill="${cap}"/>` +
    `<circle cx="${x - 5 * s}" cy="${y - 4 * s}" r="2" fill="#fff"/><circle cx="${x + 5 * s}" cy="${y - 6 * s}" r="2" fill="#fff"/></g>`;
}
function butterfly(x, y, c, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="-6" cy="0" rx="7" ry="10" fill="${c}" transform="rotate(-25 -6 0)"/>` +
    `<ellipse cx="6" cy="0" rx="7" ry="10" fill="${c}" transform="rotate(25 6 0)"/>` +
    `<ellipse cx="-6" cy="0" rx="3" ry="5" fill="#fff" opacity=".7" transform="rotate(-25 -6 0)"/>` +
    `<ellipse cx="6" cy="0" rx="3" ry="5" fill="#fff" opacity=".7" transform="rotate(25 6 0)"/>` +
    `<line x1="0" y1="-6" x2="0" y2="8" stroke="#333" stroke-width="2"/></g>`;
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
/* Langit berlapis: gradasi + matahari/bulan + awan + burung (seeded, identik A/B). */
function skyLayer(side, S, pal) {
  const id = `sky${side}${pal.key}`;
  let out = gradDef(id, pal.stops) + `<rect width="560" height="360" fill="url(#${id})"/>`;
  if (pal.moon) {
    out += `<circle cx="${pal.celX}" cy="${pal.celY}" r="${pal.celR}" fill="#f8f9fa" stroke="#dee2e6" stroke-width="2"/>` +
      `<circle cx="${pal.celX - 10}" cy="${pal.celY - 6}" r="6" fill="#e9ecef"/><circle cx="${pal.celX + 8}" cy="${pal.celY + 8}" r="4" fill="#e9ecef"/>`;
  } else {
    out += `<circle cx="${pal.celX}" cy="${pal.celY}" r="${pal.celR}" fill="${pal.cel}" stroke="${pal.celStroke || "#e8a100"}" stroke-width="3"/>`;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      out += `<line x1="${pal.celX + Math.cos(a) * (pal.celR + 6)}" y1="${pal.celY + Math.sin(a) * (pal.celR + 6)}" x2="${pal.celX + Math.cos(a) * (pal.celR + 14)}" y2="${pal.celY + Math.sin(a) * (pal.celR + 14)}" stroke="${pal.cel}" stroke-width="3" stroke-linecap="round"/>`;
    }
  }
  for (let i = 0; i < (pal.cloudN ?? 3); i++) {
    out += cloud(60 + S() * 440, 30 + S() * 70, 0.7 + S() * 0.6, pal.cloudOp ?? 0.95);
  }
  for (let i = 0; i < (pal.birdN ?? 3); i++) {
    out += bird(120 + S() * 340, 40 + S() * 60, 0.8 + S() * 0.5, pal.birdC || "#33415c");
  }
  if (pal.stars) {
    for (let i = 0; i < 26; i++) out += sparkle(20 + S() * 520, 10 + S() * 150, 0.4 + S() * 0.6, "#fff");
  }
  return out;
}
/* Bunga/rumput acak di tanah (identik A/B karena seed sama). */
function meadow(S, y0, y1, n, colors) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = 15 + S() * 530, y = y0 + S() * (y1 - y0);
    out += S() < 0.6 ? flower(x, y, pick(S, colors)) : grassTuft(x, y, 0.8 + S() * 0.5);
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
    skyLayer(side, S, { key: "park", stops: [[0, "#7ec8f7"], [1, "#cfeeff"]], cel: sun, celX: 90, celY: 60, celR: 34, cloudN: 2, birdN: 2 }) +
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
    (B ? `` : butterfly(250, 140, "#ff9f1c")) + butterfly(350, 110, "#b5179e", 0.8) +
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
    `<rect width="560" height="360" fill="#ffe8c2"/>${tiles}` +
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
    `</svg>`;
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
    skyLayer(side, S, { key: "beach", stops: [[0, "#ffb703"], [0.55, "#fb8500"], [1, "#ff6b35"]], cel: "#fff3b0", celX: 430, celY: 90, celR: sunR, celStroke: "#ffd93b", cloudN: 1, birdN: 2 }) +
    (B ? `` : `<g fill="#fff" opacity="0.9"><ellipse cx="250" cy="50" rx="44" ry="15"/><ellipse cx="280" cy="42" rx="28" ry="12"/></g>`) +
    `<rect y="180" width="560" height="90" fill="#219ebc"/>` +
    `<path d="M0 200 Q90 188 180 200 T360 200 T560 200" stroke="#8ecae6" stroke-width="4" fill="none"/>` +
    `<path d="M0 225 Q120 214 240 225 T560 225" stroke="#8ecae6" stroke-width="3" fill="none"/>` +
    `<path d="M0 250 Q140 242 280 250 T560 250" stroke="#8ecae6" stroke-width="2.5" fill="none"/>` +
    fish(200, 210, 0.8, "#ffd93b") + fish(320, 240, 0.7, "#ff9f1c", -1) +
    (B ? `` : `<g><path d="M400 168 L430 168 L424 150 L406 150 Z" fill="#8b5a2b"/><path d="M406 150 L415 128 L424 150 Z" fill="#fff"/><rect x="414" y="122" width="3" height="8" fill="#8b5a2b"/></g>`) +
    `<rect y="270" width="560" height="90" fill="#f4d58d"/>` +
    `<g><path d="M80 270 Q86 190 96 150" stroke="#8b5a2b" stroke-width="10" fill="none"/>` +
    `<path d="M92 170 Q60 130 30 150 Q70 150 92 170" fill="#2e9e44"/><path d="M92 170 Q120 120 160 140 Q120 150 92 170" fill="#37b24d"/>` +
    `<path d="M92 170 Q100 120 130 100 Q105 140 92 170" fill="#2e9e44"/>` +
    `<circle cx="98" cy="148" r="${B ? 7 : 13}" fill="#8b5a2b"/><circle cx="112" cy="158" r="9" fill="#8b5a2b"/></g>` +
    `<g><line x1="150" y1="270" x2="150" y2="180" stroke="#8b5a2b" stroke-width="5"/>` +
    `<path d="M150 180 A70 70 0 0 1 220 180 Z" fill="${umb}"/><path d="M150 180 A70 70 0 0 1 185 180 Z" fill="#fff"/>` +
    `<path d="M150 180 A70 70 0 0 1 220 180 Z" fill="none" stroke="#fff" stroke-width="2"/><path d="M150 180 L150 168" stroke="#8b5a2b" stroke-width="4"/></g>` +
    `<g><circle cx="${ballX}" cy="300" r="24" fill="#fff" stroke="#ccc" stroke-width="2"/>` +
    `<path d="M${ballX} 276 A24 24 0 0 1 ${ballX + 20} 288 L${ballX} 300 Z" fill="#e63946"/>` +
    `<path d="M${ballX} 276 A24 24 0 0 0 ${ballX - 20} 288 L${ballX} 300 Z" fill="#4361ee"/>` +
    `<path d="M${ballX - 20} 312 A24 24 0 0 0 ${ballX + 20} 312 L${ballX} 300 Z" fill="#ffd93b"/></g>` +
    `<g><path d="M480 310 l7 14 15 2 -11 11 3 15 -14 -7 -14 7 3 -15 -11 -11 15 -2 Z" fill="#ff6b6b"/></g>` +
    (B ? `<g><path d="M60 320 l5 10 11 1 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -1 Z" fill="#e63946"/></g>` : ``) +
    (B ? `<g transform="translate(470 250)"><ellipse cx="0" cy="0" rx="12" ry="9" fill="#e63946"/><circle cx="-14" cy="-4" r="4" fill="#e63946"/><circle cx="-14" cy="4" r="4" fill="#e63946"/><circle cx="14" cy="-4" r="4" fill="#e63946"/><circle cx="14" cy="4" r="4" fill="#e63946"/><circle cx="-5" cy="-3" r="2" fill="#222"/><circle cx="5" cy="-3" r="2" fill="#222"/></g>` : ``) +
    `<g><path d="M210 320 q10 -12 20 0 q10 -12 20 0" stroke="${shell}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="M210 330 q10 8 20 0 q10 8 20 0" stroke="${shell}" stroke-width="5" fill="none" stroke-linecap="round"/></g>` +
    `<g fill="#fff" opacity=".8"><circle cx="120" cy="300" r="4"/><circle cx="250" cy="335" r="4"/><circle cx="420" cy="330" r="4"/><circle cx="520" cy="290" r="4"/><circle cx="180" cy="285" r="3"/><circle cx="350" cy="340" r="3"/></g>` +
    `<g><rect x="380" y="300" width="46" height="34" rx="4" fill="#ff9f1c"/><path d="M380 300 h46 l-8 -14 h-30 Z" fill="#e63946"/><circle cx="403" cy="312" r="6" fill="#fff"/></g>` +
    `<g stroke="#d9a05b" stroke-width="2" fill="none" opacity=".7"><path d="M140 290 q6 4 12 0 M160 330 q6 4 12 0 M300 285 q6 4 12 0"/></g>` +
    `<g fill="#fff" opacity=".8"><circle cx="90" cy="310" r="3"/><circle cx="200" cy="290" r="3"/><circle cx="280" cy="340" r="3"/><circle cx="330" cy="290" r="3"/><circle cx="460" cy="345" r="3"/><circle cx="540" cy="330" r="3"/></g>` +
    `<g><path d="M260 305 q8 -10 16 0 q8 -10 16 0" stroke="#ff6b6b" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M260 313 q8 6 16 0 q8 6 16 0" stroke="#ff6b6b" stroke-width="4" fill="none" stroke-linecap="round"/></g>` +
    `<g><path d="M440 285 l4 8 9 1 -6 6 2 9 -9 -4 -9 4 2 -9 -6 -6 9 -1 Z" fill="#b5179e"/></g>` +
    `<g stroke="#d9a05b" stroke-width="2" fill="none" opacity=".7"><path d="M240 300 q6 4 12 0 M260 335 q6 4 12 0 M460 305 q6 4 12 0"/></g>` +
    `</svg>`;
}

/* ================= ADEGAN 4 — PASAR PAGI ================= */
function sceneMarket(side) {
  const B = side === "B";
  const S = rng(seedOf("market"));
  const awn = B ? "#2ec4b6" : "#e63946";
  const awn3 = B ? "#ff6b6b" : "#4361ee";
  const boardTxt = B ? "BUAH" : "SAYUR";
  const banana = B ? "#ff9f1c" : "#ffd93b";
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
    skyLayer(side, S, { key: "market", stops: [[0, "#a8e0ff"], [1, "#fff3c4"]], cel: "#ffd93b", celX: 500, celY: 55, celR: 30, cloudN: 3, birdN: 3 }) +
    `<path d="M0 210 Q140 170 280 200 T560 195 V360 H0 Z" fill="#8ac926"/>` +
    `<path d="M0 250 Q180 225 360 248 T560 245 V360 H0 Z" fill="#6a994e"/>` +
    `<path d="M0 290 Q200 270 400 292 T560 288 V360 H0 Z" fill="#c9a86a"/>` +
    stall(40, 130, awn, "#ffe8c2") + stall(210, 130, "#ff9f1c", "#e0fbfc") + stall(380, 130, awn3, "#ffe8c2") +
    `<g><rect x="52" y="96" width="96" height="22" rx="6" fill="#fff" stroke="#8b5a2b" stroke-width="2"/><text x="100" y="112" font-size="13" font-weight="900" text-anchor="middle" fill="#c1440e">BUAH SEGAR</text></g>` +
    `<g><rect x="222" y="96" width="96" height="22" rx="6" fill="#fff" stroke="#8b5a2b" stroke-width="2"/><text x="270" y="112" font-size="13" font-weight="900" text-anchor="middle" fill="#c1440e">${boardTxt}</text></g>` +
    fruitPile(80, 196, "#ff4d6d", 6) + (B ? `` : fruitPile(130, 196, "#ff4d6d", 3)) +
    fruitPile(250, 196, "#ff9f1c", 5) + (B ? `` : fruitPile(300, 196, "#2e9e44", 5)) +
    `<g><path d="M420 196 q6 -14 12 0 q6 -14 12 0 q6 -14 12 0" stroke="${banana}" stroke-width="7" fill="none" stroke-linecap="round"/></g>` +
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
  const carX = B ? 380 : 300;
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
    (B ? `<g fill="#fff"><circle cx="120" cy="40" r="3"/><circle cx="200" cy="70" r="2.5"/><circle cx="300" cy="30" r="3"/><circle cx="380" cy="55" r="2.5"/></g>` : ``) +
    building(20, 90, 200, "#232a4a") + building(120, 70, 260, "#2b355e") + building(200, 100, 170, "#1e2745") +
    building(310, 80, 240, "#2b355e") + building(400, 70, 180, "#232a4a") + building(480, 60, 230, "#1e2745") +
    (B ? `` : `<g><rect x="225" y="130" width="50" height="30" fill="#ff9f1c"/><circle cx="250" cy="145" r="8" fill="#fff"/></g>`) +
    `<rect y="300" width="560" height="60" fill="#3a3a3a"/>` +
    `<rect y="300" width="560" height="4" fill="#555"/>` +
    `<line x1="0" y1="330" x2="560" y2="330" stroke="#ffd93b" stroke-width="3" stroke-dasharray="24 18"/>` +
    `<g><rect x="90" y="250" width="8" height="55" fill="#222"/><circle cx="94" cy="244" r="14" fill="${lampC}"/><circle cx="94" cy="244" r="20" fill="${lampC}" opacity=".25"/></g>` +
    (B ? `` : `<g><rect x="470" y="250" width="8" height="55" fill="#222"/><circle cx="474" cy="244" r="14" fill="#ffd93b"/><circle cx="474" cy="244" r="20" fill="#ffd93b" opacity=".25"/></g>`) +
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
  const satX = B ? 420 : 350;
  const rocketY = B ? 120 : 150;
  const nebC = B ? "#4361ee" : "#8ecae6";
  const moonR = B ? 12 : 18;
  let stars = "";
  for (let i = 0; i < 40; i++) stars += sparkle(15 + S() * 530, 10 + S() * 330, 0.35 + S() * 0.7, S() < 0.7 ? "#fff" : "#ffd93b");
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    gradDef(`sky${side}space`, [[0, "#050510"], [0.6, "#0d1b3e"], [1, "#1d2b53"]]) +
    `<rect width="560" height="360" fill="url(#sky${side}space)"/>` + stars +
    (B ? `<g fill="#fff"><circle cx="100" cy="60" r="3"/><circle cx="180" cy="120" r="2.5"/><circle cx="480" cy="90" r="3"/><circle cx="300" cy="40" r="2.5"/></g>` : ``) +
    `<g><circle cx="110" cy="280" r="55" fill="#219ebc"/><path d="M70 260 Q110 235 150 260 Q130 285 110 285 Q90 285 70 260" fill="#2a9d8f" opacity=".7"/><path d="M75 300 Q110 285 145 300 Q120 320 100 315 Q85 312 75 300" fill="#2a9d8f" opacity=".7"/></g>` +
    (B ? `<path d="M80 265 q14 -8 28 0 q-10 8 -14 10 q-8 -2 -14 -10" fill="#fff" opacity=".8"/>` : ``) +
    `<g><circle cx="470" cy="70" r="26" fill="${planetC}"/><ellipse cx="470" cy="70" rx="40" ry="10" fill="none" stroke="#ffd93b" stroke-width="3" transform="rotate(-20 470 70)"/></g>` +
    `<g transform="translate(280 ${rocketY})"><path d="M0 -34 Q14 -10 12 14 L-12 14 Q-14 -10 0 -34" fill="#fff" stroke="#ccc" stroke-width="2"/><circle cx="0" cy="-6" r="8" fill="#bde0fe" stroke="#4361ee" stroke-width="2"/><path d="M-12 8 L-24 22 L-12 16 Z" fill="#e63946"/><path d="M12 8 L24 22 L12 16 Z" fill="#e63946"/><path d="M-6 14 Q0 34 6 14 Z" fill="#ff9f1c"/><path d="M-3 14 Q0 26 3 14 Z" fill="#ffd93b"/></g>` +
    (B ? `` : `<g transform="translate(180 200)"><circle cx="0" cy="0" r="14" fill="#fff"/><rect x="-18" y="-6" width="10" height="12" rx="3" fill="#4361ee"/><rect x="8" y="-6" width="10" height="12" rx="3" fill="#4361ee"/><circle cx="-5" cy="-2" r="3" fill="#222"/><circle cx="5" cy="-2" r="3" fill="#222"/><path d="M-4 6 q4 3 8 0" stroke="#222" stroke-width="2" fill="none"/><path d="M-4 14 q-6 10 -2 16 M4 14 q6 10 2 16" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`) +
    `<g transform="translate(${satX} 220)"><rect x="-16" y="-8" width="32" height="16" rx="3" fill="#c0c0c0"/><rect x="-34" y="-5" width="16" height="10" fill="#4361ee"/><rect x="18" y="-5" width="16" height="10" fill="#4361ee"/><circle cx="0" cy="-14" r="4" fill="#ff9f1c"/></g>` +
    `<g><circle cx="520" cy="300" r="${moonR}" fill="#e9ecef"/><circle cx="514" cy="296" r="4" fill="#ccc"/><circle cx="526" cy="304" r="3" fill="#ccc"/></g>` +
    (B ? `<g><circle cx="60" cy="120" r="12" fill="#ff9f1c"/><ellipse cx="60" cy="120" rx="20" ry="5" fill="none" stroke="#ffd93b" stroke-width="2" transform="rotate(-15 60 120)"/></g>` : ``) +
    `<g><ellipse cx="60" cy="330" rx="40" ry="8" fill="${nebC}" opacity=".5"/><ellipse cx="60" cy="330" rx="24" ry="5" fill="#fff" opacity=".5"/></g>` +
    `</svg>`;
}

/* ================= ADEGAN 8 — PERPUSTAKAAN ================= */
function sceneLibrary(side) {
  const B = side === "B";
  const S = rng(seedOf("library"));
  const globeC = B ? "#2ec4b6" : "#219ebc";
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
    `<g><circle cx="470" cy="285" r="16" fill="${globeC}"/><path d="M458 278 q12 -8 24 0 q-6 10 -12 12 q-8 -4 -12 -12" fill="#2e9e44"/><path d="M462 292 q8 6 16 0" stroke="#2e9e44" stroke-width="3" fill="none"/><rect x="466" y="300" width="8" height="10" fill="#8b5a2b"/><ellipse cx="470" cy="312" rx="14" ry="4" fill="#6b4423"/></g>` +
    (B ? `<g><ellipse cx="90" cy="330" rx="22" ry="10" fill="#ff9f1c"/><circle cx="78" cy="318" r="11" fill="#ff9f1c"/><path d="M68 310 l-6 -8 M88 310 l6 -8" stroke="#ff9f1c" stroke-width="3" stroke-linecap="round"/><circle cx="74" cy="316" r="2" fill="#222"/><circle cx="82" cy="316" r="2" fill="#222"/></g>` : ``) +
    `<g><circle cx="70" cy="60" r="26" fill="#fff" stroke="#8b5a2b" stroke-width="3"/><line x1="70" y1="60" x2="70" y2="42" stroke="#222" stroke-width="2.5"/><line x1="70" y1="60" x2="${clkX}" y2="${clkY}" stroke="#222" stroke-width="2.5"/><circle cx="70" cy="60" r="2.5" fill="#222"/></g>` +
    (B ? `` : `<g><rect x="520" y="120" width="26" height="40" rx="4" fill="#2e9e44"/><path d="M528 120 q-4 -14 4 -18 M534 120 q4 -12 12 -14" stroke="#2e9e44" stroke-width="3" fill="none"/></g>`) +
    `</svg>`;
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
    skyLayer(side, S, { key: "lake", stops: [[0, "#8ecae6"], [0.6, "#cfeeff"], [1, "#e0fbfc"]], cel: "#ffd93b", celX: 80, celY: 55, celR: sunR, cloudN: 3, birdN: 3 }) +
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
  const cowSpot = B ? "#b5179e" : "#222";
  const bwinC = B ? "#ff9f1c" : "#bde0fe";
  const doorC = B ? "#2ec4b6" : "#8b5a2b";
  const bflyC = B ? "#4361ee" : "#ff9f1c";
  // lumbung
  const barn = `<g><path d="M60 200 L110 150 L160 200 Z" fill="#a4133c"/><rect x="60" y="200" width="100" height="80" fill="#c1440e"/><rect x="95" y="230" width="30" height="50" fill="${doorC}"/><path d="M95 230 L125 280 M125 230 L95 280" stroke="#6b4423" stroke-width="3"/><rect x="75" y="212" width="18" height="18" fill="${bwinC}"/><rect x="127" y="212" width="18" height="18" fill="#bde0fe"/></g>`;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    skyLayer(side, S, { key: "farm", stops: [[0, "#7ec8f7"], [1, "#fff3c4"]], cel: "#ffd93b", celX: sunX, celY: 55, celR: 32, cloudN: 3, birdN: 3 }) +
    `<path d="M0 230 Q140 200 280 225 T560 220 V360 H0 Z" fill="#8ac926"/>` +
    `<path d="M0 280 Q180 255 360 280 T560 275 V360 H0 Z" fill="#6a994e"/>` +
    `<path d="M0 320 Q200 300 400 322 T560 318 V360 H0 Z" fill="#588157"/>` +
    barn +
    `<g transform="translate(500 200)"><rect x="-4" y="-40" width="8" height="80" fill="#8b5a2b"/><circle cx="0" cy="-46" r="${windR}" fill="none" stroke="#6b4423" stroke-width="3"/><path d="M0 -46 L0 ${-46 - windR} M0 -46 L${windR} -46 M0 -46 L0 ${-46 + windR} M0 -46 L${-windR} -46" stroke="#6b4423" stroke-width="3"/><circle cx="0" cy="-46" r="5" fill="#e63946"/></g>` +
    `<g><ellipse cx="240" cy="300" rx="26" ry="16" fill="#fff"/><circle cx="262" cy="288" r="12" fill="#fff"/><circle cx="266" cy="286" r="2" fill="#222"/><path d="M272 288 l8 3 -8 3 Z" fill="#ff9f1c"/><rect x="226" y="312" width="6" height="12" fill="#fff"/><rect x="244" y="312" width="6" height="12" fill="#fff"/><ellipse cx="240" cy="298" rx="10" ry="7" fill="${cowSpot}"/></g>` +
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
    skyLayer(side, S, { key: "station", stops: [[0, "#a8e0ff"], [1, "#ffe8c2"]], cel: "#ffd93b", celX: 500, celY: 50, celR: 28, cloudN: 3, birdN: 2 }) +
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
    `</svg>`;
}

/* ================= ADEGAN 12 — KEBUN BUNGA ================= */
function sceneGarden(side) {
  const B = side === "B";
  const S = rng(seedOf("garden"));
  const roseC = B ? "#b5179e" : "#ff4d6d";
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
    skyLayer(side, S, { key: "garden", stops: [[0, "#7ec8f7"], [1, "#e0fbfc"]], cel: "#ffd93b", celX: 90, celY: 55, celR: 32, cloudN: 3, birdN: 3 }) +
    `<path d="M0 220 Q140 190 280 215 T560 210 V360 H0 Z" fill="#7ec850"/>` +
    `<path d="M0 250 Q180 230 360 250 T560 245 V360 H0 Z" fill="#5cb531"/>` +
    `<path d="M0 120 h560" stroke="#fff" stroke-width="4"/><path d="M0 132 h560" stroke="#fff" stroke-width="4"/>` +
    (() => { let f = ""; for (let x = 30; x < 560; x += 70) f += `<line x1="${x}" y1="112" x2="${x}" y2="140" stroke="#8b5a2b" stroke-width="4"/>`; return f; })() +
    tree(60, 210, 1.2, "#2e9e44", "#37b24d", B ? null : "#ff6b6b") + tree(510, 215, 1.1, "#1b7a3d", "#2e9e44") +
    bush(140, 225, B ? 0.6 : 1) + bush(430, 228, 1.1) +
    rows +
    `<g transform="translate(280 200) scale(1.2)"><circle r="10" fill="${roseC}"/><circle cx="-9" cy="7" r="7" fill="${roseC}"/><circle cx="9" cy="7" r="7" fill="${roseC}"/><circle r="5" fill="#ffd93b"/></g>` +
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
    (B ? `` : `<g><circle cx="350" cy="320" r="16" fill="#fff"/><circle cx="350" cy="292" r="12" fill="#fff"/><circle cx="350" cy="272" r="9" fill="#fff"/><circle cx="346" cy="270" r="2" fill="#222"/><circle cx="354" cy="270" r="2" fill="#222"/><path d="M346 276 q4 3 8 0" stroke="#e63946" stroke-width="2" fill="none"/><path d="M336 288 L326 282 M364 288 L374 282" stroke="#8b5a2b" stroke-width="3" stroke-linecap="round"/><path d="M342 262 h16 l-3 -8 h-10 Z" fill="#e63946"/></g>`) +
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
  const fish2X = B ? 430 : 380;
  // kawanan ikan kecil (identik)
  let school = "";
  for (let i = 0; i < 6; i++) school += fish(120 + i * 26, 90 + (i % 3) * 18, 0.55, pick(S, ["#ffd93b", "#ff9f1c", "#ff4d6d"]), i % 2 ? -1 : 1);
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">` +
    gradDef(`sky${side}ocean`, [[0, "#0077b6"], [0.5, "#0096c7"], [1, "#48cae4"]]) +
    `<rect width="560" height="360" fill="url(#sky${side}ocean)"/>` +
    `<path d="M0 30 Q140 18 280 30 T560 28" stroke="#90e0ef" stroke-width="3" fill="none" opacity=".6"/>` +
    `<path d="M0 55 Q160 45 320 55 T560 52" stroke="#90e0ef" stroke-width="2.5" fill="none" opacity=".5"/>` +
    `<ellipse cx="280" cy="20" rx="300" ry="14" fill="#fff" opacity=".25"/>` +
    school +
    `<g fill="#fff" opacity=".7"><circle cx="200" cy="60" r="4"/><circle cx="210" cy="48" r="3"/><circle cx="260" cy="80" r="4"/><circle cx="330" cy="60" r="3"/><circle cx="420" cy="180" r="4"/><circle cx="430" cy="166" r="3"/><circle cx="150" cy="180" r="3"/><circle cx="160" cy="168" r="2.5"/></g>` +
    fish(520, 160, 0.6, "#ff9f1c") + fish(60, 120, 0.6, "#b5179e", -1) +
    `<g fill="#d9c27a"><circle cx="180" cy="342" r="3"/><circle cx="300" cy="346" r="3"/><circle cx="380" cy="340" r="3"/></g>` +
    `<g><ellipse cx="90" cy="200" rx="34" ry="22" fill="${turtleC}"/><circle cx="122" cy="196" r="12" fill="${turtleC}"/><circle cx="126" cy="193" r="2" fill="#222"/><path d="M60 190 q-14 -6 -20 2 M60 210 q-14 6 -20 -2 M96 178 q-4 -12 4 -16 M96 222 q-4 12 4 16" stroke="${turtleC}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M80 188 q10 -6 20 0 q10 -6 20 0" stroke="#1b7a3d" stroke-width="2" fill="none"/></g>` +
    (B ? `` : fish(300, 150, 1.1, "#ff4d6d")) + fish(fish2X, 120, 0.9, "#4361ee", -1) + fish(220, 240, 0.8, "#ffd93b") +
    (B ? `<g><circle cx="480" cy="80" r="5" fill="#fff" opacity=".8"/><circle cx="492" cy="66" r="4" fill="#fff" opacity=".8"/><circle cx="500" cy="52" r="3" fill="#fff" opacity=".8"/><circle cx="470" cy="96" r="4" fill="#fff" opacity=".8"/></g>` : `<g><circle cx="480" cy="80" r="5" fill="#fff" opacity=".8"/><circle cx="492" cy="66" r="4" fill="#fff" opacity=".8"/></g>`) +
    `<g transform="translate(60 300) scale(${coralS})"><path d="M0 0 q-6 -24 2 -38 M0 0 q4 -30 14 -40 M0 0 q-12 -16 -20 -22" stroke="#ff6b6b" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M0 0 q-6 -24 2 -38" stroke="#ff8fa3" stroke-width="4" fill="none" stroke-linecap="round"/></g>` +
    (B ? `` : `<g transform="translate(500 310)"><path d="M0 0 q-6 -22 2 -34 M0 0 q4 -26 14 -36" stroke="#b5179e" stroke-width="7" fill="none" stroke-linecap="round"/></g>`) +
    `<g><path d="M180 310 q8 -30 2 -55 M184 310 q10 -24 20 -40" stroke="#2e9e44" stroke-width="5" fill="none" stroke-linecap="round"/>` + (B ? `` : `<path d="M300 315 q-8 -28 -2 -50 M304 315 q-10 -22 -20 -36" stroke="#37b24d" stroke-width="5" fill="none" stroke-linecap="round"/>`) + `</g>` +
    `<g><path d="M250 330 l6 12 13 2 -10 9 3 13 -12 -6 -12 6 3 -13 -10 -9 13 -2 Z" fill="${starC}"/></g>` +
    `<g><path d="M${chestX} 320 h44 l-6 -20 h-32 Z" fill="#8b5a2b"/><path d="M${chestX} 300 h44 l-6 -10 h-32 Z" fill="#a67c52"/><rect x="${chestX + 18}" y="304" width="8" height="10" fill="#ffd93b"/><circle cx="${chestX + 8}" cy="312" r="3" fill="#ffd93b"/><circle cx="${chestX + 36}" cy="312" r="3" fill="#ff9f1c"/></g>` +
    `<rect y="330" width="560" height="30" fill="#e8d8a8"/>` +
    `<g fill="#d9c27a"><circle cx="120" cy="340" r="4"/><circle cx="240" cy="345" r="4"/><circle cx="460" cy="342" r="4"/><circle cx="520" cy="348" r="3"/><circle cx="60" cy="348" r="3"/></g>` +
    `<g><path d="M150 340 q8 -10 16 0 q8 -10 16 0" stroke="${shellC}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M150 348 q8 6 16 0 q8 6 16 0" stroke="${shellC}" stroke-width="4" fill="none" stroke-linecap="round"/></g>` +
    `</svg>`;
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
    `<rect width="560" height="360" fill="#ffe8c2"/>` +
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
    `</svg>`;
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
    `</svg>`;
}

/* ---------------- Data level (16 adegan) ---------------- */
const LEVELS = [
  { name: "Taman Pagi", intro: "Temukan 8 perbedaan di taman pagi ini.", time: 150, scene: scenePark, diffs: [
    { id: "sun", x: 90, y: 60, r: 40, type: "warna", label: "Matahari berubah warna" },
    { id: "flower", x: 180, y: 300, r: 26, type: "hilang", label: "Bunga merah hilang" },
    { id: "bird", x: 438, y: 78, r: 30, type: "tambah", label: "Burung muncul di langit" },
    { id: "tree", x: 460, y: 180, r: 62, type: "ukuran", label: "Pohon mengecil" },
    { id: "cloud", x: 336, y: 52, r: 48, type: "pindah", label: "Awan bergeser" },
    { id: "bench", x: 105, y: 278, r: 40, type: "warna", label: "Bangku berubah warna" },
    { id: "bfly", x: 250, y: 140, r: 24, type: "hilang", label: "Kupu-kupu hilang" },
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
    { id: "crab", x: 470, y: 250, r: 26, type: "tambah", label: "Kepiting muncul" },
    { id: "sun", x: 430, y: 90, r: 40, type: "ukuran", label: "Matahari mengecil" },
  ]},
  { name: "Pasar Pagi", intro: "Temukan 10 perbedaan di pasar pagi ini.", time: 180, scene: sceneMarket, diffs: [
    { id: "awn", x: 104, y: 117, r: 40, type: "warna", label: "Tenda kios berubah warna" },
    { id: "apples", x: 130, y: 196, r: 26, type: "hilang", label: "Apel di kios hilang" },
    { id: "balloon", x: 520, y: 120, r: 24, type: "tambah", label: "Balon muncul" },
    { id: "cart", x: 445, y: 300, r: 40, type: "pindah", label: "Gerobak bergeser" },
    { id: "sign", x: 307, y: 295, r: 40, type: "ukuran", label: "Papan harga memanjang" },
    { id: "cat", x: 180, y: 320, r: 24, type: "hilang", label: "Kucing oranye hilang" },
    { id: "banana", x: 438, y: 193, r: 26, type: "warna", label: "Pisang berubah warna" },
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
    { id: "car", x: 340, y: 315, r: 48, type: "pindah", label: "Mobil bergeser" },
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
    { id: "sat", x: 385, y: 220, r: 44, type: "pindah", label: "Satelit bergeser" },
    { id: "rocket", x: 280, y: 135, r: 40, type: "pindah", label: "Roket naik lebih tinggi" },
    { id: "stars", x: 180, y: 80, r: 60, type: "tambah", label: "Bintang-bintang muncul" },
    { id: "nebula", x: 60, y: 330, r: 36, type: "warna", label: "Nebula berubah warna" },
    { id: "ecloud", x: 110, y: 280, r: 30, type: "tambah", label: "Awan muncul di Bumi" },
    { id: "moon", x: 520, y: 300, r: 26, type: "ukuran", label: "Bulan kecil mengecil" },
    { id: "mini", x: 60, y: 120, r: 22, type: "tambah", label: "Planet kecil muncul" },
  ]},
  { name: "Perpustakaan", intro: "Temukan 10 perbedaan di perpustakaan ini.", time: 180, scene: sceneLibrary, diffs: [
    { id: "book", x: 158, y: 141, r: 26, type: "hilang", label: "Buku kuning hilang" },
    { id: "globe", x: 470, y: 285, r: 30, type: "warna", label: "Globe berubah warna" },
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
    { id: "cow", x: 240, y: 298, r: 30, type: "warna", label: "Bercak sapi berubah warna" },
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
    { id: "rose", x: 280, y: 200, r: 30, type: "warna", label: "Mawar besar berubah warna" },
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
    { id: "snowman", x: 350, y: 280, r: 34, type: "hilang", label: "Manusia salju hilang" },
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
    { id: "fish2", x: 405, y: 120, r: 36, type: "pindah", label: "Ikan biru bergeser" },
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
];
const TOTAL_DIFFS = LEVELS.reduce((n, L) => n + L.diffs.length, 0);

/* ---------------- State ---------------- */
const state = {
  level: 0, found: new Set(), score: 0, misses: 0, hintsLeft: 3,
  timeLeft: 150, timer: null, phase: "cover", stars: [], shot: false,
  lantern: false, lanternPos: { x: 280, y: 180 },
};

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

function render() {
  const L = level();
  let a = L.scene("A"), b = L.scene("B");
  for (const d of L.diffs) {
    if (state.found.has(d.id)) {
      const ring = ringSVG(d, "ring");
      a = a.replace("</svg>", ring + "</svg>");
      b = b.replace("</svg>", ring + "</svg>");
    }
  }
  $("svg-a").innerHTML = a;
  $("svg-b").innerHTML = b;
  $("chip-level").textContent = `LEVEL ${state.level + 1}/${LEVELS.length}`;
  $("chip-time").textContent = `⏱ ${fmtTime(Math.max(0, state.timeLeft))}`;
  $("chip-time").classList.toggle("low", state.timeLeft <= 15 && state.phase === "play");
  $("chip-score").textContent = `SKOR ${state.score}`;
  $("chip-found").textContent = L.diffs.map((d) => (state.found.has(d.id) ? "●" : "○")).join("");
  $("btn-hint").textContent = `💡 HINT (${state.hintsLeft})`;
  $("btn-hint").disabled = state.hintsLeft <= 0 || state.phase !== "play";
  $("btn-lantern").textContent = state.lantern ? "🔦 LENTERA ✓" : "🔦 LENTERA";
  $("btn-lantern").classList.toggle("on", state.lantern);
  const dots = $("dots");
  dots.innerHTML = L.diffs.map((d) =>
    `<div class="dot${state.found.has(d.id) ? " on" : ""}"></div>`).join("");
}

function setMsg(t) { $("msg").textContent = t; }

function showCard(title, sub, stars, scoreText, btnText, onBtn) {
  $("card-title").textContent = title;
  $("card-sub").textContent = sub;
  $("card-stars").textContent = stars || "";
  $("card-score").textContent = scoreText || "";
  $("card-btn").textContent = btnText;
  $("overlay").classList.remove("hidden");
  $("card-btn").onclick = () => { $("overlay").classList.add("hidden"); onBtn && onBtn(); };
}

function stopTimer() { if (state.timer) { clearInterval(state.timer); state.timer = null; } }

function startLevel(i) {
  state.level = i;
  state.found = new Set();
  state.misses = 0;
  state.hintsLeft = 3;
  state.timeLeft = LEVELS[i].time;
  state.phase = "play";
  setMsg(LEVELS[i].intro);
  render();
  stopTimer();
  state.timer = setInterval(() => {
    state.timeLeft -= 1;
    if (state.timeLeft <= 0) { state.timeLeft = 0; render(); levelTimeout(); return; }
    render();
  }, 1000);
}

function starsFor() {
  if (state.hintsLeft === 3 && state.misses <= 1) return 3;
  if (state.misses <= 3) return 2;
  return 1;
}

function levelComplete() {
  stopTimer();
  state.phase = "leveldone";
  const bonus = state.timeLeft * 5;
  state.score += bonus;
  const s = starsFor();
  state.stars[state.level] = s;
  render();
  const last = state.level === LEVELS.length - 1;
  showCard(
    last ? "SEMUA LEVEL SELESAI!" : `Level ${state.level + 1} Selesai!`,
    last ? `Kamu menemukan semua ${TOTAL_DIFFS} perbedaan di ${LEVELS.length} adegan.` : `${level().name} — semua ${level().diffs.length} perbedaan ketemu. Bonus waktu +${bonus}.`,
    "★".repeat(s) + "☆".repeat(3 - s),
    `Skor total: ${state.score}`,
    last ? "MAIN LAGI" : "LEVEL BERIKUTNYA",
    () => { if (last) { state.score = 0; state.stars = []; startLevel(0); } else startLevel(state.level + 1); },
  );
}

function levelTimeout() {
  stopTimer();
  state.phase = "timeout";
  showCard(
    "Waktu Habis!",
    `${level().name} — kamu menemukan ${state.found.size} dari ${level().diffs.length} perbedaan. Coba lagi!`,
    "", `Skor: ${state.score}`, "COBA LAGI",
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
      state.score += 100;
      setMsg(`Ketemu! ${d.label} (${state.found.size}/${L.diffs.length})`);
      render();
      if (state.found.size === L.diffs.length) levelComplete();
      return "found:" + d.id;
    }
  }
  state.misses += 1;
  state.timeLeft = Math.max(0, state.timeLeft - 5);
  setMsg("Bukan itu — salah klik, waktu −5 detik!");
  if (panelEl) {
    panelEl.classList.remove("wrong");
    void panelEl.offsetWidth;
    panelEl.classList.add("wrong");
  }
  render();
  if (state.timeLeft <= 0) levelTimeout();
  return "miss";
}

function useHint() {
  if (state.phase !== "play" || state.hintsLeft <= 0) return "no-hint";
  const L = level();
  const d = L.diffs.find((x) => !state.found.has(x.id));
  if (!d) return "none-left";
  state.hintsLeft -= 1;
  setMsg(`Hint: cari di sekitar ${d.label.toLowerCase()}…`);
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
    if (state.lantern) lanternMove(panelCoords(ev, $(pid)));
  });
}
$("btn-hint").addEventListener("click", useHint);
$("btn-lantern").addEventListener("click", () => setLantern(!state.lantern));

/* ---------------- Mode screenshot (?shot=) ---------------- */
function applyShot(shot) {
  state.shot = true;
  if (shot === "cover") {
    state.level = 0; state.found = new Set(); state.timeLeft = LEVELS[0].time; state.phase = "cover";
    render();
    showCard("SELISIH", `Cari perbedaannya! Dua gambar hampir sama — ${LEVELS.length} adegan, ${TOTAL_DIFFS} perbedaan, plus Mode Lentera.`, "", `${LEVELS.length} level • Timer • Hint • Bintang • Lentera`, "MULAI MAIN", () => {});
    document.querySelector("#card-btn").onclick = () => {};
    return;
  }
  if (shot === "play") {
    startLevel(0); stopTimer();
    state.found = new Set(["sun", "flower"]); state.score = 200; state.phase = "play"; render();
    setMsg("Ketemu! Bunga merah hilang (2/8)");
    return;
  }
  if (shot === "found") {
    startLevel(1); stopTimer();
    state.found = new Set(["clock", "apple", "kettle"]); state.score = 300; state.timeLeft = 61; state.phase = "play"; render();
    setMsg("Ketemu! Ceret berubah warna (3/9)");
    return;
  }
  if (shot === "complete") {
    state.level = LEVELS.length - 1; state.score = 2140; state.stars = LEVELS.map(() => 3);
    state.found = new Set(LEVELS[state.level].diffs.map((d) => d.id));
    state.timeLeft = 34; state.phase = "leveldone"; render();
    showCard("SEMUA LEVEL SELESAI!", `Kamu menemukan semua ${TOTAL_DIFFS} perbedaan di ${LEVELS.length} adegan.`,
      "★★★", "Skor total: 2140", "MAIN LAGI", () => {});
    document.querySelector("#card-btn").onclick = () => {};
    return;
  }
  if (shot === "lantern") {
    startLevel(0); stopTimer();
    state.found = new Set(["sun", "flower"]); state.score = 200; state.phase = "play";
    state.lanternPos = { x: 300, y: 180 };
    setLantern(true);
    render();
    setMsg("Mode Lentera: cari perbedaan dalam gelap! (2/8)");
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
  showCard("SELISIH", `Cari perbedaannya! Dua gambar hampir sama — ${LEVELS.length} adegan, ${TOTAL_DIFFS} perbedaan, plus Mode Lentera.`,
    "", `${LEVELS.length} level • Timer • Hint • Bintang • Lentera`, "MULAI MAIN", () => startLevel(0));
})();

/* API untuk pengujian otomatis */
window.__game = {
  state, LEVELS, TOTAL_DIFFS,
  startLevel, clickAt, useHint, levelComplete, setLantern, lanternMove,
  foundCount: () => state.found.size,
};
