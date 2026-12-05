// Save a finished game into the site, so the slides show that room's results to anyone who opens them
// (no game code in the address, and no database needed later).
//   node tools/freeze.js CODE          writes data/room.json; then commit and push
//   node tools/freeze.js CODE out.json writes somewhere else (to look first)
//   node tools/freeze.js --clear       empties data/room.json again
// Players' names are replaced by "Player 1", "Player 2"... before anything is written.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const out = process.argv[3] ? path.resolve(process.argv[3]) : path.join(root, "data", "room.json");
if (process.argv[2] === "--clear") { fs.writeFileSync(out, "null\n"); console.log("cleared", out); process.exit(0); }
const code = String(process.argv[2] || "").toUpperCase().replace(/[^A-Z]/g, "");
if (!code) { console.error("usage: node tools/freeze.js CODE"); process.exit(1); }
globalThis.window = globalThis;
function load(f) { new Function(fs.readFileSync(path.join(root, "js", f), "utf8").replace(/window\.B2B_CONFIG/g, "globalThis.B2B_CONFIG"))(); }
load("config.js"); load("engine.js"); load("api.js");
const B2B = globalThis.B2B;
B2B.remoteApi.public(code).then(pub => {
  if (!pub) throw new Error("game " + code + " not found");
  if (pub.game.phase !== "locked" || !pub.full) throw new Error("game " + code + " is not finished (phase: " + pub.game.phase + ")");
  if (B2B.engine.stale(pub.game)) throw new Error("game " + code + " was played on an older version of the game");
  const names = {}; let n = 0;
  const anon = v => { if (Array.isArray(v)) return v.map(anon); if (v && typeof v === "object") { const o = {}; Object.keys(v).forEach(k => {
    if ((k === "name" || k === "by_name") && typeof v[k] === "string" && ("role" in v || "is_bot" in v || k === "by_name")) o[k] = names[v[k]] || (names[v[k]] = "Player " + (++n)); else o[k] = anon(v[k]); }); return o; } return v; };
  const safe = anon(pub);
  fs.writeFileSync(out, JSON.stringify({ code: code, saved: new Date().toISOString().slice(0, 10), pub: safe }) + "\n");
  console.log("saved game", code, "to", out, "·", (safe.teams || []).length, "tables,", (safe.players || []).length, "players (names removed)");
}).catch(e => { console.error("FAILED:", e.message || e); process.exit(1); });
