// Uji SELISIH v3 — Chrome headless via CDP (tanpa dependensi eksternal).
// Menjalankan: node test/test.mjs  (dari root repo)
import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHROME = path.join(process.env.HOME, ".cache/ms-playwright/chromium-1255/chrome-linux64/chrome");
const PORT = 8124, CDP_PORT = 9224;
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
  "--user-data-dir=/tmp/spotdiff-profile-v3", "about:blank",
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
async function nav(url) {
  await send("Page.navigate", { url });
  await sleep(900);
}
async function shot(name) {
  const r = await send("Page.captureScreenshot", { format: "png" });
  const buf = Buffer.from(r.result.data, "base64");
  fs.writeFileSync(path.join(SHOTS, name), buf);
  fs.writeFileSync(path.join(PUB, name), buf);
}

await send("Runtime.enable");
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 480, deviceScaleFactor: 1, mobile: false });
const BASE = `http://127.0.0.1:${PORT}/index.html`;

console.log("== 0. Validasi data level (murni data) ==");
await nav(BASE);
const data = await evalJs(`(() => {
  const L = window.__game.LEVELS;
  const types = new Set();
  let total = 0, bad = [];
  for (const lv of L) {
    total += lv.diffs.length;
    if (lv.diffs.length < 8 || lv.diffs.length > 12) bad.push(lv.name + ": jumlah " + lv.diffs.length);
    const ids = new Set();
    for (const d of lv.diffs) {
      types.add(d.type);
      if (ids.has(d.id)) bad.push(lv.name + ": id ganda " + d.id);
      ids.add(d.id);
      if (d.x < 0 || d.x > 560 || d.y < 0 || d.y > 360) bad.push(lv.name + ": di luar batas " + d.id);
      if (d.r < 15 || d.r > 70) bad.push(lv.name + ": radius aneh " + d.id);
    }
    for (let i = 0; i < lv.diffs.length; i++) for (let j = i + 1; j < lv.diffs.length; j++) {
      const a = lv.diffs[i], b = lv.diffs[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist < a.r + 8 || dist < b.r + 8) bad.push(lv.name + ": tumpang tindih " + a.id + "/" + b.id + " (" + dist.toFixed(0) + ")");
    }
  }
  return { n: L.length, total, types: [...types], bad };
})()`);
check("21 level", data.n === 21, "dapat " + data.n);
check("total perbedaan >= 180", data.total >= 180, "total " + data.total);
check("total perbedaan = 201", data.total === 201, "total " + data.total);
check("5 jenis perbedaan ada", data.types.length === 5, data.types.join(","));
check("tidak ada data cacat", data.bad.length === 0, data.bad.slice(0, 5).join(" | "));

console.log("== 1. Muat + overlay cover + angka besar + maskot ==");
check("judul overlay SELISIH", (await evalJs(`document.getElementById('card-title').textContent`)) === "SELISIH");
check("overlay terlihat", await evalJs(`!document.getElementById('overlay').classList.contains('hidden')`));
check("angka besar cover: 21 adegan", (await evalJs(`document.getElementById('card-big').textContent`)).includes("21"));
check("angka besar cover: 201 perbedaan", (await evalJs(`document.getElementById('card-big').textContent`)).includes("201"));
check("maskot Si Lensa di kartu cover", await evalJs(`!!document.querySelector('#mascot-card svg')`));
check("maskot Si Lensa di HUD", await evalJs(`!!document.querySelector('#mascot-hud svg')`));
check("maskot konsisten (sama di kartu & HUD)", await evalJs(`document.querySelector('#mascot-card svg').innerHTML === document.querySelector('#mascot-hud svg').innerHTML`));
check("dua panel SVG ter-render", await evalJs(`document.querySelectorAll('#panel-a svg, #panel-b svg').length === 2`));
check("tombol lentera ada", await evalJs(`!!document.getElementById('btn-lantern')`));
check("tombol kilat ada", await evalJs(`!!document.getElementById('btn-kilat')`));
check("tombol koleksi ada", await evalJs(`!!document.getElementById('btn-gallery')`));
check("tombol adegan ada", await evalJs(`!!document.getElementById('btn-levels')`));
check("chip level ADEGAN 1/21", await evalJs(`document.getElementById('chip-level').textContent === 'ADEGAN 1/21'`));
check("chip ditemukan 0/8", await evalJs(`document.getElementById('chip-found').textContent === '0/8'`));

console.log("== 2. Grid pilih adegan ==");
await evalJs(`window.__game.openLevels()`);
check("grid terbuka", await evalJs(`!document.getElementById('levels-overlay').classList.contains('hidden')`));
check("grid berisi 21 adegan", await evalJs(`document.querySelectorAll('.level-cell').length === 21`));
check("grid menampilkan jumlah perbedaan tiap adegan", await evalJs(`[...document.querySelectorAll('.level-cell')].every(c => /\\d+ perbedaan/.test(c.textContent))`));
check("grid menampilkan nama adegan baru (Festival Lampion)", await evalJs(`[...document.querySelectorAll('.level-cell')].some(c => c.textContent.includes('Festival Lampion'))`));
await evalJs(`document.querySelector('.level-cell[data-level="16"]').click()`);
check("klik grid masuk adegan 17 (Taman Bermain)", await evalJs(`window.__game.state.level === 16 && window.__game.state.phase === 'play'`));
check("chip level ADEGAN 17/21", await evalJs(`document.getElementById('chip-level').textContent === 'ADEGAN 17/21'`));

