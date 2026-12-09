/* One real-time game of sellers and buyers against the live database (about half a minute), to check that the
   database referees this game the same way as the offline store.
   Run:  node market/test/online.js [players] [groups]        LOCAL=1 runs it against the offline store instead.
   It leaves one finished game behind; the code and PIN are printed at the end. */
const path = require("path");
const fs = require("fs");
const assert = require("assert");

const dir = path.join(__dirname, "..");
function load(f) { new Function(fs.readFileSync(path.join(dir, "js", f), "utf8").replace(/window\.B2B_CONFIG/g, "globalThis.B2B_CONFIG"))(); }
load("config.js"); load("engine.js"); load("api.js"); load("driver.js"); load("market.js");

const B2B = globalThis.B2B, cfg = globalThis.B2B_CONFIG, api = process.env.LOCAL ? B2B.localApi : B2B.remoteApi, E = B2B.engine, M = B2B.market;
const cards = JSON.parse(fs.readFileSync(path.join(dir, "data", "cards.json"), "utf8"));
assert.ok(B2B.hasRemote, "no database connection in market/js/config.js");
cfg.briefingSeconds = 3; cfg.writeSeconds = 8;     // a short game: the rules are the same, only the clock is faster
const sleep = ms => new Promise(r => setTimeout(r, ms));
const refuses = async (job, code, why) => { let err = null; try { await job; } catch (e) { err = e.code; } assert.strictEqual(err, code, why + " (got " + err + ")"); };
const BUYER = "real-buyer-aaaaaaaa", SELLER = "real-seller-bbbbbbbb";

(async () => {
  const n = Number(process.argv[2] || 26), groups = Number(process.argv[3] || 8), pin = String(100000 + Math.floor(Math.random() * 900000));
  const { code } = await api.createGame(pin), ctx = { code, pin, cards, cfg, api };
  console.log("game", code);
  await api.host(code, pin, "setup", { split: "pick", teams: groups });
  await B2B.bots.add(ctx, n - 2, []);
  await api.join(code, "Real Buyer", BUYER, false); await api.pick(code, BUYER, 1);
  await api.join(code, "Real Seller", SELLER, false); await api.pick(code, SELLER, groups);
  await refuses(api.pick(code, SELLER, groups + 1), "bad_table", "no group beyond the last one");
  let pub = await api.public(code);
  assert.strictEqual(Object.keys(pub.game.tables || {}).reduce((a, k) => a + pub.game.tables[k], 0), n, "the lobby counts who tapped which group");
  let hs = await api.hostState(code, pin);
  await B2B.driver.start(ctx, hs);
  hs = await api.hostState(code, pin);
  const R = hs.game.rules, buyers = hs.teams.filter(t => M.roleOf(t.no, groups) === "buyer").length;
  assert.deepStrictEqual([R.kind, R.rounds, R.groups, R.tags, hs.teams.length], ["market62", 1, groups, M.TAGS, groups], "the database keeps the rules it was given");
  assert.ok(R.turns >= 1 && R.turn_ms > 0, "and the turns");
  let st = await api.state(code, BUYER);
  assert.deepStrictEqual([st.team.no, st.team.name, st.teams.length, M.count(st.game)], [1, cards.buyers[0].org, groups, groups], "a phone gets its group, its company and the number of groups");
  assert.deepStrictEqual(M.sellersFor(1, groups).map(s => st.teams.find(t => t.no === s).name), M.sellersFor(1, groups).map(s => M.cardOf(cards, s, groups).org));

  for (let i = 0; i < 60 && (hs = await B2B.hostRound(ctx, true)).game.phase !== "open"; i++) await sleep(500);
  assert.strictEqual(hs.game.phase, "open", "the negotiation starts by itself");
  const mine = M.sellersFor(1, groups);
  await refuses(api.write(code, BUYER, "x", "nope"), "bad_tag", "a decision that does not exist is refused");
  await api.write(code, SELLER, "One team for 60 days.", "trial");
  await api.write(code, SELLER, "You pay nothing if it fails.", "refund");     // the last one saved counts
  assert.deepStrictEqual([(await api.state(code, SELLER)).pitch.tag, (await api.state(code, SELLER)).pitch.text], ["refund", "You pay nothing if it fails."], "the seller's phone shows the saved move");
  await api.write(code, BUYER, "First idea.", M.STAY);
  await api.write(code, BUYER, "They had a customer we could call.", M.tagFor(mine[0]));     // the last one saved counts
  st = await api.state(code, BUYER);
  assert.deepStrictEqual([st.pitch.tag, st.pitch.text], [M.tagFor(mine[0]), "They had a customer we could call."], "the buyer's phone shows the saved decision");
  assert.deepStrictEqual((await api.public(code)).results, [], "no decision is public while the groups negotiate");

  for (let i = 0; i < 80 && (hs = await B2B.hostRound(ctx, true)).game.phase !== "locked"; i++) await sleep(500);
  assert.strictEqual(hs.game.phase, "locked", "the results come up by themselves at zero");
  await refuses(api.write(code, BUYER, "too late", M.STAY), "not_open", "no decision after the time is up");
  pub = await api.public(code);
  const O = M.outcome(pub.teams, pub.results, groups);
  assert.deepStrictEqual([O.total, O.buyers.every(b => b.decided), O.buyers[0].seller], [buyers, true, mine[0]], "every buyer decided; buyer 1 bought from its first seller");
  assert.ok(O.sellers.find(s => s.no === mine[0]).won, "that seller won");
  assert.deepStrictEqual([O.sellers.find(s => s.no === groups).move, O.sellers.find(s => s.no === groups).offer], ["refund", "You pay nothing if it fails."], "the real seller's move is in the results");
  assert.ok(O.sellers.every(s => s.move), "every seller group saved a move");
  const sellerView = await api.state(code, SELLER);
  assert.strictEqual(sellerView.results.length, hs.teams.length, "a seller's phone gets the decisions and the moves, to show whether it won");
  console.log("ok: " + O.bought + " of " + O.total + " buyers bought · code " + code + " pin " + pin + (process.env.LOCAL ? " (offline store)" : " (live database: delete this test game)"));
})().catch(e => { console.error(e); process.exit(1); });
