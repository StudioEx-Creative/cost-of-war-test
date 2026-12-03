/* The Archive · the shot. Loaded on demand by js/room.js (see the honesty rules there).

   One continuous camera move, set by the scroll alone. While the Archive is pinned (js/room.js holds
   the pin: 6.4 screens of scroll, 5.6 on phones) the share of the pin shown (q, 0 to 1; js/room.js
   eases it after the scroll) sets everything on screen through one pure function, B.at(q): the camera,
   the drop's clock τ (seconds), where the aircraft is, its ramp, the paper in its hold, the counter and
   the words. The same q always gives the same frame, so scrolling back plays the shot exactly in
   reverse. Nothing runs on a timer except the manifest's typing.

     K0   0      black; FILE 13 · THE ARCHIVE; the manifest types out (40 ms a character), real numbers only
     K1   .04–.07  S12's field fades up with the scroll, in S12's exact frame (straight down from 40 units)
     K2   .08    the aircraft's nose comes in at the bottom of the frame; its ramp and door open as it flies in
                 ("In war, aircraft …" from .095, once it is in frame)
     K3   .155   the camera starts to move
     K4   .295   just behind the aircraft, level with the hold; the hold seen through the opening
     K5   .334   inside the hold: ribs, floor, the bundles of paper; the field below dimmed ("These carry …")
     K6   .409   τ = 0: the first sheets lift off the aft bundle and glide out
     K7   .473   out through the ramp with the paper, below and behind the aircraft; then it pulls away
     K8   .596   falling with the paper, through it, now below most of it, slowing
     K9   .634   the last sheets land round the camera; the counter ends on the true number
     K9b  .694   held at rest among the paper (the counter), then it rises
     K10  .806   risen and tilted to look straight down: S12's frame again, now with the paper on the field
     K11  .806–.881 held: the ratio, "Add yours →"
     K12  1      the camera comes down to reading mode's first stand

   The aircraft flies up the S12 screen (-z) along the one bright point's x, so the camera only ever
   pitches (it never turns left or right) from S12 to reading mode. */
