/* One real-time game against the live database (well under a minute), to check that the database
   referees the same way as the offline store.
   Run:  node test/online.js [players] [tables or teams] [pick|random]
   It leaves one finished game behind; the code and PIN are printed at the end. */
const path = require("path");
const fs = require("fs");
const assert = require("assert");

function load(f) { new Function(fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8").replace(/window\.B2B_CONFIG/g, "globalThis.B2B_CONFIG"))(); }
load("config.js"); load("engine.js"); load("api.js"); load("driver.js"); load("stats.js");

// LOCAL=1 runs the same checks against the offline store instead (no database), to test this file itself.
const B2B = globalThis.B2B, cfg = globalThis.B2B_CONFIG, api = process.env.LOCAL ? B2B.localApi : B2B.remoteApi, E = B2B.engine;
const cards = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "cards.json"), "utf8"));
assert.ok(B2B.hasRemote, "no Supabase connection in js/config.js");
// a short game: the rules are the same, only the clock is faster
cfg.briefingSeconds = 3; cfg.writeSeconds = 7;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const refuses = async (job, code, why) => { let err = null; try { await job; } catch (e) { err = e.code; } assert.strictEqual(err, code, why + " (got " + err + ")"); };
const ME = "human-token-aaaaaaaa";

(async () => {
  const n = Number(process.argv[2] || 26), nTeams = Number(process.argv[3] || E.defaultTeams(n)), split = process.argv[4] === "random" ? "random" : "pick", pin = String(100000 + Math.floor(Math.random() * 900000));
  const { code } = await api.createGame(pin), ctx = { code, pin, cards, cfg, api };
  console.log("game", code);
  await refuses(api.hostState(code, "0000"), "bad_pin", "the host PIN is checked");
  await api.host(code, pin, "setup", { split: split, teams: nTeams });
  const t0 = Date.now();
  await B2B.bots.add(ctx, n - 1, []);
  await api.join(code, "Real Player", ME, false);
  await refuses(api.pick(code, ME, nTeams + 1), "bad_table", "no table beyond the last one");
  await api.pick(code, ME, nTeams);
  console.log(`joined ${n} at once in ${Date.now() - t0} ms`);
  let hs = await api.hostState(code, pin);
  assert.strictEqual(hs.players.length, n);
  await refuses(api.write(code, ME, "too early", "a"), "not_joined", "no answer before the tables exist");
  await B2B.driver.start(ctx, hs);
  hs = await api.hostState(code, pin);
  const rounds = hs.game.rules.rounds, teams = hs.teams.length;
  assert.deepStrictEqual([hs.game.rules.kind, rounds], ["cases", cfg.game.rounds], "the database keeps the rules it was given");

  // the host laptop's loop, in real time
  let polls = 0, pollMs = 0;
  async function until(done, why) {
    for (let i = 0; i < 200; i++) {
      const t1 = Date.now(), h = await B2B.hostRound(ctx, true);
      polls++; pollMs += Date.now() - t1;
      if (done(h)) return h;
      await sleep(500);
    }
    throw new Error("never happened: " + why);
  }

  for (let r = 1; r <= rounds; r++) {
    const c = cards.cases[r - 1], last = r === rounds;
    if (r > 1) await B2B.driver.openRound(ctx, hs);
    hs = await until(h => h.game.phase === "open" && h.game.round === r, "case " + r + " opens");
    assert.strictEqual(E.caseStep(hs.game), "write");
    // --- while tables decide ---
    const me = await api.state(code, ME);
    assert.ok(me.team && me.mates.length >= 1, "the real player has a table");
    await refuses(api.write(code, ME, "   ", "a"), "bad_text", "an empty reason is refused");
    await refuses(api.write(code, ME, "why not", "z"), "bad_tag", "an option that does not exist is refused");
    const saved = await api.write(code, ME, "  Because   one department can decide alone.  ", "c");
    assert.deepStrictEqual([saved.text, saved.tag], ["Because one department can decide alone.", "c"], "the reason is stored trimmed, with its option");
    assert.deepStrictEqual((await api.public(code)).results, [], "no answer is public while tables decide");
    // --- the split appears by itself and waits ---
    hs = await until(h => h.game.phase === (last ? "locked" : "reveal"), "case " + r + " is collected at zero");
    assert.strictEqual(E.caseStep(hs.game), "split", "the room's split is on");
    await refuses(api.write(code, ME, "too late", "a"), "not_open", "no answer after the time is up");
    let pub = await api.public(code);
    assert.strictEqual(pub.results.length, teams, "every table's answer is on the screen");
    const mine = pub.results.filter(x => x.team_no === me.team.no)[0];
    assert.deepStrictEqual([mine.tag, mine.text], ["c", "Because one department can decide alone."], "the table's last saved answer is the one shown");
    assert.strictEqual(E.split(c, pub.results).reduce((a, o) => a + o.n, 0), teams);
    assert.strictEqual((await api.state(code, ME)).pitch.tag, "c", "a phone knows its own table's answer");
    await sleep(1500);
    assert.strictEqual(E.caseStep((await B2B.hostRound(ctx, true)).game), "split", "the split waits for the presenter");
    // --- what really happened ---
    await B2B.driver.showTruth(ctx, hs.game);
    hs = await api.hostState(code, pin);
    assert.deepStrictEqual([hs.game.phase, E.caseStep(hs.game)], [last ? "locked" : "reveal", "truth"]);
    assert.strictEqual(E.caseStep((await api.state(code, ME)).game), "truth", "phones follow");
    await sleep(1500);
    assert.strictEqual((await B2B.hostRound(ctx, true)).game.round, r, "the next case never opens by itself");
    pub = await api.public(code);
    assert.strictEqual(pub.results.length, teams, "the answers stay available beside the truth");
    console.log(`case ${r}: ${E.split(c, pub.results).map(o => o.title + " " + o.n).join(" · ")}`);
  }
  const end = await api.public(code);
  assert.ok(end.full && end.full.pitches.length === rounds * teams, "a finished game gives the whole room, for the saved copy");
  const st = B2B.stats.compute(end.full, cards);
  assert.deepStrictEqual([st.cases.length, st.counts.answers, st.counts.teams], [rounds, rounds * teams, teams]);
  console.log(`host loop: ${polls} polls, ${Math.round(pollMs / polls)} ms each on average`);
  console.log("OK · finished game " + code + " (PIN " + pin + ")");
})().catch(e => { console.error("FAILED:", e.stack || e); process.exit(1); });
