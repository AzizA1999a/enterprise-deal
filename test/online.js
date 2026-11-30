/* One real-time game against the live database (about a minute and a half), to check that the database
   referees the same way as the offline store.
   Run:  node test/online.js [players] [tables or teams] [pick|random]
   It leaves one finished game behind; the code and PIN are printed at the end. */
const path = require("path");
const fs = require("fs");
const assert = require("assert");

function load(f) { new Function(fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8").replace(/window\.B2B_CONFIG/g, "globalThis.B2B_CONFIG"))(); }
load("config.js"); load("engine.js"); load("api.js"); load("driver.js"); load("stats.js");

const B2B = globalThis.B2B, cfg = globalThis.B2B_CONFIG, api = B2B.remoteApi, E = B2B.engine;
const cards = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "cards.json"), "utf8"));
assert.ok(B2B.hasRemote, "no Supabase connection in js/config.js");
// a short game: the rules are the same, only the clock is faster
cfg.briefingSeconds = 5; cfg.roundSeconds = 14; cfg.revealSeconds = 4;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const refuses = async (job, code, why) => { let err = null; try { await job; } catch (e) { err = e.code; } assert.strictEqual(err, code, why + " (got " + err + ")"); };

(async () => {
  const n = Number(process.argv[2] || 26), nTeams = Number(process.argv[3] || E.defaultTeams(n)), split = process.argv[4] === "random" ? "random" : "pick", pin = String(100000 + Math.floor(Math.random() * 900000));
  const { code } = await api.createGame(pin), ctx = { code, pin, cards, cfg, api };
  console.log("game", code);
  await refuses(api.hostState(code, "0000"), "bad_pin", "the host PIN is checked");
  await refuses(api.host(code, pin, "setup", { split: "by height", teams: 4 }), "bad_arg", "an unknown way of splitting is refused");
  await api.host(code, pin, "setup", { split: split, teams: nTeams });
  const t0 = Date.now();
  await B2B.bots.add(ctx, n - 1, []);                                  // when students pick, simulated players sit at the emptiest table
  await api.join(code, "Real Player", "human-token-aaaaaaaa", false);
  await refuses(api.pick(code, "human-token-aaaaaaaa", 0), "bad_table", "table 0 does not exist");
  await refuses(api.pick(code, "human-token-aaaaaaaa", nTeams + 1), "bad_table", "no table beyond the last one");
  await refuses(api.pick(code, "nobody-at-all", 1), "not_joined", "only a player can pick");
  await api.pick(code, "human-token-aaaaaaaa", 1); await api.pick(code, "human-token-aaaaaaaa", nTeams);     // a player can change their mind before Start
  const lobby = await api.state(code, "human-token-aaaaaaaa");
  assert.deepStrictEqual([lobby.me.pick, lobby.game.setup], [nTeams, { split: split, teams: nTeams }], "a phone knows the split and its own table");
  assert.ok(lobby.game.tables[nTeams] >= 1 && (await api.public(code)).game.tables[nTeams] === lobby.game.tables[nTeams], "phones and the projector get the count for each table");
  console.log(`joined ${n} at once in ${Date.now() - t0} ms`);
  let hs = await api.hostState(code, pin);
  assert.strictEqual(hs.players.length, n);
  assert.ok(hs.players.filter(p => p.token).length === n - 1, "the host is given simulated players' tokens only");
  await refuses(api.target(code, hs.players.find(p => p.token).token, "atlas", null), "not_joined", "no target before the teams are dealt");
  await refuses(api.host(code, pin, "start", { briefing_ms: 1000, rules: { rounds: 4, giants: { atlas: { priority: "cost" } } } }), "bad_arg", "only a team game can be started");
  await B2B.driver.start(ctx, hs);
  await refuses(api.pick(code, "human-token-aaaaaaaa", 1), "in_team", "no changing tables once the teams are formed");
  await B2B.bots.add(ctx, 1, hs.players.map(p => p.name));            // a late joiner during the briefing

  let referee = false, polls = 0, pollMs = 0;
  for (let i = 0; i < 900; i++) {
    const a = Date.now();
    hs = await api.hostState(code, pin);
    pollMs += Date.now() - a; polls++;
    const g = hs.game;
    if (!referee && g.phase === "open" && g.round === 1) {                 // the referee, before the simulated players move in this round
      referee = true;
      const R = g.rules, ids = Object.keys(R.giants), T = hs.teams.slice().sort((x, y) => x.no - y.no);
      const of = (t, cap) => hs.players.find(p => p.token && p.card.team === t.id && p.card.caps[cap]);
      // a team whose founder, analyst and networker are three different simulated players, and another team
      const t1 = T.find(t => of(t, "spend") && of(t, "odds") && of(t, "network") && new Set([of(t, "spend").id, of(t, "odds").id, of(t, "network").id]).size === 3);
      const t2 = T.find(t => t.id !== t1.id && of(t, "network")), f1 = of(t1, "spend"), a1 = of(t1, "odds"), n1 = of(t1, "network"), n2 = of(t2, "network");
      const giant = t1.state.giant || ids[0], other = ids.find(x => x !== giant);
      await refuses(api.target(code, a1.token, other || "nowhere", null), "not_your_job", "only the founder chooses the company");
      await refuses(api.target(code, f1.token, "nowhere", null), "bad_arg", "an unknown company is refused");
      await refuses(api.target(code, f1.token, null, "cost"), "not_your_job", "only an analyst chooses the message");
      await refuses(api.target(code, a1.token, null, "magic"), "bad_arg", "an unknown message is refused");
      await api.target(code, f1.token, giant, null);
      await api.target(code, a1.token, null, "cost");
      await refuses(api.move(code, a1.token, "cold"), "not_your_job", "an analyst cannot spend");
      await refuses(api.move(code, n1.token, "cold"), "not_your_job", "a networker cannot spend");
      await refuses(api.move(code, f1.token, "bribe"), "bad_arg", "an unknown move is refused");
      await refuses(api.move(code, f1.token, "intro", "not-an-id"), "no_intro", "an introduction must exist");
      await refuses(api.move(code, f1.token, "intro", "self:" + n2.id), "no_intro", "another team's member is not a team-mate");
      const before = (await api.state(code, f1.token)).team.state;
      if (!before.aware) {
        const r1 = await api.move(code, f1.token, "content");
        assert.deepStrictEqual([r1.success, r1.odds, r1.progress], [null, null, before.progress], "a case study opens no door by itself");
      }
      await refuses(api.move(code, f1.token, "content"), "already_done", "a case study is published once");
      if (other) await refuses(api.target(code, f1.token, other, null), "target_locked", "no switching companies after the first move");
      await api.target(code, a1.token, null, "risk");                    // the message can still change
      let st = await api.state(code, n1.token);
      assert.strictEqual(st.team.state.message, "risk", "every member sees the team's state");
      assert.ok(st.moves.length >= 1 && st.mates.length >= 3 && st.teams.length === nTeams && st.contacts.some(c => c.player_id === n1.id), "a phone gets its team, its team-mates and the people the team knows");
      assert.ok(Array.isArray(st.game.rules.giants) && !JSON.stringify(st.game).includes("priority"), "a phone is not given every company's priority");
      const mates = hs.players.filter(p => p.card && p.card.team === t1.id);
      assert.strictEqual(st.priority != null, E.knowsPriority(st.team.state, mates), "a team sees its target's priority only after research, or through a member's contact");
      // introductions between teams
      await refuses(api.vouch(code, f1.token, t2.no), "not_your_job", "only a networker introduces");
      await refuses(api.vouch(code, n1.token, t1.no), "own_team", "you cannot introduce your own team");
      await refuses(api.vouch(code, n1.token, "99"), "bad_code", "an unknown team number is refused");
      const already = hs.intros.some(x => x.from_id === n1.id && x.to_team === t2.id);
      if (!already) { const v = await api.vouch(code, n1.token, t2.no); assert.deepStrictEqual([v.to_no, v.to_name], [t2.no, t2.name]); }
      await refuses(api.vouch(code, n1.token, t2.no), "already_vouched", "one introduction per team");
      st = await api.state(code, n1.token);
      assert.ok(st.given.some(x => x.to_no === t2.no && x.to_signed === false));
      const st2 = await api.state(code, n2.token);
      assert.ok(st2.intros.some(x => x.from_id === n1.id && x.from_name === n1.name && x.from_no === t1.no && x.giant === n1.card.contact.giant && x.door === n1.card.contact.door), "the other team sees the introduction");
      const pub = await api.public(code);
      assert.ok(!JSON.stringify(pub).includes("priority") && !JSON.stringify(pub).includes('"token"') && pub.full === null, "the projector data holds no secrets");
      assert.ok(pub.teams.length === nTeams && pub.players.every(p => !p.role || p.team >= 1) && pub.moves.length >= 1 && pub.intros.length >= 1);
      // the host hands the budget to another member
      await B2B.driver.makeFounder(ctx, await api.hostState(code, pin), a1.id);
      await refuses(api.move(code, f1.token, "cold"), "not_your_job", "the old founder can no longer spend");
      await B2B.driver.makeFounder(ctx, await api.hostState(code, pin), f1.id);        // and back, so the simulated team plays on as dealt
      console.log("referee rules OK (jobs, targets, budget, once-only moves, introductions between teams, nothing leaks)");
    }
    if (!(await B2B.driver.tick(ctx, hs))) await B2B.bots.tick(ctx, hs);
    if (g.phase === "locked") break;
    await sleep(350);
  }
  hs = await api.hostState(code, pin);
  const pub = await api.public(code), R = hs.game.rules, ids = Object.keys(R.giants), T = hs.teams;
  assert.strictEqual(hs.game.phase, "locked", "the game ends by itself");
  assert.ok(referee, "the referee checks ran");
  assert.strictEqual(T.length, nTeams, "the host's number of tables or teams is used");
  assert.strictEqual(R.split, split);
  if (split === "pick") assert.ok(hs.players.every(p => p.pick == null || p.card.teamNo === p.pick), "everyone is in the team of the table they tapped");
  assert.ok(hs.players.every(p => p.role && p.card && p.state && T.some(t => t.id === p.card.team)), "everyone is in a team, the late joiner included");
  const sizes = T.map(t => hs.players.filter(p => p.card.team === t.id).length);
  assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, "teams are even: " + sizes.join(","));
  for (const t of T) {
    const st = t.state, mates = hs.players.filter(p => p.card.team === t.id), mine = hs.moves.filter(m => m.team_id === t.id).sort((a, b) => a.at - b.at);
    assert.strictEqual(mates.filter(p => p.card.caps.spend).length, 1, "exactly one member spends the budget");
    let door = 0;
    const spent = {};
    for (const m of mine) {
      spent[m.round] = (spent[m.round] || 0) + R.moves[m.move].cost;
      assert.strictEqual(m.door, door, "a move is made at the door the team is standing at");
      assert.strictEqual(m.giant, st.giant, "a team keeps the company it started on");
      assert.ok(mates.some(p => p.id === m.player_id), "a move is made by a member of the team");
      if (m.move === "content" || m.move === "research") assert.strictEqual(m.success, null);
      else assert.ok(m.odds >= 2 && m.odds <= 95 && typeof m.success === "boolean");
      if (m.move === "intro") {
        const who = hs.players.find(p => p.id === m.via);
        assert.ok(who && who.card.contact.giant === m.giant && who.card.contact.door === m.door, "an introduction only works at that person's door");
        if (who.card.team !== t.id) assert.ok(hs.intros.some(i => i.from_id === m.via && i.to_team === t.id && i.used), "the introduction was really given to this team");
      }
      if (m.success) door++;
    }
    assert.strictEqual(st.progress, door, "progress is the number of doors opened");
    for (let r = 1; r <= R.rounds; r++) { assert.ok((spent[r] || 0) <= R.budget, "never over budget in a round"); assert.strictEqual(E.spentIn(st, r), spent[r] || 0); }
    assert.strictEqual(st.rank != null, st.progress === 4, "a rank means all four doors are open");
  }
  for (const p of hs.players) {
    const gave = hs.intros.filter(i => i.from_id === p.id);
    assert.ok(gave.length <= R.vouches && gave.length === p.state.vouched, "introductions given stay within the limit");
    assert.ok(gave.every(i => i.to_team !== p.card.team && i.from_team === p.card.team), "a networker introduces other teams");
  }
  for (const id of ids) {
    const ranks = T.filter(t => t.state.giant === id && t.state.rank != null).map(t => t.state.rank).sort((a, b) => a - b);
    assert.deepStrictEqual(ranks, ranks.map((_, i) => i + 1), "signing order at a company is 1, 2, 3...");
  }
  assert.ok(pub.full && pub.full.players.every(p => !("token" in p)) && pub.full.moves.length === hs.moves.length && pub.full.teams.length === nTeams, "at the end everything is public, except tokens");
  const st = B2B.stats.compute(pub.full, cards);
  assert.strictEqual(B2B.exporter.movesCsv(pub.full, cards).trim().split("\r\n").length, hs.moves.length + 1);
  assert.strictEqual(B2B.exporter.playersCsv(pub.full, cards, cfg).trim().split("\r\n").length, hs.players.length + 1);
  const events = await api.hostEvents(code, pin);
  assert.strictEqual(events.filter(e => e.type === "move").length, hs.moves.length, "every move is in the event log");
  console.log(`players ${hs.players.length} in ${T.length} teams (${sizes.join(",")}), companies ${ids.length}, moves ${hs.moves.length}, introductions ${hs.intros.length}, events ${events.length}`);
  console.log(`teams past each door: ${st.funnel.opened.join(" > ")} of ${st.funnel.startups}; contracts won: ${st.funnel.winners} of ${ids.length * R.slots}`);
  console.log(`cold ${Math.round(st.network.cold.pct || 0)}% of ${st.network.cold.n}, introduction ${Math.round(st.network.intro.pct || 0)}% of ${st.network.intro.n}`);
  console.log(`host poll average ${Math.round(pollMs / polls)} ms over ${polls} polls`);
  console.log("ONLINE OK", code, pin);
})().catch(e => { console.error("FAILED", e); process.exit(1); });
