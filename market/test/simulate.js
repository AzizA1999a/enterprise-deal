/* Headless games of sellers and buyers with simulated players, to check the rules end to end. Always offline.
   Run:  node market/test/simulate.js [players] [games]   */
const path = require("path");
const fs = require("fs");
const assert = require("assert");

let fakeNow = 1_700_000_000_000;
Date.now = () => fakeNow;

const dir = path.join(__dirname, "..");
function load(f) { new Function(fs.readFileSync(path.join(dir, "js", f), "utf8").replace(/window\.B2B_CONFIG/g, "globalThis.B2B_CONFIG"))(); }
load("config.js"); load("engine.js"); load("api.js"); load("driver.js"); load("market.js");

const B2B = globalThis.B2B, cfg = globalThis.B2B_CONFIG, api = B2B.localApi, E = B2B.engine, M = B2B.market;
const cards = JSON.parse(fs.readFileSync(path.join(dir, "data", "cards.json"), "utf8"));
assert.deepStrictEqual(E.validateCards(cards, cfg), []);
["buy", "stay"].forEach(k => { assert.ok(cards.samples[k].length >= 3); cards.samples[k].forEach(s => assert.ok(s.length <= cfg.game.limit, "a sample line is too long: " + s)); });
assert.strictEqual(new Set(cards.buyers.concat(cards.sellers).map(c => c.org)).size, 8, "eight different companies");
// every page script parses, and every page loads its scripts in an order that works
fs.readdirSync(path.join(dir, "js")).filter(f => f.endsWith(".js")).forEach(f => {
  try { new Function(fs.readFileSync(path.join(dir, "js", f), "utf8")); } catch (e) { assert.fail("market/js/" + f + " does not parse: " + e.message); }
});
const stamp = (o => o.version || o.v || o.stamp || Object.values(o)[0])(JSON.parse(fs.readFileSync(path.join(dir, "..", "version.json"), "utf8")));
["index.html", "host.html", "screen.html"].forEach(p => {
  const html = fs.readFileSync(path.join(dir, p), "utf8"), order = [...html.matchAll(/src="js\/([a-z]+)\.js\?v=([\w-]+)"/g)];
  const at = n => order.findIndex(m => m[1] === n);
  assert.ok(at("engine") < at("api") && at("api") < at("ui") && at("ui") < at("market"), p + ": script order");
  if (at("driver") >= 0) assert.ok(at("driver") < at("market"), p + ": the driver comes before market.js");
  order.forEach(m => assert.strictEqual(m[2], stamp, p + ": " + m[1] + ".js carries the site's version"));
  [...html.matchAll(/(?:src|href)="([^"?]+)\?v=/g)].forEach(m => assert.ok(fs.existsSync(path.join(dir, m[1])), p + " links a file that is not there: " + m[1]));
});

