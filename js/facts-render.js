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
    var max = c.max || Math.max.apply(null, all.concat(1)), unit = c.unit || "", pre = c.pre || "";
    var alt = groups.map(function (g) { return (g.label ? g.label + ": " : "") + g.bars.map(function (b) { return b.label + " " + pre + b.value + unit; }).join(", "); }).join("; ");
    return '<div class="d-chart" role="img" aria-label="' + esc(alt) + '">' + groups.map(function (g) {
      return '<div class="grp"><div class="cols">' + g.bars.map(function (b) {
        return '<div class="col' + (b.base ? " base" : "") + '"><div class="well"><div class="v num">' + esc(pre + b.value + unit) + '</div><div class="b" style="height:calc((100% - 2.6rem) * ' + (b.value / max).toFixed(4) + ')"></div></div>' +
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

  // slide 3: three companies, what each started with, and what it sells to businesses now (a small chart each)
  if ($("grew")) $("grew").innerHTML = (F.grew || []).map(function (g) {
    return '<div class="g"><div class="nm">' + esc(g.name) + '</div><div class="was"><small>Started</small>' + esc(g.was) + '</div>' +
      '<div class="now"><div class="is"><small>Now</small>' + esc(g.now) + "</div>" + chart(g.chart) +
      '<div class="t"><b>' + esc(g.what) + "</b>" + esc(g.share) + "</div></div></div>";
  }).join("");
  if ($("grew-src")) $("grew-src").textContent = F.grewSrc || "";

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
    var fbox = $("failures"), fside = fbox.closest ? fbox.closest(".d-side .ph") : null, f0 = (F.failures || [])[0];
    fbox.innerHTML = !(F.failures || []).length ? EMPTY : F.failures.map(function (cs) {
      // a box that is itself a click does not need a second click for the card inside it
      return '<div class="d-fail' + (fbox.classList.contains("step") ? "" : " step") + '">' + (cs.img && !fside ? '<div class="fph" role="img" aria-label="' + esc(cs.cap || "") + '" style="background-image:url(' + esc(cs.img) + ")" + (cs.pos ? ";background-position:" + esc(cs.pos) : "") + '"><span>' + esc(cs.cap || "") + (cs.by ? " <small>Photo: " + esc(cs.by) + "</small>" : "") + "</span></div>" : "") +
        '<div class="nm">' + esc(cs.title) + '</div><ol>' + cs.points.map(function (p) {
        return "<li><b>" + esc(p.t) + "</b>" + (p.s ? "<span>" + esc(p.s) + "</span>" : "") + "</li>";
      }).join("") + '</ol><div class="grow"></div><div class="lesson">' + esc(cs.lesson) + '</div><div class="d-src">' + esc(cs.src) + "</div></div>";
    }).join("");
    // the photo side: the picture fills it, with its caption and credit at the top
    if (fside && f0 && f0.img) {
      fside.style.backgroundImage = "url(" + f0.img + ")";
      if (f0.pos) fside.style.backgroundPosition = f0.pos;
      fside.setAttribute("role", "img"); fside.setAttribute("aria-label", f0.cap || "");
      fside.insertAdjacentHTML("afterbegin", '<span class="cap">' + esc(f0.cap || "") + (f0.by ? "<small>Photo: " + esc(f0.by) + "</small>" : "") + "</span>");
    }
  }

  if ($("chain")) {
    // the buyer on the left; her thoughts on the right, one per click, each with what research calls it
    $("chain").innerHTML = !(F.chain || []).length ? EMPTY :
      '<div class="who"><span class="d-buyer"></span><b>The buyer</b><span class="d-src">The lines are our wording.</span></div><div class="bubs">' + F.chain.map(function (x, i) {
        return '<div class="bub step' + (i === F.chain.length - 1 ? " last" : "") + '"><q>' + esc(x.q || x.t) + "</q><small>" + esc(x.s || "") + (x.src ? " <i>\u00b7 " + esc(x.src) + "</i>" : "") +
          (x.game ? ' <span class="d-tag room">' + esc(x.game) + "</span>" : "") + "</small></div>";
      }).join("") + "</div>";
  }

  if ($("fit")) {
    // Four cards, one per test: the question, when to go, then one real company in a photo with how it did.
    // co.fit: "good" passed, "poor" sold another way, "lost" failed the test and lost; co.tag says which.
    $("fit").innerHTML = !(F.fit || []).length ? EMPTY :
      '<div class="d-tests">' + F.fit.map(function (x, i) {
        var co = x.co || {};
        return '<div class="d-test step' + (co.fit === "poor" ? " poor" : co.fit === "lost" ? " lost" : "") + '">' +
          '<div class="tq"><div class="crit"><i class="num">' + (i + 1) + "</i>" + esc(x.crit || "") + '</div><div class="q">' + esc(x.test) + '</div><div class="go"><b>Go when: </b>' + esc(x.yes) + "</div></div>" +
          (co.img ? '<div class="tp" role="img" aria-label="' + esc(co.alt || co.name) + '" style="background-image:url(' + esc(co.img) + ")" + (co.pos ? ";background-position:" + esc(co.pos) : "") + '"></div>' : "") +
          (co.name ? '<div class="tc"><b>' + esc(co.name) + (co.tag ? " <u>" + esc(co.tag) + "</u>" : "") + "</b>" + esc(co.t) + "</div>" : "") + "</div>";
      }).join("") + "</div>" +
      // one source line for the whole slide: the companies, then the two photo credits
      '<div class="d-src" style="margin-top:0.5rem">The four tests are our own grouping. Companies: ' + F.fit.map(function (x) { return x.co && x.co.src ? esc(x.co.src) : ""; }).filter(Boolean).join("; ") + "." +
      (F.fitPhotos ? " " + esc(F.fitPhotos) : "") + "</div>";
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
      (F.playbook.some(function (x) { return x.src; }) ? '<div class="d-src pb-src">' + F.playbook.map(function (x, i) { return x.src ? "Step " + (i + 1) + ": " + esc(String(x.src).replace(/\.$/, "")) : ""; }).filter(Boolean).join(" \u00b7 ") + ".</div>" : "");
  }

  // references: split over the reference slides
  var src = F.sources || [], lists = ["sources1", "sources2"].map($).filter(Boolean);
  // split by length of text, not by count, so every reference slide is equally full
  var total = src.reduce(function (n, x) { return n + String(x).length + 40; }, 0), run = 0, parts = lists.map(function () { return []; });
  src.forEach(function (x) {
    var k = Math.min(lists.length - 1, Math.floor(run * lists.length / (total || 1)));
    if (parts[k]) parts[k].push(x);
    run += String(x).length + 40;
  });
  lists.forEach(function (el, i) {
    el.innerHTML = parts[i].length ? parts[i].map(function (x) { return "<li>" + ital(x) + "</li>"; }).join("") : "";
  });

  if ($("pictures")) $("pictures").innerHTML = (F.pictures || []).map(function (x) { return "<li>" + ital(x) + "</li>"; }).join("");

  Array.prototype.forEach.call(document.querySelectorAll("[data-team]"), function (el) {
    el.innerHTML = (cfg.team || []).map(function (n) { return "<span>" + esc(n) + "</span>"; }).join("");
  });
})();
