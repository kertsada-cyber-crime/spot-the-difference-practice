"use strict";
/* SELISIH — Cari Perbedaannya (REPO LATIHAN)
   Game spot-the-difference orisinal. Adegan digambar prosedural (SVG),
   perbedaan terprogram dan deterministik. Tanpa gambar eksternal. */

const W = 560, H = 360;

/* ---------------- Adegan (SVG prosedural) ---------------- */
/* Setiap scene(side) menggambar adegan; side 'B' menerapkan perbedaan. */

function scenePark(side) {
  const B = side === "B";
  const sun = B ? "#ff8c42" : "#ffd93b";
  const treeR = B ? 46 : 68;
  const cloudX = B ? 372 : 300;
  return `
  <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="sky${side}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7ec8f7"/><stop offset="1" stop-color="#cfeeff"/></linearGradient></defs>
    <rect width="560" height="360" fill="url(#sky${side})"/>
    <circle cx="90" cy="60" r="34" fill="${sun}" stroke="#e8a100" stroke-width="3"/>
    <g fill="#fff" opacity="0.95">
      <ellipse cx="${cloudX}" cy="55" rx="42" ry="18"/><ellipse cx="${cloudX + 30}" cy="48" rx="30" ry="15"/>
      <ellipse cx="480" cy="40" rx="36" ry="14"/>
    </g>
    ${B ? `<g stroke="#5b7fa6" stroke-width="3" fill="none"><path d="M322 66 q8 -8 16 0 q8 -8 16 0"/><circle cx="330" cy="64" r="3" fill="#5b7fa6" stroke="none"/></g>` : ``}
    <path d="M0 250 Q140 210 280 245 T560 240 V360 H0 Z" fill="#7ec850"/>
    <path d="M0 290 Q180 260 360 288 T560 285 V360 H0 Z" fill="#5cb531"/>
    <path d="M250 360 L280 250 L310 360 Z" fill="#e8d8a8" stroke="#c9b078" stroke-width="2"/>
    <g><rect x="452" y="200" width="16" height="90" fill="#8b5a2b"/>
      <circle cx="460" cy="180" r="${treeR}" fill="#2e9e44"/>
      <circle cx="430" cy="200" r="30" fill="#37b24d"/><circle cx="492" cy="200" r="30" fill="#37b24d"/>
      <circle cx="448" cy="168" r="8" fill="#ff6b6b"/><circle cx="476" cy="190" r="8" fill="#ff6b6b"/></g>
    <g><rect x="60" y="270" width="90" height="10" fill="#a67c52"/><rect x="66" y="280" width="8" height="26" fill="#8b5a2b"/><rect x="136" y="280" width="8" height="26" fill="#8b5a2b"/>
      <rect x="60" y="252" width="90" height="10" fill="#c08a5e"/></g>
    <g><ellipse cx="400" cy="320" rx="70" ry="14" fill="#4aa8dd"/><ellipse cx="400" cy="318" rx="52" ry="9" fill="#7cc4ea"/></g>
    <g>
      ${B ? `` : `<g transform="translate(180 300)"><circle r="9" fill="#ff4d6d"/><circle cx="-8" cy="6" r="6" fill="#ff4d6d"/><circle cx="8" cy="6" r="6" fill="#ff4d6d"/><circle r="4" fill="#ffd93b"/></g>`}
      <g transform="translate(120 320)"><circle r="8" fill="#fff"/><circle r="3.5" fill="#ffd93b"/></g>
      <g transform="translate(330 315)"><circle r="8" fill="#b5179e"/><circle r="3.5" fill="#ffd93b"/></g>
      <g transform="translate(520 300)"><circle r="8" fill="#ff9f1c"/><circle r="3.5" fill="#fff"/></g>
    </g>
    <g stroke="#2e9e44" stroke-width="3" fill="none">
      <path d="M40 330 q10 -14 0 -28 M44 330 q-8 -12 2 -24 M500 335 q10 -12 0 -24"/>
    </g>
  </svg>`;
}

