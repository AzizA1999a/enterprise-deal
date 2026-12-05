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
// which rounds have the "defend it out loud" step
assert.strictEqual(cfg.defendRounds, "last", "the live setting: only the last buyer is defended out loud");
assert.deepStrictEqual([1, 2, 3].map(r => B2B.driver.defends({ defendSeconds: 15, defendRounds: "last" }, { round: r, rounds: 3 })), [false, false, true], "'last' = only the final round");
assert.deepStrictEqual([1, 3].map(r => B2B.driver.defends({ defendSeconds: 15, defendRounds: "none" }, { round: r, rounds: 3 })), [false, false]);
assert.strictEqual(B2B.driver.defends({ defendSeconds: 0, defendRounds: "all" }, { round: 3, rounds: 3 }), false, "0 seconds = no such step");
cfg.defendRounds = "all"; // the rest of this file plays the step in every round
const cards = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "cards.json"), "utf8"));
const problems = E.validateCards(cards, cfg);
assert.deepStrictEqual(problems, [], "cards.json problems: " + problems.join(" | "));
(cards.samples || []).forEach((list, i) => list.forEach(s => { assert.ok(E.TAGS.includes(s.tag), "sample " + i + " has an unknown label"); assert.ok(s.text.length <= cfg.game.limit, "a sample pitch is too long: " + s.text); }));
const refuses = async (job, code, why) => { let err = null; try { await job; } catch (e) { err = e.code; } assert.strictEqual(err, code, why + " (got " + err + ")"); };

// the split
assert.deepStrictEqual(E.teamSizes(28, 6), [5, 5, 5, 5, 4, 4]);
assert.deepStrictEqual([E.defaultTeams(28), E.maxTeams(28), E.minTeams(28), E.defaultTeams(9), E.maxTeams(5), E.minTeams(3)], [6, 8, 2, 2, 2, 1]);
// counting
{
  const teams = [{ id: "a", no: 1, name: "A" }, { id: "b", no: 2, name: "B" }, { id: "c", no: 3, name: "C" }];
  const pitches = [{ id: "p1", round: 1, team_id: "a", text: "x", tag: "trust" }, { id: "p2", round: 1, team_id: "b", text: "y", tag: "price" },
                   { id: "p3", round: 1, team_id: "c", text: "z", tag: "proof", hidden: true }, { id: "p4", round: 2, team_id: "b", text: "w", tag: "step" }];
  const votes = [{ round: 1, player_id: "1", pitch_id: "p1" }, { round: 1, player_id: "2", pitch_id: "p1" }, { round: 1, player_id: "3", pitch_id: "p2" },
                 { round: 2, player_id: "1", pitch_id: "p4" }];
  const t1 = E.tally(pitches, votes, 1);
  assert.deepStrictEqual(t1.map(r => [r.id, r.votes, r.win]), [["p1", 2, true], ["p2", 1, false]], "a hidden pitch is not counted");
  const s = E.standings(teams, pitches, votes, 2);
  assert.deepStrictEqual(s.map(x => [x.no, x.votes, x.wins, x.place]), [[1, 2, 1, 1], [2, 2, 1, 1], [3, 0, 0, 3]], "level teams share a place");
  assert.deepStrictEqual(E.standings(teams, pitches, votes, 1).map(x => [x.no, x.votes]), [[1, 2], [2, 1], [3, 0]], "only counted rounds score");
  assert.strictEqual(E.cleanPitch("  a \n b   c ", 140), "a b c");
  assert.strictEqual(E.cleanPitch("x".repeat(300), 140).length, 140);
}

// Move the clock past the end of the current step and let the host laptop take its automatic step.
async function advance(ctx, ms) {
  fakeNow += ms;
  return B2B.driver.tick(ctx, await api.hostState(ctx.code, ctx.pin));
}

