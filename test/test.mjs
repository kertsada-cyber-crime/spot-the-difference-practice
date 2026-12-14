// Uji SELISIH v5 — Chrome headless via CDP (tanpa dependensi eksternal).
// Menjalankan: node test/test.mjs  (dari root repo)
import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHROME = path.join(process.env.HOME, ".cache/ms-playwright/chromium-1255/chrome-linux64/chrome");
const PORT = 8125, CDP_PORT = 9225;
const SHOTS = path.join(ROOT, "test", "shots");
const PUB = path.join(ROOT, "screenshots");
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(PUB, { recursive: true });

let pass = 0, fail = 0;
function check(name, ok, extra = "") {
  if (ok) { pass++; console.log(`  PASS ${name}`); }
  else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- server statis ----
const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png" };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "") || "index.html");
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));

// ---- chrome ----
const chrome = spawn(CHROME, [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
  `--remote-debugging-port=${CDP_PORT}`, "--window-size=1280,480",
  "--user-data-dir=/tmp/spotdiff-profile-v5", "about:blank",
], { stdio: "ignore" });

async function getWsUrl() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* belum siap */ }
    await sleep(250);
  }
  throw new Error("CDP tidak siap");
}

const ws = new WebSocket(await getWsUrl());
await new Promise((r) => { ws.onopen = r; });
let mid = 0;
const pending = new Map();
const consoleErrors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") {
    consoleErrors.push("exception: " + JSON.stringify(m.params.exceptionDetails).slice(0, 300));
  }
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
    consoleErrors.push("console.error: " + JSON.stringify(m.params.args).slice(0, 300));
  }
};
function send(method, params = {}) {
  return new Promise((resolve) => {
    const id = ++mid;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evalJs(expr) {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error("JS error: " + JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
}
async function nav(url, extraMs = 0) {
  await send("Page.navigate", { url });
  await sleep(900 + extraMs);
}
async function shot(name, extraMs = 0) {
  if (extraMs) await sleep(extraMs);
  const r = await send("Page.captureScreenshot", { format: "png" });
  const buf = Buffer.from(r.result.data, "base64");
  fs.writeFileSync(path.join(SHOTS, name), buf);
  fs.writeFileSync(path.join(PUB, name), buf);
}

await send("Runtime.enable");
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 480, deviceScaleFactor: 1, mobile: false });
const BASE = `http://127.0.0.1:${PORT}/index.html`;
const TYPES12 = ["hilang", "tambah", "warna", "ukuran", "pindah", "rotasi", "cermin", "bentuk", "jumlah", "pola", "bayangan", "ekspresi"];

console.log("== 0. Validasi data SEMUA 105 adegan (murni data) ==");
await nav(BASE);
const data = await evalJs(`(() => {
  const L = window.__game.LEVELS;
  const types = new Set();
  let total = 0, bad = [];
  for (const lv of L) {
    total += lv.diffs.length;
    if (lv.diffs.length < 8 || lv.diffs.length > 12) bad.push(lv.name + ": jumlah " + lv.diffs.length);
    const ids = new Set(), lt = new Set();
    for (const d of lv.diffs) {
      types.add(d.type); lt.add(d.type);
      if (ids.has(d.id)) bad.push(lv.name + ": id ganda " + d.id);
      ids.add(d.id);
      if (d.x < 0 || d.x > 560 || d.y < 0 || d.y > 360) bad.push(lv.name + ": di luar batas " + d.id);
      if (d.r < 15 || d.r > 70) bad.push(lv.name + ": radius aneh " + d.id);
    }
    if (lt.size < 4) bad.push(lv.name + ": cuma " + lt.size + " jenis perbedaan");
    for (let i = 0; i < lv.diffs.length; i++) for (let j = i + 1; j < lv.diffs.length; j++) {
      const a = lv.diffs[i], b = lv.diffs[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist < a.r + 8 || dist < b.r + 8) bad.push(lv.name + ": tumpang tindih " + a.id + "/" + b.id + " (" + dist.toFixed(0) + ")");
    }
  }
  return { n: L.length, total, types: [...types], bad };
})()`);
check("105 adegan (21 template x 5 varian)", data.n === 105, "dapat " + data.n);
check("total perbedaan = 1005", data.total === 1005, "total " + data.total);
check("12 jenis perbedaan ada", data.types.length === 12, data.types.join(","));
check("semua 12 jenis hadir", TYPES12.every((t) => data.types.includes(t)), data.types.join(","));
check("tidak ada data cacat", data.bad.length === 0, data.bad.slice(0, 5).join(" | "));
check("21 template dasar", await evalJs(`window.__game.BASE_LEVELS.length === 21`));
check("5 varian per template", await evalJs(`window.__game.VARIANTS.length === 5`));
check("varian cermin ada 2 dari 5", await evalJs(`window.__game.VARIANTS.filter(v=>v.flip).length === 2`));

console.log("== 1. Muat + overlay cover + angka besar + maskot + 8 mode ==");
check("judul overlay SELISIH", (await evalJs(`document.getElementById('card-title').textContent`)) === "SELISIH");
check("overlay terlihat", await evalJs(`!document.getElementById('overlay').classList.contains('hidden')`));
check("angka besar cover: 105 adegan", (await evalJs(`document.getElementById('card-big').textContent`)).includes("105"));
check("angka besar cover: 1005 perbedaan", (await evalJs(`document.getElementById('card-big').textContent`)).includes("1005"));
check("angka besar cover: 12 jenis", (await evalJs(`document.getElementById('card-big').textContent`)).includes("12"));
check("angka besar cover: 8 mode", (await evalJs(`document.getElementById('card-big').textContent`)).includes("8"));
check("maskot Si Lensa di kartu cover", await evalJs(`!!document.querySelector('#mascot-card svg')`));
check("maskot Si Lensa di HUD", await evalJs(`!!document.querySelector('#mascot-hud svg')`));
check("dua panel SVG ter-render", await evalJs(`document.querySelectorAll('#panel-a svg, #panel-b svg').length === 2`));
check("tombol MODE ada", await evalJs(`!!document.getElementById('btn-mode')`));
check("menu mode berisi 8 mode", await evalJs(`document.querySelectorAll('#mode-menu .mode-item').length === 8`));
for (const id of ["btn-normal", "btn-lantern", "btn-kilat", "btn-cermin", "btn-hati", "btn-malam", "btn-rush", "btn-zoom"]) {
  check(`tombol mode ${id} ada`, await evalJs(`!!document.getElementById('${id}')`));
}
check("tombol ⋯ ada", await evalJs(`!!document.getElementById('btn-more')`));
check("menu ⋯ berisi 3 aksi", await evalJs(`document.querySelectorAll('#more-menu .mode-item').length === 3`));
check("chip level ADEGAN 1/105", await evalJs(`document.getElementById('chip-level').textContent === 'ADEGAN 1/105'`));
check("chip kartu pos 0/105", await evalJs(`document.getElementById('btn-gallery').textContent.includes('0/105')`));

console.log("== 1b. HUD 2 baris: maks 6 pill/baris, tidak meluber di 1280 ==");
const hud = await evalJs(`(() => {
  const vis = (sel) => [...document.querySelectorAll(sel)].filter((c) => getComputedStyle(c).display !== "none").length;
  const r1 = document.getElementById('hud-row1'), r2 = document.getElementById('hud-row2');
  return { row1pills: vis('#hud-row1 .chip'), row2pills: vis('#hud-row2 .chip.btn'),
    r1overflow: r1.scrollWidth > r1.clientWidth, r2overflow: r2.scrollWidth > r2.clientWidth,
    docOverflow: document.documentElement.scrollWidth > 1280,
    rows: document.querySelectorAll('#hud .hud-row').length };
})()`);
check("HUD punya 2 baris", hud.rows === 2, "baris " + hud.rows);
check("baris 1 <= 6 pill", hud.row1pills <= 6, hud.row1pills + " pill");
check("baris 2 <= 6 pill", hud.row2pills <= 6, hud.row2pills + " pill");
check("baris 1 tidak meluber", !hud.r1overflow);
check("baris 2 tidak meluber", !hud.r2overflow);
check("dokumen tidak meluber di 1280", !hud.docOverflow);

console.log("== 2. Grid pilih adegan (105) + menu MODE bisa dibuka ==");
await evalJs(`document.getElementById('btn-mode').click()`);
check("menu mode terbuka setelah klik MODE", await evalJs(`!document.getElementById('mode-menu').classList.contains('hidden')`));
await evalJs(`document.getElementById('btn-mode').click()`);
check("menu mode tertutup setelah klik lagi", await evalJs(`document.getElementById('mode-menu').classList.contains('hidden')`));
await evalJs(`window.__game.openLevels()`);
check("grid terbuka", await evalJs(`!document.getElementById('levels-overlay').classList.contains('hidden')`));
check("grid berisi 105 adegan", await evalJs(`document.querySelectorAll('.level-cell').length === 105`));
check("grid menampilkan varian Senja", await evalJs(`[...document.querySelectorAll('.level-cell')].some(c => c.textContent.includes('Taman Pagi Senja'))`));
check("grid menampilkan varian Beku", await evalJs(`[...document.querySelectorAll('.level-cell')].some(c => c.textContent.includes('Festival Lampion Beku'))`));
check("grid menampilkan 12 jenis perbedaan", await evalJs(`document.getElementById('levels-sub').textContent.includes('12 jenis')`));
await evalJs(`document.querySelector('.level-cell[data-level="90"]').click()`);
check("klik grid masuk adegan 91 (Kebun Binatang)", await evalJs(`window.__game.state.level === 90 && window.__game.state.phase === 'play'`));
check("chip level ADEGAN 91/105", await evalJs(`document.getElementById('chip-level').textContent === 'ADEGAN 91/105'`));

console.log("== 3. Klik benar / salah / hint + kartu pos ==");
await evalJs(`window.__game.startLevel(0)`);
const L1 = await evalJs(`window.__game.LEVELS[0].diffs.map(d=>[d.id,d.x,d.y])`);
const r1 = await evalJs(`window.__game.clickAt(${L1[0][1]}, ${L1[0][2]})`);
check("klik perbedaan pertama ketemu", String(r1).startsWith("found:"));
check("skor 250", await evalJs(`window.__game.state.score === 250`));
check("kartu pos belum terbuka (0/105)", await evalJs(`window.__game.postcardCount() === 0`));
check("chip ditemukan 1/8", await evalJs(`document.getElementById('chip-found').textContent === '1/8'`));
const t0 = await evalJs(`window.__game.state.timeLeft`);
const rm = await evalJs(`window.__game.clickAt(10, 10)`);
check("klik salah = miss", rm === "miss");
check("salah klik kurangi waktu 5 detik", (await evalJs(`window.__game.state.timeLeft`)) === t0 - 5);
const h = await evalJs(`window.__game.useHint()`);
check("hint bekerja", String(h).startsWith("hint:"));
check("hint tersisa 2", await evalJs(`window.__game.state.hintsLeft === 2`));
check("maskot berpose hint saat hint dipakai", await evalJs(`window.__game.state.mascotPose === 'hint'`));

console.log("== 4. Mode Kilat ==");
await evalJs(`window.__game.setKilat(true)`);
check("mode kilat aktif", await evalJs(`window.__game.state.mode === 'kilat'`));
check("timer kilat 60 detik", await evalJs(`window.__game.state.timeLeft === 60`));
check("chip streak tampil saat kilat", await evalJs(`document.getElementById('chip-streak').classList.contains('on')`));
const sKilat0 = await evalJs(`window.__game.state.score`);
const k1 = await evalJs(`window.__game.clickAt(${L1[0][1]}, ${L1[0][2]})`);
check("kilat: temuan pertama +250", k1 === "found:sun" && await evalJs(`window.__game.state.score === ${sKilat0} + 250`));
const k2 = await evalJs(`window.__game.clickAt(${L1[1][1]}, ${L1[1][2]})`);
check("kilat: streak 2 melipat skor (+313)", k2 === "found:flower" && await evalJs(`window.__game.state.score === ${sKilat0} + 563`), "skor " + await evalJs(`window.__game.state.score`));
const km = await evalJs(`window.__game.clickAt(10, 10)`);
check("kilat: salah klik reset streak", km === "miss" && await evalJs(`window.__game.state.streak === 0`));
await evalJs(`window.__game.setKilat(false)`);
check("kilat mati kembali normal", await evalJs(`window.__game.state.mode === 'normal'`));

console.log("== 4b. Mode Cermin ==");
await evalJs(`window.__game.startLevel(90)`);
const cm1 = await evalJs(`window.__game.setMirror(true)`);
check("cermin nyala", cm1 === "mirror-on" && await evalJs(`window.__game.state.mirror === true`));
check("panel B dicerminkan (class mirror-on)", await evalJs(`document.getElementById('panel-b').classList.contains('mirror-on')`));
const zooDiffs = await evalJs(`window.__game.LEVELS[90].diffs.map(d=>[d.id,d.x,d.y])`);
const cmClick = await evalJs(`window.__game.clickAt(${zooDiffs[0][1]}, ${zooDiffs[0][2]})`);
check("perbedaan tetap bisa ditemukan saat cermin", cmClick === "found:" + zooDiffs[0][0], cmClick);
const cm2 = await evalJs(`window.__game.setMirror(false)`);
check("cermin mati", cm2 === "mirror-off" && await evalJs(`!document.getElementById('panel-b').classList.contains('mirror-on')`));

console.log("== 4c. Mode Hati ==");
await evalJs(`window.__game.setHati(true)`);
check("mode hati aktif", await evalJs(`window.__game.state.mode === 'hati'`));
check("hati penuh 3", await evalJs(`window.__game.state.hearts === 3`));
check("chip hati tampil saat mode hati", await evalJs(`document.getElementById('chip-hearts').classList.contains('on')`));
const hm1 = await evalJs(`window.__game.clickAt(10, 10)`);
check("hati: salah klik 1 = hati 2", hm1 === "miss" && await evalJs(`window.__game.state.hearts === 2`));
await evalJs(`window.__game.clickAt(10, 10)`);
check("hati: salah klik 2 = hati 1", await evalJs(`window.__game.state.hearts === 1`));
const hm3 = await evalJs(`window.__game.clickAt(10, 10)`);
check("hati: salah klik 3 = game over", hm3 === "miss" && await evalJs(`window.__game.state.phase === 'gameover'`));
check("layar NYAWA HABIS tampil", await evalJs(`document.getElementById('card-title').textContent.includes('NYAWA HABIS')`));
await evalJs(`document.getElementById('card-btn').click()`);
check("coba lagi: hati pulih 3 + fase play", await evalJs(`window.__game.state.hearts === 3 && window.__game.state.phase === 'play'`));
await evalJs(`window.__game.setHati(false)`);
check("hati mati kembali normal", await evalJs(`window.__game.state.mode === 'normal'`));

console.log("== 4d. Mode Malam ==");
await evalJs(`window.__game.startLevel(90)`);
const nm1 = await evalJs(`window.__game.setNight(true)`);
check("malam nyala", nm1 === "night-on" && await evalJs(`window.__game.state.night === true`));
check("veil malam tampil di kedua panel", await evalJs(`document.querySelectorAll('.panel.night-on').length === 2`));
check("veil malam terlihat (display block)", await evalJs(`getComputedStyle(document.getElementById('night-a')).display === 'block'`));
const nmClick = await evalJs(`window.__game.clickAt(${zooDiffs[0][1]}, ${zooDiffs[0][2]})`);
check("perbedaan bisa ditemukan saat malam", nmClick === "found:" + zooDiffs[0][0], nmClick);
const nm2 = await evalJs(`window.__game.setNight(false)`);
check("malam mati", nm2 === "night-off" && await evalJs(`document.querySelectorAll('.panel.night-on').length === 0`));

console.log("== 4e. Mode Rush (Timed Rush) ==");
await evalJs(`window.__game.setRush(true)`);
check("mode rush aktif", await evalJs(`window.__game.state.mode === 'rush'`));
check("timer rush 60 detik", await evalJs(`window.__game.state.timeLeft === 60`));
const beachDiffs = await evalJs(`window.__game.LEVELS[10].diffs.map(d=>[d.id,d.x,d.y])`);
await evalJs(`window.__game.startLevel(10)`);
const rb0 = await evalJs(`window.__game.state.timeLeft`);
const rb1 = await evalJs(`window.__game.clickAt(${beachDiffs[0][1]}, ${beachDiffs[0][2]})`);
check("rush: temuan pertama", rb1 === "found:" + beachDiffs[0][0], rb1);
check("rush: temuan +5 detik", (await evalJs(`window.__game.state.timeLeft`)) >= rb0 + 4, "waktu " + await evalJs(`window.__game.state.timeLeft`));
for (const [id, x, y] of beachDiffs.slice(1)) {
  const r = await evalJs(`window.__game.clickAt(${x}, ${y})`);
  if (r !== "found:" + id) console.log(`  (rush klik) ${id}: ${r}`);
}
check("rush: adegan selesai LANGSUNG lanjut (tanpa kartu jeda)", await evalJs(`window.__game.state.phase === 'play' && window.__game.state.level === 11`), "fase " + await evalJs(`window.__game.state.phase`) + " level " + await evalJs(`window.__game.state.level`));
check("rush: 1 adegan dituntaskan", await evalJs(`window.__game.state.rushCleared === 1`));
check("rush: kartu pos pantai terbuka", await evalJs(`window.__game.postcardCount() === 1`));
await evalJs(`window.__game.setRush(false)`);
check("rush mati kembali normal", await evalJs(`window.__game.state.mode === 'normal'`));

console.log("== 4f. Mode Zoom ==");
await evalJs(`window.__game.startLevel(80)`);
const zm1 = await evalJs(`window.__game.setZoom(true)`);
check("zoom nyala", zm1 === "zoom-on" && await evalJs(`window.__game.state.zoom === true`));
check("lensa zoom tampil di kedua panel", await evalJs(`document.querySelectorAll('.panel.zoom-on').length === 2`));
check("lensa zoom terlihat (display block)", await evalJs(`getComputedStyle(document.getElementById('zoom-a')).display === 'block'`));
check("lensa berisi salinan SVG 2x", await evalJs(`!!document.querySelector('#zoom-in-a svg')`));
await evalJs(`window.__game.zoomMove({x: 300, y: 180}, 'panel-a')`);
check("lensa mengikuti kursor (left 215px)", await evalJs(`document.getElementById('zoom-a').style.left === '215px'`));
check("lensa mengikuti kursor (top 95px)", await evalJs(`document.getElementById('zoom-a').style.top === '95px'`));
const pgDiffs = await evalJs(`window.__game.LEVELS[80].diffs.map(d=>[d.id,d.x,d.y])`);
const zmClick = await evalJs(`window.__game.clickAt(${pgDiffs[0][1]}, ${pgDiffs[0][2]})`);
check("perbedaan bisa ditemukan saat zoom", zmClick === "found:" + pgDiffs[0][0], zmClick);
const zm2 = await evalJs(`window.__game.setZoom(false)`);
check("zoom mati", zm2 === "zoom-off" && await evalJs(`document.querySelectorAll('.panel.zoom-on').length === 0`));

console.log("== 5. Render SEMUA 105 adegan: padat + objek besar + langit penuh (<=8%) + A≠B ==");
const allInfo = await evalJs(`(() => {
  const out = [];
  for (let lv = 0; lv < window.__game.LEVELS.length; lv++) {
    window.__game.startLevel(lv);
    const L = window.__game.LEVELS[lv];
    const els = [...document.querySelectorAll('#panel-a svg *')];
    const svgRect = document.querySelector('#panel-a svg').getBoundingClientRect();
    const boxes = [];
    for (const el of els) {
      try {
        const r = el.getBoundingClientRect();
        const b = [r.left - svgRect.left, r.top - svgRect.top, r.width, r.height];
        if (b[2] >= 559 && b[3] >= 359) continue;
        if (b[2] <= 0 || b[3] <= 0) continue;
        boxes.push(b);
      } catch { /* defs/stop: abaikan */ }
    }
    const big = boxes.filter(([x, y, w, h]) => w >= 40 && h >= 40 && w * h >= 6000).length;
    const GW = 28, GH = 18;
    const grid = [];
    for (let gy = 0; gy < GH; gy++) {
      const row = [];
      for (let gx = 0; gx < GW; gx++) {
        const px = (gx + 0.5) * 20, py = (gy + 0.5) * 20;
        row.push(boxes.some(([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h) ? 1 : 0);
      }
      grid.push(row);
    }
    let maxEmpty = 0;
    const heights = new Array(GW).fill(0);
    for (let gy = 0; gy < GH; gy++) {
      for (let gx = 0; gx < GW; gx++) heights[gx] = grid[gy][gx] === 0 ? heights[gx] + 1 : 0;
      const stack = [];
      for (let gx = 0; gx <= GW; gx++) {
        const hgt = gx === GW ? 0 : heights[gx];
        while (stack.length && hgt < heights[stack[stack.length - 1]]) {
          const h0 = heights[stack.pop()];
          const w0 = stack.length ? gx - stack[stack.length - 1] - 1 : gx;
          maxEmpty = Math.max(maxEmpty, h0 * w0);
        }
        stack.push(gx);
      }
    }
    const emptyPct = Math.round(100 * maxEmpty * 400 / (560 * 360));
    out.push({ name: L.name, elA: document.querySelectorAll('#panel-a svg *').length,
      elB: document.querySelectorAll('#panel-b svg *').length,
      same: document.getElementById('svg-a').innerHTML === document.getElementById('svg-b').innerHTML,
      big, emptyPct });
  }
  return out;
})()`);
let denseOk = true, abDiffOk = true, bigOk = true, plainOk = true;
for (const info of allInfo) {
  if (info.elA < 150 || info.elB < 150) { denseOk = false; console.log(`  (padat) ${info.name}: A=${info.elA} B=${info.elB}`); }
  if (info.same) { abDiffOk = false; console.log(`  (A=B) ${info.name}`); }
  if (info.big < 4) { bigOk = false; console.log(`  (objek besar) ${info.name}: cuma ${info.big} objek besar`); }
  if (info.emptyPct > 8) { plainOk = false; console.log(`  (bidang polos) ${info.name}: persegi kosong terbesar ${info.emptyPct}% panel`); }
}
check("semua 105 scene padat (>=150 elemen SVG/panel)", denseOk);
check("gambar A selalu berbeda dari B (105 adegan)", abDiffOk);
check("setiap panel punya >=4 objek BESAR (105 adegan)", bigOk);
check("tidak ada bidang polos >8% (persegi kosong terbesar <=8%)", plainOk);

console.log("== 6. Mainkan SAMPEL 10 adegan sampai selesai (termasuk varian cermin) ==");
const SAMPLE = [0, 1, 11, 20, 45, 63, 80, 90, 94, 104];
let allFoundOk = true;
for (const lv of SAMPLE) {
  await evalJs(`window.__game.startLevel(${lv})`);
  const diffs = await evalJs(`window.__game.LEVELS[${lv}].diffs.map(d=>[d.id,d.x,d.y])`);
  for (const [id, x, y] of diffs) {
    const r = await evalJs(`window.__game.clickAt(${x}, ${y})`);
    if (r !== "found:" + id) { allFoundOk = false; console.log(`  (klik) level ${lv + 1} ${id}: ${r}`); }
  }
  const done = await evalJs(`window.__game.state.phase`);
  const isLast = lv === 104;
  check(`sampel level ${lv + 1} (${(await evalJs(`window.__game.LEVELS[${lv}].name`))}) selesai`, done === "leveldone", "fase " + done);
  if (!isLast) await evalJs(`document.getElementById('card-btn').click()`);
}
check("semua klik perbedaan sampel tepat sasaran", allFoundOk);
check("layar akhir SEMUA LEVEL SELESAI", await evalJs(`document.getElementById('card-title').textContent.includes('SEMUA LEVEL SELESAI')`));
check("maskot merayakan di layar akhir", await evalJs(`window.__game.state.mascotPose === 'celebrate' && !!document.querySelector('#mascot-card svg')`));
check("11 kartu pos terbuka (10 sampel + 1 rush)", await evalJs(`window.__game.postcardCount() === 11`), "kartu pos " + await evalJs(`window.__game.postcardCount()`));
check("skor akhir > 50000", await evalJs(`window.__game.state.score > 50000`), "skor " + await evalJs(`window.__game.state.score`));
check("skor akhir tampil berformat ribuan (ada titik)", await evalJs(`document.getElementById('chip-score').textContent.includes('.')`));
await evalJs(`window.__game.openGallery()`);
await sleep(1200);
check("galeri: 105 kartu pos", await evalJs(`document.querySelectorAll('.gal-cell.postcard').length === 105`));
check("galeri: 11 kartu pos terbuka", await evalJs(`document.querySelectorAll('.gal-cell.postcard.got').length === 11`));
check("galeri: thumbnail adegan ter-render di kartu pos", await evalJs(`document.querySelectorAll('.pc-thumb svg').length === 11`));
check("galeri: stempel SELESAI di kartu pos", await evalJs(`[...document.querySelectorAll('.pc-stamp')].length === 11`));
check("galeri: 94 kartu masih terkunci (siluet)", await evalJs(`document.querySelectorAll('.gal-cell.locked').length === 94`));
await evalJs(`document.getElementById('gallery-close').click()`);
check("galeri bisa ditutup", await evalJs(`document.getElementById('gallery-overlay').classList.contains('hidden')`));

console.log("== 7. Mode Lentera (Hutan Hujan) ==");
await evalJs(`window.__game.startLevel(20)`);
const lan1 = await evalJs(`window.__game.setLantern(true)`);
check("lentera nyala", lan1 === "lantern-on" && await evalJs(`window.__game.state.lantern === true`));
check("overlay lentera di kedua panel", await evalJs(`document.querySelectorAll('.panel.lantern-on').length === 2`));
await evalJs(`window.__game.lanternMove({x: 90, y: 60})`);
check("posisi cahaya mengikuti kursor", await evalJs(`document.getElementById('lan-a').style.getPropertyValue('--lx') === '90px'`));
check("cahaya sinkron A dan B", await evalJs(`document.getElementById('lan-b').style.getPropertyValue('--lx') === '90px' && document.getElementById('lan-b').style.getPropertyValue('--ly') === '60px'`));
const lanClick = await evalJs(`window.__game.clickAt(480, 55)`);
check("perbedaan bisa ditemukan dalam gelap", lanClick === "found:sun", lanClick);
check("HUD tetap terbaca saat lentera", await evalJs(`document.getElementById('chip-level').textContent === 'ADEGAN 21/105'`));
const lan2 = await evalJs(`window.__game.setLantern(false)`);
check("lentera mati", lan2 === "lantern-off" && await evalJs(`document.querySelectorAll('.panel.lantern-on').length === 0`));

console.log("== 8. Screenshot 15 keadaan ==");
for (const [name, q, extra] of [
  ["1-cover.png", "cover", 0], ["2-play.png", "play", 0], ["3-found.png", "found", 0],
  ["4-complete.png", "complete", 0], ["5-lantern.png", "lantern", 0],
  ["6-gallery.png", "gallery", 1500], ["7-kilat.png", "kilat", 0], ["8-levels.png", "levels", 1200],
  ["9-mirror.png", "mirror", 0], ["10-hati.png", "hati", 0], ["11-night.png", "night", 0],
  ["12-rush.png", "rush", 0], ["13-zoom.png", "zoom", 0], ["14-zoo.png", "zoo", 0],
  ["15-beach.png", "beach", 0],
]) {
  await nav(`${BASE}?shot=${q}`, extra);
  await shot(name);
  check(`screenshot ${name} tersimpan`, fs.existsSync(path.join(SHOTS, name)) && fs.statSync(path.join(SHOTS, name)).size > 10000);
}
await nav(`${BASE}?shot=play`);
check("shot play: skor 1.250", await evalJs(`document.getElementById('chip-score').textContent === 'SKOR 1.250'`));
await nav(`${BASE}?shot=found`);
check("shot found: skor 3.400", await evalJs(`document.getElementById('chip-score').textContent === 'SKOR 3.400'`));
await nav(`${BASE}?shot=kilat`);
check("shot kilat: skor 7.800 + streak ×2.5", await evalJs(`document.getElementById('chip-score').textContent === 'SKOR 7.800' && document.getElementById('chip-streak').textContent.includes('×2.5')`));
await nav(`${BASE}?shot=complete`);
check("shot complete: skor 24.750", await evalJs(`document.getElementById('chip-score').textContent === 'SKOR 24.750'`));
check("shot complete: kartu pos 105/105", await evalJs(`document.getElementById('card-score').textContent.includes('105/105')`));
await nav(`${BASE}?shot=lantern`);
check("shot lentera: overlay nyala", await evalJs(`document.querySelectorAll('.panel.lantern-on').length === 2`));
check("shot lentera: HUD lengkap", await evalJs(`document.getElementById('chip-level').textContent === 'ADEGAN 21/105' && document.getElementById('chip-found').textContent === '2/10'`));
await nav(`${BASE}?shot=gallery`, 1500);
check("shot galeri: galeri kartu pos terbuka (105)", await evalJs(`!document.getElementById('gallery-overlay').classList.contains('hidden') && document.querySelectorAll('.gal-cell.postcard').length === 105`));
await nav(`${BASE}?shot=mirror`);
check("shot cermin: panel B dicerminkan", await evalJs(`document.getElementById('panel-b').classList.contains('mirror-on')`));
await nav(`${BASE}?shot=hati`);
check("shot hati: mode hati + 2 nyawa tersisa", await evalJs(`window.__game.state.mode === 'hati' && window.__game.state.hearts === 2 && document.getElementById('chip-hearts').classList.contains('on')`));
check("shot hati: skor 1.950", await evalJs(`document.getElementById('chip-score').textContent === 'SKOR 1.950'`));
await nav(`${BASE}?shot=night`);
check("shot malam: veil malam nyala", await evalJs(`document.querySelectorAll('.panel.night-on').length === 2`));
check("shot malam: skor 4.900", await evalJs(`document.getElementById('chip-score').textContent === 'SKOR 4.900'`));
await nav(`${BASE}?shot=rush`);
check("shot rush: mode rush + waktu 0:47", await evalJs(`window.__game.state.mode === 'rush' && window.__game.state.timeLeft === 47`));
check("shot rush: skor 6.300", await evalJs(`document.getElementById('chip-score').textContent === 'SKOR 6.300'`));
await nav(`${BASE}?shot=zoom`);
check("shot zoom: lensa zoom nyala", await evalJs(`document.querySelectorAll('.panel.zoom-on').length === 2 && !!document.querySelector('#zoom-in-a svg')`));
await nav(`${BASE}?shot=zoo`);
check("shot zoo: kebun binatang level 91", await evalJs(`window.__game.state.level === 90 && document.getElementById('chip-level').textContent === 'ADEGAN 91/105'`));
await nav(`${BASE}?shot=beach`);
check("shot beach: pantai Senja (cermin) level 12", await evalJs(`window.__game.state.level === 11 && document.getElementById('chip-level').textContent === 'ADEGAN 12/105'`));
check("shot beach: varian cermin aktif (flip)", await evalJs(`window.__game.LEVELS[11].flip === true`));

console.log("== 9. Console bersih ==");
check("tidak ada console error / exception", consoleErrors.length === 0, consoleErrors.join(" | ").slice(0, 300));

ws.close();
chrome.kill();
server.close();
console.log(`\nHASIL: ${pass} lolos, ${fail} gagal`);
process.exit(fail ? 1 : 0);