// ---------- who is a buyer, who is a seller, who talks to whom ----------
assert.deepStrictEqual([1, 2, 3, 4, 5, 6, 7, 8].map(no => M.roleOf(no, 8)), ["buyer", "buyer", "buyer", "buyer", "seller", "seller", "seller", "seller"]);
assert.deepStrictEqual([1, 2, 3, 4].map(b => M.sellersFor(b, 8)), [[5, 6], [6, 7], [7, 8], [8, 5]], "every buyer group has a pair of seller groups");
assert.deepStrictEqual([5, 6, 7, 8].map(s => M.buyersFor(s, 8)), [[1, 4], [1, 2], [2, 3], [3, 4]], "every seller group has two buyers");
assert.deepStrictEqual([1, 2, 3].map(b => M.sellersFor(b, 6)), [[4, 5], [5, 6], [6, 4]]);
assert.deepStrictEqual([M.sellersFor(1, 4), M.sellersFor(2, 4)], [[3, 4], [4, 3]]);
assert.deepStrictEqual([M.sellersFor(1, 2), M.buyersFor(2, 2)], [[2], [1]], "two groups: one buyer, one seller");
for (let n = 2; n <= 8; n += 2) for (let b = 1; b <= n / 2; b++) M.sellersFor(b, n).forEach(s => { assert.strictEqual(M.roleOf(s, n), "seller"); assert.ok(M.buyersFor(s, n).includes(b)); });
assert.deepStrictEqual([M.sellerOf("s6"), M.sellerOf("stay"), M.sellerOf("s9"), M.tagFor(7)], [6, null, null, "s7"]);
assert.deepStrictEqual([M.cardOf(cards, 1, 8).org, M.cardOf(cards, 5, 8).org, M.cardOf(cards, 4, 6).org], [cards.buyers[0].org, cards.sellers[0].org, cards.sellers[0].org]);
// what happened
{
  const teams = [1, 2, 3, 4, 5, 6, 7].map(no => ({ no }));   // group 8 is not in the game
  const O = M.outcome(teams, [{ team_no: 1, tag: "s6", text: "a" }, { team_no: 2, tag: "stay", text: "b" }, { team_no: 3, tag: "s8", text: "c" }, { team_no: 4, tag: "s6", text: "d" }], 8);
  assert.deepStrictEqual(O.buyers.map(b => [b.no, b.seller, b.stay, b.sellers]), [[1, 6, false, [5, 6]], [2, null, true, [6, 7]], [3, null, true, [7]], [4, null, true, [5]]],
    "a purchase only counts from one of the buyer's own sellers, and only from a group that is in the game");
  assert.deepStrictEqual([O.bought, O.total, O.sellers.map(s => s.wins)], [1, 4, [[], [1], []]]);
  assert.deepStrictEqual(M.outcome(teams, [], 8).buyers.map(b => b.decided), [false, false, false, false]);
}
assert.strictEqual(E.stale({ phase: "open", rules: { mode: "pitch", kind: "cases", rounds: 2 } }), true, "a case game is not this game");
assert.strictEqual(E.stale({ phase: "lobby" }), false);

const refuses = async (job, code, why) => { let err = null; try { await job; } catch (e) { err = e.code; } assert.strictEqual(err, code, why + " (got " + err + ")"); };
async function until(ctx, done, why, stepMs) {
  for (let i = 0; i < 600; i++) {
    const hs = await B2B.hostRound(ctx, true);
    if (done(hs)) return hs;
    fakeNow += stepMs || 1500;
  }
  throw new Error("never happened: " + why);
}

async function play(n, groups, seed) {
  B2B.bots.rnd = E.makeRng(seed); B2B.bots.plans = {};
  const pin = "4321", { code } = await api.createGame(pin), ctx = { code, pin, cards, cfg, api };
  await api.host(code, pin, "setup", { split: "pick", teams: groups });
  await B2B.bots.add(ctx, n, []);
  let hs = await api.hostState(code, pin);
  assert.strictEqual(hs.players.length, n);
  await B2B.driver.start(ctx, hs);
  hs = await api.hostState(code, pin);
  const R = hs.game.rules, teams = hs.teams.length, buyers = hs.teams.filter(t => M.roleOf(t.no, groups) === "buyer");
  assert.deepStrictEqual([R.mode, R.kind, R.rounds, R.groups, hs.game.phase, E.stale(hs.game)], ["pitch", "market8", 1, groups, "briefing", false]);
  assert.strictEqual(teams, Math.min(groups, n), "every group with people in it is in the game");
  hs.teams.forEach(t => assert.deepStrictEqual([t.name, t.tagline], [M.cardOf(cards, t.no, groups).org, M.roleOf(t.no, groups)], "a group is named after its card"));
  assert.ok(hs.players.every(p => p.role && p.card && p.card.teamNo === p.pick), "everyone is in the group they tapped");

  await until(ctx, h => h.game.phase === "open", "the negotiation starts by itself after the cards are read");
  const seller = hs.players.find(p => M.roleOf(p.card.teamNo, groups) === "seller"), buyer = hs.players.find(p => M.roleOf(p.card.teamNo, groups) === "buyer");
  assert.deepStrictEqual((await api.public(code)).results, [], "no decision is public while the groups negotiate");
  await refuses(api.write(code, buyer.token, "why", "z"), "bad_tag", "a decision that does not exist is refused");
  await refuses(api.write(code, buyer.token, "   ", "stay"), "bad_text", "an empty reason is refused");
  const st = await api.state(code, seller.token);
  assert.ok(st.team && st.team.no === seller.card.teamNo && st.teams.length === teams, "a phone knows its group and the groups in the game");

  hs = await until(ctx, h => h.game.phase !== "open" && h.game.phase !== "vote", "the decisions are collected at zero");
  assert.strictEqual(hs.game.phase, "locked", "one round: the results are the end");
  await refuses(api.write(code, buyer.token, "too late", "stay"), "not_open", "no decision after the time is up");
  const pub = await api.public(code), O = M.outcome(pub.teams, pub.results, groups);
  assert.strictEqual(pub.results.length, buyers.length, "every simulated buyer group decided, and only buyer groups did");
  pub.results.forEach(r => assert.ok(M.roleOf(r.team_no, groups) === "buyer" && M.TAGS.includes(r.tag) && r.text));
  assert.deepStrictEqual([O.total, O.buyers.every(b => b.decided), O.sellers.reduce((a, s) => a + s.wins.length, 0)], [buyers.length, true, O.bought]);
  O.buyers.forEach(b => { if (b.seller != null) assert.ok(M.sellersFor(b.no, groups).includes(b.seller), "a buyer buys only from one of its own sellers"); });
  fakeNow += 20 * 60 * 1000;
  assert.strictEqual((await B2B.hostRound(ctx, true)).game.phase, "locked", "the results stay");
  return O;
}