// ---------- the referee's rules, with seven real players at three tables ----------
async function refereeRules() {
  const pin = "4321", { code } = await api.createGame(pin), ctx = { code, pin, cards, cfg, api };
  await api.host(code, pin, "setup", { split: "pick", teams: 3 });
  const people = [];
  for (const [name, table] of [["Ann", 1], ["Ben", 1], ["Cy", 1], ["Dee", 2], ["Eli", 2], ["Fay", 3], ["Gus", 3]]) {
    const token = "t-" + name;
    await api.join(code, name, token, false);
    await api.pick(code, token, table);
    people.push({ name, token, table });
  }
  const [ann, ben, cy, dee, eli, fay, gus] = people;
  await refuses(api.write(code, ann.token, "hello", "trust"), "not_joined", "no pitch before the teams exist");
  await B2B.driver.start(ctx, await api.hostState(code, pin));
  let hs = await api.hostState(code, pin);
  const R = hs.game.rules;
  assert.deepStrictEqual([hs.game.phase, R.mode, R.rounds, hs.teams.length], ["briefing", "pitch", cfg.game.rounds, 3]);
  assert.deepStrictEqual(hs.teams.map(t => t.no).sort(), [1, 2, 3], "each table is a team with its own number");
  await refuses(api.write(code, ann.token, "hello", "trust"), "not_open", "no pitch during the briefing");
  await refuses(api.vote(code, ann.token, "x"), "not_voting", "no vote during the briefing");
  assert.strictEqual((await api.host(code, pin, "vote", { ms: 1000 })).changed, false, "the host cannot open a vote before a round");
  assert.strictEqual((await api.hostState(code, pin)).game.phase, "briefing");

  // round 1: writing
  await advance(ctx, cfg.briefingSeconds * 1000 + 1);
  assert.deepStrictEqual([(await api.public(code)).game.phase, (await api.public(code)).game.round], ["open", 1]);
  await refuses(api.write(code, ann.token, "   ", "trust"), "bad_text", "an empty pitch is refused");
  await refuses(api.write(code, ann.token, "We are great", "magic"), "bad_tag", "an unknown label is refused");
  await api.write(code, ann.token, "First   try\nfrom Ann", "price");
  assert.deepStrictEqual((await api.state(code, ben.token)).pitch, { text: "First try from Ann", tag: "price", by_name: "Ann", hidden: false }, "team-mates see the saved pitch, on one line");
  await api.write(code, ben.token, "Ben's better line: a customer you know will vouch for us.", "trust");
  assert.strictEqual((await api.state(code, ann.token)).pitch.by_name, "Ben", "the last save is the team's pitch");
  await api.write(code, dee.token, "x".repeat(400), "proof");
  assert.strictEqual((await api.state(code, eli.token)).pitch.text.length, R.limit, "a pitch is cut at the limit");
  await api.write(code, dee.token, "Start with one team for a month; stop any time.", "step");
  assert.strictEqual((await api.state(code, fay.token)).pitch, null, "a team that has not written has no pitch");
  let pub = await api.public(code);
  assert.ok(pub.wrote === 2 && !JSON.stringify(pub).includes("vouch for us") && !pub.ballot.length, "while teams write, the projector shows only how many have written");
  assert.ok(!JSON.stringify(await api.state(code, fay.token)).includes("vouch for us"), "another team's pitch is not on a phone while teams write");
  await refuses(api.vote(code, fay.token, "x"), "not_voting", "no vote while teams write");

  // round 1: each table defends its pitch out loud
  await advance(ctx, cfg.writeSeconds * 1000 + 1);
  pub = await api.public(code);
  assert.deepStrictEqual([pub.game.phase, pub.game.slot_ms, pub.game.total_ms], ["defend", cfg.defendSeconds * 1000, 2 * cfg.defendSeconds * 1000], "every table with a pitch gets one slot");
  assert.deepStrictEqual(pub.ballot.map(b => b.team_no), [1, 2], "tables speak in table order in round 1");
  assert.deepStrictEqual(Object.keys(pub.ballot[0]).sort(), ["id", "team_name", "team_no", "text"], "the pitch is shown with its table, but not its label");
  await refuses(api.write(code, fay.token, "Too late", "trust"), "not_open", "no pitch once writing is over");
  await refuses(api.vote(code, fay.token, pub.ballot[0].id), "not_voting", "no vote while tables speak");
  assert.strictEqual(E.speakerIndex(pub.game, 2, Date.now()), 0, "the first table speaks first");
  fakeNow += 4000;
  await B2B.driver.nextSpeaker(ctx);                                  // the first table has finished early
  pub = await api.public(code);
  assert.strictEqual(E.speakerIndex(pub.game, 2, Date.now()), 1, "Next table now moves on at once");
  assert.strictEqual(Math.round((pub.game.ends_at - Date.now()) / 1000), cfg.defendSeconds, "and the next table gets its full time");
  assert.strictEqual((await api.host(code, pin, "extend", { ms: 30000 })).changed, false, "no extra time while tables speak");
  // round 1: voting
  await advance(ctx, cfg.defendSeconds * 1000 + 1);
  assert.strictEqual((await api.public(code)).game.phase, "vote");
  await refuses(api.write(code, fay.token, "Too late", "trust"), "not_open", "no pitch once the vote is open");
  let st = await api.state(code, ann.token);
  assert.strictEqual(st.ballot.length, 2);
  assert.deepStrictEqual(Object.keys(st.ballot[0]).sort(), ["id", "own", "team_name", "team_no", "text"], "a ballot line carries the table but no label");
  const mine = st.ballot.find(b => b.own), theirs = st.ballot.find(b => !b.own);
  assert.ok(mine && mine.text.startsWith("Ben's better") && theirs.text.startsWith("Start with one team"));
  await refuses(api.vote(code, ann.token, mine.id), "own_pitch", "nobody votes for their own team");
  await refuses(api.vote(code, ann.token, "nope"), "no_pitch", "a vote needs a pitch that exists");
  await api.vote(code, ann.token, theirs.id);
  await api.vote(code, ann.token, theirs.id);
  await api.vote(code, ben.token, theirs.id);
  await api.vote(code, dee.token, mine.id);
  await api.vote(code, fay.token, mine.id);
  await api.vote(code, fay.token, theirs.id);                       // Fay changes her mind
  await api.vote(code, gus.token, mine.id);
  pub = await api.public(code);
  assert.strictEqual(pub.cast, 5, "one vote per player, however often they tap");
  assert.deepStrictEqual(pub.ballot.map(b => Object.keys(b).sort().join()), ["id,team_name,team_no,text", "id,team_name,team_no,text"], "the projector shows the pitches without labels or counts");
  assert.ok(!pub.results.length, "no counts before the vote closes");
  // the host takes a pitch off the screen
  await B2B.driver.hide(ctx, mine.id, true);
  assert.strictEqual((await api.state(code, dee.token)).ballot.length, 1, "a hidden pitch leaves the ballot");
  assert.strictEqual((await api.state(code, ann.token)).pitch.hidden, true, "its own team is told");
  await refuses(api.vote(code, eli.token, mine.id), "no_pitch", "a hidden pitch cannot be voted for");
  await B2B.driver.hide(ctx, mine.id, false);
  assert.strictEqual((await api.state(code, dee.token)).ballot.length, 2, "and it can be put back");

  // round 1: result
  await advance(ctx, cfg.voteSeconds * 1000 + 1);
  pub = await api.public(code);
  assert.deepStrictEqual([pub.game.phase, pub.game.ends_at], ["reveal", null], "the result has no clock: it waits for the host");
  assert.deepStrictEqual(pub.results.map(r => [r.team_no, r.votes, r.win, r.tag]), [[2, 3, true, "step"], [1, 2, false, "trust"]], "votes are counted and the best pitch gets the buyer's yes");
  assert.deepStrictEqual(pub.standings.map(s => [s.no, s.wins, s.votes, s.place]), [[2, 1, 3, 1], [1, 0, 2, 2], [3, 0, 0, 3]]);
  assert.deepStrictEqual(pub.signed.map(x => [x.round, x.team_no]), [[1, 2]], "the contract shows who has this buyer's yes");
  await advance(ctx, 10 * 60 * 1000);
  assert.strictEqual((await api.public(code)).game.phase, "reveal", "however long the room talks, nothing moves until the host presses Next buyer");
  st = await api.state(code, cy.token);
  assert.ok(st.results.find(r => r.own).team_no === 1 && st.standings.length === 3, "a phone sees the result and the table");
  await refuses(api.vote(code, eli.token, mine.id), "not_voting", "no vote after it closes");

  // the remaining rounds: the first is cut short by the host, the rest run on the clock
  await B2B.driver.openRound(ctx, await api.hostState(code, pin));
  assert.deepStrictEqual([(await api.public(code)).game.phase, (await api.public(code)).game.round], ["open", 2]);
  assert.strictEqual((await api.state(code, ann.token)).pitch, null, "a new round starts with no pitch");
  await api.write(code, fay.token, "Our certificate and audit report are yours to read.", "proof");
  await B2B.driver.openVote(ctx, await api.hostState(code, pin));
  st = await api.state(code, ann.token);
  assert.strictEqual(st.ballot.length, 1);
  await api.vote(code, ann.token, st.ballot[0].id);
  await B2B.driver.closeRound(ctx);
  assert.deepStrictEqual((await api.public(code)).signed.map(x => [x.round, x.team_no]), [[1, 2], [2, 3]]);
  for (let r = 3; r <= R.rounds; r++) {
    await B2B.driver.openRound(ctx, await api.hostState(code, pin));
    assert.deepStrictEqual([(await api.public(code)).game.phase, (await api.public(code)).game.round], ["open", r]);
    assert.strictEqual((await api.public(code)).full, null, "the full data is not public before the end");
    await advance(ctx, cfg.writeSeconds * 1000 + 1);
    assert.strictEqual((await api.public(code)).game.phase, "vote", "with no pitch to defend, the vote opens at once");
    await advance(ctx, cfg.voteSeconds * 1000 + 1);
  }
  pub = await api.public(code);
  assert.strictEqual(pub.game.phase, "locked", "the last vote ends the game");
  assert.ok(pub.full && pub.full.pitches.length === 3 && pub.full.votes.length === 6);
  const stats = B2B.stats.compute(pub.full, cards);
  assert.deepStrictEqual(stats.standings.map(s => [s.no, s.wins, s.votes, s.place]), [[2, 1, 3, 1], [3, 1, 1, 2], [1, 0, 2, 3]], "yeses come first, votes break a tie");
  assert.deepStrictEqual(stats.tags.filter(t => t.pitches).map(t => [t.key, t.pitches, t.votes]), [["trust", 1, 2], ["proof", 1, 1], ["step", 1, 3]]);
  assert.strictEqual(stats.counts.votes, 6);
  assert.ok(B2B.exporter.pitchesCsv(pub.full, cards).split("\r\n").length === 5 && B2B.exporter.votesCsv(pub.full, cards).split("\r\n").length === 8);
  await refuses(api.join(code, "Late", "t-late", false), "closed", "nobody joins a finished game");
  return true;
}

