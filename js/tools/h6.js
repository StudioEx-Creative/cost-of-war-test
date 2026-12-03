/* H6 Archive · the list view. js/room.js owns the Archive, its data and its reading rules; this file
   only lists what room.js says can be read: the approved letters it loaded, newest first.
   Region in index.html: between the "H6 ARCHIVE" markers. Styles: the H6 section of css/tools.css.
   The list is the Archive for a keyboard, a screen reader and a browser without 3D (audit KEY-1), so it
   works fully on its own: ten a page, a search over the loaded letters (in this browser, nothing is
   sent), and the same country and age filters as the field (one filter, shared through room.js). */
(function () {
  "use strict";
  var PER_PAGE = 10;
  var AGE = { "under-18": "Under 18", "18-24": "18 – 24", "25-34": "25 – 34", "35-49": "35 – 49", "50-64": "50 – 64", "65-plus": "65 or over" };
  function $(id) {
    return document.getElementById(id);
  }
  var box = $("roomLetters"),
    list = $("roomLettersList"),
    prev = $("roomLettersPrev"),
    next = $("roomLettersNext"),
    label = $("roomLettersPage"),
    count = $("roomLettersCount"),
    none = $("roomLettersNone"),
    tools = $("roomLettersTools"),
    search = $("roomLettersSearch"),
    fCountry = $("roomLettersCountry"),
    fAge = $("roomLettersAge");
  if (!box) return;
  var state = null,
    page = 0,
    query = "",
    shown = [],
    filled = null;
  function fmt(n) {
    return Number(n || 0).toLocaleString("en-US");
  }

  // the letters that match the filter and the search, as indexes into state.letters
  function pick() {
    var q = query.trim().toLowerCase();
    shown = [];
    (state.letters || []).forEach(function (L, i) {
      if (!state.matches(L)) return;
      if (q && (L.letter + " " + (L.country || "")).toLowerCase().indexOf(q) < 0) return;
      shown.push(i);
    });
  }
  function firstLine(t) {
    var line = String(t || "").split(/\n/).map(function (s) {
      return s.trim();
    }).filter(Boolean)[0] || "";
    return line.length > 120 ? line.slice(0, 117) + "…" : line;
  }
  function draw() {
    var all = (state.letters || []).length, n = shown.length, from = page * PER_PAGE, to = Math.min(n, from + PER_PAGE);
    list.textContent = "";
    for (var i = from; i < to; i++) list.appendChild(row(shown[i], i));
    label.textContent = n ? from + 1 + "–" + to + " of " + n : "";
    prev.disabled = page === 0;
    next.disabled = to >= n;
    box.querySelector(".rl-nav").hidden = n <= PER_PAGE;
    tools.hidden = !all;
    // COPY: needs approval (the list view's lines)
    var said = !all
      ? state.status === "failed" ? "The archive could not be reached, so there are no letters to list." : "No letters can be read yet."
      : (state.total > all ? "Showing the newest " + fmt(all) + " of " + fmt(state.total) + " letters" : fmt(all) + (all === 1 ? " letter" : " letters")) + (n < all ? " · " + fmt(n) + " match" : "");
    // the line is a polite status: a screen reader hears it when a search or a filter changes it, not on every page
    if (count.textContent !== said) count.textContent = said;
    none.hidden = !all || n > 0;
    none.textContent = "No letter matches.";
  }
  function row(k, i) {
    var L = state.letters[k],
      li = document.createElement("li"),
      b = document.createElement("button"),
      num = document.createElement("span"),
      who = document.createElement("span"),
      meta = document.createElement("span"),
      line = document.createElement("span");
    b.type = "button";
    b.className = "rl-row";
    num.className = "rl-n";
    num.textContent = String(i + 1).padStart(3, "0");
    who.className = "rl-who";
    meta.className = "rl-meta";
    meta.textContent = state.letterMeta(k);
    line.className = "rl-line";
    line.textContent = firstLine(L.letter);
    who.appendChild(meta);
    who.appendChild(line);
    b.appendChild(num);
    b.appendChild(who);
    b.addEventListener("click", function () {
      state.openLetter(k);
    });
    li.appendChild(b);
    return li;
  }
  function go(step) {
    page += step;
    draw();
    var first = list.querySelector("button");
    if (first) first.focus();
  }
  prev.addEventListener("click", function () {
    go(-1);
  });
  next.addEventListener("click", function () {
    go(1);
  });
  var typing = 0;
  search.addEventListener("input", function () {
    clearTimeout(typing);
    typing = setTimeout(function () {
      query = search.value;
      page = 0;
      if (state) {
        pick();
        draw();
      }
    }, 150);
  });
  function options(sel, all, vals, name) {
    sel.textContent = "";
    [""].concat(vals).forEach(function (v) {
      var o = document.createElement("option");
      o.value = v;
      o.textContent = v ? name(v) : all;
      sel.appendChild(o);
    });
  }
  function filter() {
    state.setFilter({ country: fCountry.value, age: fAge.value });
  }
  fCountry.addEventListener("change", filter);
  fAge.addEventListener("change", filter);

  ToolView.on("archive", function (s) {
    state = s;
    document.querySelector(".room-hall").classList.add("is-ready");
    if (!s.ready) return;
    box.hidden = false;
    if (filled !== s.letters) {
      filled = s.letters;
      var c = {}, a = {};
      s.letters.forEach(function (L) {
        if (L.country) c[L.country] = 1;
        if (L.age_band) a[L.age_band] = 1;
      });
      // COPY: needs approval
      options(fCountry, "Every country", Object.keys(c).sort(), function (v) {
        return v;
      });
      options(fAge, "Every age", Object.keys(AGE).filter(function (b) {
        return a[b];
      }), function (v) {
        return AGE[v];
      });
    }
    fCountry.value = s.filter.country;
    fAge.value = s.filter.age;
    page = 0; // a new filter or new letters: back to the first page
    pick();
    draw();
  });
})();
