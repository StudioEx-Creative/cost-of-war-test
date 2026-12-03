/* ═══════════════════════════════════════════════════════════════════════
   THE COST OF WAR · THE ARCHIVE ("The Drop over the Field")
   ───────────────────────────────────────────────────────────────────────
   The last thing every visitor sees. The ground is S12's field: one faint
   point for each person killed in armed conflict in a year, and one brighter
   point. Over it lie sheets of paper, one for every person who has joined.
   While the section is pinned (6.4 screens of scroll, 5.6 on phones) the drop
   is told as one continuous camera move set by the scroll alone (js/archive/
   beats.js): S12's field from above, a line-drawn aircraft flying in with its
   ramp open, into its hold where the paper waits, out with the paper, down
   through it as it falls, at rest among it, and up again to S12's own frame,
   now with the paper on the field. Scrolling back plays it in reverse. Then the
   camera comes down among the sheets, and the reader walks at eye height and
   opens any bright sheet to read what a stranger told their government. This
   file is the plumbing (data, pin, reader, focus, the loop); the scene lives in
   js/archive/*.js, loaded on demand. A visitor who sent the form in this visit
   sees their own sheet leave the hold last (B5). Without GSAP or on a screen
   under 560 px tall there is no pin and the Archive opens settled, in reading mode.

   With reduced motion or ?static=1 nothing moves by itself: one composed still
   (S12's field from straight above with the sheets at rest on it, no aircraft)
   under the manifest and the ratio as text, the list of letters straight
   below, and "Enter the field": a still viewer that steps from sheet to sheet
   (Previous, Next) with a 200 ms cross-fade. Without 3D (no WebGL, or three.js
   not there within 15 s) the same still is drawn in 2D (js/archive/still.js)
   with the true number of sheets, above the list.

   HONESTY RULES (these are load-bearing, do not quietly relax them):
   · A sheet is only READABLE if that letter was opted in by its author AND
     cleared by a moderator. approved_letters() is the only source; there is
     no client path to an unapproved letter.
   · One sheet = one real person who joined (coalition_count, or room_stats
     when that is missing). Sheets drawn = that number, up to the device's cap;
     above the cap the screen says so ("Showing …"). No count is invented,
     multiplied, rounded up or animated past the true number.
   · There are no sample or placeholder sheets. With nobody yet, the field is
     empty and says so. When the archive cannot be reached, it says that.
   · Bright sheets carry an approved letter; dim sheets are people without a
     published letter. A dim sheet carries no words, invented or otherwise.
   · The visitor's own sheet exists only in their own browser, for this visit.
     Its words come only from what this browser kept of their own submission
     (localStorage "cow_subs") and are shown only to them, never sent anywhere.
     It never changes a count.
   · The deaths figure is DEATHS_PER_YEAR from js/data.js (through the story),
     the same figure S12 prints. It is never typed here.
   · The counter during the drop says ⌊people × landed / drawn⌋: it never runs
     ahead of the sheets that have landed (scrolled back, it goes down only as
     they lift again), and ends exactly on the number of people, never past it.
   · ?archiveSim=N (for the team's checks) invents numbers in this browser only,
     asks the database nothing, and says SIMULATION on every screen while it
     runs. It works only on a test address on the team's own machine, never on the live site (A.simFor).

   Three.js is lazy-loaded only when the Archive is a screen away (never in a
   browser without 3D, and given up after 15 s), kept private to the Archive
   (see loadThree), and the drawing loop stops whenever it is off screen. After
   60 s off screen its GPU memory is freed, and rebuilt on return at the same
   place in the shot.
   Sound is off by default: only a press on "Sound" makes any (js/archive/sound.js, made in the browser,
   no files), and it falls silent whenever the Archive is off screen. Measurements: js/archive/README.md.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  var $ = function (s) {
    return document.querySelector(s);
  };
  var section = $("#roomSection");
  if (!section) return;

  var THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js";
  var PARTS_V = "2026r-shot1"; // cache tag of the files in js/archive/
  // which aircraft crosses (brief §4 B2): 'ac130' (default) or 'c130', which leaves out the side guns.
  // js/config.js may say ARCHIVE_AIRCRAFT: 'c130'.
  var ARCHIVE_AIRCRAFT = "ac130";
  var AIRCRAFT = (window.COW_CONFIG && window.COW_CONFIG.ARCHIVE_AIRCRAFT) === "c130" ? "c130" : ARCHIVE_AIRCRAFT;
  var reduce =
    (window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) ||
    (location.search + location.hash).indexOf("static") > -1;
  var isMobile = window.matchMedia("(max-width: 760px)").matches;
  var A = (window.__archive = window.__archive || {});

  // ── ?archiveSim=N: a check for the team (brief §11 step 3). It fails closed: it works only on a test address
  //    on the team's own machine or local network (127.0.0.1, localhost, [::1], a name ending in .localhost or
  //    .test, or a private network address such as 192.168.x.x, so a phone on the same Wi-Fi can be measured),
  //    so it is off on the live site under any spelling of its address (studioex-creative.github.io, the same
  //    with a dot at the end, or any later domain), by this one test. ──
  var TEST_HOST = /^(?:127\.0\.0\.1|localhost|\[?::1\]?|[a-z0-9.-]+\.localhost|[a-z0-9.-]+\.test|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})$/;
  A.simFor = function (loc) {
    var host = loc ? String(loc.hostname || "").toLowerCase().replace(/\.+$/, "") : "";
    if (!TEST_HOST.test(host)) return null;
    var m = /[?&]archiveSim=(\d{1,7})(?!\d)/.exec("&" + String(loc.search || "").replace(/^\?/, "") + "&" + String(loc.hash || "").replace(/^#/, ""));
    return m ? Number(m[1]) : null;
  };
  var SIM = (function () { var m = /archiveSim-(\d{1,7})/.exec(location.hash); return m ? Number(m[1]) : 420; })(); /* preview copy only */

  // ── how many sheets a device draws before it costs more than it says (brief §8) ──
  function capFor() {
    var hc = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8, dpr = window.devicePixelRatio || 1;
    if (hc <= 4 || mem <= 4) return 800;
    if (isMobile) return 1500;
    if (dpr <= 2 && hc >= 8) return 8000;
    return 5000;
  }
  var CAP = capFor();

  // ── the Archive's lines from brief §13: each needs the client's approval before launch. The drop's
  //    lines (leaflets, carry, room, more) are kept here for the later steps that show them. ──
  var COPY = {
    leaflets: "In war, aircraft drop leaflets telling people what to do.", // COPY: needs approval
    carry: "These carry what people told their governments.", // COPY: needs approval
    none: "No one has written yet.", // COPY: needs approval
    first: "Yours is the first.", // COPY: needs approval
    room: "There is room in the archive for everyone.", // COPY: needs approval
    more: "More people have spoken than were lost last year.", // COPY: needs approval
    legend: "One sheet for every person who has joined. Bright sheets carry a letter you can read.", // COPY: needs approval (also in index.html)
    // after the deaths figure (design D2: S12 says "in the last year"; the brief said "last year")
    deaths: " people were killed in armed conflict in the last year.", // COPY: needs approval
    sim: "Simulation · ", // COPY: needs approval (team only)
    // the text alternative of the still drawn without 3D (like S12's alt), with the true numbers
    flatAlt: "A still of the Archive: the field of faint points from The Human Impact, one for each person killed in armed conflict in a year, and one brighter point.", // COPY: needs approval
  };
  A.COPY = COPY;

  var el = {
    hall: $(".room-hall"),
    stage: $("#roomStage"),
    canvas: $("#roomCanvas"),
    loading: $("#roomLoading"),
    glow: $("#roomGlow"),
    hint: $("#roomHint"),
    keys: $("#roomKeys"),
    mine: $("#roomMine"),
    mineTag: $("#roomMineTag"),
    aim: $("#roomAim"),
    reader: $("#roomReader"),
    readerX: $("#roomReaderX"),
    readerMeta: $("#roomReaderMeta"),
    readerBody: $("#roomReaderBody"),
    count: $("#roomCount"),
    showing: $("#roomShowing"),
    legend: $("#roomLegend"),
    state: $("#roomState"),
    retry: $("#roomRetry"),
    add: $("#roomAdd"),
    live: $("#roomLive"),
    pin: $(".room-pin"),
    sim: $("#roomSim"),
    nav: $("#roomNav"),
    filter: $("#roomFilter"),
    fCountry: $("#roomFilterCountry"),
    fAge: $("#roomFilterAge"),
    people: $("#rdPeople"),
    countries: $("#rdCountries"),
    letters: $("#rdLetters"),
    ages: $("#rdAges"),
    findings: $("#rdFindings"),
    // still mode (reduced motion, ?static=1) and the still drawn without 3D
    stillWords: $("#roomStill"),
    stillPeople: $("#rsPeople"),
    stillLetters: $("#rsLetters"),
    stillCountries: $("#rsCountries"),
    stillRatio: $("#rsRatio"),
    stillRatioS: $("#rsRatioS"),
    fade: $("#roomFade"),
    flat: $("#roomFlat"),
    flatCanvas: $("#roomFlatCanvas"),
    sound: $("#roomSound"),
  };

  // still mode (reduced motion, ?static=1): "overview" is the composed still, "field" the click-to-step viewer
  var sv = reduce ? "overview" : null;
  if (reduce && el.hall) el.hall.classList.add("is-still");

  var AGE_LABEL = {
    "under-18": "Under 18",
    "18-24": "18 – 24",
    "25-34": "25 – 34",
    "35-49": "35 – 49",
    "50-64": "50 – 64",
    "65-plus": "65 or over",
  };
  function fmt(n) {
    return Number(n || 0).toLocaleString("en-US");
  }

  // ─────────────────────────────────────────────────────────────────────
  //  DATA. The Archive asks the database itself, so it can tell "nobody yet"
  //  from "could not be reached". Only these four read-only calls.
  // ─────────────────────────────────────────────────────────────────────
  var room = { status: "idle", people: 0, letters: [], stats: null, ages: [], countries: 0, total: 0, filter: { country: "", age: "" } };
  var dataP = null;

  function rpc(name, args) {
    return new Promise(function (res, rej) {
      var late = setTimeout(function () {
        rej(new Error(name + " did not answer within 4 s"));
      }, 4000);
      Promise.resolve(window.__cowClient.rpc(name, args)).then(
        function (r) {
          clearTimeout(late);
          if (!r || r.error) rej(new Error(name + ": " + ((r && r.error && r.error.message) || "no answer")));
          else res(r.data);
        },
        function (e) {
          clearTimeout(late);
          rej(e);
        },
      );
    });
  }
  function settle(p) {
    return p.then(
      function (v) {
        return { ok: true, v: v };
      },
      function (e) {
        return { ok: false, e: e };
      },
    );
  }
  // the simulation's numbers: N people, three in ten of them with a "letter" that says what it is (at most 600)
  function simRoom(n) {
    var k = Math.min(600, Math.floor(n * 0.3)), letters = [];
    for (var i = 0; i < k; i++) letters.push({ letter: "SIMULATION · no real letter", country: "SIMULATION", age_band: "", created_at: null }); // COPY: needs approval (team only)
    return { people: n, letters: letters, stats: null, ages: [], sim: true };
  }
  function fetchRoom() {
    if (SIM !== null) return Promise.resolve(simRoom(SIM)); // nothing is asked of the database
    var cfg = window.COW_CONFIG || {};
    if (!window.__cowClient) {
      // no backend set up at all (the safe preview, a local copy): nobody has joined here
      if (!cfg.SUPABASE_URL) return Promise.resolve({ people: 0, letters: [], stats: null, ages: [] });
      return Promise.reject(new Error("the database library did not load"));
    }
    return Promise.all([
      settle(rpc("coalition_count")),
      settle(rpc("approved_letters", { p_limit: 600 })),
      settle(rpc("room_stats")),
      settle(rpc("age_tally")),
    ]).then(function (r) {
      var stats = r[2].ok && r[2].v && typeof r[2].v === "object" ? r[2].v : null;
      if (!stats) console.warn("[archive] room_stats unavailable (" + (r[2].ok ? "it answered null" : r[2].e.message) + "): people from coalition_count, countries from the letters");
      var count = r[0].ok && isFinite(Number(r[0].v)) && r[0].v !== null ? Number(r[0].v) : stats && isFinite(Number(stats.people)) ? Number(stats.people) : null;
      if (count === null) throw new Error("no count of people: " + (r[0].ok ? "coalition_count answered " + r[0].v : r[0].e.message));
      if (!r[1].ok) throw new Error("no letters: " + r[1].e.message);
      return { people: count, letters: Array.isArray(r[1].v) ? r[1].v : [], stats: stats, ages: r[3].ok && Array.isArray(r[3].v) ? r[3].v : [] };
    });
  }
  function loadData() {
    if (dataP) return dataP;
    room.status = "loading";
    paintWords();
    dataP = fetchRoom().then(
      function (d) {
        room.letters = d.letters.filter(function (L) {
          return L && typeof L.letter === "string";
        });
        room.stats = d.stats;
        room.ages = d.ages;
        // never fewer people than the letters they wrote
        room.people = Math.max(Math.floor(d.people) || 0, room.letters.length);
        room.total = Math.max((d.stats && Number(d.stats.letters)) || 0, room.letters.length);
        if (d.sim) room.countries = 0;
        else if (d.stats && isFinite(Number(d.stats.countries))) room.countries = Number(d.stats.countries);
        else {
          var seen = {};
          room.letters.forEach(function (L) {
            if (L.country && L.country !== "Unknown") seen[L.country] = 1;
          });
          room.countries = Object.keys(seen).length;
        }
        room.status = "ready";
        dataDone();
      },
      function (err) {
        console.warn("[archive] the archive could not be reached:", err && err.message);
        room.status = "failed";
        room.people = 0;
        room.letters = [];
        dataDone();
      },
    );
    return dataP;
  }
  function retry() {
    dataP = null;
    room.status = "idle";
    clearSheets();
    if (flat) flat.lay = null;
    loadData();
  }
  function dataDone() {
    paintData();
    paintWords();
    paintStill();
    paintFlat();
    paintBar();
    fillFilter();
    tell();
    if (S && !S.lay) placeSheets();
    settleLoading();
  }
  function sheetsDrawn() {
    return Math.min(room.people, CAP);
  }

  // the words over the field
  function paintWords() {
    var st = room.status, n = room.people, mine = own.on;
    if (el.count) el.count.textContent = st === "ready" ? fmt(n) : "—";
    if (el.showing) {
      el.showing.hidden = !(st === "ready" && n > CAP);
      // COPY: needs approval
      if (!el.showing.hidden) el.showing.textContent = "Showing " + fmt(CAP) + " sheets · " + fmt(n) + " people have joined · every one is counted";
      var bs = $("#rbShowing");
      if (bs) bs.textContent = el.showing.hidden ? "" : el.showing.textContent;
    }
    el.hall.classList.toggle("is-failed", st === "failed");
    var line = "";
    if (st === "failed") {
      // COPY: needs approval ("Your letter is safe." only when this browser holds the visitor's letter)
      line = "The archive could not be reached." + (ownWords() ? " Your letter is safe." : "");
    } else if (st === "ready" && n === 0) {
      line = mine ? COPY.first : COPY.none;
    }
    if (el.state) {
      el.state.textContent = line;
      el.state.hidden = !line;
    }
    if (el.retry) el.retry.hidden = st !== "failed";
    if (el.add) el.add.hidden = mine || st === "idle";
    if (el.legend) el.legend.hidden = st === "failed";
    paintMineTag();
    stageLabel();
  }
  // the field's label for screen readers, from the true numbers (it never says sheets are there when none are)
  function stageLabel() {
    if (!el.stage || !el.stage.hasAttribute("role")) return; // without 3D the field is not a stop at all
    var st = room.status, n = room.people, k = room.letters.length, drawn = sheetsDrawn();
    // COPY: needs approval (the field's label for screen readers)
    var t = "The Archive. The field of faint points from The Human Impact, one for each person killed in armed conflict in a year, and one brighter point.";
    if (st === "failed") t += " The archive could not be reached, so no sheets are shown.";
    else if (st === "ready") {
      if (!n) t += own.on ? " Yours is the first sheet of paper to fall onto it, marked in blue." : " No sheets fall onto it yet: nobody has joined.";
      else {
        t +=
          n > drawn ? " This device shows " + fmt(drawn) + " sheets of paper falling onto it, for the " + fmt(n) + " people who have joined" : n === 1 ? " One sheet of paper falls onto it, for the one person who has joined" : " " + fmt(n) + " sheets of paper fall onto it, one for every person who has joined";
        t += k ? (k === 1 ? ". One is bright and carries a letter you can read." : ". " + fmt(Math.min(k, drawn)) + " are bright and carry a letter you can read.") : ". None carries a letter that can be read yet.";
        if (own.on) t += " Your own sheet lands near the middle, marked in blue.";
      }
    }
    if (SIM !== null) t = COPY.sim + t;
    if (el.stage.getAttribute("aria-label") !== t) el.stage.setAttribute("aria-label", t);
  }
  // the manifest and the ratio as text, for the still (reduced motion, ?static=1) and the Archive without 3D
  function paintStill() {
    if (!el.stillWords) return;
    var on = (reduce || el.hall.classList.contains("no-3d")) && room.status === "ready" && !!A.deaths;
    el.stillWords.hidden = !on;
    if (!on) return;
    var n = room.people, dl = A.deaths();
    el.stillPeople.textContent = fmt(n);
    el.stillLetters.textContent = fmt(room.total);
    el.stillCountries.textContent = fmt(room.countries);
    // COPY: needs approval (the ratio line, as in B6, from the true numbers)
    el.stillRatio.textContent = !n ? "" : n > dl ? COPY.more : fmt(n) + (n === 1 ? " person.\n" : " people.\n") + fmt(dl) + " lives.";
    el.stillRatio.hidden = !n;
    el.stillRatioS.textContent = COPY.room;
  }
  // one spoken summary, once the numbers are final (never on every change)
  var told = false;
  function tell() {
    if (!el.live || room.status !== "ready" || told) return;
    told = true;
    // COPY: needs approval
    el.live.textContent = (SIM !== null ? COPY.sim : "") + fmt(room.people) + (room.people === 1 ? " person has" : " people have") + " joined. " + fmt(room.letters.length) + (room.letters.length === 1 ? " letter" : " letters") + " can be read.";
  }

  // the two appendix cards: who is writing, and what the archive says
  function paintData() {
    var s = room.stats || {};
    var ok = room.status === "ready";
    if (el.people) el.people.textContent = ok ? fmt(room.people) : "—";
    if (el.countries) el.countries.textContent = ok ? fmt(room.countries) : "—";
    if (el.letters) el.letters.textContent = ok ? fmt(room.total) : "—";

    if (el.ages) {
      var total = room.ages.reduce(function (a, r) {
        return a + Number(r.people || 0);
      }, 0);
      if (!total) {
        el.ages.innerHTML =
          '<div class="rd-empty">No age data yet — it is optional, and ' +
          "shown here only once people have given it.</div>";
      } else {
        el.ages.innerHTML = room.ages
          .map(function (r) {
            var pct = Math.round((100 * Number(r.people)) / total);
            return (
              '<div class="rd-age"><span class="rd-age-l">' +
              (AGE_LABEL[r.band] || String(r.band).replace(/[<>&]/g, "")) +
              '</span><span class="rd-age-bar"><i style="width:' +
              pct +
              '%"></i></span><span class="rd-age-n">' +
              pct +
              "%</span></div>"
            );
          })
          .join("");
      }
    }

    // ── what the archive says — derived only from real submissions ──
    if (el.findings) {
      var out = [];
      var names = typeof issueData !== "undefined" ? issueData : null;
      if (s.top_first_choice != null && names && names[s.top_first_choice]) {
        out.push(
          "<b>" +
            (Number(s.top_first_share) || 0) +
            "%</b> put <b>" +
            names[s.top_first_choice].name +
            "</b> first — the most common opening priority.",
        );
      }
      if (s.tax_to_war_total > 0) {
        out.push(
          "Together, the people here pay <b>$" +
            fmt(Math.round(s.tax_to_war_total)) +
            "</b> a year toward militaries, from " +
            fmt(s.tax_people) +
            " who checked.",
        );
      }
      if (s.countries > 1) {
        out.push(
          "Letters have come from <b>" +
            fmt(s.countries) +
            "</b> countries. Every one of them spends more on its military than on this.",
        );
      }
      if (room.people > 0 && s.first_at) {
        out.push(
          "The first letter was written on <b>" +
            new Date(s.first_at).toLocaleDateString(undefined, {
              day: "numeric",
              month: "long",
              year: "numeric",
            }) +
            "</b>.",
        );
      }
      el.findings.innerHTML = out.length
        ? out
            .map(function (t) {
              return "<li>" + t + "</li>";
            })
            .join("")
        : '<li class="rd-empty">' +
          (room.status === "failed" ? "The archive could not be reached, so there are no findings to show." : "The archive is still empty. These findings are written from real submissions only, so they appear as people take part.") +
          "</li>";
    }
    emit();
  }

  // for js/tools/h6.js (the list view). letters holds approved letters only (see the honesty rules above).
  function emit() {
    if (!window.ToolView) return;
    window.ToolView.update("archive", {
      ready: room.status === "ready" || room.status === "failed",
      status: room.status,
      sample: false,
      sim: SIM !== null,
      people: room.people,
      total: room.total,
      stats: room.stats,
      ages: room.ages,
      letters: room.letters,
      filter: room.filter,
      matches: letterMatches,
      setFilter: setFilter,
      openLetter: function (i) {
        openReader({ letter: room.letters[i] });
      },
      letterMeta: function (i) {
        return letterMeta(room.letters[i]);
      },
    });
  }

  // ─────────────────────────────────────────────────────────────────────
  //  FILTERS (country, age band): shared by the field and the list view.
  //  In the field a sheet that does not match is dimmed to 15%, and the
  //  path is routed through the bright sheets that do.
  // ─────────────────────────────────────────────────────────────────────
  function letterMatches(L) {
    var f = room.filter;
    return !!L && (!f.country || L.country === f.country) && (!f.age || L.age_band === f.age);
  }
  function filtering() {
    return !!(room.filter.country || room.filter.age);
  }
  function sheetMatches(i) {
    var k = S && S.lay ? S.lay.letter[i] : -1;
    return k >= 0 ? letterMatches(room.letters[k]) : !filtering();
  }
  function setFilter(f) {
    room.filter = { country: (f && f.country) || "", age: (f && f.age) || "" };
    if (el.fCountry) el.fCountry.value = room.filter.country;
    if (el.fAge) el.fAge.value = room.filter.age;
    if (S && S.sheets) {
      A.setMatch(S.sheets, S.lay, sheetMatches);
      S.R.route(true);
      aimSoon();
    }
    paintBar();
    emit();
  }
  function fillFilter() {
    if (!el.fCountry || !el.fAge) return;
    var c = {}, a = {};
    room.letters.forEach(function (L) {
      if (L.country) c[L.country] = 1;
      if (L.age_band) a[L.age_band] = 1;
    });
    function opts(sel, all, list, label) {
      sel.textContent = "";
      [["", all]].concat(list.map(function (v) {
        return [v, label ? label(v) : v];
      })).forEach(function (o) {
        var op = document.createElement("option");
        op.value = o[0];
        op.textContent = o[1];
        sel.appendChild(op);
      });
    }
    // COPY: needs approval
    opts(el.fCountry, "Every country", Object.keys(c).sort(), null);
    opts(el.fAge, "Every age", Object.keys(AGE_LABEL).filter(function (b) {
      return a[b];
    }), function (b) {
      return AGE_LABEL[b];
    });
    el.fCountry.value = room.filter.country;
    el.fAge.value = room.filter.age;
  }
  if (el.fCountry)
    el.fCountry.addEventListener("change", function () {
      setFilter({ country: el.fCountry.value, age: room.filter.age });
    });
  if (el.fAge)
    el.fAge.addEventListener("change", function () {
      setFilter({ country: room.filter.country, age: el.fAge.value });
    });

  // ─────────────────────────────────────────────────────────────────────
  //  THE SCENE: renderer, camera, the field, the sheets, the beam.
  //  Four draw calls at most (the aircraft, a later step, is the fourth).
  // ─────────────────────────────────────────────────────────────────────
  var S = null; // the built scene
  var running = false;

  function stageSize() {
    return { w: el.stage.clientWidth || 900, h: el.stage.clientHeight || 600 };
  }
  function build(THREE, f) {
    var z = stageSize();
    THREE.ColorManagement.enabled = false; // colours here are the page's own, as written
    // Smoothed edges (multisampling) only on a screen of ordinary density: at 2× (a Retina laptop) the pixels are
    // already fine enough, and multisampling there would hold about 120 MB more of graphics memory (performance
    // pass, js/archive/README.md). Phones never had it.
    var renderer = new THREE.WebGLRenderer({ canvas: el.canvas, antialias: !isMobile && (window.devicePixelRatio || 1) < 1.5, alpha: false, powerPreference: "high-performance" });
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setClearColor(0x0a0a0a, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(z.w, z.h, false);
    var camera = new THREE.PerspectiveCamera(50, z.w / z.h, 0.1, 240);
    S = { THREE: THREE, renderer: renderer, scene: new THREE.Scene(), camera: camera, field: f, lay: null, sheets: null, beam: null, v: new THREE.Vector3(), t0: performance.now() };
    S.dpr = renderer.getPixelRatio();
    S.fieldMesh = A.fieldMesh(THREE, f, S.dpr);
    if (pin) S.fieldMesh.material.uniforms.uFade.value = prog >= A.SHOT.k1 ? 1 : 0; // K0 is black
    S.scene.add(S.fieldMesh);
    S.X = { lay: null, L: { x: f.xz[0], z: f.xz[1] }, reduce: reduce, phone: isMobile, match: sheetMatches, changed: changed };
    S.R = A.reading(S.X);
    S.R.route();
    A.bindReading({
      stage: el.stage,
      R: S.R,
      phone: isMobile,
      open: openAimed,
      pick: pick,
      aim: aimSoon,
      active: function () {
        return reading() && sv !== "overview";
      },
      enter: function () {
        if (sv) enterField();
        else toReading();
      },
      still: function () {
        return !!sv;
      },
      move: crossFade,
    });
    S.lines = A.lines(THREE, AIRCRAFT, isMobile);
    S.scene.add(S.lines.mesh);
    if (pin) S.B = A.beats(beatsFor(f));
    q = prog; // the shot starts where the scroll is
    if (room.status === "ready" || room.status === "failed") placeSheets();
    paintStill();
  }
  function beatsFor(f) {
    return {
      f: f,
      phone: isMobile,
      dpr: S.dpr,
      copy: COPY,
      sim: SIM !== null,
      deaths: A.deaths(),
      el: { file: $(".rb-file"), manifest: $("#rbManifest"), deaths: $("#rbDeaths"), leaflets: $("#rbLeaflets"), carry: $("#rbCarry"), none: $("#rbNone"), count: $("#rbCount"), countN: $("#rbCountN"), ratio: $("#rbRatio"), ratioD: $("#rbRatioD"), ratioS: $("#rbRatioS"), add: $("#rbAdd") },
      people: function () {
        return room.people;
      },
      status: function () {
        return room.status;
      },
      total: function () {
        return room.total;
      },
      countries: function () {
        return room.countries;
      },
      lay: function () {
        return S.lay;
      },
      sheets: function () {
        return S.sheets;
      },
      fieldMesh: function () {
        return S.fieldMesh;
      },
      lines: function () {
        return S.lines;
      },
      readCam: function () {
        return S.R.cam();
      },
      glow: function (op) {
        if (el.glow) el.glow.style.opacity = op * (1 - dipK);
      },
      px: stageSize,
      mineOn: function () {
        return own.on;
      },
      pinNear: function () {
        return el.pin.getBoundingClientRect().top < window.innerHeight * 0.35;
      },
    };
  }

  // the sheets, once the numbers are in
  function placeSheets() {
    if (!S || room.status !== "ready") return;
    var drawn = sheetsDrawn();
    S.lay = A.layout(S.field, drawn, Math.min(room.letters.length, drawn));
    S.X.lay = S.lay;
    // under every letter the field's point brightens by 15%
    var aA = S.fieldMesh.geometry.getAttribute("aA");
    for (var i = 0; i < S.lay.n; i++) if (S.lay.letter[i] >= 0 && S.lay.pt[i] > 0) aA.array[S.lay.pt[i]] = Math.min(1, S.field.al[S.lay.pt[i]] * 1.15);
    aA.needsUpdate = true;
    addSheetMeshes();
    if (S.B) S.B.laid();
    S.R.reset();
    S.R.route();
    paintBar();
    aimSoon();
    changed();
  }
  function addSheetMeshes() {
    var THREE = S.THREE;
    S.sheets = A.sheetMesh(THREE, S.lay, mineKind());
    S.sheets.material.uniforms.uWobble.value = reduce ? 0 : 1;
    // near the lens (js/archive/README.md): fading from 3.0 units, gone within 0.7 (a phone 3.4, 1.0), for about 40
    // sheets (12); the rest fade from further out, and further still above 2,000 sheets to keep the camera's path open
    var far = S.lay.n > 2000 ? 1 : 0;
    S.sheets.material.uniforms.uLens.value.set(isMobile ? 3.4 : 3, isMobile ? 1 : 0.7, (isMobile ? 4.2 : 3.8) + far, (isMobile ? 3.4 : 3) + far);
    S.sheets.material.uniforms.uKeep.value = Math.min(1, (isMobile ? 12 : 40) / Math.max(1, S.lay.n));
    A.setMatch(S.sheets, S.lay, sheetMatches);
    S.scene.add(S.sheets);
    S.beam = A.beamMesh(THREE, S.lay.mine);
    S.beam.visible = false;
    S.scene.add(S.beam);
  }
  // the visitor's own sheet lies on the field (no drop, or B5 has landed it): its tag can show
  function mineDown() {
    return !S || !S.B || S.B.mineDown(q);
  }
  function clearSheets() {
    if (!S || !S.lay) return;
    [S.sheets, S.beam].forEach(function (m) {
      if (!m) return;
      S.scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
      if (m.fade) m.fade.material.dispose(); // the sheets' second pass (the fading ones)
    });
    var aA = S.fieldMesh.geometry.getAttribute("aA");
    aA.array.set(S.field.al.subarray(0, aA.count));
    aA.needsUpdate = true;
    S.sheets = S.beam = S.lay = S.X.lay = null;
    if (S.B) S.B.laid();
    aimed = null;
    S.R.route(true);
    paintBar();
    changed();
  }

  function resize() {
    if (!S) return;
    var z = stageSize();
    S.camera.aspect = z.w / z.h;
    S.camera.updateProjectionMatrix();
    S.renderer.setSize(z.w, z.h, false);
    if (S.B) S.B.resize();
    q = prog; // a new shape of screen: the shot is simply where the scroll is
    aimSoon();
    changed();
  }

  // reading mode: no pin, or the shot shown to its end
  function reading() {
    return !S || !S.B || q >= 0.995;
  }
  // the camera: a fixed view for checks, the still's (S12's frame), reading mode's, or the shot's at q
  var OVERHEAD = { x: 0, y: 40, z: 0, yaw: 0, pitch: -Math.PI / 2 };
  function applyCam() {
    var fov = 50;
    if (S.fixedView) S.fixedView(S.camera);
    else if (sv === "overview") A.setCam(S.camera, OVERHEAD);
    else if (reading()) S.R.apply(S.camera);
    else {
      var c = S.B.pose() || OVERHEAD;
      A.setCam(S.camera, c);
      fov = c.fov || 50;
    }
    if (S.camera.fov !== fov) {
      S.camera.fov = fov;
      S.camera.updateProjectionMatrix();
    }
  }
  var shownMode = null;
  function modes() {
    var r = reading(), k = (r ? "r" : "b") + (loadedReady ? 1 : 0);
    if (S && S.beam) {
      // B5: the beam comes up over the spot as the visitor's sheet begins to fall
      var g = own.on && own.letter ? (S.B ? S.B.mineGlow(q) : 1) : 0;
      S.beam.visible = g > 0;
      S.beam.material.uniforms.uOn.value = g;
    }
    if (k === shownMode) return;
    shownMode = k;
    el.hall.classList.toggle("is-reading", r && loadedReady);
    el.hall.classList.toggle("is-beats", !!(S && S.B) && !r);
    if (r) aimSoon();
  }
  function draw(now) {
    if (!S || S.disposed) return;
    if (S.B) {
      if (!running) q = prog; // nothing to ease with: the shot is where the scroll is
      S.B.apply(q, now || performance.now());
    } else if (sv && S.fieldMesh) {
      // the still: S12's own frame (no haze, no edge fade); the viewer stands in the field as reading mode does
      S.fieldMesh.material.uniforms.uFog.value = sv === "overview" ? 0 : 0.022;
      S.fieldMesh.material.uniforms.uEdge.value = sv === "overview" ? 0 : 9;
    }
    modes();
    if (S.bare) [S.sheets, S.beam, S.lines.mesh].forEach(function (m) {
      if (m) m.visible = false;
    });
    applyCam();
    S.renderer.render(S.scene, S.camera);
    overlays();
  }
  // something changed: with the loop running the next frame shows it, otherwise draw one now
  function changed() {
    if (!S) return;
    if (!running) draw();
  }
  // ── the shown share of the pin (q). The scroll sets prog; q follows it, eased over about 0.12 s, never faster than
  //    the shot allows over the frame (js/archive/beats.js: B.reach), so a slow scroll plays like film. When it falls
  //    behind, those limits are raised, so however far behind, it catches up within about 4.5 s. It has no clock of
  //    its own: once it has caught up, the scroll alone sets the frame. A jump (Enter or Tab to reading mode, Replay) dips through the
  //    ground colour instead: 200 ms out, then q is set, 300 ms back in. ──
  var q = 0, dip = null, dipK = 0;
  function follow(dt, now) {
    if (dip) {
      var t = now - dip.t0;
      if (t < 200) dipK = t / 200;
      else {
        if (!dip.done) {
          dip.done = true;
          q = prog;
        }
        dipK = Math.max(0, 1 - (t - 200) / 300);
        if (t >= 500) dip = null;
      }
      el.canvas.style.opacity = String(Math.round((1 - dipK) * 1000) / 1000);
      if (!dip || !dip.done) return;
    }
    var gap = prog - q;
    // (just built, the shot starts where the scroll is: see leap() for the browser putting the page back)
    if (Math.abs(gap) < 1e-5) {
      q = prog;
      return;
    }
    var step = gap * (1 - Math.exp(-dt / 0.12)), need = S.B.timeTo(q, prog), lim = S.B.reach(q, Math.max(1, need / 0.6) * dt, gap > 0);
    q = gap > 0 ? Math.min(q + step, lim) : Math.max(q + step, lim);
  }
  function dipTo() {
    if (!running || !S || !S.B) return void (q = prog);
    dip = { t0: performance.now(), done: false };
  }
  var last = 0, wasMoving = false;
  function frame(now) {
    if (!running) return;
    var t0 = performance.now();
    var dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (S.B) follow(dt, now);
    if (snd && snd.ctl) snd.ctl.update(S.B ? { air: S.B.airX, close: S.B.close, gust: S.B.gust, fall: S.B.fall, landed: S.B.now ? S.B.now.landed : 0 } : { air: null, landed: 0 }, dt);
    if (pin) wholePixel();
    var moving = reading() && S.R.tick(dt);
    // (A.freeze: only the checks hold the faint stir of the resting sheets, to compare frames)
    if (S.sheets) S.sheets.material.uniforms.uTime.value = A.freeze ? 0 : (now - S.t0) / 1000;
    draw(now);
    if (wasMoving && !moving) aim(true); // the camera has come to rest: ring the sheet now nearest the centre
    wasMoving = moving;
    // what a frame costs this page's own script (for the performance pass; the graphics card's share is not in it)
    S.cost = S.cost ? S.cost * 0.95 + (performance.now() - t0) * 0.05 : performance.now() - t0;
    requestAnimationFrame(frame);
  }
  function start() {
    clearTimeout(freeLater);
    if (!S) return;
    if (S.disposed) rebuild();
    soundNow(true);
    if (running || reduce) return changed();
    q = prog; // back on screen: the shot is where the scroll is
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  var freeLater = 0;
  function stop() {
    running = false;
    soundNow(false);
    clearTimeout(freeLater);
    freeLater = setTimeout(dispose, A.FREE_MS || 60000); // (A.FREE_MS: only the checks shorten the wait)
  }
  // 60 s away: give the GPU memory back. The numbers and positions stay, so the return is instant and settled.
  function dispose() {
    if (!S || S.disposed || running) return;
    [S.fieldMesh, S.sheets, S.beam].forEach(function (m) {
      if (!m) return;
      S.scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
      if (m.fade) m.fade.material.dispose(); // the sheets' second pass (the fading ones)
    });
    S.scene.remove(S.lines.mesh);
    S.lines.dispose();
    S.renderer.renderLists.dispose();
    S.disposed = true;
  }
  function rebuild() {
    S.disposed = false;
    var keep = S.fieldMesh.geometry.getAttribute("aA").array;
    S.fieldMesh = A.fieldMesh(S.THREE, S.field, S.dpr);
    S.fieldMesh.geometry.getAttribute("aA").array.set(keep);
    S.scene.add(S.fieldMesh);
    // the shot is a function of the scroll, so what comes back is the same frame as before
    S.lines = A.lines(S.THREE, AIRCRAFT, isMobile);
    S.scene.add(S.lines.mesh);
    if (S.lay) addSheetMeshes();
    if (S.B) S.B.laid();
    q = prog;
  }

  // ─────────────────────────────────────────────────────────────────────
  //  WHAT SITS OVER THE CANVAS: the ring (the Archive's focus ring, on the sheet
  //  Enter would open), the visitor's tag, and the glow round the one point.
  // ─────────────────────────────────────────────────────────────────────
  var aimed = null; // { i } a sheet, or { mine: true }
  function onStage(x, y, z) {
    var v = S.v.set(x, y, z).project(S.camera), sz = stageSize();
    return { x: ((v.x + 1) / 2) * sz.w, y: ((1 - v.y) / 2) * sz.h, z: v.z, w: sz.w, h: sz.h };
  }
  function aimSoon() {
    aim(true);
  }
  // choose: pick the sheet nearest the aim point afresh (bright sheets that match first, and the visitor's own)
  function aim(choose) {
    if (!S || !el.aim) return;
    applyCam();
    if (choose) {
      aimed = null;
      var sz = stageSize(), ax = sz.w / 2, ay = S.R.aimY(sz.h, S.camera.fov), best = 1e9, dimBest = 1e9, dim = null, lay = S.lay;
      var score = function (x, z) {
        var q = onStage(x, 0.02, z);
        if (q.z >= 1 || q.z <= -1 || q.x < 0 || q.x > q.w || q.y < 0 || q.y > q.h) return 1e9;
        return Math.hypot(q.x - ax, q.y - ay);
      };
      if (lay) {
        for (var i = 0; i < lay.n; i++) {
          var s = score(lay.x[i], lay.z[i]);
          if (s >= 1e9) continue;
          if (lay.letter[i] >= 0 && sheetMatches(i)) {
            if (s < best) {
              best = s;
              aimed = { i: i };
            }
          } else if (s < dimBest) {
            dimBest = s;
            dim = { i: i };
          }
        }
        if (own.on) {
          var m = score(lay.mine.x, lay.mine.z);
          if (m < best) {
            best = m;
            aimed = { mine: true };
          }
        }
      }
      if (!aimed) aimed = dim;
      paintBar();
    }
    ring();
  }
  function ring() {
    if (!aimed || !S || !S.lay || !reading() || sv === "overview") {
      if (el.aim) el.aim.hidden = true;
      return;
    }
    var p = aimed.mine ? S.lay.mine : { x: S.lay.x[aimed.i], z: S.lay.z[aimed.i], yaw: S.lay.yaw[aimed.i] };
    var c = A.corners(p.x, p.z, p.yaw), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, off = false;
    c.forEach(function (k) {
      var q = onStage(k[0], k[1], k[2]);
      if (q.z >= 1) off = true;
      x0 = Math.min(x0, q.x);
      y0 = Math.min(y0, q.y);
      x1 = Math.max(x1, q.x);
      y1 = Math.max(y1, q.y);
    });
    if (off) {
      el.aim.hidden = true;
      return;
    }
    el.aim.style.width = Math.max(14, x1 - x0) + 10 + "px";
    el.aim.style.height = Math.max(14, y1 - y0) + 10 + "px";
    el.aim.style.transform = "translate3d(" + (x0 - 5).toFixed(1) + "px," + (y0 - 5).toFixed(1) + "px,0)";
    el.aim.hidden = false;
  }
  function overlays() {
    ring();
    placeMine();
    placeGlow();
  }
  function placeGlow() {
    if (!el.glow) return;
    var L = { x: S.field.xz[0], z: S.field.xz[1] }, g = S.field.glow;
    var c = onStage(L.x, 0, L.z);
    if (c.z >= 1 || c.z <= -1) {
      el.glow.hidden = true;
      return;
    }
    var a = onStage(L.x + g, 0, L.z), b = onStage(L.x, 0, L.z + g), e = onStage(L.x, 0, L.z - g);
    var rx = Math.abs(a.x - c.x), ry = Math.max(Math.abs(b.y - c.y), e.z < 1 ? Math.abs(e.y - c.y) : 0);
    el.glow.hidden = false;
    el.glow.style.width = (2 * rx).toFixed(1) + "px";
    el.glow.style.height = (2 * Math.max(2, ry)).toFixed(1) + "px";
    el.glow.style.transform = "translate3d(" + (c.x - rx).toFixed(1) + "px," + (c.y - Math.max(2, ry)).toFixed(1) + "px,0)";
  }

  // ─────────────────────────────────────────────────────────────────────
  //  THE VISITOR'S OWN SHEET. Exists only for someone who sent the form in
  //  this visit (D4 default: a dim "Yours" sheet without a letter; with the
  //  letter opt-in, the white border, the blue corner and the beam). It lies in
  //  the clear spot kept for it, and is never one of the counted sheets.
  // ─────────────────────────────────────────────────────────────────────
  var own = { on: false, letter: false };
  if (window.ToolView)
    window.ToolView.on("coalition", function (s) {
      if (s && s.submitted && !own.on) {
        own.on = true;
        own.letter = !!s.letterOptIn;
        if (S && S.sheets) A.setMine(S.sheets, mineKind());
        if (S && S.B && S.lay) S.B.laid(); // B5: their sheet is in the hold from now on, the last to leave
        paintWords();
        paintFlat();
        paintBar();
        changed();
      }
    });
  function mineKind() {
    return own.on ? (own.letter ? 1 : 2) : 0;
  }
  // what this browser kept of the visitor's own letter, from this visit only. Read, never sent.
  function ownWords() {
    if (!own.on || !own.letter) return "";
    try {
      var a = JSON.parse(localStorage.getItem("cow_subs") || "[]"), t0 = Math.floor(performance.timeOrigin || Date.now() - performance.now());
      for (var i = a.length - 1; i >= 0; i--) if (a[i] && a[i].ts >= t0) return typeof a[i].letter === "string" ? a[i].letter : "";
    } catch (e) {}
    return "";
  }
  function paintMineTag() {
    if (!el.mineTag) return;
    // COPY: needs approval
    el.mineTag.textContent = own.letter ? "Yours · pending review" : "Yours";
  }
  function placeMine() {
    if (!el.mine) return;
    // B5: while the visitor's sheet falls, its tag rides with it
    var fly = own.on && S && S.B && S.lay && S.sheets ? S.B.mineFlight(q) : null;
    if (!own.on || !S || !S.lay || !S.sheets || (!fly && !mineDown())) {
      el.mine.hidden = true;
      return;
    }
    // the tag hangs on its thread above the sheet's top edge as it appears on screen
    var m = S.lay.mine, a, top;
    if (fly) {
      a = onStage(fly.x, fly.y, fly.z);
      top = a.y - 0.2 * Math.abs(onStage(fly.x, fly.y + 1, fly.z).y - a.y);
    } else {
      a = onStage(m.x, 0.02, m.z);
      top = a.y;
      A.corners(m.x, m.z, m.yaw).forEach(function (k) {
        top = Math.min(top, onStage(k[0], k[1], k[2]).y);
      });
    }
    // the sheet itself must be on screen (not just off an edge) for its tag to show
    var seen = a.z < 1 && a.z > -1 && a.x > 4 && a.x < a.w - 4 && a.y > 0 && a.y < a.h + 40;
    el.mine.hidden = false;
    // the tag stays inside the stage (its thread still drops to the sheet), and steps back wherever it would
    // run into the words, the bar or an open card
    var tw = el.mineTag.offsetWidth, th = el.mineTag.offsetHeight, left = a.x - tw / 2, l2 = Math.max(8, Math.min(a.w - 8 - tw, left));
    el.mineTag.style.marginLeft = Math.round(l2 - left) + "px";
    if (seen && tw) {
      var sr = el.stage.getBoundingClientRect(), tag = { x0: sr.left + l2, x1: sr.left + l2 + tw, y1: sr.top + top - 40, y0: sr.top + top - 40 - th };
      tag.y1 = Math.max(tag.y1, sr.top + top - 8); // the thread too
      if (S.B && !reading() && tag.y0 < sr.top + 0.15 * a.h) seen = false; // not up under the file line or the label
      var blocks = section.querySelectorAll(".room-head, .room-nav, .rd-card.is-open, .room-filter:not([hidden])");
      for (var bi = 0; bi < blocks.length && seen; bi++) {
        var bs = getComputedStyle(blocks[bi]);
        if (bs.visibility !== "visible" || +bs.opacity < 0.05) continue;
        var br = blocks[bi].getBoundingClientRect();
        if (br.width && tag.x0 < br.right + 6 && tag.x1 > br.left - 6 && tag.y0 < br.bottom + 6 && tag.y1 > br.top - 6) seen = false;
      }
    }
    // while the ratio (K10–K11) is up, the tag steps back behind it
    var t = function (a0, a1) {
        var x = Math.max(0, Math.min(1, (q - a0) / (a1 - a0)));
        return x * x * (3 - 2 * x);
      },
      veil = S.B && !reading() ? t(A.SHOT.k10 - 0.02, A.SHOT.k10) * (1 - t(A.SHOT.k11 + 0.005, A.SHOT.k11 + 0.02)) : 0;
    el.mine.style.opacity = seen ? String(Math.round((1 - veil) * 100) / 100) : 0;
    el.mine.style.transform = "translate3d(" + a.x.toFixed(1) + "px," + top.toFixed(1) + "px,0)";
  }

  // ─────────────────────────────────────────────────────────────────────
  //  THE READER: a dialog. Focus goes in, stays in, and comes back.
  // ─────────────────────────────────────────────────────────────────────
  function letterMeta(L) {
    var when = L.created_at
      ? new Date(L.created_at).toLocaleDateString(undefined, {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "";
    return [L.country || "Somewhere", AGE_LABEL[L.age_band] || "", when]
      .filter(Boolean)
      .join(" · ");
  }
  var openedFrom = null, openedAt = 0;
  function showReader() {
    openedFrom = document.activeElement;
    openedAt = performance.now();
    el.reader.hidden = false;
    var scroller = el.reader.querySelector(".room-reader-scroll");
    if (scroller) scroller.scrollTop = 0;
    if (el.readerX) el.readerX.focus();
    // after a tap the browser's own mouse events land on the dialog that now covers the sheet, and would take
    // focus to the page: bring it back to Close once they have passed
    [0, 120, 400].forEach(function (ms) {
      setTimeout(function () {
        if (!el.reader.hidden && !el.reader.contains(document.activeElement)) el.readerX.focus({ preventScroll: true });
      }, ms);
    });
  }
  function closeReader() {
    el.reader.hidden = true;
    if (openedFrom && openedFrom.focus) openedFrom.focus({ preventScroll: true });
    openedFrom = null;
  }
  function para(text, cls) {
    var p = document.createElement("p");
    if (cls) p.className = cls;
    p.textContent = text;
    return p;
  }
  function openReader(p) {
    if (!el.reader || !p) return;
    el.readerBody.textContent = "";
    if (p.mine) {
      // the visitor's own sheet: their own words, from their own browser, for their eyes only
      var words = ownWords();
      // COPY: needs approval (the reader's texts for the visitor's own sheet)
      el.readerMeta.textContent = own.letter ? "Yours · pending review" : "Yours";
      if (own.letter) {
        el.readerBody.appendChild(para("Only you can see this, on this device. Others will read it here only once it has been approved for the archive.", "rr-note"));
        el.readerBody.appendChild(para(words || "This browser did not keep a copy of your letter."));
      } else {
        el.readerBody.appendChild(para("You joined without sharing a letter, so your sheet is blank. Only you see it marked as yours, on this device."));
      }
    } else if (p.letter) {
      el.readerMeta.textContent = letterMeta(p.letter);
      el.readerBody.textContent = p.letter.letter || "";
    } else {
      // COPY: needs approval (D6: the words for a dim sheet)
      el.readerMeta.textContent = "A sheet without a letter";
      el.readerBody.appendChild(para("Someone who joined. There is no letter to read on this sheet: they did not share one, or it has not been published."));
    }
    showReader();
  }
  function openSheet(i) {
    var k = S && S.lay ? S.lay.letter[i] : -1;
    openReader(k >= 0 ? { letter: room.letters[k] } : { dim: true });
  }
  function openAimed() {
    if (!aimed) aim(true);
    if (!aimed) return;
    if (aimed.mine) openReader({ mine: true });
    else openSheet(aimed.i);
  }
  if (el.readerX) el.readerX.addEventListener("click", closeReader);
  if (el.reader) {
    el.reader.addEventListener("click", function (e) {
      // (not the click a tap sends just after it opened the reader, which lands on the dialog's edge)
      if (e.target === el.reader && performance.now() - openedAt > 500) closeReader();
    });
    // a press on the dialog's backdrop or its words does not take focus away from it
    el.reader.addEventListener("mousedown", function (e) {
      if (!e.target.closest("button, a, input, select, textarea") && performance.now() - openedAt < 700) e.preventDefault();
    });
    // While it is open the dialog holds the keyboard wherever focus is (a touch can leave it on the page):
    // Tab stays on Close (the one control inside), Escape closes, and the keys that would scroll the page
    // behind it scroll the letter instead.
    var SCROLL_KEYS = { ArrowDown: 40, ArrowUp: -40, PageDown: 0.9, PageUp: -0.9, Home: -1e9, End: 1e9 };
    document.addEventListener(
      "keydown",
      function (e) {
        if (el.reader.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
        var k = e.key, box = el.reader.querySelector(".room-reader-scroll");
        if (k === "Escape") {
          e.preventDefault();
          closeReader();
        } else if (k === "Tab") {
          e.preventDefault();
          el.readerX.focus();
        } else if (k in SCROLL_KEYS || (k === " " && !e.target.closest("button, a"))) {
          e.preventDefault();
          var v = k === " " ? (e.shiftKey ? -0.9 : 0.9) : SCROLL_KEYS[k];
          if (box) box.scrollTop += Math.abs(v) < 1 ? v * box.clientHeight : v;
        }
      },
      true,
    );
  }

  // a click or a tap on the field: the sheet under it, if any
  function pick(e) {
    if (!S || !S.lay) return;
    var r = el.stage.getBoundingClientRect(), THREE = S.THREE;
    var ray = new THREE.Raycaster(), ptr = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    applyCam();
    ray.setFromCamera(ptr, S.camera);
    var d = ray.ray.direction, o = ray.ray.origin;
    if (d.y > -1e-4) return;
    var t = (0.02 - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t;
    if (own.on) {
      var m = S.lay.mine, c = Math.cos(m.yaw), s = Math.sin(m.yaw), dx = x - m.x, dz = z - m.z;
      if (Math.abs(c * dx - s * dz) <= A.SHEET.w / 2 + 0.03 && Math.abs(s * dx + c * dz) <= A.SHEET.h / 2 + 0.03) {
        aimed = { mine: true };
        ring();
        return openReader({ mine: true });
      }
    }
    var i = A.sheetAt(S.lay, x, z);
    if (i >= 0) {
      aimed = { i: i };
      ring();
      openSheet(i);
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  //  THE BAR: Previous · Next · Random · Find mine · Filter · List view · Read
  //  (and Replay while pinned). In still mode the overview offers "Enter the
  //  field" and List view; the still viewer adds "Overview" to go back.
  // ─────────────────────────────────────────────────────────────────────
  function paintBar() {
    if (!el.nav) return;
    var stops = S && S.lay && !S.R.loop ? S.R.stops() : 0;
    var show = sv === "overview" ? { enter: 1, list: 1 } : { prev: 1, next: 1, random: 1, mine: 1, filter: 1, list: 1, read: 1, replay: pin ? 1 : 0, overview: sv === "field" ? 1 : 0 };
    if (sv === "overview" && el.filter && !el.filter.hidden) {
      el.filter.hidden = true;
      var ft = el.nav.querySelector('[data-nav="filter"]');
      if (ft) ft.setAttribute("aria-expanded", "false");
    }
    el.nav.querySelectorAll("button[data-nav]").forEach(function (b) {
      var n = b.getAttribute("data-nav"), off = false;
      if (n === "prev" || n === "next") off = stops < 2;
      else if (n === "random") off = stops < 2;
      else if (n === "mine") off = !own.on || !(S && S.lay);
      else if (n === "filter") off = !room.letters.length;
      else if (n === "read") off = !aimed;
      else if (n === "replay") off = !pin;
      var gone = !show[n];
      if ((off || gone) && document.activeElement === b && el.stage.tabIndex >= 0) el.stage.focus({ preventScroll: true });
      b.disabled = off;
      b.hidden = gone;
    });
  }
  // A change of view in still mode cross-fades over 200 ms instead of moving: the frame as it was is copied
  // onto a canvas laid over the stage, the new one is drawn beneath, and the copy fades out. pre() is a
  // change of layout to make first, so the old frame is copied at the new size.
  function crossFade(fn, pre) {
    if (pre) pre();
    if (!reduce || !S || S.disposed || !el.fade || !el.fade.getContext) {
      fn();
      changed();
      return;
    }
    draw();
    var c = el.fade, w = el.canvas.width, h = el.canvas.height, g = c.getContext("2d");
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    if (g) {
      g.clearRect(0, 0, w, h);
      g.drawImage(el.canvas, 0, 0, w, h); // straight after drawing, while the frame is still there to copy
    }
    c.style.transition = "none";
    c.style.opacity = "1";
    fn();
    draw();
    void getComputedStyle(c).opacity;
    c.style.transition = "opacity 200ms linear";
    c.style.opacity = "0";
  }
  // still mode: from the composed still into the viewer, and back
  function enterField() {
    if (!S || sv !== "overview") return;
    crossFade(
      function () {
        sv = "field";
        S.R.go(Math.max(0, S.R.at()), true);
        aim(true);
      },
      function () {
        el.hall.classList.add("is-stepping");
        resize();
      },
    );
    paintBar();
    var top = el.pin.getBoundingClientRect().top;
    if (Math.abs(top) > 1) window.scrollTo({ top: Math.round(window.scrollY + top), behavior: "instant" });
    el.stage.focus({ preventScroll: true });
  }
  function toOverview() {
    if (!S || sv !== "field") return;
    crossFade(
      function () {
        sv = "overview";
      },
      function () {
        el.hall.classList.remove("is-stepping");
        resize();
      },
    );
    paintBar();
    el.stage.focus({ preventScroll: true });
  }
  function bindNav() {
    if (!el.nav) return;
    el.nav.hidden = false;
    paintBar();
    el.nav.addEventListener("click", function (e) {
      var b = e.target.closest("button"), n = b && b.getAttribute("data-nav");
      if (!n || !S) return;
      if (n === "enter") return enterField();
      if (n === "overview") return toOverview();
      if (n === "read") return openAimed();
      if (n === "replay") return replay();
      if (n === "list") {
        var h = document.getElementById("roomLettersH");
        if (h) {
          h.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
          h.focus({ preventScroll: true });
        }
        return;
      }
      if (n === "filter") {
        var open = el.filter.hidden;
        el.filter.hidden = !open;
        b.setAttribute("aria-expanded", String(open));
        if (open && el.fCountry) el.fCountry.focus();
        return;
      }
      (sv ? crossFade : function (f) {
        f();
      })(function () {
        if (n === "prev") S.R.step(-1);
        else if (n === "next") S.R.step(1);
        else if (n === "random") S.R.random();
        else if (n === "mine") S.R.findMine();
        // the ring goes straight to the sheet the camera is gliding to, and stays on it
        var to = S.R.stopSheet();
        aimed = n === "mine" ? { mine: true } : to >= 0 ? { i: to } : aimed;
        if (to < 0 && n !== "mine") aim(true);
        paintBar();
        ring();
        changed();
      });
    });
    if (el.filter)
      el.filter.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-filter]");
        if (!b) return;
        if (b.getAttribute("data-filter") === "clear") setFilter({});
        el.filter.hidden = true;
        var t = el.nav.querySelector('[data-nav="filter"]');
        t.setAttribute("aria-expanded", "false");
        t.focus();
      });
  }

  // the two appendix cards fold away to their headings (folded to start on phones, and in still mode, where the
  // manifest above says the same numbers and the open cards would cover the words)
  section.querySelectorAll(".rd-card-h").forEach(function (b) {
    var card = b.closest(".rd-card");
    if (isMobile || reduce) {
      card.classList.remove("is-open");
      b.setAttribute("aria-expanded", "false");
    }
    b.addEventListener("click", function () {
      var open = !card.classList.contains("is-open");
      // on a phone the cards are bottom sheets in one place: opening one folds the other
      if (open && isMobile && !el.hall.classList.contains("no-3d"))
        section.querySelectorAll(".rd-card.is-open").forEach(function (c) {
          c.classList.remove("is-open");
          c.querySelector(".rd-card-h").setAttribute("aria-expanded", "false");
        });
      card.classList.toggle("is-open", open);
      b.setAttribute("aria-expanded", String(open));
    });
  });
  if (el.retry) el.retry.addEventListener("click", retry);

  // ─────────────────────────────────────────────────────────────────────
  //  SOUND (brief §9): off by default. Only a press on "Sound" makes an audio
  //  context (inside the press, as browsers ask) and loads js/archive/sound.js,
  //  which makes everything it plays in the browser. It plays only while the
  //  Archive's loop runs (on screen), fades out and sleeps when the Archive
  //  leaves the screen or the tab is hidden, and wakes again on return if the
  //  visitor left it on. Not offered in still mode (nothing moves to be heard)
  //  or without 3D. Never remembered between visits.
  // ─────────────────────────────────────────────────────────────────────
  var snd = null; // { ctx, ctl } once the visitor has pressed "Sound"
  var sndOn = false;
  function soundNow(here) {
    if (snd && snd.ctl) snd.ctl.set(sndOn && here);
  }
  function paintSound() {
    if (!el.sound) return;
    el.sound.setAttribute("aria-pressed", String(sndOn));
    var st = el.sound.querySelector(".rsd-state");
    if (st) st.textContent = sndOn ? "on" : "off"; // COPY: needs approval
  }
  function soundFailed(e) {
    console.warn("[archive] no sound:", e && e.message);
    snd = null;
    sndOn = false;
    paintSound();
    el.sound.disabled = true;
  }
  function toggleSound() {
    sndOn = !sndOn;
    paintSound();
    if (sndOn && !snd) {
      try {
        // Apple devices: "ambient" sound obeys the silent switch and never stops the visitor's own music
        if (navigator.audioSession) navigator.audioSession.type = "ambient";
        var Ctx = window.AudioContext || window.webkitAudioContext;
        snd = { ctx: new Ctx(), ctl: null };
        if (snd.ctx.resume) snd.ctx.resume(); // inside the press, so the browser lets it play
      } catch (e) {
        return soundFailed(e);
      }
      loadParts(["sound"]).then(function () {
        if (!snd) return;
        snd.ctl = A.sound(snd.ctx);
        soundNow(running);
      }, soundFailed);
      return;
    }
    if (sndOn && snd && snd.ctx.resume) snd.ctx.resume();
    soundNow(running);
  }
  if (el.sound) {
    if (window.AudioContext || window.webkitAudioContext) el.sound.addEventListener("click", toggleSound);
    else el.sound.hidden = true;
  }

  // ─────────────────────────────────────────────────────────────────────
  //  THE PIN (GSAP ScrollTrigger, already on the page). Made as soon as this
  //  file runs, so a reload lands where it was. It only reports how far through
  //  the pin the reader is (prog, 0 to 1): no scrub smoothing and no tweens,
  //  because GSAP's own clock rests while the story is off screen; all motion
  //  runs in the Archive's own loop. The page's scroll is never held.
  // ─────────────────────────────────────────────────────────────────────
  var pin = null, prog = 0;
  // just built (a reload, a link straight to the Archive): the browser may still put the page back where it was. That
  // arrives as one leap of the scroll, more than a tenth of the pin in a single update, and in the first 1.5 s such a
  // leap is shown at once. A reader's own scroll, however fast, moves the pin a few hundredths an update at most and
  // is always followed, never cut to (the follower may fall behind; it catches up smoothly).
  function leap(d) {
    if (S && S.B && !dip && Math.abs(d) > 0.1 && performance.now() - S.t0 < 1500) q = prog + d;
  }
  function makePin() {
    if (reduce || !el.pin || !window.gsap || !window.ScrollTrigger || window.innerHeight < 560 || !webgl()) return;
    try {
      gsap.registerPlugin(ScrollTrigger);
      pin = ScrollTrigger.create({
        trigger: el.pin,
        pin: true,
        start: "top top",
        end: function () {
          return "+=" + Math.round((isMobile ? 5.6 : 6.4) * window.innerHeight);
        },
        onUpdate: function (st) {
          leap(st.progress - prog);
          prog = st.progress;
          changed();
        },
        onRefresh: function (st) {
          prog = st.progress;
          q = prog; // the page was measured again (not a scroll by the reader): the shot is simply where the scroll is
        },
        onToggle: function (st) {
          wholePixel();
          if (!st.isActive && reflowDue) refreshSoon();
        },
      });
      prog = pin.progress;
      el.hall.classList.add("is-pinned");
    } catch (e) {
      console.warn("[archive] no pin:", e && e.message);
      pin = null;
    }
  }
  // ScrollTrigger fixes the pin at the page's own fraction of a pixel (top: 0.48px on a 1440 × 900 laptop),
  // which resamples the whole canvas half a pixel down and blurs every point of the field: keep it whole
  function wholePixel() {
    var t = el.pin.style.top;
    if (t && el.pin.style.position === "fixed") {
      var v = parseFloat(t), r = Math.round(v);
      if (v !== r) el.pin.style.top = r + "px";
    }
  }
  function unpin() {
    if (!pin) return;
    var was = pin.isActive || prog >= 1;
    pin.kill(true);
    pin = null;
    prog = 0;
    el.hall.classList.remove("is-pinned", "is-beats");
    if (S) S.B = null;
    ScrollTrigger.refresh();
    if (was) section.scrollIntoView({ block: "start", behavior: "auto" });
  }
  // a key on the field before reading mode (Enter): straight to the end of the pin, dipping through the ground colour
  function toReading() {
    if (!pin) return;
    window.scrollTo({ top: Math.ceil(pin.end), behavior: "instant" });
    prog = 1;
    dipTo();
    changed();
  }
  // Tab on the field while the drop is being told: the reader wants the controls, which wait until reading mode.
  // So Tab (forward) goes to reading mode with the drop finished, and on to the first control after the field
  // ("Add yours →", then the bar), instead of jumping past them all to the list of letters.
  function tabbable(n) {
    if (n.disabled || n.tabIndex < 0 || n.hidden || n.closest("[hidden]")) return false;
    var cs = getComputedStyle(n);
    return cs.visibility === "visible" && n.getClientRects().length > 0;
  }
  function tabOn() {
    var all = Array.prototype.slice.call(el.pin.querySelectorAll("a[href], button, select, input, textarea, [tabindex]"));
    for (var i = 0; i < all.length; i++)
      if (all[i] !== el.stage && el.stage.compareDocumentPosition(all[i]) & Node.DOCUMENT_POSITION_FOLLOWING && !el.stage.contains(all[i]) && tabbable(all[i])) return all[i];
    return null;
  }
  if (el.stage)
    el.stage.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || !pin || !S || reading() || sv) return;
      e.preventDefault();
      toReading();
      modes();
      // the bar fades in over 0.4 s: focus the first control once it can take focus
      var t0 = performance.now();
      (function next() {
        if (document.activeElement !== el.stage) return; // the reader has moved on by now
        var n = reading() ? tabOn() : null; // (after the dip into reading mode)
        if (n) n.focus();
        else if (performance.now() - t0 < 1400) requestAnimationFrame(next);
      })();
    });
  // "Replay the drop": back to where the aircraft comes in (K2), dipping through the ground colour; the shot plays
  // again as the reader scrolls on
  function replay() {
    if (!pin || !S || !S.B) return;
    el.stage.focus({ preventScroll: true });
    window.scrollTo({ top: Math.round(pin.start + A.SHOT.k2 * (pin.end - pin.start)), behavior: "instant" });
    prog = A.SHOT.k2;
    dipTo();
    changed();
  }
  // Keep the reader's place in the pin when the window changes size: the story and ScrollTrigger lay
  // the page out again (and main.js's __keepPlace ignores fixed things), so the Archive puts the reader
  // back at the same share of the pin after each refresh that follows a resize.
  var keepP = null, keepT = 0;
  window.addEventListener("resize", function () {
    if (!pin) return;
    if (keepP === null && prog > 0 && prog < 1) keepP = prog;
    clearTimeout(keepT);
    keepT = setTimeout(function () {
      keepP = null;
    }, 1200);
  });
  function onRefreshed() {
    if (keepP === null || !pin) return;
    var p = keepP;
    requestAnimationFrame(function () {
      if (pin) window.scrollTo({ top: Math.round(pin.start + p * (pin.end - pin.start)), behavior: "instant" });
    });
  }
  // Content above the Archive changes height (the tools unlock, a letter grows, the form is sent): the pin's
  // start moves, so ScrollTrigger measures again, after a pause and never while the reader is inside the pin.
  // "Inside" by the pin's old numbers is not enough: sending the form on a phone makes the page above about
  // 1,600 px taller, the reader's place then falls inside the old range while the Archive is still far below,
  // and the pin would wait for ever (showing the Archive fixed over the form, and starting the drop early).
  // So when the reader is inside only by the old numbers, not by where the pin now really starts, measure now.
  var reflowDue = false, reflowT = 0;
  function staleInside() {
    var sp = el.pin.parentNode;
    if (!sp || !sp.classList || !sp.classList.contains("pin-spacer")) return false;
    var real = sp.getBoundingClientRect().top + window.scrollY, y = window.scrollY;
    return Math.abs(real - pin.start) > 2 && (y < real - 1 || y > real + (pin.end - pin.start) + 1);
  }
  function refreshSoon() {
    clearTimeout(reflowT);
    reflowT = setTimeout(function () {
      if (!pin) return;
      if (pin.isActive && !staleInside()) return void (reflowDue = true);
      reflowDue = false;
      ScrollTrigger.refresh();
    }, 250);
  }
  makePin();
  if (pin) {
    ScrollTrigger.addEventListener("refresh", onRefreshed);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(refreshSoon);
      for (var up = section.previousElementSibling; up; up = up.previousElementSibling) ro.observe(up);
    }
  }
  if (SIM !== null && el.sim) {
    el.sim.hidden = false;
    el.hall.classList.add("is-sim");
    // COPY: needs approval (team only)
    el.sim.textContent = "SIMULATION · " + fmt(SIM) + " people invented in this browser · nothing here is real";
  }

  // ─────────────────────────────────────────────────────────────────────
  //  BOOT
  // ─────────────────────────────────────────────────────────────────────
  // three.js stays private to the Archive. Its file puts itself on window.THREE, and globe.gl (the
  // coalition globe) takes any window.THREE it finds over its own built-in copy: with this older
  // one it failed ('s3.Timer is not a constructor') and the globe lost its 3D whenever the Archive
  // was opened first. So the Archive keeps its copy here and puts window.THREE back as it was the
  // moment the file has run (nothing can run in between: 'load' fires straight after the file).
  var three = null;
  var LIMIT = 15000; // a download that never ends gets the no-3D Archive, not a wait with no end
  // ─────────────────────────────────────────────────────────────────────
  //  THE STILL WITHOUT 3D: the field, the sheets at rest and the aircraft, drawn
  //  in 2D by js/archive/still.js with the true numbers (never a fixed picture,
  //  which would show a wrong count), redrawn when the numbers or the size change.
  // ─────────────────────────────────────────────────────────────────────
  var flat = null; // { f: the field, lay, bright, info }
  function flatBoot() {
    if (!el.flat || !el.flatCanvas || !el.flatCanvas.getContext) return;
    loadParts(["field", "sheets", "aircraft", "beats", "still"])
      .then(makeField)
      .then(function (f) {
        flat = { f: f, lay: null, bright: -1, info: null };
        paintStill();
        paintFlat();
        var t = 0;
        window.addEventListener("resize", function () {
          clearTimeout(t);
          t = setTimeout(paintFlat, 200);
        });
      })
      .catch(function (e) {
        console.warn("[archive] no still picture:", e && e.message);
      });
  }
  function paintFlat() {
    if (!flat || !el.flat) return;
    var ok = room.status === "ready";
    if (!ok && room.status !== "failed") return;
    var drawn = ok ? sheetsDrawn() : 0, bright = ok ? Math.min(room.letters.length, drawn) : 0;
    if (!flat.lay || flat.lay.n !== drawn || flat.bright !== bright) {
      flat.lay = A.layout(flat.f, drawn, bright);
      flat.bright = bright;
    }
    el.flat.hidden = false;
    flat.info = A.still2d(el.flatCanvas, {
      f: flat.f,
      lay: flat.lay,
      mine: mineKind(),
      tag: own.letter ? "Yours · pending review" : "Yours", // COPY: needs approval (as the tag in 3D)
      kind: AIRCRAFT,
      phone: isMobile,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
    });
    el.flat.setAttribute("aria-label", flatAlt(drawn, bright));
  }
  function flatAlt(drawn, bright) {
    var n = room.people, t = COPY.flatAlt;
    if (room.status !== "ready") return t;
    // COPY: needs approval (the still's text alternative, with the true numbers)
    if (!n) t += " No sheets lie on it yet.";
    else
      t +=
        " On it lie " + fmt(drawn) + (drawn === 1 ? " sheet" : " sheets") + " of paper, " +
        (n > drawn ? "for " + fmt(n) + " people who have joined (this device shows " + fmt(drawn) + ")" : drawn === 1 ? "for the one person who has joined" : "one for each person who has joined") +
        "; " + fmt(bright) + (bright === 1 ? " is" : " are") + " bright with a letter you can read.";
    if (own.on) t += " Yours lies near the middle, marked in blue.";
    return t + " High above, the faint outline of an aircraft.";
  }

  // the same test the globe makes (hasWebGL in js/main.js): no 3D, no 670 KB download
  function webgl() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) {
      return false;
    }
  }
  function loadThree() {
    return new Promise(function (res, rej) {
      if (three) return res(three);
      if (!webgl()) return rej(new Error("no WebGL in this browser"));
      var had = "THREE" in window,
        prev = window.THREE;
      var s = document.createElement("script");
      var late = setTimeout(function () {
        rej(new Error("three.js did not arrive within " + LIMIT / 1000 + " s"));
      }, LIMIT);
      s.src = THREE_URL;
      s.onload = function () {
        clearTimeout(late);
        if (window.THREE && window.THREE !== prev) three = window.THREE;
        // a late arrival is still taken off window.THREE, and changes nothing else
        if (had) window.THREE = prev;
        else
          try {
            delete window.THREE;
          } catch (e) {
            window.THREE = undefined;
          }
        three ? res(three) : rej(new Error("three unavailable"));
      };
      s.onerror = function () {
        clearTimeout(late);
        rej(new Error("three.js did not load"));
      };
      document.head.appendChild(s);
    });
  }
  // the scene's own files, from this site
  function loadParts(names) {
    return Promise.all(
      (names || ["field", "sheets", "reading", "aircraft", "beats"]).map(function (n) {
        return new Promise(function (res, rej) {
          if (A["has_" + n]) return res();
          var s = document.createElement("script");
          s.src = (partsBase || "js/") + "archive/" + n + ".js";
          s.onload = function () {
            A["has_" + n] = true;
            res();
          };
          s.onerror = function () {
            rej(new Error("js/archive/" + n + ".js did not load"));
          };
          document.head.appendChild(s);
        });
      }),
    );
  }
  var partsBase = (function () {
    var src = (document.currentScript && document.currentScript.src) || "";
    var m = src.match(/^(.*\/)room\.js(?:\?.*)?$/);
    return m ? m[1] : "js/";
  })();
  // S12's field, made a slice at a time so the page never stalls
  function makeField() {
    return new Promise(function (res) {
      var f = A.field(A.storyView(), A.deaths());
      (function slice() {
        if (f.run(250000)) return res(f);
        setTimeout(slice, 0);
      })();
    });
  }

  var loaded = false; // the scene is drawn (or the no-3D Archive is in place)
  var loadedReady = false; // ... and the numbers are in (or could not be had)
  function settleLoading() {
    if (!loaded || !S || (room.status !== "ready" && room.status !== "failed")) return;
    if (el.loading) el.loading.hidden = true;
    loadedReady = true;
    shownMode = null;
    modes();
  }

  function bootScene() {
    loadData();
    loadThree()
      .then(function (THREE) {
        if (!THREE) throw new Error("three unavailable");
        return loadParts(null).then(makeField).then(function (f) {
          return [THREE, f];
        });
      })
      .then(function (r) {
        build(r[0], r[1]);
        loaded = true;
        el.hall.classList.add("is-3d");
        bindNav();
        draw();
        settleLoading();
        if (!reduce) {
          // the observer pauses the loop off screen and starts it again on return
          start();
          var io = new IntersectionObserver(
            function (es) {
              es.forEach(function (en) {
                en.isIntersecting ? start() : stop();
              });
            },
            { rootMargin: "0px" },
          );
          io.observe(el.stage);
        }
        window.addEventListener("resize", resize);
        // the pinned stage takes its new size only after the window's resize event, once the pin is laid out again
        if (window.ResizeObserver)
          new ResizeObserver(function () {
            var z = stageSize(), b = S && S.renderer.getSize(new S.THREE.Vector2());
            if (b && (b.x !== z.w || b.y !== z.h)) resize();
          }).observe(el.stage);
      })
      .catch(function (err) {
        // no WebGL / no 3D library: say so plainly; the list and the figures still hold every letter
        if (el.loading)
          // COPY: needs approval
          el.loading.textContent =
            "Walking among the sheets needs 3D graphics, which this browser did not provide. Every letter is in the list below.";
        // nothing to look around in: not a stop on the Tab key, no "drag to look around", and a
        // screen reader hears only the message, not an interactive field with keys that do nothing.
        // A reader who Tabbed onto the Archive (which starts it) is moved to the message first, so
        // focus is never dropped onto the page itself.
        var onRoom = document.activeElement === el.stage;
        if (el.loading) el.loading.tabIndex = -1;
        if (onRoom && el.loading) el.loading.focus();
        if (el.stage) {
          ["tabindex", "role", "aria-label", "aria-describedby"].forEach(function (a) {
            el.stage.removeAttribute(a);
          });
        }
        if (el.hint) el.hint.hidden = true;
        if (el.keys) el.keys.hidden = true;
        if (el.nav) el.nav.hidden = true;
        el.hall.classList.add("no-3d");
        unpin();
        // without the field the cards are the page, not bottom sheets: open them
        section.querySelectorAll(".rd-card").forEach(function (c) {
          c.classList.add("is-open");
          c.querySelector(".rd-card-h").setAttribute("aria-expanded", "true");
        });
        console.warn("[room]", err && err.message);
        // the still, drawn in 2D with the true numbers, and the manifest and ratio as text
        paintStill();
        flatBoot();
      });
  }

  // Data at 1.5 screens away, the scene at 1 screen away (brief §3, §8). A Tab onto the field
  // starts both, even when focusing it scrolls nothing.
  var booted = false;
  function bootOnce() {
    if (booted) return;
    booted = true;
    window.removeEventListener("scroll", maybeBoot);
    bootScene();
  }
  function maybeBoot() {
    var top = section.getBoundingClientRect().top, H = window.innerHeight;
    if (top < H * 2.5) loadData();
    if (top < H * 2) bootOnce();
  }
  window.addEventListener("scroll", maybeBoot, { passive: true });
  if (el.stage) el.stage.addEventListener("focus", bootOnce);
  paintWords();
  maybeBoot(); // covers a refresh that lands already scrolled down the page

  // for checks and for Greg's own look: what is drawn, read from the scene itself
  A.debug = function () {
    return {
      status: room.status,
      people: room.people,
      letters: room.letters.length,
      cap: CAP,
      drawn: S && S.lay ? S.lay.n : 0,
      bright: S && S.lay ? Array.prototype.filter.call(S.lay.letter, function (k) { return k >= 0; }).length : 0,
      fieldPoints: S ? S.field.n : 0,
      fieldU: S && S.fieldMesh ? { fade: S.fieldMesh.material.uniforms.uFade.value, fog: S.fieldMesh.material.uniforms.uFog.value, one: S.fieldMesh.material.uniforms.uOne.value, px: S.fieldMesh.material.uniforms.uPx.value } : null,
      offField: S && S.lay ? Array.prototype.filter.call(S.lay.pt, function (k) { return k < 0; }).length : 0,
      deaths: A.deaths && A.deaths(),
      stops: S ? S.R.stops() : 0,
      stopSheet: S ? S.R.stopSheet() : -1,
      loop: S ? !!S.R.loop : null,
      aimed: aimed ? (aimed.mine ? "mine" : aimed.i) : null,
      aimedLetter: aimed && !aimed.mine && S && S.lay ? S.lay.letter[aimed.i] : null,
      pose: S ? S.R.pose() : null,
      mine: own.on ? (own.letter ? "letter" : "blank") : "none",
      running: running,
      disposed: S ? !!S.disposed : null,
      drawCalls: S ? S.renderer.info.render.calls : 0,
      pinned: !!pin,
      pinRange: pin ? [Math.round(pin.start), Math.round(pin.end)] : null,
      progress: Math.round(prog * 1e6) / 1e6,
      shown: Math.round(q * 1e6) / 1e6,
      reading: reading(),
      drop: S && S.B ? S.B.debug() : null,
      counter: el.hall.querySelector("#rbCountN") ? el.hall.querySelector("#rbCountN").textContent : null,
      sim: SIM,
      aircraft: AIRCRAFT,
      still: sv,
      airOn: S && S.lines ? S.lines.mesh.visible : false,
      mineDown: own.on ? mineDown() : null,
      beam: S && S.beam ? (S.beam.visible ? Math.round(S.beam.material.uniforms.uOn.value * 100) / 100 : 0) : null,
      flat: flat && flat.info ? flat.info : null,
      booted: booted,
      built: !!S,
      frameMs: S && S.cost ? Math.round(S.cost * 100) / 100 : null,
      memory: S ? gpuMemory() : null,
      sound: snd ? Object.assign({ pressed: sndOn }, snd.ctl ? snd.ctl.debug() : { state: snd.ctx.state }) : { pressed: sndOn, state: null },
    };
  };
  // The graphics memory the Archive holds, worked out from what it hands the graphics card (a browser does
  // not say how much it really uses): the buffers and textures of what is in the scene, and the screen's own
  // buffers (the picture shown, the one being drawn, depth, and 4 samples of each with smoothed edges).
  function gpuMemory() {
    var b = 0, seen = [];
    S.scene.traverse(function (o) {
      var g = o.geometry, u = o.material && o.material.uniforms;
      if (g && seen.indexOf(g) < 0) {
        seen.push(g);
        Object.keys(g.attributes).forEach(function (k) {
          b += g.attributes[k].array.byteLength;
        });
        if (g.index) b += g.index.array.byteLength;
      }
      if (u)
        Object.keys(u).forEach(function (k) {
          var v = u[k].value;
          if (v && v.isTexture && v.image) b += (v.image.width || 0) * (v.image.height || 0) * 4;
        });
    });
    var gl = S.renderer.getContext(), px = gl.drawingBufferWidth * gl.drawingBufferHeight, aa = !!(gl.getContextAttributes() || {}).antialias;
    var screen = px * 4 * 3 + (aa ? px * 8 * 4 : 0), mb = function (x) {
      return Math.round((x / 1048576) * 10) / 10;
    };
    var info = S.renderer.info.memory;
    return { sceneMB: mb(b), screenMB: mb(screen), totalMB: mb(b + screen), px: [gl.drawingBufferWidth, gl.drawingBufferHeight], antialias: aa, geometries: info.geometries, textures: info.textures };
  }
  // a fixed camera for checks: "s12" looks straight down from 40 units as S12 does; "bare" leaves the camera
  // where it is and hides the paper and the aircraft
  A.view = function (name) {
    if (!S) return false;
    S.fixedView = null;
    S.bare = name === "s12" || name === "bare";
    if (name === "s12") {
      S.fixedView = function (cam) {
        cam.position.set(0, 40, 0);
        cam.up.set(0, 0, -1);
        cam.lookAt(0, 0, 0);
        cam.updateMatrixWorld();
      };
    }
    if (S.fieldMesh) {
      S.fieldMesh.material.uniforms.uFog.value = name === "s12" ? 0 : 0.022;
      S.fieldMesh.material.uniforms.uEdge.value = name === "s12" ? 0 : 9;
      S.fieldMesh.material.uniforms.uFade.value = 1;
    }
    [S.sheets, S.beam, S.lines && S.lines.mesh].forEach(function (m) {
      if (m) m.visible = !S.bare;
    });
    changed();
    return true;
  };
  // the shot's whole state at a share of the pin, without scrolling (for the checks): pure, nothing on screen
  // changes. clear: how near the lens comes to any edge of the aircraft there.
  A.at = function (x) {
    if (!S || !S.B) return null;
    var st = S.B.at(x, { read: S.R.cam() });
    st.clear = S.lines.near(st.cam, { at: { x: st.air[0], y: st.air[1], z: st.air[2] }, ramp: st.ramp, door: st.door, bh: st.bh });
    return st;
  };
  // the paper's own numbers as the graphics card has them (for the checks' copy of the shader's sums)
  A.paper = function () {
    if (!S || !S.sheets) return null;
    var g = S.sheets.geometry, u = S.sheets.material.uniforms, a = function (k) {
      return Array.from(g.getAttribute(k).array);
    };
    return { n: g.instanceCount, land: a("aLand"), info: a("aInfo"), seed: a("aSeed"), rel: a("aRel"), stack: a("aStack"), H0: u.uH0.value, wind: u.uWind.value, push: [u.uPush.value.x, u.uPush.value.y], lens: u.uLens.value.toArray(), keep: u.uKeep.value };
  };
})();
