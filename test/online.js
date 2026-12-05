/* One real-time game against the live database (about a minute), to check that the database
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
cfg.briefingSeconds = 4; cfg.writeSeconds = 9; cfg.defendSeconds = 2; cfg.defendRounds = "all"; cfg.voteSeconds = 8;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const refuses = async (job, code, why) => { let err = null; try { await job; } catch (e) { err = e.code; } assert.strictEqual(err, code, why + " (got " + err + ")"); };
const ME = "human-token-aaaaaaaa";

(async () => {
  const n = Number(process.argv[2] || 26), nTeams = Number(process.argv[3] || E.defaultTeams(n)), split = process.argv[4] === "random" ? "random" : "pick", pin = String(100000 + Math.floor(Math.random() * 900000));
  const { code } = await api.createGame(pin), ctx = { code, pin, cards, cfg, api };
  console.log("game", code);
  await refuses(api.hostState(code, "0000"), "bad_pin", "the host PIN is checked");
  await refuses(api.host(code, pin, "setup", { split: "by height", teams: 4 }), "bad_arg", "an unknown way of splitting is refused");
  await api.host(code, pin, "setup", { split: split, teams: nTeams });
  const t0 = Date.now();
  await B2B.bots.add(ctx, n - 1, []);                                  // when students pick, simulated players sit at the emptiest table
  await api.join(code, "Real Player", ME, false);
  await refuses(api.pick(code, ME, 0), "bad_table", "table 0 does not exist");
  await refuses(api.pick(code, ME, nTeams + 1), "bad_table", "no table beyond the last one");
  await refuses(api.pick(code, "nobody-at-all", 1), "not_joined", "only a player can pick");
  await api.pick(code, ME, 1); await api.pick(code, ME, nTeams);     // a player can change their mind before Start
  const lobby = await api.state(code, ME);
  assert.deepStrictEqual([lobby.me.pick, lobby.game.setup], [nTeams, { split: split, teams: nTeams }], "a phone knows the split and its own table");
  console.log(`joined ${n} at once in ${Date.now() - t0} ms`);
  let hs = await api.hostState(code, pin);
  assert.strictEqual(hs.players.length, n);
  assert.ok(hs.players.filter(p => p.token).length === n - 1, "the host is given simulated players' tokens only");
  await refuses(api.write(code, ME, "too early", "trust"), "not_joined", "no pitch before the teams exist");
  await refuses(api.host(code, pin, "start", { briefing_ms: 1000, rules: { mode: "teams", rounds: 3, giants: {} } }), "bad_arg", "only a pitch game can be started");
  await B2B.driver.start(ctx, hs);
  await api.join(code, "Late Joiner", "bot-late-joiner", true);        // joins after Start
  if (split === "pick") await api.pick(code, "bot-late-joiner", 1);

  let referee = false, polls = 0, pollMs = 0, hidOne = false;
  for (let i = 0; i < 900; i++) {
    const t1 = Date.now();
    hs = await api.hostState(code, pin);
    polls++; pollMs += Date.now() - t1;
    const g = hs.game;
    if (g.phase === "open" && g.round === 1 && !referee) {
      referee = "writing";
      // --- while teams write ---
      const me = (await api.state(code, ME));
      assert.ok(me.team && me.team.no === (split === "pick" ? nTeams : me.team.no) && me.mates.length >= 1, "the real player has a team");
      await refuses(api.vote(code, ME, "00000000-0000-4000-8000-000000000000"), "not_voting", "no vote while teams write");
      await refuses(api.write(code, ME, "   ", "trust"), "bad_text", "an empty pitch is refused");
      await refuses(api.write(code, ME, "We are great", "magic"), "bad_tag", "an unknown label is refused");
      const r = await api.write(code, ME, "  A customer   you know\nwill vouch for us.  ", "trust");
      assert.strictEqual(r.text, "A customer you know will vouch for us.", "a pitch is stored on one line");
      await api.write(code, ME, "x".repeat(400), "proof");
      assert.strictEqual((await api.state(code, ME)).pitch.text.length, hs.game.rules.limit, "a pitch is cut at the limit");
      await api.write(code, ME, "A customer you know will vouch for us.", "trust");
      const st = await api.state(code, ME), pub = await api.public(code);
      assert.deepStrictEqual([st.pitch.text, st.pitch.tag, st.pitch.by_name, st.pitch.hidden], ["A customer you know will vouch for us.", "trust", "Real Player", false]);
      assert.ok(!st.ballot.length && !st.results.length, "no ballot and no result while teams write");
      assert.ok(pub.wrote >= 1 && !pub.ballot.length && !JSON.stringify(pub).includes("vouch for us") && pub.full === null, "the projector shows only how many teams have written");
    }
    if (g.phase === "defend" && g.round === 1 && referee === "writing") {
      referee = "defending";
      // --- while tables defend their pitches out loud ---
      const st = await api.state(code, ME), pub = await api.public(code);
      assert.ok(pub.game.slot_ms > 0 && pub.game.total_ms === pub.game.slot_ms * hs.teams.length, "every table gets one slot");
      assert.deepStrictEqual(pub.ballot.map(b => b.team_no), hs.teams.map(t => t.no).sort((a, b) => a - b), "tables speak in table order in round 1");
      assert.deepStrictEqual(Object.keys(pub.ballot[0]).sort(), ["id", "team_name", "team_no", "text"], "the pitch is shown with its table, but not its label");
      assert.strictEqual(st.ballot.filter(b => b.own).length, 1, "a phone knows which pitch is its own table's");
      await refuses(api.write(code, ME, "Too late", "trust"), "not_open", "no pitch once writing is over");
      await refuses(api.vote(code, ME, pub.ballot[0].id), "not_voting", "no vote while tables speak");
      const before = (await api.public(code)).game.ends_at;
      await B2B.driver.nextSpeaker(ctx);
      assert.ok((await api.public(code)).game.ends_at < before, "Next table now shortens the step");
      assert.strictEqual((await api.host(code, pin, "extend", { ms: 30000 })).changed, false, "no extra time while tables speak");
    }
    if (g.phase === "vote" && g.round === 1 && referee === "defending") {
      referee = "voting";
      // --- while the class votes ---
      await refuses(api.write(code, ME, "Too late", "trust"), "not_open", "no pitch once the vote is open");
      const st = await api.state(code, ME), mine = st.ballot.find(b => b.own), other = st.ballot.find(b => !b.own);
      assert.ok(mine && other && st.ballot.length === hs.teams.length, "the ballot holds every team's pitch");
      assert.deepStrictEqual(Object.keys(other).sort(), ["id", "own", "team_name", "team_no", "text"], "a ballot line carries the table but no label");
      await refuses(api.vote(code, ME, mine.id), "own_pitch", "nobody votes for their own team");
      await refuses(api.vote(code, ME, "not-a-pitch"), "no_pitch", "a vote needs a pitch that exists");
      await refuses(api.vote(code, ME, "00000000-0000-4000-8000-000000000000"), "no_pitch", "a vote needs a pitch of this round");
      await api.vote(code, ME, other.id);
      await api.vote(code, ME, other.id);                              // tapping twice is still one vote
      assert.strictEqual((await api.state(code, ME)).voted, other.id);
      const pub = await api.public(code);
      assert.deepStrictEqual(pub.ballot.map(b => Object.keys(b).sort().join()).filter((v, k, a) => a.indexOf(v) === k), ["id,team_name,team_no,text"], "the projector shows the pitches without labels or counts");
      assert.ok(!pub.results.length && pub.cast >= 1, "no counts before the vote closes");
      // the host takes a pitch off the screen and puts it back
      await B2B.driver.hide(ctx, other.id, true);
      assert.strictEqual((await api.state(code, ME)).ballot.length, hs.teams.length - 1, "a hidden pitch leaves the ballot");
      await refuses(api.vote(code, ME, other.id), "no_pitch", "a hidden pitch cannot be voted for");
      await B2B.driver.hide(ctx, other.id, false);
      await refuses(B2B.driver.hide(ctx, "not-a-pitch", true), "no_pitch", "the host can only hide a pitch that exists");
      hidOne = true;
    }
    if (g.phase === "reveal" && g.round === 1 && referee === "voting") {
      referee = "counted";
      const st = await api.state(code, ME), pub = await api.public(code);
      assert.ok(pub.results.length === hs.teams.length && pub.results[0].votes >= pub.results[pub.results.length - 1].votes && pub.results[0].win, "the result lists every pitch, best first");
      assert.ok(pub.results.every(r => r.team_no >= 1 && r.team_name && E.TAGS.includes(r.tag)), "after the vote each pitch carries its team and label");
      assert.strictEqual(st.results.filter(r => r.own).length, 1, "a phone knows which result is its own team's");
      assert.strictEqual(pub.standings.reduce((a, s) => a + s.votes, 0), pub.results.reduce((a, r) => a + r.votes, 0), "the table of teams adds up to the votes");
      assert.strictEqual(pub.standings[0].place, 1);
      assert.strictEqual(pub.game.ends_at, null, "the result waits for the host");
      assert.deepStrictEqual(pub.signed.filter(x => x.round === 1).map(x => x.team_no), pub.results.filter(r => r.win).map(r => r.team_no).sort((a, b) => a - b), "the contract shows who got the yes (every winner on a tie, in table order)");
      await refuses(api.vote(code, ME, st.results[0].id), "not_voting", "no vote after it closes");
    }
    if (g.phase === "reveal" && (g.round > 1 || referee === "counted")) { await B2B.driver.openRound(ctx, hs); await sleep(200); continue; }   // the host ends each discussion
    if (!(await B2B.driver.tick(ctx, hs))) await B2B.bots.tick(ctx, hs);
    if (g.phase === "locked") break;
    await sleep(350);
  }
  hs = await api.hostState(code, pin);
  const pub = await api.public(code), R = hs.game.rules, T = hs.teams;
  assert.strictEqual(hs.game.phase, "locked", "the game ends by itself");
  assert.ok(referee === "counted" && hidOne, "the referee checks ran");
  assert.strictEqual(T.length, nTeams, "the host's number of tables or teams is used");
  assert.deepStrictEqual([R.mode, R.split, R.rounds], ["pitch", split, cfg.game.rounds]);
  if (split === "pick") assert.ok(hs.players.every(p => p.pick == null || p.card.teamNo === p.pick), "everyone is in the team of the table they tapped");
  assert.ok(hs.players.every(p => p.role && p.card && T.some(t => t.id === p.card.team)), "everyone is in a team, the late joiner included");
  const sizes = T.map(t => hs.players.filter(p => p.card.team === t.id).length), teamOf = {}, pitchTeam = {};
  hs.players.forEach(p => { teamOf[p.id] = p.card.team; });
  hs.pitches.forEach(p => { pitchTeam[p.id] = p.team_id; });
  for (let r = 1; r <= R.rounds; r++) {
    const ps = hs.pitches.filter(p => p.round === r), vs = hs.votes.filter(v => v.round === r);
    assert.strictEqual(ps.length, T.length, "every team pitched in round " + r);
    assert.strictEqual(new Set(vs.map(v => v.player_id)).size, vs.length, "one vote per player per round");
    vs.forEach(v => assert.ok(pitchTeam[v.pitch_id] && pitchTeam[v.pitch_id] !== teamOf[v.player_id], "nobody voted for their own team"));
  }
  assert.ok(pub.full && pub.full.players.every(p => !("token" in p)) && pub.full.pitches.length === hs.pitches.length && pub.full.votes.length === hs.votes.length && pub.full.teams.length === nTeams, "at the end everything is public, except tokens");
  // the database counts exactly as the page's own rules do
  const mine = E.standings(T, hs.pitches, hs.votes, R.rounds).map(s => [s.no, s.wins, s.votes, s.place]);
  assert.deepStrictEqual(pub.standings.map(s => [s.no, s.wins, s.votes, s.place]), mine, "the database's table of teams matches the page's own count");
  assert.strictEqual(new Set(pub.signed.map(x => x.round)).size, R.rounds, "every buyer said yes to someone");
  assert.deepStrictEqual(pub.results.map(r => [r.id, r.votes, r.win]), E.tally(hs.pitches, hs.votes, R.rounds).map(r => [r.id, r.votes, r.win]), "the database's last result matches the page's own count");
  const st = B2B.stats.compute(pub.full, cards);
  assert.strictEqual(st.counts.votes, hs.votes.length);
  assert.strictEqual(B2B.exporter.pitchesCsv(pub.full, cards).trim().split("\r\n").length, hs.pitches.length + 1);
  assert.strictEqual(B2B.exporter.votesCsv(pub.full, cards).trim().split("\r\n").length, hs.votes.length + 1);
  const events = await api.hostEvents(code, pin);
  assert.ok(events.filter(e => e.type === "vote").length >= hs.votes.length, "every vote is in the event log");
  await refuses(api.join(code, "Too Late", "bot-too-late", true), "closed", "nobody joins a finished game");
  console.log(`players ${hs.players.length} in ${T.length} teams (${sizes.join(",")}), pitches ${hs.pitches.length}, votes ${hs.votes.length}, events ${events.length}`);
  console.log(`table: ${pub.standings.map(s => s.no + ":" + s.votes).join("  ")}; votes by label: ${st.tags.map(t => t.key + " " + t.votes).join(", ")}`);
  console.log(`host poll average ${Math.round(pollMs / polls)} ms over ${polls} polls`);
  console.log("ONLINE OK", code, pin);
})().catch(e => { console.error("FAILED", e); process.exit(1); });