(async () => {
  const n = Number(process.argv[2] || 28), games = Number(process.argv[3] || 40);
  let bought = 0, total = 0;
  for (let i = 0; i < games; i++) {
    const groups = [8, 8, 6, 4, 2][i % 5], O = await play(i % 5 === 4 ? 5 : n, groups, 2000 + i);
    bought += O.bought; total += O.total;
  }
  assert.ok(bought > 0 && bought < total, "some simulated buyers buy and some stay");

  // only one side has people: the game does not start
  {
    const pin = "1111", { code } = await api.createGame(pin), ctx = { code, pin, cards, cfg, api };
    await api.host(code, pin, "setup", { split: "pick", teams: 8 });
    for (let i = 0; i < 3; i++) { await api.join(code, "P" + i, "tok" + i, false); await api.pick(code, "tok" + i, 1 + i); }
    await refuses(B2B.driver.start(ctx, await api.hostState(code, pin)), "need_both", "buyers alone cannot play");
    assert.ok(/buyer group and one seller group/.test(B2B.errorText({ code: "need_both" })));
    // a seller joins: now it starts; a group nobody tapped is left out; a late joiner lands in the group they tap
    await api.join(code, "S", "tokS", false); await api.pick(code, "tokS", 6);
    await B2B.driver.start(ctx, await api.hostState(code, pin));
    let hs = await api.hostState(code, pin);
    assert.deepStrictEqual(hs.teams.map(t => t.no).sort(), [1, 2, 3, 6]);
    await api.join(code, "Late", "tokL", false); await api.pick(code, "tokL", 6);
    hs = await until(ctx, h => h.game.phase === "open" && h.players.every(p => p.role), "the late joiner gets a group");
    assert.strictEqual(hs.players.find(p => p.name === "Late").card.teamNo, 6);
    // real buyers decide: 1 buys from 6 (its own seller), 2 buys from 6, 3 writes a seller that is not its own
    await api.write(code, "tok0", "They had a customer we could call.", "s6");
    await api.write(code, "tok1", "A trial with one team is a small risk.", "s6");
    await api.write(code, "tok1", "Changed our mind: no certificate.", "stay");      // the last one saved counts
    await api.write(code, "tok2", "x", "s5");
    await api.write(code, "tokS", "we sold!", "s6");   // a seller's page has no decision to save; if one is sent anyway it changes nothing
    await B2B.driver.hide(ctx, (await api.hostState(code, pin)).pitches.find(p => p.text === "x").id, true);
    await B2B.driver.collect(ctx);
    const pub = await api.public(code), O = M.outcome(pub.teams, pub.results, 8);
    assert.deepStrictEqual(O.buyers.map(b => [b.no, b.seller, b.decided]), [[1, 6, true], [2, null, true], [3, null, false]], "hidden lines stay off the screen");
    assert.deepStrictEqual([O.bought, O.total, O.sellers.map(s => [s.no, s.wins])], [1, 3, [[6, [1]]]]);
  }
  console.log("sellers and buyers: " + games + " simulated games ok · " + bought + " of " + total + " simulated buyers bought");
})().catch(e => { console.error(e); process.exit(1); });
