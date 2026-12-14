// Uji SELISIH — Chrome headless via CDP (tanpa dependensi eksternal).
// Menjalankan: node test/test.mjs  (dari root repo)
import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHROME = path.join(process.env.HOME, ".cache/ms-playwright/chromium-1255/chrome-linux64/chrome");
const PORT = 8123, CDP_PORT = 9223;
const SHOTS = path.join(ROOT, "test", "shots");
fs.mkdirSync(SHOTS, { recursive: true });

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
  "--user-data-dir=/tmp/spotdiff-profile", "about:blank",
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
  fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.result.data, "base64"));
}

await send("Runtime.enable");
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 480, deviceScaleFactor: 1, mobile: false });
const BASE = `http://127.0.0.1:${PORT}/index.html`;

console.log("== 1. Muat + overlay cover ==");
await nav(BASE);
check("judul overlay SELISIH", (await evalJs(`document.getElementById('card-title').textContent`)) === "SELISIH");
check("overlay terlihat", await evalJs(`!document.getElementById('overlay').classList.contains('hidden')`));
check("dua panel SVG ter-render", await evalJs(`document.querySelectorAll('#panel-a svg, #panel-b svg').length === 2`));

console.log("== 2. Mulai level 1 ==");
await evalJs(`document.getElementById('card-btn').click()`);
check("fase play", await evalJs(`window.__game.state.phase === 'play'`));
check("timer 90 detik", await evalJs(`window.__game.state.timeLeft === 90`));

console.log("== 3. Klik benar / salah / hint ==");
const L1 = await evalJs(`window.__game.LEVELS[0].diffs.map(d=>[d.x,d.y])`);
const r1 = await evalJs(`window.__game.clickAt(${L1[0][0]}, ${L1[0][1]})`);
check("klik perbedaan pertama ketemu", String(r1).startsWith("found:"));
check("skor 100", await evalJs(`window.__game.state.score === 100`));
const t0 = await evalJs(`window.__game.state.timeLeft`);
const rm = await evalJs(`window.__game.clickAt(10, 10)`);
check("klik salah = miss", rm === "miss");
check("salah klik kurangi waktu 5 detik", (await evalJs(`window.__game.state.timeLeft`)) === t0 - 5);
check("miss tercatat", await evalJs(`window.__game.state.misses === 1`));
const h = await evalJs(`window.__game.useHint()`);
check("hint bekerja", String(h).startsWith("hint:"));
check("hint tersisa 2", await evalJs(`window.__game.state.hintsLeft === 2`));

console.log("== 4. Selesaikan level 1 ==");
for (const [x, y] of L1.slice(1)) await evalJs(`window.__game.clickAt(${x}, ${y})`);
check("level 1 selesai (overlay)", await evalJs(`document.getElementById('card-title').textContent.includes('Selesai')`));
check("bintang tampil", await evalJs(`document.getElementById('card-stars').textContent.length >= 3`));

console.log("== 5. Level 2 + 3 sampai akhir ==");
await evalJs(`document.getElementById('card-btn').click()`);
check("masuk level 2", await evalJs(`window.__game.state.level === 1`));
const L2 = await evalJs(`window.__game.LEVELS[1].diffs.map(d=>[d.x,d.y])`);
for (const [x, y] of L2) await evalJs(`window.__game.clickAt(${x}, ${y})`);
check("level 2 selesai", await evalJs(`window.__game.state.level === 1 && document.getElementById('card-title').textContent.includes('Selesai')`));
await evalJs(`document.getElementById('card-btn').click()`);
check("masuk level 3", await evalJs(`window.__game.state.level === 2`));
const L3 = await evalJs(`window.__game.LEVELS[2].diffs.map(d=>[d.x,d.y])`);
for (const [x, y] of L3) await evalJs(`window.__game.clickAt(${x}, ${y})`);
check("layar akhir SEMUA LEVEL SELESAI", await evalJs(`document.getElementById('card-title').textContent.includes('SEMUA LEVEL SELESAI')`));
check("skor akhir > 0", await evalJs(`window.__game.state.score > 1500`));
check("3 bintang level tercatat", await evalJs(`window.__game.state.stars.length === 3`));

console.log("== 6. Screenshot 4 keadaan ==");
for (const [name, q] of [["1-cover.png", "cover"], ["2-play.png", "play"], ["3-found.png", "found"], ["4-complete.png", "complete"]]) {
  await nav(`${BASE}?shot=${q}`);
  await shot(name);
  check(`screenshot ${name} tersimpan`, fs.existsSync(path.join(SHOTS, name)) && fs.statSync(path.join(SHOTS, name)).size > 10000);
}

console.log("== 7. Console bersih ==");
check("tidak ada console error / exception", consoleErrors.length === 0, consoleErrors.join(" | ").slice(0, 300));

ws.close();
chrome.kill();
server.close();
console.log(`\nHASIL: ${pass} lolos, ${fail} gagal`);
process.exit(fail ? 1 : 0);
