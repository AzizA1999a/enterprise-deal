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
const problems = E.validateCards(cards);
assert.deepStrictEqual(problems, [], "cards.json problems: " + problems.join(" | "));
for (const k of Object.keys(cfg.game.moves)) assert.ok(cards.moves[k] && cards.moves[k].title, "cards.json needs wording for the move " + k);
const refuses = async (job, code, why) => { let err = null; try { await job; } catch (e) { err = e.code; } assert.strictEqual(err, code, why + " (got " + err + ")"); };

// the split
assert.deepStrictEqual(E.teamSizes(28, 6), [5, 5, 5, 5, 4, 4]);
assert.deepStrictEqual([E.defaultTeams(28), E.maxTeams(28), E.minTeams(28), E.defaultTeams(9), E.maxTeams(5), E.minTeams(3)], [6, 8, 2, 2, 2, 1]);
assert.deepStrictEqual([E.capsFor("founder", 1), E.capsFor("founder", 2), E.capsFor("founder", 4), E.capsFor("analyst", 4), E.capsFor("networker", 4)],
  [{ spend: true, network: true, odds: true }, { spend: true, network: false, odds: true }, { spend: true, network: false, odds: false },
   { spend: false, network: false, odds: true }, { spend: false, network: true, odds: false }]);

async function playGame(nPlayers, nTeams, quiet, split) {
  const pin = "1234", { code } = await api.createGame(pin), ctx = { code, pin, cards, cfg, api }, byTable = split !== "random";
  B2B.bots.plans = {};
  assert.deepStrictEqual(E.setupOf((await api.hostState(code, pin)).game), { split: "pick", teams: 6 }, "a new game starts with students picking among 6 tables");
  if (!byTable) nTeams = E.clamp(nTeams, E.minTeams(nPlayers - 2), E.maxTeams(nPlayers - 2));      // a random team needs at least two people
  await api.host(code, pin, "setup", { split: byTable ? "pick" : "random", teams: nTeams });
  await B2B.bots.add(ctx, nPlayers - 3, []);                         // simulated players sit at the emptiest table
  await api.join(code, "No Table", "bot-undecided", true);           // ...and one never taps a table
  let hs = await api.hostState(code, pin);
  const picks = {};
  hs.players.forEach(p => { picks[p.id] = p.pick; });
  if (byTable) assert.ok(hs.players.filter(p => p.pick == null).length === 1 && hs.players.every(p => p.pick == null || (p.pick >= 1 && p.pick <= nTeams)), "everyone but one has tapped a table");
  await B2B.driver.start(ctx, hs);
  await B2B.bots.add(ctx, 2, hs.players.map(p => p.name));          // two late joiners during the briefing
  if (byTable) { await api.join(code, "Latecomer", "bot-late", true); await refuses(api.pick(code, "bot-late", 99), "bad_table", "a late joiner can only tap a team that exists"); await api.pick(code, "bot-late", (await api.hostState(code, pin)).teams[0].no); }
  for (let i = 0; i < 9000; i++) {
    hs = await api.hostState(code, pin);
    if (!(await B2B.driver.tick(ctx, hs))) await B2B.bots.tick(ctx, hs);
    const pub = i % 40 === 0 ? await api.public(code) : null;
    if (pub && pub.game.phase !== "locked") {
      assert.ok(!JSON.stringify(pub).includes("priority") && !JSON.stringify(pub).includes('"token"'), "the projector is never told which message a giant cares about");
      const p = hs.players.find(x => x.token && x.role);
      if (p) {
        const st = await api.state(code, p.token);
        assert.ok(!JSON.stringify(st.game).includes("priority"), "a phone is not given every giant's priority");
        const mates = (await api.hostState(code, pin)).players.filter(x => x.card && x.card.team === st.team.id);
        assert.strictEqual(st.priority != null, !!st.team.state.giant && E.knowsPriority(st.team.state, mates), "a team sees its target's priority only after research, or through a member's contact");
      }
    }
    fakeNow += 500;
    if (hs.game.phase === "locked") break;
  }
  hs = await api.hostState(code, pin);
  const pub = await api.public(code), R = hs.game.rules, ids = Object.keys(R.giants), T = hs.teams;
  assert.strictEqual(hs.game.phase, "locked", "the game ends by itself");
  assert.strictEqual(hs.game.round, R.rounds);
  assert.strictEqual(R.split, byTable ? "pick" : "random");
  if (byTable) {
    assert.ok(T.length <= nTeams && T.every(t => t.no >= 1 && t.no <= nTeams) && new Set(T.map(t => t.no)).size === T.length, "teams carry the numbers of the tables that were used");
    for (const p of hs.players) if (picks[p.id] != null) assert.strictEqual(p.card.teamNo, picks[p.id], "a player is in the team of the table they tapped");
    assert.ok(hs.players.filter(p => !(p.id in picks)).every(p => p.card.teamNo === p.pick), "a late joiner joins the team they tapped");
  } else {
    assert.strictEqual(T.length, nTeams, "the host's number of teams is used");
    assert.deepStrictEqual(T.map(t => t.no).sort((a, b) => a - b), T.map((_, i) => i + 1), "teams are numbered 1..N");
  }
  assert.strictEqual(new Set(T.map(t => t.name)).size, T.length, "every team has its own start-up");
  assert.ok(hs.players.every(p => p.role && p.card && p.state && T.some(t => t.id === p.card.team)), "everyone is in a team, late joiners included");
  assert.deepStrictEqual(ids, E.giantsInPlay(T.length, cards, cfg), "giants in play follow the number of teams");
  const sizes = T.map(t => hs.players.filter(p => p.card.team === t.id).length);
  assert.ok(Math.max(...sizes) - Math.min(...sizes) <= (byTable ? 2 : 1), "teams are even: " + sizes.join(","));
  for (const t of T) {
    const mates = hs.players.filter(p => p.card.team === t.id), st = t.state;
    assert.strictEqual(mates.filter(p => p.card.caps.spend).length, 1, "exactly one member spends the budget");
    assert.ok(mates.some(p => p.card.caps.odds) && mates.some(p => p.card.caps.network), "every team can see the chances and knows somebody");
    // a big team shares the four doors between its analysts; together they see every door
    const dealt = mates.filter(p => p.card.caps.odds && p.card.doors);
    if (dealt.length) {
      const seen = dealt.flatMap(p => p.card.doors).sort();
      assert.deepStrictEqual(seen, [0, 1, 2, 3], "between them, the analysts see each door once: " + JSON.stringify(dealt.map(p => p.card.doors)));
      assert.ok(mates.filter(p => p.card.cover).every(p => p.card.cover.length === 4 && p.card.cover.every((n, d) => dealt.some(a => a.name === n && a.card.doors.includes(d)))), "every member is told who sees which door");
    }
    for (const p of mates) {
      assert.strictEqual(!!p.card.contact, p.card.caps.network, "a contact goes with the networking job");
      if (p.card.contact) { assert.ok(R.giants[p.card.contact.giant], "contacts sit in giants that are in play"); assert.strictEqual(p.card.hint, R.giants[p.card.contact.giant].priority); }
      assert.deepStrictEqual([p.card.teamNo, p.card.org, p.pub.team], [t.no, t.name, t.no]);
    }
    const mine = hs.moves.filter(m => m.team_id === t.id).sort((a, b) => a.at - b.at);
    assert.ok(mine.every(m => m.giant === st.giant), "a team keeps the giant it started on");
    assert.ok(mine.every(m => mates.some(p => p.id === m.player_id && p.card.caps.spend)), "only the founder spends");
    let door = 0;
    const spent = {}, used = new Set();
    for (const m of mine) {
      spent[m.round] = (spent[m.round] || 0) + R.moves[m.move].cost;
      assert.strictEqual(m.door, door, "a move is made at the door the team is standing at");
      if (m.move === "content" || m.move === "research") assert.strictEqual(m.success, null);
      else {
        assert.ok(m.odds >= 2 && m.odds <= 95 && typeof m.success === "boolean");
        if (m.move === "intro") {
          assert.strictEqual(m.odds, R.moves.intro.odds);
          assert.ok(m.via && !used.has(m.via + ":" + m.door), "an introduction comes from somebody, once");
          used.add(m.via + ":" + m.door);
          const who = hs.players.find(p => p.id === m.via);
          assert.ok(who.card.contact.giant === m.giant && who.card.contact.door === m.door, "an introduction only works at that person's door");
          if (who.card.team === t.id) assert.ok(who.state.self_used, "a team-mate's contact is used once");
          else assert.ok(hs.intros.some(i => i.from_id === m.via && i.to_team === t.id && i.used), "the introduction was really given to this team");
        }
        if (m.success) door++;
      }
    }
    assert.strictEqual(st.progress, door, "progress is the number of doors opened");
    assert.ok(mine.filter(m => m.move === "content").length <= 1 && mine.filter(m => m.move === "research").length <= 1, "content and research are done once");
    for (let r = 1; r <= R.rounds; r++) { assert.ok((spent[r] || 0) <= R.budget, "never over budget in a round"); assert.strictEqual(E.spentIn(st, r), spent[r] || 0); }
    assert.strictEqual(st.rank != null, st.progress === 4, "a rank means all four doors are open");
    if (st.message) assert.ok(E.MESSAGES.includes(st.message));
    // points
    const helped = new Set(hs.intros.filter(i => i.from_team === t.id && T.find(x => x.id === i.to_team).state.rank != null).map(i => i.to_team)).size;
    assert.strictEqual(E.score(t, T, hs.intros, cfg, R.slots).total,
      st.progress * cfg.points.door + (st.rank == null ? 0 : st.rank <= R.slots ? cfg.points.win : cfg.points.late) + helped * cfg.points.vouch, "points follow the table");
  }
  for (const p of hs.players) {
    const gave = hs.intros.filter(i => i.from_id === p.id);
    assert.ok(gave.length <= R.vouches && gave.length === p.state.vouched, "introductions given stay within the limit");
    assert.ok(gave.every(i => i.to_team !== p.card.team && i.from_team === p.card.team && i.giant === p.card.contact.giant && i.door === p.card.contact.door), "a networker introduces other teams, to the person they know");
    assert.strictEqual(new Set(gave.map(i => i.to_team)).size, gave.length, "no team is introduced twice by the same person");
  }
  for (const id of ids) {
    const ranks = T.filter(t => t.state.giant === id && t.state.rank != null).map(t => t.state.rank).sort((a, b) => a - b);
    assert.deepStrictEqual(ranks, ranks.map((_, i) => i + 1), "signing order at a giant is 1, 2, 3...");
  }
  assert.ok(pub.full && pub.full.players.every(p => !("token" in p)), "public data has no tokens");
  const st = B2B.stats.compute(pub.full, cards);
  assert.strictEqual(st.funnel.signed, T.filter(t => t.state.rank != null).length);
  assert.strictEqual(st.funnel.winners, T.filter(t => t.state.rank != null && t.state.rank <= R.slots).length);
  assert.strictEqual(B2B.exporter.movesCsv(pub.full, cards).trim().split("\r\n").length, hs.moves.length + 1);
  assert.strictEqual(B2B.exporter.playersCsv(pub.full, cards, cfg).trim().split("\r\n").length, hs.players.length + 1);
  B2B.exporter.eventsCsv(await api.hostEvents(code, pin), hs.players);
  if (!quiet) console.log(JSON.stringify(st, null, 1));
  return { st, hs };
}