console.log("== 3. Klik benar / salah / hint + koleksi + maskot hint ==");
await evalJs(`window.__game.startLevel(0)`);
const L1 = await evalJs(`window.__game.LEVELS[0].diffs.map(d=>[d.id,d.x,d.y])`);
const r1 = await evalJs(`window.__game.clickAt(${L1[0][1]}, ${L1[0][2]})`);
check("klik perbedaan pertama ketemu", String(r1).startsWith("found:"));
check("skor 100", await evalJs(`window.__game.state.score === 100`));
check("koleksi bertambah 1", await evalJs(`window.__game.collectionCount() === 1`));
check("chip koleksi 1/201", await evalJs(`document.getElementById('btn-gallery').textContent.includes('1/201')`));
check("chip ditemukan 1/8", await evalJs(`document.getElementById('chip-found').textContent === '1/8'`));
const t0 = await evalJs(`window.__game.state.timeLeft`);
const rm = await evalJs(`window.__game.clickAt(10, 10)`);
check("klik salah = miss", rm === "miss");
check("salah klik kurangi waktu 5 detik", (await evalJs(`window.__game.state.timeLeft`)) === t0 - 5);
check("miss tercatat", await evalJs(`window.__game.state.misses === 1`));
const h = await evalJs(`window.__game.useHint()`);
check("hint bekerja", String(h).startsWith("hint:"));
check("hint tersisa 2", await evalJs(`window.__game.state.hintsLeft === 2`));
check("maskot berpose hint saat hint dipakai", await evalJs(`window.__game.state.mascotPose === 'hint'`));
await evalJs(`window.__game.openGallery()`);
check("galeri koleksi terbuka", await evalJs(`!document.getElementById('gallery-overlay').classList.contains('hidden')`));
check("galeri menampilkan 201 sel kartu", await evalJs(`document.querySelectorAll('.gal-cell').length === 201`));
check("galeri menampilkan progres 1/201", await evalJs(`document.getElementById('gallery-sub').textContent.includes('1/201')`));
check("galeri menandai kartu yang didapat", await evalJs(`document.querySelectorAll('.gal-cell.got').length === 1`));
await evalJs(`document.getElementById('gallery-close').click()`);
check("galeri bisa ditutup", await evalJs(`document.getElementById('gallery-overlay').classList.contains('hidden')`));

console.log("== 4. Mode Kilat ==");
await evalJs(`window.__game.setKilat(true)`);
check("mode kilat aktif", await evalJs(`window.__game.state.mode === 'kilat'`));
check("timer kilat 60 detik", await evalJs(`window.__game.state.timeLeft === 60`));
check("chip streak tampil saat kilat", await evalJs(`document.getElementById('chip-streak').classList.contains('on')`));
const sKilat0 = await evalJs(`window.__game.state.score`);
const k1 = await evalJs(`window.__game.clickAt(${L1[0][1]}, ${L1[0][2]})`);
check("kilat: temuan pertama +100", k1 === "found:sun" && await evalJs(`window.__game.state.score === ${sKilat0} + 100`));
const k2 = await evalJs(`window.__game.clickAt(${L1[1][1]}, ${L1[1][2]})`);
check("kilat: streak 2 melipat skor (+125)", k2 === "found:flower" && await evalJs(`window.__game.state.score === ${sKilat0} + 225`), "skor " + await evalJs(`window.__game.state.score`));
const km = await evalJs(`window.__game.clickAt(10, 10)`);
check("kilat: salah klik reset streak", km === "miss" && await evalJs(`window.__game.state.streak === 0`));
await evalJs(`window.__game.setKilat(false)`);
check("kilat mati kembali normal", await evalJs(`window.__game.state.mode === 'normal'`));

