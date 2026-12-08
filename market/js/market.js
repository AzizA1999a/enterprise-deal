/* What makes this the sellers-and-buyers game. Loaded after engine.js, api.js, ui.js (and driver.js on host pages).

   The class sits in n groups (rules.groups; 8 by default). Groups 1 to n/2 are buyers, the rest are sellers.
   Every buyer group works with two seller groups, in a ring: with 8 groups, buyer 1 meets sellers 5 and 6,
   buyer 2 meets 6 and 7, buyer 3 meets 7 and 8, buyer 4 meets 8 and 5. So every seller group has two buyers
   and splits up, half to each. They negotiate face to face.

   The referee (the database, or this browser offline) is the case game's: one round, in which a buyer group
   saves one answer. Its tag is the decision ("s6" = bought from group 6, "stay" = stayed with its supplier)
   and its text is one line saying why. A seller wins when a buyer buys from it. Seller groups save nothing. */
(function (root) {
  "use strict";
  var B2B = (root.B2B = root.B2B || {}), E = B2B.engine;

  var STAY = "stay", TAGS = [STAY];
  for (var i = 1; i <= 8; i++) TAGS.push("s" + i);

  var M = {
    STAY: STAY, TAGS: TAGS, KIND: "market8",
    // how many groups this game was set up for
    count: function (game) { var R = game && game.rules; return R && R.groups ? R.groups : E.setupOf(game).teams; },
    buyers: function (n) { return Math.floor(n / 2); },
    roleOf: function (no, n) { return no <= M.buyers(n) ? "buyer" : "seller"; },
    // the two seller groups a buyer group works with (one, when there is only one seller group)
    sellersFor: function (b, n) {
      var B = M.buyers(n), S = n - B, out = [];
      if (B < 1 || S < 1) return out;
      [B + ((b - 1) % S) + 1, B + (b % S) + 1].forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); });
      return out;
    },
    buyersFor: function (s, n) {
      var out = [];
      for (var b = 1; b <= M.buyers(n); b++) if (M.sellersFor(b, n).indexOf(s) >= 0) out.push(b);
      return out;
    },
    cardOf: function (cards, no, n) {
      var B = M.buyers(n), list = M.roleOf(no, n) === "buyer" ? cards.buyers : cards.sellers, k = M.roleOf(no, n) === "buyer" ? no - 1 : no - B - 1;
      return (list && list[((k % list.length) + list.length) % list.length]) || { org: "Group " + no };
    },
    tagFor: function (sellerNo) { return "s" + sellerNo; },
    sellerOf: function (tag) { var m = /^s([1-8])$/.exec(String(tag || "")); return m ? Number(m[1]) : null; },

    // What happened. teams: the groups that exist [{no}]. rows: the saved decisions [{team_no, tag, text}].
    // Returns { buyers: [{no, sellers, decided, seller, stay, text}], sellers: [{no, buyers, wins}], bought, total }.
    outcome: function (teams, rows, n) {
      var have = {}, by = {};
      (teams || []).forEach(function (t) { have[t.no] = true; });
      (rows || []).forEach(function (r) { by[r.team_no] = r; });
      var buyers = [], sellers = [], wins = {};
      for (var b = 1; b <= M.buyers(n); b++) {
        if (!have[b]) continue;
        var r = by[b], s = r ? M.sellerOf(r.tag) : null;
        if (s != null && (!have[s] || M.sellersFor(b, n).indexOf(s) < 0)) s = null;
        if (s != null) (wins[s] = wins[s] || []).push(b);
        buyers.push({ no: b, sellers: M.sellersFor(b, n).filter(function (x) { return have[x]; }), decided: !!r, seller: s, stay: !!r && s == null, text: r ? r.text : "" });
      }
      for (var k = M.buyers(n) + 1; k <= n; k++) if (have[k]) sellers.push({ no: k, buyers: M.buyersFor(k, n).filter(function (x) { return have[x]; }), wins: wins[k] || [] });
      return { buyers: buyers, sellers: sellers, bought: buyers.filter(function (x) { return x.seller != null; }).length, total: buyers.length };
    }
  };

  // ---------- the engine's parts that differ in this game ----------
  E.stale = function (game) {
    if (!game || game.phase === "lobby") return false;
    var R = game.rules;
    return !(R && R.mode === "pitch" && R.kind === M.KIND);
  };
  E.validateCards = function (cards) {
    var problems = [];
    if (!cards || !Array.isArray(cards.buyers) || !Array.isArray(cards.sellers)) return ["cards.json must contain buyers and sellers."];
    if (cards.buyers.length < 4) problems.push("cards.json needs 4 buyer cards.");
    if (cards.sellers.length < 4) problems.push("cards.json needs 4 seller cards.");
    cards.buyers.concat(cards.sellers).forEach(function (c) { if (!c.org) problems.push("Every card needs a company name (org)."); });
    return problems;
  };

  if (B2B.driver) {
    var driver = B2B.driver, bots = B2B.bots, speed = B2B.speed;
    // The host pressed Start: each group that has people in it becomes a team, named after its card.
    driver.start = function (ctx, hs) {
      var n = E.setupOf(hs.game).teams, rnd = E.makeRng();
      var formed = E.groupByPick(hs.players.map(function (p) { return { id: p.id, name: p.name, pick: p.pick }; }), n, rnd);
      var roles = {};
      formed.forEach(function (g) { roles[M.roleOf(g.no, n)] = true; });
      if (!roles.buyer || !roles.seller) { var e = new Error("need_both"); e.code = "need_both"; return Promise.reject(e); }
      var rules = { mode: "pitch", kind: M.KIND, split: "pick", teams: formed.length, groups: n, rounds: 1, limit: ctx.cfg.game.limit, tags: TAGS.slice() };
      var patch = { teams: [], players: [] };
      formed.forEach(function (g) {
        var old = (hs.teams || []).filter(function (x) { return x.no === g.no; })[0];   // left by a Start that did not finish
        var c = M.cardOf(ctx.cards, g.no, n), t = { id: old ? old.id : E.uid(rnd), no: g.no, name: c.org, tagline: M.roleOf(g.no, n) };
        patch.teams.push(t);
        g.members.forEach(function (p) { patch.players.push({ id: p.id, role: "member", card: { team: t.id, teamNo: t.no, org: t.name, tagline: t.tagline }, pub: { org: t.name, team: t.no } }); });
      });
      return ctx.api.hostApply(ctx.code, ctx.pin, patch).then(function () {
        return ctx.api.host(ctx.code, ctx.pin, "start", { briefing_ms: speed.ms(ctx.code, hs.players, ctx.cfg.briefingSeconds * 1000), rules: rules });
      });
    };
    // Simulated groups (rehearsal only): a simulated buyer group decides once, some time into the negotiation.
    bots.tick = function (ctx, hs) {
      var g = hs.game, jobs = [];
      if (g.phase === "lobby") { bots.plans = {}; return Promise.resolve(0); }
      if (g.phase !== "open" || !g.total_ms) return Promise.resolve(0);
      var n = M.count(g), frac = (g.total_ms - Math.max(0, g.ends_at - hs.now)) / g.total_ms, wrote = {}, have = {};
      hs.teams.forEach(function (t) { have[t.no] = true; });
      hs.pitches.filter(function (p) { return p.round === g.round; }).forEach(function (p) { wrote[p.team_id] = true; });
      hs.players.filter(function (p) { return p.is_bot && p.role && p.token && p.card && M.roleOf(p.card.teamNo, n) === "buyer"; }).forEach(function (p) {
        var pl = bots.plan(p, g.round);
        var realMate = hs.players.some(function (x) { return !x.is_bot && x.card && x.card.team === p.card.team; });
        if (wrote[p.card.team] || (realMate && frac < 0.85) || frac < pl.writeAt) return;
        wrote[p.card.team] = true;
        var sellers = M.sellersFor(p.card.teamNo, n).filter(function (x) { return have[x]; }), S = (ctx.cards.samples || {});
        var buy = sellers.length && bots.rnd() < 0.6, list = (buy ? S.buy : S.stay) || [];
        var tag = buy ? M.tagFor(E.pick(sellers, bots.rnd)) : STAY, text = list.length ? E.pick(list, bots.rnd) : (buy ? "It felt safe enough." : "Staying felt safer.");
        jobs.push(ctx.api.write(ctx.code, p.token, text, tag).catch(function () {}));
      });
      return Promise.all(jobs).then(function () { return jobs.length; });
    };
  }

  var errorText = B2B.errorText;
  B2B.errorText = function (e) {
    if (e && e.code === "need_both") return "The game needs at least one buyer group and one seller group with people in them.";
    return errorText(e);
  };

  B2B.market = M;
})(typeof window !== "undefined" ? window : globalThis);