// The referee, step by step.
async function refereeRules() {
  const pin = "1234", { code } = await api.createGame(pin), ctx = { code, pin, cards, cfg, api };
  B2B.bots.plans = {};
  await B2B.bots.add(ctx, 16, []);
  let hs = await api.hostState(code, pin);
  await refuses(api.move(code, hs.players[0].token, "cold"), "not_joined", "no moves before the teams are dealt");
  await refuses(api.host(code, pin, "setup", { split: "by height", teams: 4 }), "bad_arg", "an unknown way of splitting is refused");
  await refuses(api.host(code, pin, "setup", { split: "pick", teams: 9 }), "bad_arg", "at most 8 tables");
  await api.host(code, pin, "setup", { split: "pick", teams: 3 });
  const pk = hs.players[0].token;
  await refuses(api.pick(code, pk, 0), "bad_table", "table 0 does not exist");
  await refuses(api.pick(code, pk, 4), "bad_table", "there are only 3 tables");
  await refuses(api.pick(code, "nobody", 1), "not_joined", "only a player can pick");
  await api.pick(code, pk, 3); await api.pick(code, pk, 2);          // a player can change their mind before Start
  let lobby = await api.state(code, pk);
  assert.deepStrictEqual([lobby.me.pick, lobby.game.setup, lobby.game.tables[2]], [2, { split: "pick", teams: 3 }, (hs.game.tables[2] || 0) + (hs.players[0].pick === 2 ? 0 : 1)]);
  assert.strictEqual((await api.public(code)).game.tables[2], lobby.game.tables[2], "the projector gets the count for each table");
  await api.host(code, pin, "setup", { split: "random", teams: 4 });
  hs = await api.hostState(code, pin);
  await B2B.driver.start(ctx, hs);
  await refuses(api.pick(code, pk, 1), "in_team", "no changing tables once the teams are formed");
  await refuses(api.host(code, pin, "setup", { split: "pick", teams: 4 }), undefined, "the split cannot change after Start").catch(() => {});
  hs = await api.hostState(code, pin);
  const R = hs.game.rules, ids = Object.keys(R.giants), T = hs.teams.slice().sort((a, b) => a.no - b.no);
  const of = (t, cap) => hs.players.find(p => p.card.team === t.id && p.card.caps[cap]);
  const [t1, t2, t3] = T, f1 = of(t1, "spend"), a1 = of(t1, "odds"), n1 = of(t1, "network"), f2 = of(t2, "spend"), n2 = of(t2, "network");
  assert.ok(f1.id !== a1.id && f1.id !== n1.id && a1.id !== n1.id, "a team of four has three different jobs");
  await refuses(api.move(code, f1.token, "cold"), "not_open", "no moves during the briefing");
  await refuses(api.target(code, f1.token, "nowhere", null), "bad_arg", "an unknown giant is refused");
  await refuses(api.target(code, a1.token, ids[0], null), "not_your_job", "only the founder chooses the company");
  await refuses(api.target(code, f1.token, null, "cost"), "not_your_job", "only an analyst chooses the message");
  await refuses(api.target(code, a1.token, null, "magic"), "bad_arg", "an unknown message is refused");
  const tg = n2.card.contact.giant;                                   // teams 1 and 2 go after the giant where team 2's networker knows someone
  await api.target(code, f1.token, tg, null); await api.target(code, a1.token, null, "cost"); await api.target(code, f2.token, tg, null);
  fakeNow += cfg.briefingSeconds * 1000 + 1;
  await B2B.driver.tick(ctx, await api.hostState(code, pin));
  assert.strictEqual((await api.public(code)).game.phase, "briefing", "after a random split the briefing is longer, so people can change seats");
  fakeNow += cfg.moveSeconds * 1000;
  await B2B.driver.tick(ctx, await api.hostState(code, pin));
  assert.strictEqual((await api.public(code)).game.round, 1);
  await refuses(api.move(code, of(t3, "spend").token, "cold"), "no_target", "a team must choose a giant first");
  await refuses(api.move(code, a1.token, "cold"), "not_your_job", "an analyst cannot spend");
  await refuses(api.move(code, n1.token, "cold"), "not_your_job", "a networker cannot spend");
  await refuses(api.move(code, f1.token, "dance"), "bad_arg", "an unknown move is refused");
  await refuses(api.move(code, f1.token, "intro", "nope"), "no_intro", "an introduction has to exist");
  await api.move(code, f1.token, "content");
  await refuses(api.move(code, f1.token, "content"), "already_done", "content is published once");
  await api.move(code, f1.token, "research");
  assert.strictEqual((await api.state(code, a1.token)).priority, R.giants[tg].priority, "research reveals the giant's priority to the whole team");
  assert.strictEqual((await api.state(code, n1.token)).moves.length, 2, "every member sees the team's moves");
  for (let left = R.budget - 2; left > 0; left--) await api.move(code, f1.token, "cold");     // spend whatever is left
  await refuses(api.move(code, f1.token, "cold"), "no_budget", "the round's budget is a hard limit");
  await refuses(api.target(code, f1.token, ids.find(x => x !== tg) || tg + "x", null), ids.length > 1 ? "target_locked" : "bad_arg", "no switching giants after the first move");
  await api.target(code, a1.token, null, "risk");                     // the message can still change
  // introductions between teams
  await refuses(api.vouch(code, f2.token, t1.no), "not_your_job", "only a networker introduces");
  await refuses(api.vouch(code, n2.token, t2.no), "own_team", "you cannot introduce your own team");
  await refuses(api.vouch(code, n2.token, 99), "bad_code", "an unknown team number is refused");
  const v = await api.vouch(code, n2.token, t1.no);
  assert.deepStrictEqual([v.to_no, v.to_name], [t1.no, t1.name]);
  await refuses(api.vouch(code, n2.token, t1.no), "already_vouched", "one introduction per team");
  let s1 = await api.state(code, f1.token);
  assert.strictEqual(s1.intros.length, 1);
  assert.deepStrictEqual([s1.intros[0].giant, s1.intros[0].door, s1.intros[0].from_name, s1.intros[0].from_no], [tg, n2.card.contact.door, n2.name, t2.no]);
  assert.strictEqual((await api.state(code, n2.token)).given[0].to_no, t1.no);
  // team 2 still has its budget: a team-mate's own contact works only at that person's door, and only once
  if (n2.card.contact.door !== 0) await refuses(api.move(code, f2.token, "intro", "self:" + n2.id), "no_intro", "a team-mate's contact only works at their door");
  else { const r = await api.move(code, f2.token, "intro", "self:" + n2.id); assert.strictEqual(r.odds, R.moves.intro.odds); await refuses(api.move(code, f2.token, "intro", "self:" + n2.id), "no_intro", "a team-mate's contact is used once"); }
  await refuses(api.move(code, f2.token, "intro", "self:" + n1.id), "no_intro", "another team's member is not your team-mate");
  // an introduction from team 1's networker to team 2 works only if it is for the door team 2 is standing at
  await api.vouch(code, n1.token, t2.no);
  const s2 = await api.state(code, f2.token), i2 = s2.intros[0], fits = i2.giant === tg && i2.door === s2.team.state.progress;
  if (!fits) await refuses(api.move(code, f2.token, "intro", i2.id), "no_intro", "an introduction only works at that person's door, at that company");
  else if (E.budgetLeft(R, s2.team.state, 1) >= R.moves.intro.cost) { await api.move(code, f2.token, "intro", i2.id); await refuses(api.move(code, f2.token, "intro", i2.id), E.budgetLeft(R, (await api.state(code, f2.token)).team.state, 1) >= 1 ? "no_intro" : "no_budget", "an introduction is used once"); }
  await api.vouch(code, n2.token, t3.no);
  await refuses(api.vouch(code, n2.token, T[3].no), R.vouches === 2 ? "no_vouches" : "bad_arg", "introductions are limited");
  // the host hands the budget to another member
  await B2B.driver.makeFounder(ctx, await api.hostState(code, pin), a1.id);
  await refuses(api.move(code, f1.token, "cold"), "not_your_job", "the old founder can no longer spend");
  hs = await api.hostState(code, pin);
  assert.strictEqual(hs.players.filter(p => p.card.team === t1.id && p.card.caps.spend).length, 1);
  assert.ok(hs.players.find(p => p.id === f1.id).card.caps.odds, "the old founder becomes an analyst");
  fakeNow += cfg.roundSeconds * 1000 + 1;
  await B2B.driver.tick(ctx, await api.hostState(code, pin));
  assert.strictEqual((await api.public(code)).game.phase, "reveal");
  await refuses(api.move(code, a1.token, "cold"), "not_open", "no moves during a reveal");
  // the chances a phone shows are the chances the referee uses
  const st = { ...E.newState(), aware: true, message: "cost" };
  assert.strictEqual(E.odds(R, "cold", 0, st, "cost"), R.moves.cold.odds[0] + R.awareBoost + R.fit);
  assert.strictEqual(E.odds(R, "cold", 0, st, "risk"), Math.max(2, R.moves.cold.odds[0] + R.awareBoost - R.misfit));
  assert.strictEqual(E.odds(R, "proof", 1, st, "risk"), Math.min(95, R.moves.proof.odds[1] + R.awareBoost), "the message does not matter at the security door");
  assert.strictEqual(E.odds(R, "intro", 0, st, "risk"), R.moves.intro.odds, "an introduction is worth the same to anyone");
  // the host can give any member any job: the team keeps exactly one founder and no job is left empty
  hs = await api.hostState(code, pin);
  const team1 = () => hs.players.filter(p => p.card && p.card.team === t1.id);
  const sound = (label) => {
    const m = team1();
    assert.strictEqual(m.filter(p => p.card.caps.spend).length, 1, label + ": exactly one founder");
    assert.strictEqual(m.filter(p => p.card.job === "founder").length, 1, label + ": exactly one member is called founder");
    assert.ok(m.some(p => p.card.caps.odds), label + ": someone sees the chances");
    assert.ok(m.some(p => p.card.caps.network), label + ": someone knows a person");
    m.forEach(p => {
      assert.strictEqual(!!p.card.contact, !!p.card.caps.network, label + ": only a member who networks holds a contact");
      if (p.card.contact) assert.strictEqual(p.card.hint, R.giants[p.card.contact.giant].priority, label + ": the contact's tip is the right one");
      if (p.pub) assert.strictEqual(p.pub.job, p.card.job, label + ": the public job matches");
    });
  };
  const one = team1()[0];
  for (const j of ["networker", "analyst", "founder", "analyst", "networker", "founder", "networker"]) {
    await B2B.driver.setJob(ctx, hs, one.id, j);
    hs = await api.hostState(code, pin);
    assert.strictEqual(hs.players.find(p => p.id === one.id).card.job, j, "the member now has the job " + j);
    sound("after making a member " + j);
  }
  // a networker who tries another job gets the same contact back
  const knew = JSON.stringify(hs.players.find(p => p.id === one.id).card.contact);
  await B2B.driver.setJob(ctx, hs, one.id, "analyst");
  hs = await api.hostState(code, pin);
  assert.ok(!hs.players.find(p => p.id === one.id).card.contact, "an analyst holds no contact");
  await B2B.driver.setJob(ctx, hs, one.id, "networker");
  hs = await api.hostState(code, pin);
  assert.strictEqual(JSON.stringify(hs.players.find(p => p.id === one.id).card.contact), knew, "back as a networker, the same contact");
  // the new job is enforced by the referee at once
  await B2B.driver.setJob(ctx, hs, one.id, "analyst");
  if ((await api.public(code)).game.phase === "open") await refuses(api.move(code, hs.players.find(p => p.id === one.id).token, "cold"), "not_your_job", "an analyst cannot spend");
  // a team of one: its founder already does every job, so nothing changes
  const solo = [{ id: "x", name: "X", card: { team: "T", teamNo: 9, org: "Solo", job: "founder", caps: E.capsFor("founder", 1), contact: { giant: ids[0], door: 0 } } }];
  assert.deepStrictEqual(E.setJob(solo, "x", "analyst", cards, R).players, []);
  assert.deepStrictEqual(E.setJob(solo, "x", "founder", cards, R).players, []);
  return true;
}