(function () {
  "use strict";
  var A = (window.__archive = window.__archive || {});
  var D2R = Math.PI / 180;
  function clamp(x, a, b) {
    return x < a ? a : x > b ? b : x;
  }
  function sm(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function p3(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function mix(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  }
  function add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }
  function fmt(n) {
    return Number(n || 0).toLocaleString("en-US");
  }

  // the keys of the shot, as shares of the pin
  var K = { k1a: 0.04, k1: 0.07, k2: 0.08, k3: 0.155, k4: 0.295, k5: 0.334, k6: 0.409, k65: 0.434, k7: 0.473, k75: 0.535, k8: 0.596, k9: 0.634, k9b: 0.694, k10: 0.806, k11: 0.881 };
  A.SHOT = K;

  // A monotone curve through (x, y) points (Fritsch–Butland slopes, flat at both ends): it never overshoots
  // a key, so the clock never runs backwards and a camera never passes its mark.
  function mono(xs, ys) {
    var n = xs.length, d = [], m = [0];
    for (var i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    for (i = 1; i < n - 1; i++) {
      var h0 = xs[i] - xs[i - 1], h1 = xs[i + 1] - xs[i];
      m.push(d[i - 1] * d[i] <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]));
    }
    m.push(0);
    return function (x) {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      var k = 0;
      while (x > xs[k + 1]) k++;
      var h = xs[k + 1] - xs[k], t = (x - xs[k]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h * m[k + 1];
    };
  }
  // A centripetal Catmull–Rom curve through points P at u (0 … P.length − 1): no loops, no cusps.
  function crc(P, u) {
    var n = P.length, i = Math.min(n - 2, Math.max(0, Math.floor(u))), t = clamp(u - i, 0, 1);
    var p1 = P[i], p2 = P[i + 1], p0 = i > 0 ? P[i - 1] : mix(p1, p2, -1), p3_ = i + 2 < n ? P[i + 2] : mix(p2, p1, -1);
    var dk = function (a, b) {
      return Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])));
    };
    var t1 = dk(p0, p1), t2 = t1 + dk(p1, p2), t3 = t2 + dk(p2, p3_), T = t1 + (t2 - t1) * t;
    var A1 = mix(p0, p1, T / t1), A2 = mix(p1, p2, (T - t1) / (t2 - t1)), A3 = mix(p2, p3_, (T - t2) / (t3 - t2));
    var B1 = mix(A1, A2, T / t2), B2 = mix(A2, A3, (T - t1) / (t3 - t1));
    return mix(B1, B2, (T - t1) / (t2 - t1));
  }

  // The 2D still without 3D (js/archive/still.js) keeps the old composed frame: S12's field from height 28 tilted
  // 50°, the aircraft drawn faint and still high in frame (at the old height of 10). Only that picture uses this.
  A.flight = function (L, aspect, phone) {
    var TILT = -50 * D2R, LOW = 28, H = 10;
    var K1 = { x: L[0], y: LOW, z: L[1] + LOW / Math.tan(-TILT), yaw: 0, pitch: TILT }, dy = H - K1.y, dz = L[1] - K1.z;
    var depth = dy * Math.sin(TILT) - dz * Math.cos(TILT);
    var half = depth * Math.tan(25 * D2R) * aspect, len = (phone ? 0.3 : 0.12) * 2 * half;
    return { K1: K1, len: len, half: half, z: L[1], y: H, cStill: L[0] + half * (phone ? 0.2 : 0.36), rx: A.AIR.ramp.x * len };
  };

  // X: { f (the field), phone, copy, el (the words), people(), status(), total(), countries(), sim, deaths,
  //      lay(), sheets(), fieldMesh(), lines(), readCam(), glow(op), mineOn(), pinNear(), px() }
  A.beats = function (X) {
    var B = { typeAt: 0, sch: null };
    var L = [X.f.xz[0], X.f.xz[1]], V = A.DROP.V, H0 = A.DROP.H0;
    var OVER = [0, 40, 0], OVER_T = [0, 0, 0];
    var sh = null; // the shot for this layout: built by make()

    // ── the shot for a disc of radius R and a drop that ends at tauEnd ──
    function make() {
      var lay = X.lay(), R = lay ? lay.R : 2.5, r = Math.min(R, 6), zRel = L[1] + r + 1.5, gz = L[1] + 0.35 * R + 1.5;
      var tauEnd = Math.max(4, B.sch ? B.sch.end : 0), tin = -(20.5 - zRel) / V;
      var s = { R: R, r: r, zRel: zRel, gz: gz, tin: tin, tauEnd: tauEnd };
      // K8: just before the first sheet lands, so the landing plays out in front of the slowing camera
      var first = B.sch && B.sch.land.length ? B.sch.land[0] : tauEnd - 3;
      s.t8 = Math.max(1.6 + 0.3 * (tauEnd - 1.6), Math.min(first - 0.5, tauEnd - 2.5));
      s.tau = mono([K.k2, K.k3, K.k4, K.k6, K.k7, K.k8, K.k9], [tin, 0.64 * tin, 0.35 * tin, 0, 1.6, s.t8, tauEnd]);
      // beside the aircraft (offsets from the ramp's lip): behind it, into the hold, a creep, then out with the paper
      s.inC = [[0, 0.5, 3.2], [0, 0.6, -1.0]];
      s.inT = [[0, 0.35, -2], [0, 0.15, -3]];
      s.inU = mono([K.k4, K.k5], [0, 1]);
      // out through the ramp, then just above and behind it, looking down the stream of paper as the aircraft pulls away
      s.outC = [[0, 0.6, -1.3], [0, 0.5, 1.0], [0.4, 0.9, 3.2]];
      s.outT = [[0, 0.15, -3.2], [0, 0.1, -2.5], [0.4, -2.5, -3]];
      s.outU = mono([K.k6, K.k65, K.k7], [0, 1, 2]);
      // in the world: above the falling paper looking down on it, then down through it, then slowing to rest among it
      var a7 = air(s.tau(K.k7), s);
      // (a phone with the visitor's sheet aboard rests a little to its side, so it lands inside the narrow frame)
      var gx = X.phone && lay && X.mineOn() ? L[0] + 0.7 * (lay.mine.x - L[0]) : L[0];
      s.wC = [add(a7, s.outC[2]), [L[0] + 0.3, 13.5, zRel - 6], [gx, 3.2, gz + 1.2], [gx, 2.2, gz]];
      s.wT = [add(a7, s.outT[2]), [L[0] + 0.3, 0, zRel - 9.6], [gx, 0, gz - 6], [gx, 0, gz - 2.2 / Math.tan(40 * D2R)]];
      s.wU = mono([K.k7, K.k75, K.k8, K.k9], [0, 1, 2, 3]);
      s.fovIn = X.phone ? 66 : 58;
      return s;
    }
    // the ramp's lip at τ
    function air(t, s) {
      return [L[0], H0, s.zRel - V * t];
    }

    // ── the whole state at q: pure, nothing is changed ──
    // (p: the shot's own place, q timed along each move by wp(); see table())
    function raw(p, q, o) {
      var s = sh, t = s.tau(p), a = air(t, s), c, g, fov = 50, e;
      if (p <= K.k3) {
        c = OVER;
        g = OVER_T;
      } else if (p <= K.k4) {
        e = sm(K.k3, K.k4, p);
        c = mix(OVER, add(a, s.inC[0]), e);
        g = mix(OVER_T, add(a, s.inT[0]), e);
        fov = lerp(50, 54, e);
      } else if (p <= K.k5) {
        e = s.inU(p);
        c = add(a, crc(s.inC, e));
        g = add(a, crc(s.inT, e));
        fov = lerp(54, s.fovIn, e);
      } else if (p <= K.k6) {
        // quiet in the hold, creeping toward the bundles
        e = sm(K.k5, K.k6, p);
        c = add(a, mix(s.inC[1], s.outC[0], e));
        g = add(a, mix(s.inT[1], s.outT[0], e));
        fov = s.fovIn;
      } else if (p <= K.k9) {
        e = s.outU(p);
        var rc = add(a, crc(s.outC, e)), rg = add(a, crc(s.outT, e));
        fov = lerp(s.fovIn, 54, e / 2);
        // past K7 the camera leaves the aircraft for the world: falling with the paper
        var w = sm(K.k7, K.k7 + 0.035, p), u = s.wU(p);
        c = mix(rc, crc(s.wC, u), w);
        g = mix(rg, crc(s.wT, u), w);
        if (p > K.k7) fov = lerp(54, 50, sm(K.k7, K.k8, p));
      } else if (p <= K.k9b) {
        // at rest among the landed paper
        c = s.wC[3];
        g = s.wT[3];
      } else if (p <= K.k10) {
        // the rise: up and over until it looks straight down on the whole field
        e = sm(K.k9b, K.k10, p);
        e = e * e * (3 - 2 * e);
        c = mix(s.wC[3], OVER, e);
        g = mix(s.wT[3], OVER_T, e);
      } else {
        c = OVER;
        g = OVER_T;
      }
      var pitch = Math.atan2(g[1] - c[1], -(g[2] - c[2])), cam = { x: c[0], y: c[1], z: c[2], yaw: 0, pitch: pitch, fov: fov };
      // the descent into reading mode (as before, from S12's frame now); what it looks at is the ground straight ahead
      if (p > K.k11 && o && o.read) {
        var r = o.read, k = p3(clamp((p - K.k11) / (1 - K.k11), 0, 1));
        cam = { x: lerp(c[0], r.x, k), y: lerp(c[1], r.y, k), z: lerp(c[2], r.z, k), yaw: lerp(0, r.yaw, k), pitch: lerp(pitch, r.pitch, k), fov: 50 };
        var cp = Math.cos(cam.pitch), dd = cam.y / Math.max(0.05, -Math.sin(cam.pitch));
        g = [cam.x - Math.sin(cam.yaw) * cp * dd, 0, cam.z - Math.cos(cam.yaw) * cp * dd];
      }
      var fogK = sm(K.k3, K.k4, p) * (1 - sm(K.k9b, K.k10, p)) + sm(K.k11, K.k11 + 0.07, p);
      return {
        p: q,
        w: p,
        cam: cam,
        look: g,
        tau: t,
        air: a,
        // the aircraft: in frame from K2, gone once it has pulled away above
        airOp: p < K.k2 ? 0 : 1 - sm(K.k7 + 0.02, K.k75, p),
        ramp: 1 - sm(K.k2 + 0.03, K.k4, p),
        door: 1 - sm(K.k2 + 0.03, K.k4, p),
        bh: B.sch ? A.stackAt(B.sch, t) : [],
        fade: sm(K.k1a, K.k1, p),
        dim: 1 - 0.6 * sm(K.k4 + 0.01, K.k5 - 0.01, p) * (1 - sm(K.k6 + 0.02, K.k7, p)),
        fog: 0.022 * fogK,
        edge: 9 * fogK,
        counted: counted(t),
        landed: landed(t),
      };
    }
    B.at = function (q, o) {
      q = clamp(q, 0, 1);
      return raw(wp(q), q, o);
    };

    // ── the sheets were laid (the numbers arrived, again after Try again, or the visitor's own sheet joined) ──
    B.laid = function () {
      var lay = X.lay(), m = X.sheets();
      sh = make();
      B.sch = lay ? A.schedule(lay, { x: L[0], z: sh.zRel, r: sh.r, mine: X.mineOn(), phone: X.phone }) : null;
      sh = make(); // again, now the drop's length is known
      if (m) A.setDrop(m, B.sch);
      table();
    };
    B.resize = function () {
      sh = make();
      table();
    };
    sh = make();

    // how many sheets have touched down at τ, the visitor's own included (for the paper's sound)
    function landed(t) {
      var sch = B.sch;
      if (!sch) return 0;
      var land = sch.land, lo = 0, hi = land.length;
      while (lo < hi) {
        var m = (lo + hi) >> 1;
        if (land[m] <= t) lo = m + 1;
        else hi = m;
      }
      return lo + (sch.mineLand !== null && t >= sch.mineLand ? 1 : 0);
    }
    // how many people the counter may say at τ: ⌊people × landed / drawn⌋, exactly the people once all have landed.
    // It never runs ahead of the sheets that have landed; scrolled back, it goes down only as they lift again.
    function counted(t) {
      var n = X.people(), sch = B.sch;
      if (!sch) return X.status() === "ready" && !X.sheets() ? n : 0;
      var land = sch.land, lo = 0, hi = land.length;
      if (!hi) return n;
      while (lo < hi) {
        var m = (lo + hi) >> 1;
        if (land[m] <= t) lo = m + 1;
        else hi = m;
      }
      return lo >= land.length ? n : Math.floor((n * lo) / land.length);
    }
    B.counted = function (q) {
      return counted(sh.tau(wp(q)));
    };
    B.landed = function (q) {
      return landed(sh.tau(wp(q)));
    };
    // the visitor's own sheet: lying on the field (its tag shows), in the air (its tag rides with it), its beam
    B.mineDown = function (q) {
      var sch = B.sch;
      return !sch || sch.mineLand === null || sh.tau(wp(q)) >= sch.mineLand + 0.3;
    };
    B.mineFlight = function (q) {
      var sch = B.sch, t = sh.tau(wp(q));
      if (!sch || sch.mineAt === null || t < sch.mineAt || t >= sch.mineLand + 0.3 || !X.lay()) return null;
      return A.minePos(sch, X.lay(), t - sch.mineAt);
    };
    B.mineGlow = function (q) {
      var sch = B.sch;
      if (!sch || sch.mineLand === null) return 1;
      return clamp(sh.tau(wp(q)) - (sch.mineLand - 1), 0, 1);
    };

    // ── the shot's limits: the camera turns, and moves against what it looks at, at most 0.9 rad/s, the paper falls at
    //    most 3 times its own speed, the pin takes at least 2 s. js/room.js follows the scroll within them (B.reach).
    //    Each move is timed along its share of the pin to an even speed at these limits, eased over its first and last
    //    30% (wp); the still parts go at the moves' average pace, so no hold is skipped by a fast reader. ──
    var NT = 512, TIME = new Float64Array(NT + 1), C = new Float64Array(NT + 1), WP = new Float64Array(NT + 1), readKey = null;
    var MOVES = [[K.k3, K.k4], [K.k4, K.k5], [K.k6, K.k7], [K.k7, K.k9], [K.k9b, K.k10], [K.k11, 1]];
    function rk() {
      var r = X.readCam();
      return r ? [r.x, r.z, r.yaw, r.pitch].map(function (v) { return v.toFixed(3); }).join() : "";
    }
    function ip(a, x) {
      x = clamp(x, 0, 1) * NT;
      var i = Math.min(NT - 1, Math.floor(x));
      return a[i] + (a[i + 1] - a[i]) * (x - i);
    }
    function inv(a, T) {
      var lo = 0, hi = NT;
      if (T <= a[0]) return 0;
      if (T >= a[NT]) return 1;
      while (hi - lo > 1) {
        var m = (lo + hi) >> 1;
        if (a[m] <= T) lo = m;
        else hi = m;
      }
      return (lo + (T - a[lo]) / Math.max(1e-12, a[hi] - a[lo])) / NT;
    }
    function ease(u) {
      var r = 0.3, d = u - 1 + r;
      return (u < r ? (u * u) / (2 * r) : u <= 1 - r ? u - r / 2 : 1 - 1.5 * r + d - (d * d) / (2 * r)) / (1 - r);
    }
    function move(q) {
      for (var i = 0; i < MOVES.length; i++) if (q > MOVES[i][0] && q < MOVES[i][1]) return MOVES[i];
      return null;
    }
    function wp(q) {
      return move(q) ? ip(WP, q) : q;
    }
    function table() {
      var prev = null, rc = X.readCam(), seg = [], cam = [], mv = 0, mt = 0, j;
      readKey = rk();
      for (j = 0; j <= NT; j++) {
        var st = raw(j / NT, 0, { read: rc }), c = st.cam, off = [c.x - st.look[0], c.y - st.look[1], c.z - st.look[2]], D = Math.max(1, Math.hypot(off[0], off[1], off[2]));
        var cur = { c: c, off: off, D: D, tau: st.tau };
        if (prev) {
          var dq = 1 / NT, turn = Math.abs(c.pitch - prev.c.pitch) + Math.abs(c.yaw - prev.c.yaw) + Math.abs(c.fov - prev.c.fov) * D2R;
          var flow = Math.hypot(off[0] - prev.off[0], off[1] - prev.off[1], off[2] - prev.off[2]) / Math.min(D, prev.D);
          cam[j - 1] = 0.9 / Math.max(1e-6, (turn + flow) / dq);
          seg[j - 1] = Math.min(0.5, cam[j - 1], 3 / Math.max(1e-6, Math.abs(cur.tau - prev.tau) / dq));
          if (cam[j - 1] < 0.4) {
            mv += dq;
            mt += dq / seg[j - 1];
          }
        }
        prev = cur;
      }
      // C: the time the shot needs at the limits up to each step, untimed; the still parts at the moves' average pace
      C[0] = 0;
      for (j = 0; j < NT; j++) C[j + 1] = C[j] + 1 / NT / (mt && cam[j] >= 0.4 ? Math.min(seg[j], mv / mt) : seg[j]);
      // WP: where along the shot each share of the pin shows; TIME: the time it needs up to there
      for (j = 0; j <= NT; j++) {
        var q = j / NT, m = move(q), c0 = m && ip(C, m[0]);
        WP[j] = m ? inv(C, c0 + ease((q - m[0]) / (m[1] - m[0])) * (ip(C, m[1]) - c0)) : q;
      }
      TIME[0] = 0;
      for (j = 0; j < NT; j++) TIME[j + 1] = TIME[j] + Math.max(ip(C, WP[j + 1]) - ip(C, WP[j]), 2 / NT);
    }
    function fresh() {
      if (rk() !== readKey) table();
    }
    // the seconds from a to b at the limits, and how far the shown share may go in s seconds (worked out again once
    // the reader has moved: the descent's end moved)
    B.timeTo = function (a, b) {
      fresh();
      return Math.abs(ip(TIME, b) - ip(TIME, a));
    };
    B.reach = function (q, s, fwd) {
      fresh();
      return inv(TIME, ip(TIME, q) + (fwd ? s : -s));
    };
    table();

    // ── put the state at q on the screen ──
    B.apply = function (q, now) {
      var st = B.at(q, { read: X.readCam() }), fm = X.fieldMesh(), sm_ = X.sheets(), ln = X.lines();
      if (fm) {
        fm.material.uniforms.uFade.value = st.fade * st.dim;
        fm.material.uniforms.uFog.value = st.fog;
        fm.material.uniforms.uEdge.value = st.edge;
      }
      if (sm_) {
        var u = sm_.material.uniforms;
        u.uFade.value = st.fade;
        u.uFog.value = st.fog;
        u.uFall.value = B.sch ? st.tau : 1e5;
        u.uAir.value.set(st.air[0], st.air[1], st.air[2]);
        // the fading sheets' pass only while paper can be in the air: 4 draw calls at most (the beam comes after the aircraft)
        sm_.fade.visible = !!B.sch && st.w > K.k5 && st.w <= K.k9 + 0.005;
      }
      if (ln) ln.set({ at: { x: st.air[0], y: st.air[1], z: st.air[2] }, ramp: st.ramp, door: st.door, bh: st.bh, op: st.airOp * st.fade, fog: st.fog }, X.px(), X.dpr);
      X.glow(st.fade * st.dim);
      // for the sound (js/archive/sound.js): the engine by how near the aircraft is (0 in the hold, beyond 3 far off),
      // never once it has pulled away
      var dx = st.air[0] - st.cam.x, d = Math.hypot(dx, st.air[1] - st.cam.y, st.air[2] - 2 - st.cam.z), c0 = B.now && B.now.cam;
      B.airX = st.airOp > 0.02 && st.w < K.k8 ? (dx < 0 ? -1 : 1) * Math.max(0, d - 1.5) / 6 : null;
      // how deep in the hold, the open ramp near, how fast the camera moves
      B.close = st.airOp > 0.02 ? clamp(1.6 - d / 2.5, 0, 1) : 0;
      B.gust = (1 - st.ramp) * clamp(1.5 - d / 4, 0, 1) * (st.w < K.k75 ? 1 : 0);
      B.fall = c0 && now > B.at0 && st.w >= K.k6 ? Math.min(20, Math.hypot(st.cam.x - c0.x, st.cam.y - c0.y, st.cam.z - c0.z) / ((now - B.at0) / 1000)) : 0;
      B.at0 = now;
      B.now = st;
      words(st.p, now, st);
      return st;
    };
    B.pose = function () {
      return B.now ? B.now.cam : null;
    };

    // ── the words on the screen (all set by q, except the manifest's typing) ──
    var W = X.el, last = {};
    function show(k, node, o) {
      if (!node) return;
      o = Math.round(o * 100) / 100;
      if (last[k] === o) return;
      last[k] = o;
      node.style.opacity = o;
      node.style.visibility = o > 0 ? "visible" : "hidden";
    }
    function text(node, t) {
      if (node && node.textContent !== t) node.textContent = t;
    }
    function row(label, v) {
      var s = String(v), dots = Math.max(2, 22 - label.length - s.length);
      return label + " " + new Array(dots).join("·") + " " + s;
    }
    function manifest() {
      var ok = X.status() === "ready";
      var v = function (n) {
        return ok ? fmt(n) : "—";
      };
      // COPY: needs approval (the manifest's labels)
      return [X.sim ? "COMPILING ARCHIVE · SIMULATION" : "COMPILING ARCHIVE", row("PEOPLE", v(X.people())), row("LETTERS", v(X.total())), row("COUNTRIES", v(X.countries()))].join("\n");
    }
    // a line that comes and goes with the scroll between a and b (0.02 to fade each way)
    function span(p, a, b) {
      return sm(a, a + 0.02, p) * (1 - sm(b - 0.02, b, p));
    }
    // COPY: needs approval (moved along the shot: the deaths line 4.5–9.5%, the leaflets 9.5–15.5%, "These carry …" and
    // "No one has written yet." 32.4–41.9% in the hold, the counter and "Showing …" 60.6–69.4%, the ratio 80.6–89.6%,
    // "Add yours →" 82.6–89.6%; one line each in js/story-debug/flags.js)
    function words(p, now, st) {
      var C = X.copy, n = X.people(), ok = X.status() === "ready", failed = X.status() === "failed";
      // K0: the file line and the manifest, typed out once the pin is reached (fully there when arriving later)
      if (!B.typeAt && (p > 0 || X.pinNear())) B.typeAt = p > 0.05 ? now - 1e6 : now;
      var m = manifest(), typed = B.typeAt ? Math.floor((now - B.typeAt) / 40) : 0;
      B.typing = !!B.typeAt && typed < m.length + 8;
      text(W.manifest, m.slice(0, Math.max(0, typed)));
      var k0 = 1 - sm(K.k1a, K.k1, p);
      show("file", W.file, k0);
      show("manifest", W.manifest, k0);
      // K1 and K2: the deaths, then the leaflets while the aircraft comes in (both before the camera moves)
      text(W.deaths, fmt(X.deaths) + C.deaths);
      show("deaths", W.deaths, span(p, 0.045, 0.095));
      text(W.leaflets, C.leaflets);
      show("leaflets", W.leaflets, span(p, 0.095, K.k3));
      // K5–K6, quiet in the hold: "These carry …", or with nobody yet, an empty hold and "No one has written yet."
      text(W.carry, C.carry);
      show("carry", W.carry, ok && n > 0 ? span(p, K.k5 - 0.01, K.k6 + 0.01) : 0);
      text(W.none, X.mineOn() ? C.first : C.none);
      show("none", W.none, ok && n === 0 ? span(p, K.k5 - 0.01, K.k6 + 0.01) : 0);
      // K8–K9b, slowing and at rest: the counter climbing with the sheets that have landed, and "Showing …"; gone
      // before the camera rises
      text(W.countN, fmt(st.counted));
      show("count", W.count, ok && n > 0 ? span(p, K.k8 + 0.01, K.k9b) : 0);
      // K10–K11, held still: the ratio (Archivo Black only here), and "Add yours →" for anyone who has not sent the form
      var dl = X.deaths;
      // COPY: needs approval (the ratio line, built from the true numbers)
      text(W.ratioD, !ok || n === 0 ? "" : n > dl ? C.more : fmt(n) + (n === 1 ? " person.\n" : " people.\n") + fmt(dl) + " lives.");
      // with nobody counted yet, a visitor whose own sheet lies on the field is told theirs is the first
      text(W.ratioS, n === 0 && ok ? (X.mineOn() ? C.first : C.none) + " " + C.room : C.room);
      show("ratio", W.ratio, ok && !failed ? span(p, K.k10, K.k11 + 0.015) : 0);
      show("add", W.add, ok && !X.mineOn() ? span(p, K.k10 + 0.02, K.k11 + 0.015) : 0);
    }

    B.debug = function () {
      var st = B.now, sch = B.sch, r2 = function (v) {
        return v === null || v === undefined ? null : Math.round(v * 100) / 100;
      };
      if (!st) return null;
      var t = st.tau, phase = st.p < K.k2 ? "field" : !sch || t < -A.DROP.G ? "air" : sch.dropEnd && t < sch.dropEnd ? "drop" : sch.mineLand !== null && t < sch.mineLand + 0.3 ? "mine" : "settled";
      return {
        q: Math.round(st.p * 10000) / 10000,
        phase: phase,
        tau: Math.round(t * 1000) / 1000,
        tauEnd: r2(sh.tauEnd),
        dropEnd: sch ? r2(sch.dropEnd) : null,
        lastOut: sch ? r2(sch.Dr) : null,
        mineAt: sch ? r2(sch.mineAt) : null,
        mineLand: sch ? r2(sch.mineLand) : null,
        counted: st.counted,
        landed: st.landed,
        stack: st.bh.map(function (h) {
          return Math.round(h / A.DROP.thick);
        }),
        cam: { x: r2(st.cam.x), y: r2(st.cam.y), z: r2(st.cam.z), pitch: Math.round((st.cam.pitch / D2R) * 10) / 10, fov: r2(st.cam.fov) },
        aircraft: st.airOp > 0,
        R: r2(sh.R),
      };
    };
    return B;
  };
})();
