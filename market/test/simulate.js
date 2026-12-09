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
M.MOVES.forEach(k => { assert.ok(cards.samples.offer[k].length >= 2 && M.moveOf(cards, k).title && M.moveOf(cards, k).sub, "the move " + k + " has words and sample offers"); cards.samples.offer[k].forEach(s => assert.ok(s.length <= cfg.game.limit)); });
assert.deepStrictEqual(cards.moves.map(m => m.key), M.MOVES, "the cards describe the three moves, in order");
cards.buyers.forEach(c => assert.ok(c.fail && c.stay && c.rule, "a buyer card says what the buyer can lose: " + c.org));
cards.sellers.forEach(c => assert.ok(c.have && c.lack && c.price, "a seller card has an advantage and a weak spot: " + c.org));
assert.strictEqual(new Set(cards.sellers.map(c => c.have)).size, 6, "every seller has its own advantage");
assert.deepStrictEqual([cards.buyers.length, cards.sellers.length, new Set(cards.buyers.concat(cards.sellers).map(c => c.org)).size], [2, 6, 8], "two buyers, six sellers, eight different companies");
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

// ---------- who is a buyer, who is a seller, who sells to whom ----------
assert.deepStrictEqual([1, 2, 3, 4, 5, 6, 7, 8].map(no => M.roleOf(no, 8)), ["buyer", "buyer", "seller", "seller", "seller", "seller", "seller", "seller"]);
assert.deepStrictEqual([1, 2].map(b => M.sellersFor(b, 8)), [[3, 4, 5], [6, 7, 8]], "three seller groups for each buyer group");
assert.deepStrictEqual([3, 4, 5, 6, 7, 8].map(s => M.buyersFor(s, 8)), [[1], [1], [1], [2], [2], [2]], "every seller group has one buyer");
assert.deepStrictEqual([[1, 2].map(b => M.sellersFor(b, 6)), [1, 2].map(b => M.sellersFor(b, 4)), [1, 2].map(b => M.sellersFor(b, 7))], [[[3, 4], [5, 6]], [[3], [4]], [[3, 4, 5], [6, 7]]]);
assert.deepStrictEqual([M.buyers(2), M.sellersFor(1, 2), M.buyersFor(2, 2), M.sellersFor(1, 3), M.sellersFor(3, 8)], [1, [2], [1], [2, 3], []], "two groups: one buyer, one seller");
for (let n = 2; n <= 8; n++) {
  const seen = [];
  for (let b = 1; b <= M.buyers(n); b++) M.sellersFor(b, n).forEach(s => { assert.strictEqual(M.roleOf(s, n), "seller"); assert.deepStrictEqual(M.buyersFor(s, n), [b]); seen.push(s); });
  assert.deepStrictEqual(seen, Array.from({ length: n - M.buyers(n) }, (_, i) => M.buyers(n) + 1 + i), "every seller group has exactly one buyer (" + n + " groups)");
}
assert.deepStrictEqual([M.sellerOf("s6"), M.sellerOf("stay"), M.sellerOf("s9"), M.sellerOf("trial"), M.tagFor(7), M.isMove("price"), M.isMove("s3")], [6, null, null, null, "s7", true, false]);
assert.deepStrictEqual([M.cardOf(cards, 1, 8).org, M.cardOf(cards, 3, 8).org, M.cardOf(cards, 8, 8).org, M.cardOf(cards, 3, 6).org], [cards.buyers[0].org, cards.sellers[0].org, cards.sellers[5].org, cards.sellers[0].org]);
// the turns: one per seller, then the buyers' time; extra time goes to the buyers
{
  const g = { phase: "open", total_ms: 240000, ends_at: 1240000, rules: { turns: 3, turn_ms: 60000 } };
  const at = gone => { const t = M.turn(g, 1000000 + gone); return [t.k, t.decide, t.left]; };
  assert.deepStrictEqual([at(0), at(59999), at(60000), at(179000), at(180000), at(239000)], [[0, false, 60000], [0, false, 1], [1, false, 60000], [2, false, 1000], [3, true, 60000], [3, true, 1000]]);
  const longer = Object.assign({}, g, { total_ms: 270000, ends_at: 1270000 });
  assert.deepStrictEqual([M.turn(longer, 1061000).k, M.turn(longer, 1181000).decide, M.turn(longer, 1181000).left], [1, true, 89000], "+30 s does not move the turns");
  assert.deepStrictEqual([M.turn({ phase: "locked", rules: g.rules }, 0), M.turn({ phase: "open", rules: {} }, 0)], [null, null]);
  assert.deepStrictEqual([M.turnsFor([1, 2, 3, 4, 5, 6, 7, 8].map(no => ({ no })), 8), M.turnsFor([1, 2, 3, 6, 7].map(no => ({ no })), 8), M.turnsFor([1, 3].map(no => ({ no })), 8), M.turnsFor([2].map(no => ({ no })), 8)], [3, 2, 1, 1]);
}
// what happened
{
  const teams = [1, 2, 3, 4, 5, 6, 7].map(no => ({ no }));   // group 8 is not in the game
  const rows = [{ team_no: 1, tag: "s4", text: "a" }, { team_no: 2, tag: "s8", text: "b" }, { team_no: 3, tag: "trial", text: "t" }, { team_no: 4, tag: "price", text: "p" }, { team_no: 6, tag: "price", text: "q" }, { team_no: 7, tag: "s7", text: "not a move" }];
  const O = M.outcome(teams, rows, 8);
  assert.deepStrictEqual(O.buyers.map(b => [b.no, b.seller, b.stay, b.sellers]), [[1, 4, false, [3, 4, 5]], [2, null, true, [6, 7]]], "a purchase only counts from a seller group that is in the game");
  assert.deepStrictEqual(O.sellers.map(s => [s.no, s.buyers, s.won, s.move, s.offer]), [[3, [1], false, "trial", "t"], [4, [1], true, "price", "p"], [5, [1], false, null, ""], [6, [2], false, "price", "q"], [7, [2], false, null, ""]]);
  assert.deepStrictEqual([O.bought, O.total, O.moves], [1, 2, [{ key: "trial", n: 1, won: 0 }, { key: "refund", n: 0, won: 0 }, { key: "price", n: 2, won: 1 }]]);
  assert.deepStrictEqual(M.outcome(teams, [{ team_no: 1, tag: "s6", text: "x" }, { team_no: 2, tag: "trial", text: "y" }], 8).buyers.map(b => [b.seller, b.decided]), [[null, true], [null, false]],
    "a buyer cannot buy from the other buyer's seller, and a move is not a decision");
  assert.deepStrictEqual(M.outcome(teams, [], 8).buyers.map(b => b.decided), [false, false]);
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
  assert.deepStrictEqual([R.mode, R.kind, R.rounds, R.groups, hs.game.phase, E.stale(hs.game)], ["pitch", "market62", 1, groups, "briefing", false]);
  const mostSellers = Math.max(1, ...buyers.map(t => M.sellersFor(t.no, groups).filter(s => hs.teams.some(x => x.no === s)).length));
  assert.deepStrictEqual([R.turns, R.turns * R.turn_ms <= cfg.writeSeconds * 1000 - cfg.decideSeconds * 1000 && R.turn_ms > 0], [mostSellers, true], "one turn per seller, and the buyers keep their time");
  assert.strictEqual(teams, Math.min(groups, n), "every group with people in it is in the game");
  hs.teams.forEach(t => assert.deepStrictEqual([t.name, t.tagline], [M.cardOf(cards, t.no, groups).org, M.roleOf(t.no, groups)], "a group is named after its card"));
  assert.ok(hs.players.every(p => p.role && p.card && p.card.teamNo === p.pick), "everyone is in the group they tapped");

  await until(ctx, h => h.game.phase === "open", "the negotiation starts by itself after the cards are read");
  const seller = hs.players.find(p => M.roleOf(p.card.teamNo, groups) === "seller"), buyer = hs.players.find(p => M.roleOf(p.card.teamNo, groups) === "buyer");
  assert.deepStrictEqual((await api.public(code)).results, [], "no decision is public while the groups negotiate");
  await refuses(api.write(code, buyer.token, "why", "z"), "bad_tag", "a decision that does not exist is refused");
  await refuses(api.write(code, seller.token, "  ", "trial"), "bad_text", "a move needs its offer in words");
  await refuses(api.write(code, buyer.token, "   ", "stay"), "bad_text", "an empty reason is refused");
  const st = await api.state(code, seller.token);
  assert.ok(st.team && st.team.no === seller.card.teamNo && st.teams.length === teams, "a phone knows its group and the groups in the game");

  hs = await until(ctx, h => h.game.phase !== "open" && h.game.phase !== "vote", "the decisions are collected at zero");
  assert.strictEqual(hs.game.phase, "locked", "one round: the results are the end");
  await refuses(api.write(code, buyer.token, "too late", "stay"), "not_open", "no decision after the time is up");
  const pub = await api.public(code), O = M.outcome(pub.teams, pub.results, groups);
  assert.strictEqual(pub.results.length, teams, "every simulated group saved: buyers a decision, sellers a move");
  pub.results.forEach(r => assert.ok(r.text && (M.roleOf(r.team_no, groups) === "buyer" ? r.tag === M.STAY || M.sellerOf(r.tag) != null : M.isMove(r.tag)), "buyers decide and sellers move"));
  assert.deepStrictEqual([O.total, O.buyers.every(b => b.decided), O.sellers.every(s => s.move && s.offer), O.sellers.filter(s => s.won).length], [buyers.length, true, true, O.bought]);
  assert.deepStrictEqual([O.moves.reduce((a, m) => a + m.n, 0), O.moves.reduce((a, m) => a + m.won, 0)], [O.sellers.length, O.bought], "the moves add up");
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
    for (let i = 0; i < 2; i++) { await api.join(code, "P" + i, "tok" + i, false); await api.pick(code, "tok" + i, 1 + i); }
    await refuses(B2B.driver.start(ctx, await api.hostState(code, pin)), "need_both", "buyers alone cannot play");
    assert.ok(/buyer group and one seller group/.test(B2B.errorText({ code: "need_both" })));
    // sellers join: now it starts; a group nobody tapped is left out; a late joiner lands in the group they tap
    await api.join(code, "S4", "tokS4", false); await api.pick(code, "tokS4", 4);
    await api.join(code, "S5", "tokS5", false); await api.pick(code, "tokS5", 5);
    await api.join(code, "S6", "tokS6", false); await api.pick(code, "tokS6", 6);
    await B2B.driver.start(ctx, await api.hostState(code, pin));
    let hs = await api.hostState(code, pin);
    assert.deepStrictEqual([hs.teams.map(t => t.no).sort(), hs.game.rules.turns], [[1, 2, 4, 5, 6], 2]);
    await api.join(code, "Late", "tokL", false); await api.pick(code, "tokL", 6);
    hs = await until(ctx, h => h.game.phase === "open" && h.players.every(p => p.role), "the late joiner gets a group");
    assert.strictEqual(hs.players.find(p => p.name === "Late").card.teamNo, 6);
    // sellers move: 4 cuts its price, 5 offers a trial and then changes to money back, 6's move is taken off the screen
    await api.write(code, "tokS4", "$130k instead of $180k.", "price");
    await api.write(code, "tokS5", "One team for 60 days.", "trial");
    await api.write(code, "tokS5", "You pay nothing if it fails.", "refund");       // the last one saved counts
    await api.write(code, "tokL", "x", "price");
    assert.deepStrictEqual((await api.state(code, "tokS6")).pitch.tag, "price", "a group's phones all show the move one of them saved");
    // buyers decide: 1 buys from 5 (its own seller); 2 first buys from 6, then stays
    await api.write(code, "tok0", "Money back means the risk is theirs.", "s5");
    await api.write(code, "tok1", "A lower price.", "s6");
    await api.write(code, "tok1", "Changed our mind: no customer to call.", "stay");
    await B2B.driver.hide(ctx, (await api.hostState(code, pin)).pitches.find(p => p.text === "x").id, true);
    await B2B.driver.collect(ctx);
    const pub = await api.public(code), O = M.outcome(pub.teams, pub.results, 8);
    assert.deepStrictEqual(O.buyers.map(b => [b.no, b.seller, b.decided]), [[1, 5, true], [2, null, true]]);
    assert.deepStrictEqual(O.sellers.map(s => [s.no, s.won, s.move]), [[4, false, "price"], [5, true, "refund"], [6, false, null]], "a hidden line stays off the screen");
    assert.deepStrictEqual([O.bought, O.total, O.moves.map(m => [m.n, m.won])], [1, 2, [[0, 0], [1, 1], [1, 0]]]);
  }
  console.log("sellers and buyers: " + games + " simulated games ok · " + bought + " of " + total + " simulated buyers bought");
})().catch(e => { console.error(e); process.exit(1); });