function sceneKitchen(side) {
  const B = side === "B";
  const kettle = B ? "#4361ee" : "#e63946";
  const curtainH = B ? 120 : 70;
  return `
  <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <rect width="560" height="360" fill="#ffe8c2"/>
    <rect y="240" width="560" height="120" fill="#d9a05b"/>
    <g><rect x="380" y="40" width="120" height="110" fill="#bde0fe" stroke="#8b5a2b" stroke-width="5"/>
      <rect x="380" y="40" width="120" height="110" fill="none" stroke="#fff" stroke-width="2"/>
      <circle cx="440" cy="80" r="20" fill="#ffd93b"/>
      <path d="M395 130 Q440 105 485 130" stroke="#7ec850" stroke-width="4" fill="none"/>
      <rect x="372" y="36" width="20" height="${curtainH}" fill="#ff8fa3"/>
      <rect x="488" y="36" width="20" height="${curtainH}" fill="#ff8fa3"/></g>
    <g><circle cx="90" cy="70" r="34" fill="#fff" stroke="#8b5a2b" stroke-width="4"/>
      <line x1="90" y1="70" x2="90" y2="46" stroke="#222" stroke-width="3"/>
      <line x1="90" y1="70" x2="${B ? 108 : 114}" y2="${B ? 82 : 70}" stroke="#222" stroke-width="3"/>
      <circle cx="90" cy="70" r="3" fill="#222"/></g>
    <g><rect x="150" y="120" width="160" height="12" fill="#a67c52"/>
      <rect x="170" y="96" width="34" height="24" rx="4" fill="#ffb703"/>
      <rect x="220" y="92" width="30" height="28" rx="4" fill="#2ec4b6"/>
      <rect x="266" y="98" width="26" height="22" rx="4" fill="#ff8fa3"/></g>
    <g><rect x="120" y="240" width="320" height="16" fill="#8b5a2b"/><rect x="140" y="256" width="14" height="80" fill="#6b4423"/><rect x="406" y="256" width="14" height="80" fill="#6b4423"/></g>
    <g><ellipse cx="300" cy="238" rx="72" ry="14" fill="#fff" stroke="#ccc" stroke-width="2"/>
      <circle cx="272" cy="226" r="14" fill="#ff4d6d"/><circle cx="300" cy="222" r="14" fill="#ff9f1c"/>
      <circle cx="328" cy="226" r="14" fill="#ff4d6d"/>
      ${B ? `` : `<circle cx="286" cy="208" r="12" fill="#e63946"/>`}
      <path d="M272 214 q4 -6 8 0 M300 210 q4 -6 8 0" stroke="#7a4a21" stroke-width="2" fill="none"/></g>
    <g><ellipse cx="430" cy="236" rx="34" ry="10" fill="#4361ee"/>
      <path d="M398 236 L402 200 Q402 186 430 186 Q458 186 458 200 L462 236 Z" fill="${kettle}"/>
      <path d="M458 196 q22 6 10 26" stroke="#333" stroke-width="5" fill="none"/>
      <rect x="424" y="180" width="12" height="10" fill="#333"/></g>
    <g><rect x="120" y="196" width="70" height="44" rx="8" fill="#5b7fa6"/>
      <ellipse cx="155" cy="196" rx="36" ry="8" fill="#7fa8c9"/>
      ${B ? `` : `<ellipse cx="155" cy="192" rx="30" ry="6" fill="#3a5a7c"/>`}
      <path d="M120 210 q-16 12 4 20" stroke="#5b7fa6" stroke-width="5" fill="none"/></g>
    ${B ? `<g><rect x="196" y="214" width="26" height="24" rx="4" fill="#fff" stroke="#ccc" stroke-width="2"/><path d="M222 220 q12 6 0 14" stroke="#ccc" stroke-width="3" fill="none"/></g>` : ``}
    <g><rect x="40" y="300" width="120" height="60" rx="10" fill="#ff8fa3"/>
      <circle cx="70" cy="322" r="10" fill="#fff"/><circle cx="70" cy="322" r="4" fill="#222"/>
      <circle cx="100" cy="322" r="10" fill="#fff"/><circle cx="100" cy="322" r="4" fill="#222"/>
      <path d="M70 340 q15 10 30 0" stroke="#222" stroke-width="3" fill="none"/>
      <path d="M150 300 q14 -14 4 -26" stroke="#ff8fa3" stroke-width="8" fill="none"/></g>
  </svg>`;
}

