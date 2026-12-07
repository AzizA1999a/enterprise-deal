/* Headless full games with simulated players, to check the rules end to end.
   Run:  node test/simulate.js [players] [games] [teams or tables] [pick|random]   */
const path = require("path");
const fs = require("fs");
const assert = require("assert");

let fakeNow = 1_700_000_000_000;
Date.now = () => fakeNow;

function load(f) { new Function(fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8").replace(/window\.B2B_CONFIG/g, "globalThis.B2B_CONFIG"))(); }
load("config.js"); load("engine.js"); load("api.js"); load("driver.js"); load("stats.js");

const B2B = globalThis.B2B, cfg = globalThis.B2B_CONFIG, api = B2B.localApi, E = B2B.engine; // always offline, never the live database
const cards = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "cards.json"), "utf8"));
const problems = E.validateCards(cards, cfg);
assert.deepStrictEqual(problems, [], "cards.json problems: " + problems.join(" | "));
assert.ok(cards.cases.length >= cfg.game.rounds, "one case per round");
cards.cases.forEach((c, i) => {
  assert.ok((c.samples || []).length >= 4, "case " + (i + 1) + " needs sample answers for demo mode");
  c.samples.forEach(s => { assert.ok(s.pick >= 1 && s.pick <= c.options.length, "case " + (i + 1) + ": a sample picks an option that does not exist"); assert.ok(s.text.length <= cfg.game.limit, "a sample reason is too long: " + s.text); });
  assert.ok(c.reveal.src && c.reveal.lesson && c.reveal.then && c.reveal.name, "case " + (i + 1) + " shows its source, its lesson and what happened");
});
// every page script must at least parse: a broken quote in one of them gives a blank page in class
fs.readdirSync(path.join(__dirname, "..", "js")).filter(f => f.endsWith(".js")).forEach(f => {
  try { new Function(fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8")); } catch (e) { assert.fail("js/" + f + " does not parse: " + e.message); }
});
// slide 4 of the deck names the five moves of case 1: same words, same order as the game screen
{
  const deck = fs.readFileSync(path.join(__dirname, "..", "deck.html"), "utf8");
  const block = (deck.match(/<div class="d-moves[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/) || [""])[0];
  const onSlide = [...block.matchAll(/<i>\d<\/i><b>([^<]+)<\/b>/g)].map(m => m[1]);
  assert.deepStrictEqual(onSlide, cards.cases[0].options.map(o => o.title), "slide 4 must list case 1's moves as the game shows them");
}
const refuses = async (job, code, why) => { let err = null; try { await job; } catch (e) { err = e.code; } assert.strictEqual(err, code, why + " (got " + err + ")"); };

// the split of the class
assert.deepStrictEqual(E.teamSizes(28, 6), [5, 5, 5, 5, 4, 4]);
assert.deepStrictEqual([E.defaultTeams(28), E.maxTeams(28), E.minTeams(28), E.defaultTeams(9), E.maxTeams(5), E.minTeams(3)], [6, 8, 2, 2, 2, 1]);
// the steps of a case, as read from the referee's phases
assert.deepStrictEqual([{ phase: "open" }, { phase: "vote" }, { phase: "reveal", ends_at: 5 }, { phase: "reveal", ends_at: null }, { phase: "locked", view: "closed" }, { phase: "locked", view: "quick" }, { phase: "lobby" }].map(E.caseStep),
  ["write", "write", "split", "truth", "split", "truth", null]);
assert.strictEqual(E.stale({ phase: "open", rules: { mode: "pitch", rounds: 3 } }), true, "a game of the earlier pitch version is refused by every page");
assert.strictEqual(E.stale({ phase: "open", rules: E.makeRules(4, cards, cfg, null, "pick") }), false);
// how the room split, and the two tables to ask
{
  const c = cards.cases[0], rows = [{ team_no: 3, tag: "c", text: "x" }, { team_no: 1, tag: "c", text: "y" }, { team_no: 2, tag: "a", text: "z" }];
  assert.deepStrictEqual(E.split(c, rows).map(o => [o.tag, o.n, o.tables]), [["a", 1, [2]], ["b", 0, []], ["c", 2, [1, 3]], ["d", 0, []], ["e", 0, []]].slice(0, c.options.length));
  assert.deepStrictEqual(E.pair(c, rows).map(r => r.team_no), [1, 2], "one table from the biggest group, one from another");
  assert.deepStrictEqual(E.pair(c, rows.slice(0, 2)), [], "nobody to compare when every table chose the same");
  assert.strictEqual(E.optionOf(c, "c").title, c.options[2].title);
  assert.strictEqual(E.cleanPitch("  a \n b   c ", 140), "a b c");
  assert.strictEqual(E.cleanPitch("x".repeat(300), 140).length, 140);
}

// Move the clock on and let the host laptop take its automatic step, until `done(hostState)`.
async function until(ctx, done, why, stepMs) {
  for (let i = 0; i < 600; i++) {
    const hs = await B2B.hostRound(ctx, true);
    if (done(hs)) return hs;
    fakeNow += stepMs || 1500;
  }
  throw new Error("never happened: " + why);
}

async function play(n, nTeams, split, seed) {
  B2B.bots.rnd = E.makeRng(seed); B2B.bots.plans = {};
  const pin = "4321", { code } = await api.createGame(pin), ctx = { code, pin, cards, cfg, api };
  await api.host(code, pin, "setup", { split: split, teams: nTeams });
  await B2B.bots.add(ctx, n, []);
  let hs = await api.hostState(code, pin);
  assert.strictEqual(hs.players.length, n);
  await refuses(api.host(code, pin, "start", { briefing_ms: 1000, rules: { mode: "teams", rounds: 3 } }), "bad_arg", "only this game can be started");
  await B2B.driver.start(ctx, hs);
  hs = await api.hostState(code, pin);
  const R = hs.game.rules, rounds = R.rounds, token = hs.players[0].token, teams = hs.teams.length;
  assert.deepStrictEqual([R.mode, R.kind, rounds, R.tags], ["pitch", "cases", cfg.game.rounds, E.SLOTS]);
  assert.ok(teams >= 1 && hs.players.every(p => p.role && p.card), "everyone has a table");

  for (let r = 1; r <= rounds; r++) {
    const c = cards.cases[r - 1];
    if (r === 1) await until(ctx, h => h.game.phase === "open", "the first case opens by itself after the briefing");
    else { await B2B.hostRound(ctx, true); await B2B.driver.openRound(ctx, hs); }
    hs = await api.hostState(code, pin);
    assert.deepStrictEqual([hs.game.phase, hs.game.round, E.caseStep(hs.game)], ["open", r, "write"]);
    assert.deepStrictEqual((await api.public(code)).results, [], "no answer is public while tables decide");
    await refuses(api.write(code, token, "why", "z"), "bad_tag", "an option that does not exist is refused");
    await refuses(api.write(code, token, "   ", "a"), "bad_text", "an empty reason is refused");
    // the split appears by itself when the time is up, and then waits
    hs = await until(ctx, h => h.game.phase !== "open" && h.game.phase !== "vote", "the answers are collected at zero");
    const last = r === rounds;
    assert.deepStrictEqual([hs.game.phase, E.caseStep(hs.game)], [last ? "locked" : "reveal", "split"], "case " + r + ": the room's split is on");
    await refuses(api.write(code, token, "too late", "a"), "not_open", "no answer after the time is up");
    const pub = await api.public(code);
    assert.strictEqual(pub.results.length, teams, "every table answered case " + r);
    pub.results.forEach(x => { assert.ok(E.SLOTS.indexOf(x.tag) < c.options.length && x.team_no >= 1 && x.text, "an answer carries its option, its table and its reason"); });
    assert.strictEqual(E.split(c, pub.results).reduce((a, o) => a + o.n, 0), teams, "the split adds up to the tables");
    const mine = await api.state(code, token);
    assert.ok(mine.pitch && mine.pitch.tag && mine.team, "a phone knows its own table's answer");
    // it stays there: a long wait changes nothing
    fakeNow += 20 * 60 * 1000;
    assert.strictEqual((await B2B.hostRound(ctx, true)).game.phase, hs.game.phase);
    assert.strictEqual(E.caseStep((await api.hostState(code, pin)).game), "split", "the split waits for the presenter");
    // what really happened, when the presenter says so
    await B2B.driver.showTruth(ctx, hs.game);
    hs = await api.hostState(code, pin);
    assert.deepStrictEqual([hs.game.phase, E.caseStep(hs.game)], [last ? "locked" : "reveal", "truth"]);
    fakeNow += 20 * 60 * 1000;                                    // the talk goes on; the next case waits
    assert.strictEqual((await B2B.hostRound(ctx, true)).game.round, r, "the next case never opens by itself");
    // during the talk the slides count the cases played so far from the host's view
    const st = B2B.stats.compute({ players: hs.players, teams: hs.teams, pitches: hs.pitches, rules: hs.game.rules }, cards, E.closedRounds(hs.game));
    assert.deepStrictEqual([st.cases.length, st.cases[r - 1].rows.length, st.counts.answers], [r, teams, r * teams]);
  }
  await refuses(Promise.resolve(api.host(code, pin, "open", { ms: 1000 })).then(x => { if (!x.changed) { const e = new Error("x"); e.code = "nothing"; throw e; } }), "nothing", "no case after the last one");
  const end = await api.public(code);
  assert.ok(end.full && end.full.pitches.length === rounds * teams, "a finished game gives the whole room, for the saved copy");
  const st = B2B.stats.compute(end.full, cards);
  assert.strictEqual(E.WAYS.reduce((a, k) => a + st.ways[k].rows.length, 0), st.cases.reduce((a, k) => a + k.rows.filter(x => x.way).length, 0));
  st.cases.forEach(k => assert.ok(k.top && k.top.n >= 1 && k.split.length === k.c.options.length));
  const csv = B2B.exporter.answersCsv({ players: hs.players, teams: hs.teams, pitches: hs.pitches, rules: hs.game.rules }, cards);
  assert.strictEqual(csv.trim().split("\r\n").length, 1 + rounds * teams, "one line per answer");
  return { teams, st };
}

(async () => {
  const n = Number(process.argv[2] || 28), games = Number(process.argv[3] || 40), nTeams = Number(process.argv[4] || 6), split = process.argv[5] === "random" ? "random" : "pick";
  const picked = {};
  for (let i = 0; i < games; i++) {
    const r = await play(i % 5 === 4 ? 9 : n, i % 5 === 4 ? 3 : nTeams, i % 2 ? "random" : split, 1000 + i);
    r.st.cases.forEach(k => k.split.forEach(o => { picked[k.round + ":" + o.title] = (picked[k.round + ":" + o.title] || 0) + o.n; }));
  }
  // hidden answers stay off the screen and out of the counts
  {
    const pin = "9999", { code } = await api.createGame(pin), ctx = { code, pin, cards, cfg, api };
    await api.host(code, pin, "setup", { split: "pick", teams: 3 });
    await B2B.bots.add(ctx, 9, []);
    await B2B.driver.start(ctx, await api.hostState(code, pin));
    let hs = await until(ctx, h => h.game.phase === "open" && h.pitches.length === 3, "three tables answer", 3000);
    await B2B.driver.hide(ctx, hs.pitches[0].id, true);
    await B2B.driver.collect(ctx);
    assert.strictEqual((await api.public(code)).results.length, 2, "a hidden answer is not shown");
  }
  console.log(games + " games of " + n + " players: every case collected, waited, and revealed. Simulated choices:");
  Object.keys(picked).sort().forEach(k => console.log("  case " + k.replace(":", " · ") + ": " + picked[k]));
  console.log("OK");
})().catch(e => { console.error("FAILED:", e.stack || e); process.exit(1); });