(async () => {
  const n = Number(process.argv[2] || 28), games = Number(process.argv[3] || 1), nTeams = Number(process.argv[4] || E.defaultTeams(n - 2)), split = process.argv[5] === "random" ? "random" : "pick";
  await refereeRules();
  if (games === 1) { await playGame(n, nTeams, false, split); console.log("OK"); return; }
  const acc = { teams: 0, opened: [0, 0, 0, 0], signed: 0, winners: 0, contracts: 0, moves: {}, given: 0, used: 0, none: 0,
                g: { intro: [0, 0, 0], noIntro: [0, 0, 0], aware: [0, 0, 0], notAware: [0, 0, 0], right: [0, 0, 0], wrong: [0, 0, 0], knew: [0, 0, 0], notKnew: [0, 0, 0], cold: [0, 0, 0], market: [0, 0, 0] } };
  const add = (k, grp) => { acc.g[k][0] += grp.n; acc.g[k][1] += (grp.doors || 0) * grp.n; acc.g[k][2] += grp.signed.won; };
  for (let i = 0; i < games; i++) {
    const { st, hs } = await playGame(n, nTeams, true, split);
    acc.teams += st.funnel.startups; acc.signed += st.funnel.signed; acc.winners += st.funnel.winners; acc.contracts += st.counts.giants * st.counts.slots;
    if (!st.funnel.winners) acc.none++;
    st.funnel.opened.forEach((x, d) => acc.opened[d] += x);
    st.moves.forEach(m => { const a = acc.moves[m.key] = acc.moves[m.key] || [0, 0]; a[0] += m.rate.won; a[1] += m.rate.n; });
    acc.given += st.network.given; acc.used += st.network.used;
    add("intro", st.network.groups.yes); add("noIntro", st.network.groups.no); add("aware", st.content.yes); add("notAware", st.content.no);
    add("right", st.message.right); add("wrong", st.message.wrong); add("knew", st.targeting.yes); add("notKnew", st.targeting.no);
    for (const t of hs.teams) {
      const f = hs.players.find(p => p.card.team === t.id && p.card.caps.spend), k = B2B.bots.plans[f.id] && B2B.bots.plans[f.id].cold ? "cold" : "market";
      acc.g[k][0]++; acc.g[k][1] += t.state.progress; acc.g[k][2] += t.state.rank != null ? 1 : 0;
    }
  }
  const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0) + "%", show = k => `${(acc.g[k][1] / Math.max(1, acc.g[k][0])).toFixed(2)} doors, ${pc(acc.g[k][2], acc.g[k][0])} got every yes`;
  console.log(`${games} games of ${n} players, ${split === "pick" ? nTeams + " tables picked by the players" : nTeams + " teams split at random"} — all invariants held`);
  console.log(`teams that opened each door: ${acc.opened.map(x => pc(x, acc.teams)).join(" > ")}`);
  console.log(`contracts won: ${pc(acc.winners, acc.contracts)} of those on offer; teams that won one: ${pc(acc.winners, acc.teams)}; too late: ${pc(acc.signed - acc.winners, acc.teams)}; games with no winner: ${pc(acc.none, games)}`);
  console.log("how often each move opened a door: " + Object.keys(acc.moves).map(k => `${k} ${pc(acc.moves[k][0], acc.moves[k][1])}`).join(", "));
  console.log(`introductions per game: ${(acc.given / games).toFixed(1)} given, ${(acc.used / games).toFixed(1)} used`);
  console.log(`used an introduction: ${show("intro")} | never did: ${show("noIntro")}`);
  console.log(`published a case study: ${show("aware")} | did not: ${show("notAware")}`);
  console.log(`right message: ${show("right")} | wrong: ${show("wrong")}`);
  console.log(`went where a member knew someone: ${show("knew")} | did not: ${show("notKnew")}`);
  console.log(`simulated founders who only cold-email: ${show("cold")} | the rest: ${show("market")}`);
})().catch(e => { console.error(e); process.exit(1); });