console.log("== 5. Mainkan SEMUA 21 level sampai selesai ==");
let allFoundOk = true, denseOk = true, abDiffOk = true;
for (let lv = 0; lv < 21; lv++) {
  const info = await evalJs(`(() => {
    const L = window.__game.LEVELS[${lv}];
    return { name: L.name, n: L.diffs.length,
      elA: document.querySelectorAll('#panel-a svg *').length,
      elB: document.querySelectorAll('#panel-b svg *').length,
      same: document.getElementById('svg-a').innerHTML === document.getElementById('svg-b').innerHTML,
      diffs: L.diffs.map(d => [d.id, d.x, d.y]) };
  })()`);
  if (info.elA < 150 || info.elB < 150) { denseOk = false; console.log(`  (padat) ${info.name}: A=${info.elA} B=${info.elB}`); }
  if (info.same) { abDiffOk = false; console.log(`  (A=B) ${info.name}`); }
  for (const [id, x, y] of info.diffs) {
    const already = await evalJs(`window.__game.state.found.has('${id}')`);
    if (already) continue;
    const r = await evalJs(`window.__game.clickAt(${x}, ${y})`);
    if (r !== "found:" + id) { allFoundOk = false; console.log(`  (klik) level ${lv + 1} ${id}: ${r}`); }
  }
  const done = await evalJs(`window.__game.state.phase`);
  if (lv < 20) {
    check(`level ${lv + 1} (${info.name}) selesai`, done === "leveldone", "fase " + done);
    await evalJs(`document.getElementById('card-btn').click()`);
    check(`masuk level ${lv + 2}`, await evalJs(`window.__game.state.level === ${lv + 1}`));
  } else {
    check("level 21 selesai", done === "leveldone", "fase " + done);
  }
}
check("semua klik perbedaan tepat sasaran", allFoundOk);
check("semua scene padat (>=150 elemen SVG/panel)", denseOk);
check("gambar A selalu berbeda dari B", abDiffOk);
check("layar akhir SEMUA LEVEL SELESAI", await evalJs(`document.getElementById('card-title').textContent.includes('SEMUA LEVEL SELESAI')`));
check("maskot merayakan di layar akhir", await evalJs(`window.__game.state.mascotPose === 'celebrate' && !!document.querySelector('#mascot-card svg')`));
check("angka besar layar akhir: 201 kartu", await evalJs(`document.getElementById('card-big').textContent.includes('201')`));
check("koleksi lengkap 201/201", await evalJs(`window.__game.collectionCount() === 201`), "koleksi " + await evalJs(`window.__game.collectionCount()`));
check("skor akhir > 20000", await evalJs(`window.__game.state.score > 20000`), "skor " + await evalJs(`window.__game.state.score`));
check("21 bintang level tercatat", await evalJs(`window.__game.state.stars.length === 21`));

console.log("== 6. Mode Lentera (Hutan Hujan) ==");
await evalJs(`window.__game.startLevel(4)`);
const lan1 = await evalJs(`window.__game.setLantern(true)`);
check("lentera nyala", lan1 === "lantern-on" && await evalJs(`window.__game.state.lantern === true`));
check("overlay lentera di kedua panel", await evalJs(`document.querySelectorAll('.panel.lantern-on').length === 2`));
await evalJs(`window.__game.lanternMove({x: 90, y: 60})`);
check("posisi cahaya mengikuti kursor", await evalJs(`document.getElementById('lan-a').style.getPropertyValue('--lx') === '90px'`));
check("cahaya sinkron A dan B", await evalJs(`document.getElementById('lan-b').style.getPropertyValue('--lx') === '90px' && document.getElementById('lan-b').style.getPropertyValue('--ly') === '60px'`));
const lanClick = await evalJs(`window.__game.clickAt(480, 55)`);
check("perbedaan bisa ditemukan dalam gelap", lanClick === "found:sun", lanClick);
check("HUD tetap terbaca saat lentera", await evalJs(`document.getElementById('chip-level').textContent === 'ADEGAN 5/21'`));
const lan2 = await evalJs(`window.__game.setLantern(false)`);
check("lentera mati", lan2 === "lantern-off" && await evalJs(`document.querySelectorAll('.panel.lantern-on').length === 0`));

console.log("== 7. Screenshot 8 keadaan (adegan berbeda-beda) ==");
for (const [name, q] of [["1-cover.png", "cover"], ["2-play.png", "play"], ["3-found.png", "found"], ["4-complete.png", "complete"], ["5-lantern.png", "lantern"], ["6-gallery.png", "gallery"], ["7-kilat.png", "kilat"], ["8-levels.png", "levels"]]) {
  await nav(`${BASE}?shot=${q}`);
  await shot(name);
  check(`screenshot ${name} tersimpan`, fs.existsSync(path.join(SHOTS, name)) && fs.statSync(path.join(SHOTS, name)).size > 10000);
}
await nav(`${BASE}?shot=lantern`);
check("shot lentera: overlay nyala", await evalJs(`document.querySelectorAll('.panel.lantern-on').length === 2`));
check("shot lentera: HUD lengkap", await evalJs(`document.getElementById('chip-level').textContent === 'ADEGAN 5/21' && document.getElementById('chip-found').textContent === '2/10'`));
await nav(`${BASE}?shot=gallery`);
check("shot galeri: galeri terbuka", await evalJs(`!document.getElementById('gallery-overlay').classList.contains('hidden')`));
await nav(`${BASE}?shot=kilat`);
check("shot kilat: mode kilat + streak tampil", await evalJs(`window.__game.state.mode === 'kilat' && document.getElementById('chip-streak').classList.contains('on')`));

console.log("== 8. Console bersih ==");
check("tidak ada console error / exception", consoleErrors.length === 0, consoleErrors.join(" | ").slice(0, 300));

ws.close();
chrome.kill();
server.close();
console.log(`\nHASIL: ${pass} lolos, ${fail} gagal`);
process.exit(fail ? 1 : 0);