// ---------- a whole class of simulated players ----------
async function playGame(nPlayers, nTeams, quiet, split) {
  const pin = "1234", { code } = await api.createGame(pin), ctx = { code, pin, cards, cfg, api }, byTable = split !== "random";
  B2B.bots.plans = {};
  assert.deepStrictEqual(E.setupOf((await api.hostState(code, pin)).game), { split: "pick", teams: 6 }, "a new game starts with students picking among 6 tables");
  if (!byTable) nTeams = E.clamp(nTeams, E.minTeams(nPlayers - 2), E.maxTeams(nPlayers - 2));      // a random team needs at least two people
  await api.host(code, pin, "setup", { split: byTable ? "pick" : "random", teams: nTeams });
  await B2B.bots.add(ctx, nPlayers - 3, []);                         // simulated players sit at the emptiest table
  await api.join(code, "No Table", "bot-undecided", true);           // ...and one never taps a table
  let hs = await api.hostState(code, pin);
  await B2B.driver.start(ctx, hs);
  await B2B.bots.add(ctx, 2, hs.players.map(p => p.name));          // two late joiners during the briefing
  // run the host laptop's loop on a fake clock until the game ends
  for (let i = 0; i < 4000; i++) {
    hs = await B2B.hostRound(ctx, true);
    if (hs.game.phase === "locked") break;
    if (hs.game.phase === "reveal") { assert.strictEqual(hs.game.ends_at, null); await B2B.driver.openRound(ctx, hs); }   // the host ends each discussion
    fakeNow += 1500;
  }
  hs = await api.hostState(code, pin);
  assert.strictEqual(hs.game.phase, "locked", "the game runs to the end by itself");
  const R = hs.game.rules, T = hs.teams, teamOf = {};
  hs.players.forEach(p => { assert.ok(p.role && p.card, p.name + " was given a team"); teamOf[p.id] = p.card.team; });
  assert.strictEqual(hs.players.length, nPlayers);
  if (byTable) assert.ok(T.every(t => t.no >= 1 && t.no <= nTeams), "team numbers are table numbers");
  const pitchTeam = {};
  hs.pitches.forEach(p => { pitchTeam[p.id] = p.team_id; });
  for (let r = 1; r <= R.rounds; r++) {
    const ps = hs.pitches.filter(p => p.round === r), vs = hs.votes.filter(v => v.round === r);
    assert.strictEqual(ps.length, T.length, "every simulated team pitched in round " + r);
    assert.strictEqual(new Set(ps.map(p => p.team_id)).size, ps.length, "one pitch per team per round");
    assert.strictEqual(new Set(vs.map(v => v.player_id)).size, vs.length, "one vote per player per round");
    vs.forEach(v => assert.ok(pitchTeam[v.pitch_id] && pitchTeam[v.pitch_id] !== teamOf[v.player_id], "nobody voted for their own team"));
    if (T.length > 1) assert.ok(vs.length >= hs.players.length * 0.9, "nearly every simulated player voted in round " + r);
  }
  const pub = await api.public(code), stats = B2B.stats.compute(pub.full, cards);
  assert.strictEqual(stats.standings.reduce((a, s) => a + s.votes, 0), hs.votes.length, "every vote is in the final table");
  assert.ok(stats.standings.reduce((a, s) => a + s.wins, 0) >= R.rounds && pub.signed.length >= R.rounds, "every buyer said yes to at least one table");
  assert.ok(stats.standings.every((s, i, a) => !i || a[i - 1].wins > s.wins || (a[i - 1].wins === s.wins && a[i - 1].votes >= s.votes)), "the table is ordered by yeses, then votes");
  assert.strictEqual(stats.tags.reduce((a, t) => a + t.votes, 0), hs.votes.length, "every vote is counted under a label");
  assert.strictEqual(stats.rounds.length, R.rounds);
  if (!quiet) console.log(JSON.stringify({ teams: T.length, sizes: T.map(t => hs.players.filter(p => p.card.team === t.id).length), votes: hs.votes.length,
    standings: stats.standings.map(s => s.no + ":" + s.votes), labels: stats.tags.map(t => t.key + " " + t.pitches + "/" + t.votes) }, null, 1));
  return stats;
}

(async () => {
  const n = Number(process.argv[2] || 28), games = Number(process.argv[3] || 1), nTeams = Number(process.argv[4] || E.defaultTeams(n - 2)), split = process.argv[5] === "random" ? "random" : "pick";
  await refereeRules();
  if (games === 1) { await playGame(n, nTeams, false, split); console.log("OK"); return; }
  for (let i = 0; i < games; i++) await playGame(n, nTeams, true, split);
  console.log(games + " games of " + n + " players, " + nTeams + (split === "pick" ? " tables picked by the players" : " teams split at random") + " — all invariants held");
})().catch(e => { console.error(e); process.exit(1); });
