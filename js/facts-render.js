/* Turns the data in js/facts.js into slide content. No research lives in this file. */
(function () {
  var F = window.B2B_FACTS, cfg = window.B2B_CONFIG || {};
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ital(s) { return esc(s).replace(/\*([^*]+)\*/g, "<i>$1</i>"); }
  function $(id) { return document.getElementById(id); }
  var EMPTY = '<div class="d-empty">Research for this slide has not been added yet.</div>';

  // A small column chart. chart = { unit, max, bars: [{label, value, base}] }  or  { unit, max, groups: [{label, bars}] }.
  // Every bar carries its own value and label, so no axis or legend is needed. "base" marks the comparison bar.
  function chart(c) {
    var groups = c.groups || [{ label: "", bars: c.bars || [] }], all = [];
    groups.forEach(function (g) { g.bars.forEach(function (b) { all.push(b.value); }); });
    var max = c.max || Math.max.apply(null, all.concat(1)), unit = c.unit || "";
    var alt = groups.map(function (g) { return (g.label ? g.label + ": " : "") + g.bars.map(function (b) { return b.label + " " + b.value + unit; }).join(", "); }).join("; ");
    return '<div class="d-chart" role="img" aria-label="' + esc(alt) + '">' + groups.map(function (g) {
      return '<div class="grp"><div class="cols">' + g.bars.map(function (b) {
        return '<div class="col' + (b.base ? " base" : "") + '"><div class="well"><div class="v num">' + esc(b.value + unit) + '</div><div class="b" style="height:calc((100% - 2.6rem) * ' + (b.value / max).toFixed(4) + ')"></div></div>' +
          '<div class="x">' + esc(b.label) + "</div></div>";
      }).join("") + "</div>" + (g.label ? '<div class="gl">' + esc(g.label) + "</div>" : "") + "</div>";
    }).join("") + "</div>";
  }
  function fact(f) {
    return '<div class="d-fact' + (f.chart ? " charted" : "") + '">' + (f.k ? '<div class="k">' + esc(f.k) + "</div>" : "") + (f.n ? '<div class="n num">' + esc(f.n) + "</div>" : "") + (f.chart ? chart(f.chart) : "") + '<div class="t">' + esc(f.t) + "</div>" +
      (f.src ? '<div class="d-src">' + esc(f.src) + "</div>" : "") + "</div>";
  }
  // every <div id="fact-KEY"> is filled from F.KEY
  Object.keys(F).forEach(function (k) {
    var el = $("fact-" + k);
    if (el && Array.isArray(F[k])) el.innerHTML = F[k].length ? F[k].map(fact).join("") : EMPTY;
  });

  // a list marked data-step-each appears one item per click
  Array.prototype.forEach.call(document.querySelectorAll("[data-step-each] > .d-fact"), function (el) { el.classList.add("step"); });

  if ($("def-note")) $("def-note").textContent = F.defNote || "";
  if ($("terms-src")) $("terms-src").textContent = F.termsSrc || "";
  if ($("future-note")) $("future-note").textContent = F.futureNote || "";

  if ($("examples")) {
    $("examples").innerHTML = !(F.examples || []).length ? EMPTY : F.examples.map(function (x) {
      return '<div class="d-ex step"><span class="yr">' + esc(x.year) + '</span><div class="nm">' + esc(x.name) + '</div><div class="how">' + esc(x.how) + "</div>" +
        '<div class="grow"></div><div class="way">' + esc(x.way) + '</div><div class="d-src">' + esc(x.src) + "</div></div>";
    }).join("");
  }

  // Named cases for "who is it best for": one card per company, with the test it illustrates. fit: "good" or "poor".
  if ($("fitcases")) {
    $("fitcases").innerHTML = !(F.fitcases || []).length ? EMPTY : F.fitcases.map(function (x) {
      return '<div class="d-ex step' + (x.fit === "poor" ? " poor" : "") + '"><span class="yr">' + esc(x.tag || (x.fit === "poor" ? "Not a fit" : "Good fit")) + '</span><div class="nm">' + esc(x.name) +
        '</div><div class="how">' + esc(x.how) + '</div><div class="grow"></div><div class="way">' + esc(x.test) + '</div><div class="d-src">' + esc(x.src) + "</div></div>";
    }).join("");
  }

  // Failures side by side: each a title, three dated steps and the lesson.
  if ($("failures")) {
    $("failures").innerHTML = !(F.failures || []).length ? EMPTY : F.failures.map(function (cs) {
      return '<div class="d-fail step"><div class="nm">' + esc(cs.title) + '</div><ol>' + cs.points.map(function (p) {
        return "<li><b>" + esc(p.t) + "</b>" + (p.s ? "<span>" + esc(p.s) + "</span>" : "") + "</li>";
      }).join("") + '</ol><div class="grow"></div><div class="lesson">' + esc(cs.lesson) + '</div><div class="d-src">' + esc(cs.src) + "</div></div>";
    }).join("");
  }

  if ($("chain")) {
    // the buyer on the left; her thoughts on the right, one per click, each with what research calls it
    $("chain").innerHTML = !(F.chain || []).length ? EMPTY :
      '<div class="who"><img src="art/buyer.jpg" alt=""><b>The buyer</b><span class="d-src">The lines are our wording. The research is under each one.</span></div><div class="bubs">' + F.chain.map(function (x, i) {
        return '<div class="bub step' + (i === F.chain.length - 1 ? " last" : "") + '"><q>' + esc(x.q || x.t) + "</q><small>" + esc(x.s || "") + (x.src ? " <i>\u00b7 " + esc(x.src) + "</i>" : "") +
          (x.game ? ' <span class="d-tag room">' + esc(x.game) + "</span>" : "") + "</small></div>";
      }).join("") + "</div>";
  }

  if ($("fit")) {
    // "co" is one real company per test (name, one sentence, its source): the fourth column. fit: "good" passed, "poor" sold another way, "lost" failed the test and lost; "tag" says which.
    var withCo = (F.fit || []).some(function (x) { return x.co; });
    $("fit").innerHTML = !(F.fit || []).length ? EMPTY :
      '<table class="d-fit' + (withCo ? " co" : "") + '"><tr><th>Ask yourself</th><th>Go after giants when</th><th>Think twice when</th>' + (withCo ? "<th>A real company</th>" : "") + "</tr>" + F.fit.map(function (x) {
        return '<tr class="step"><td>' + (x.crit ? '<div class="crit">' + esc(x.crit) + "</div>" : "") + '<div class="q">' + esc(x.test) + "</div>" +
          '</td><td class="yes"><b>Yes: </b>' + esc(x.yes) + '</td><td class="no"><b>No: </b>' + esc(x.no) + "</td>" +
          (withCo ? '<td class="co' + (x.co && x.co.fit === "poor" ? " poor" : x.co && x.co.fit === "lost" ? " lost" : "") + '">' + (x.co ? "<b>" + esc(x.co.name) + (x.co.tag ? " <u>" + esc(x.co.tag) + "</u>" : "") + "</b>" + esc(x.co.t) : "") + "</td>" : "") + "</tr>";
      }).join("") + "</table>" +
      // one source line for the whole table, test by test, then the companies
      '<div class="d-src" style="margin-top:0.2rem">Tests. ' + F.fit.map(function (x, i) { return x.src ? (i + 1) + ": " + esc(x.src) : ""; }).filter(Boolean).join(" \u00b7 ") + "." +
      (withCo ? " Companies. " + F.fit.map(function (x) { return x.co && x.co.src ? esc(x.co.src) : ""; }).filter(Boolean).join("; ") + "." : "") + "</div>";
  }

  function story(el, cs, art) {
    if (!el) return;
    el.innerHTML = !cs ? '<div class="d-empty" style="margin-top:1rem">This case has not been added yet.</div>' :
      '<div class="d-h" style="margin:0.5rem 0 1.2rem">' + esc(cs.title) + '</div><div class="d-cols top wide-l" style="flex:1"><ul class="d-list">' +
      cs.points.map(function (p, i) { return '<li class="step"><i>' + (i + 1) + "</i><span>" + esc(p.t) + (p.s ? "<small>" + esc(p.s) + "</small>" : "") + "</span></li>"; }).join("") +
      '</ul><div style="display:flex;flex-direction:column;gap:1rem">' + (art ? '<div class="d-art" style="height:14rem"><img src="' + art + '" alt=""></div>' : "") +
      '<div class="d-fact step"><div class="t" style="font-size:1.3rem">' + esc(cs.lesson) + '</div></div><div class="grow"></div><div class="d-src">' + esc(cs.src) + "</div></div></div>";
  }
  story($("case-body"), F.caseStudy, "art/door-pilot.jpg");
  story($("failure-body"), F.failure, "art/risk.jpg");

  if ($("playbook")) {
    // five short steps, one per click; a watch-out is shown only if the step has one; one source line for the list
    $("playbook").innerHTML = !(F.playbook || []).length ? EMPTY : '<div class="d-play">' + F.playbook.map(function (x, i) {
      return '<div class="step"><i>' + (i + 1) + "</i><b>" + esc(x.t) + "</b>" + (x.watch ? "<span><em>Watch out: </em>" + esc(x.watch) + "</span>" : "") + "</div>";
    }).join("") + "</div>" +
      '<div class="d-src pb-src">Sources. ' + F.playbook.map(function (x, i) { return x.src ? (i + 1) + ": " + esc(String(x.src).replace(/\.$/, "")) : ""; }).filter(Boolean).join(" \u00b7 ") + ".</div>";
  }

  // references: split evenly over the reference slides
  var src = F.sources || [], lists = ["sources1", "sources2", "sources3", "sources4"].map($).filter(Boolean);
  var per = Math.ceil(src.length / (lists.length || 1));
  lists.forEach(function (el, i) {
    var part = src.slice(i * per, (i + 1) * per);
    el.innerHTML = part.length ? part.map(function (x) { return "<li>" + ital(x) + "</li>"; }).join("") : "";
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-team]"), function (el) {
    el.innerHTML = (cfg.team || []).map(function (n) { return "<span>" + esc(n) + "</span>"; }).join("");
  });
})();