function sceneBeach(side) {
  const B = side === "B";
  const umb = B ? "#4361ee" : "#e63946";
  const ballX = B ? 352 : 300;
  const shell = B ? "#2ec4b6" : "#ff9f1c";
  return `
  <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="sunset${side}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffb703"/><stop offset=".55" stop-color="#fb8500"/><stop offset="1" stop-color="#ff6b35"/></linearGradient></defs>
    <rect width="560" height="360" fill="url(#sunset${side})"/>
    <circle cx="430" cy="90" r="36" fill="#fff3b0" stroke="#ffd93b" stroke-width="3"/>
    <g fill="#fff" opacity="0.9">
      ${B ? `` : `<ellipse cx="250" cy="50" rx="44" ry="15"/><ellipse cx="280" cy="42" rx="28" ry="12"/>`}
      <ellipse cx="110" cy="70" rx="36" ry="12"/>
    </g>
    <rect y="180" width="560" height="90" fill="#219ebc"/>
    <path d="M0 200 Q90 188 180 200 T360 200 T560 200" stroke="#8ecae6" stroke-width="4" fill="none"/>
    <path d="M0 225 Q120 214 240 225 T560 225" stroke="#8ecae6" stroke-width="3" fill="none"/>
    ${B ? `` : `<g><path d="M400 168 L430 168 L424 150 L406 150 Z" fill="#8b5a2b"/><path d="M406 150 L415 128 L424 150 Z" fill="#fff"/><rect x="414" y="122" width="3" height="8" fill="#8b5a2b"/></g>`}
    <rect y="270" width="560" height="90" fill="#f4d58d"/>
    <g><path d="M80 270 Q86 190 96 150" stroke="#8b5a2b" stroke-width="10" fill="none"/>
      <path d="M92 170 Q60 130 30 150 Q70 150 92 170" fill="#2e9e44"/>
      <path d="M92 170 Q120 120 160 140 Q120 150 92 170" fill="#37b24d"/>
      <path d="M92 170 Q100 120 130 100 Q105 140 92 170" fill="#2e9e44"/>
      <circle cx="98" cy="148" r="${B ? 7 : 13}" fill="#8b5a2b"/><circle cx="112" cy="158" r="9" fill="#8b5a2b"/></g>
    <g><line x1="150" y1="270" x2="150" y2="180" stroke="#8b5a2b" stroke-width="5"/>
      <path d="M150 180 A70 70 0 0 1 220 180 Z" fill="${umb}"/>
      <path d="M150 180 A70 70 0 0 1 185 180 Z" fill="#fff"/>
      <path d="M150 180 A70 70 0 0 1 220 180 Z" fill="none" stroke="#fff" stroke-width="2"/>
      <path d="M150 180 L150 168" stroke="#8b5a2b" stroke-width="4"/></g>
    <g><circle cx="${ballX}" cy="300" r="24" fill="#fff" stroke="#ccc" stroke-width="2"/>
      <path d="M${ballX} 276 A24 24 0 0 1 ${ballX + 20} 288 L${ballX} 300 Z" fill="#e63946"/>
      <path d="M${ballX} 276 A24 24 0 0 0 ${ballX - 20} 288 L${ballX} 300 Z" fill="#4361ee"/>
      <path d="M${ballX - 20} 312 A24 24 0 0 0 ${ballX + 20} 312 L${ballX} 300 Z" fill="#ffd93b"/></g>
    <g><path d="M480 310 l7 14 15 2 -11 11 3 15 -14 -7 -14 7 3 -15 -11 -11 15 -2 Z" fill="#ff6b6b"/></g>
    ${B ? `<g><path d="M480 310 l7 14 15 2 -11 11 3 15 -14 -7 -14 7 3 -15 -11 -11 15 -2 Z" fill="#ff6b6b"/><path d="M60 320 l5 10 11 1 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -1 Z" fill="#e63946"/></g>` : ``}
    <g><path d="M210 320 q10 -12 20 0 q10 -12 20 0" stroke="${shell}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M210 330 q10 8 20 0 q10 8 20 0" stroke="${shell}" stroke-width="5" fill="none" stroke-linecap="round"/></g>
    <g fill="#fff" opacity=".8"><circle cx="120" cy="300" r="4"/><circle cx="250" cy="335" r="4"/><circle cx="420" cy="330" r="4"/><circle cx="520" cy="290" r="4"/></g>
  </svg>`;
}

/* ---------------- Data level ---------------- */
const LEVELS = [
  {
    name: "Taman Pagi", intro: "Temukan 5 perbedaan di taman pagi ini.", time: 90,
    scene: scenePark,
    diffs: [
      { id: "sun",    x: 90,  y: 60,  r: 40, type: "warna",   label: "Matahari berubah warna" },
      { id: "flower", x: 180, y: 300, r: 26, type: "hilang",  label: "Bunga merah hilang" },
      { id: "bird",   x: 330, y: 64,  r: 30, type: "tambah",  label: "Burung muncul di langit" },
      { id: "tree",   x: 460, y: 180, r: 62, type: "ukuran",  label: "Pohon mengecil" },
      { id: "cloud",  x: 336, y: 52,  r: 48, type: "pindah",  label: "Awan bergeser" },
    ],
  },
  {
    name: "Dapur Hangat", intro: "Temukan 6 perbedaan di dapur ini.", time: 90,
    scene: sceneKitchen,
    diffs: [
      { id: "clock",   x: 90,  y: 70,  r: 40, type: "pindah",  label: "Jarum jam bergerak" },
      { id: "apple",   x: 286, y: 208, r: 24, type: "hilang",  label: "Apel di mangkuk hilang" },
      { id: "kettle",  x: 430, y: 210, r: 40, type: "warna",  label: "Ceret berubah warna" },
      { id: "mug",     x: 209, y: 226, r: 26, type: "tambah",  label: "Cangkir muncul di meja" },
      { id: "curtain", x: 380, y: 110, r: 40, type: "ukuran",  label: "Tirai memanjang" },
      { id: "lid",     x: 155, y: 192, r: 30, type: "hilang",  label: "Tutup panci hilang" },
    ],
  },
  {
    name: "Pantai Senja", intro: "Temukan 7 perbedaan di pantai senja ini.", time: 120,
    scene: sceneBeach,
    diffs: [
      { id: "boat",   x: 415, y: 148, r: 36, type: "hilang",  label: "Perahu hilang" },
      { id: "umb",    x: 185, y: 180, r: 48, type: "warna",  label: "Payung berubah warna" },
      { id: "ball",   x: 326, y: 300, r: 40, type: "pindah",  label: "Bola pantai bergeser" },
      { id: "star",   x: 60,  y: 320, r: 24, type: "tambah",  label: "Bintang laut muncul" },
      { id: "nut",    x: 100, y: 150, r: 22, type: "ukuran",  label: "Kelapa mengecil" },
      { id: "cloud",  x: 262, y: 48,  r: 46, type: "hilang",  label: "Awan hilang" },
      { id: "shell",  x: 230, y: 322, r: 32, type: "warna",   label: "Kerang berubah warna" },
    ],
  },
];

/* ---------------- State ---------------- */
const state = {
  level: 0, found: new Set(), score: 0, misses: 0, hintsLeft: 3,
  timeLeft: 90, timer: null, phase: "cover", stars: [], shot: false,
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
  $("panel-a").innerHTML = a;
  $("panel-b").innerHTML = b;
  $("chip-level").textContent = `LEVEL ${state.level + 1}/3`;
  $("chip-time").textContent = `⏱ ${fmtTime(Math.max(0, state.timeLeft))}`;
  $("chip-time").classList.toggle("low", state.timeLeft <= 15 && state.phase === "play");
  $("chip-score").textContent = `SKOR ${state.score}`;
  $("chip-found").textContent = L.diffs.map((d) => (state.found.has(d.id) ? "●" : "○")).join("");
  $("btn-hint").textContent = `💡 HINT (${state.hintsLeft})`;
  $("btn-hint").disabled = state.hintsLeft <= 0 || state.phase !== "play";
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
    last ? `Kamu menemukan semua perbedaan di 3 adegan.` : `${level().name} — semua ${level().diffs.length} perbedaan ketemu. Bonus waktu +${bonus}.`,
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

for (const pid of ["panel-a", "panel-b"]) {
  $(pid).addEventListener("click", (ev) => {
    const p = panelCoords(ev, $(pid));
    clickAt(p.x, p.y, $(pid));
  });
}
$("btn-hint").addEventListener("click", useHint);

/* ---------------- Mode screenshot (?shot=) ---------------- */
function applyShot(shot) {
  state.shot = true;
  if (shot === "cover") {
    state.level = 0; state.found = new Set(); state.timeLeft = 90; state.phase = "cover";
    render();
    showCard("SELISIH", "Cari perbedaannya! Dua gambar hampir sama — temukan 5 perbedaan di Taman Pagi, 6 di Dapur Hangat, 7 di Pantai Senja.", "", "3 level • Timer • Hint • Bintang", "MULAI MAIN", () => {});
    document.querySelector("#card-btn").onclick = () => {};
    return;
  }
  if (shot === "play") {
    startLevel(0); stopTimer();
    state.found = new Set(["sun", "flower"]); state.score = 200; state.phase = "play"; render();
    setMsg("Ketemu! Bunga merah hilang (2/5)");
    return;
  }
  if (shot === "found") {
    startLevel(1); stopTimer();
    state.found = new Set(["clock", "apple", "kettle"]); state.score = 300; state.timeLeft = 61; state.phase = "play"; render();
    setMsg("Ketemu! Ceret berubah warna (3/6)");
    return;
  }
  if (shot === "complete") {
    state.level = 2; state.score = 2140; state.stars = [3, 2, 3];
    state.found = new Set(LEVELS[2].diffs.map((d) => d.id));
    state.timeLeft = 34; state.phase = "leveldone"; render();
    showCard("SEMUA LEVEL SELESAI!", "Kamu menemukan semua perbedaan di 3 adegan.",
      "★★★", "Skor total: 2140", "MAIN LAGI", () => {});
    document.querySelector("#card-btn").onclick = () => {};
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
  showCard("SELISIH", "Cari perbedaannya! Dua gambar hampir sama — temukan 5 perbedaan di Taman Pagi, 6 di Dapur Hangat, 7 di Pantai Senja.",
    "", "3 level • Timer • Hint • Bintang", "MULAI MAIN", () => startLevel(0));
})();

/* API untuk pengujian otomatis */
window.__game = {
  state, LEVELS,
  startLevel, clickAt, useHint, levelComplete,
  foundCount: () => state.found.size,
};
