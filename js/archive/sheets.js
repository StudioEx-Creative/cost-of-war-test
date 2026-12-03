/* The Archive · the sheets. Loaded on demand by js/room.js (see the honesty rules there).

   One sheet for each person who has joined, up to the device's cap. Every sheet comes to rest beside a
   point of the field, in a disc around the one brighter point (never on it), at least 0.42 units from
   any other sheet. One spot near the middle is kept clear for the visitor's own sheet. A sheet that
   carries an approved letter is bright and shows faint lines of writing, too small to read; the others
   are dim and blank. The words themselves are only ever read in the HTML reader.

   One InstancedMesh draws them all (drawn + 1 instances: the visitor's own is the last, hidden when
   they have not taken part). Where a sheet is, in the hold, falling or at rest, is worked out in the
   vertex shader from its own data and one clock (uFall: the drop's clock τ, which js/archive/beats.js
   makes from the scroll), so nothing is moved on the CPU and the same τ always gives the same picture.
   Before its time a sheet waits in a bundle in the hold (only the top one of each bundle is drawn),
   glides aft to the ramp's lip, leaves it, is pushed on by the aircraft (0.6 of its speed, gone within
   1.5 s), sinks at about 1.6 units a second, drifts on three shared slow winds, flutters and side-slips
   like a leaf, and is steered so that it touches down exactly on its landing spot. It then slides 0.12
   units and lies flat in 0.3 s. A sheet in the air near the lens fades and is then not drawn, so nothing
   clips or flashes. With no drop (aRel 0) every sheet simply lies at rest. */
(function () {
  "use strict";
  var A = (window.__archive = window.__archive || {});
  var SW = 0.24, SH = 0.34, GAP = 0.42;
  A.SHEET = { w: SW, h: SH };

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a ^= a << 13;
      a ^= a >>> 17;
      a ^= a << 5;
      return (a >>> 0) / 4294967296;
    };
  }
  A.rng = rng;
  function shuffle(a, r) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = (r() * (i + 1)) | 0, t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  // a grid of cells GAP wide: "is anything within GAP of here?" and "which sheet is under here?"
  function Grid() {
    this.m = new Map();
  }
  Grid.prototype.key = function (cx, cz) {
    return (cx + 32768) * 65536 + (cz + 32768);
  };
  Grid.prototype.add = function (x, z, i) {
    var k = this.key(Math.floor(x / GAP), Math.floor(z / GAP)), c = this.m.get(k);
    if (c) c.push(i);
    else this.m.set(k, [i]);
  };
  Grid.prototype.near = function (x, z, fn) {
    var cx = Math.floor(x / GAP), cz = Math.floor(z / GAP);
    for (var a = -1; a <= 1; a++)
      for (var b = -1; b <= 1; b++) {
        var c = this.m.get(this.key(cx + a, cz + b));
        if (c) for (var k = 0; k < c.length; k++) if (fn(c[k]) === false) return false;
      }
    return true;
  };

  // Where each of `drawn` sheets rests, and which of them carry the `bright` letters.
  A.layout = function (f, drawn, bright) {
    var r = rng(4021 + drawn), Lx = f.xz[0], Lz = f.xz[1];
    var R = Math.max(2.5, Math.min(24, Math.sqrt((drawn * 0.082) / (0.35 * Math.PI))));
    // the visitor's spot: 1.9 units from the one point, toward the middle of the field
    var dl = Math.hypot(Lx, Lz) || 1, Mx = Lx - (Lx / dl) * 1.9, Mz = Lz - (Lz / dl) * 1.9;
    var out = { n: 0, x: new Float32Array(drawn), z: new Float32Array(drawn), yaw: new Float32Array(drawn), pt: new Int32Array(drawn).fill(-1), letter: new Int32Array(drawn).fill(-1), R: R, L: { x: Lx, z: Lz }, mine: { x: Mx, z: Mz, yaw: 0.12 } };
    var g = new Grid();
    function free(x, z) {
      if (Math.hypot(x - Lx, z - Lz) < 1.2 || Math.hypot(x - Mx, z - Mz) < 0.9) return false;
      return g.near(x, z, function (j) {
        return Math.hypot(out.x[j] - x, out.z[j] - z) >= GAP;
      });
    }
    function put(x, z, yaw, pt) {
      var i = out.n++;
      out.x[i] = x;
      out.z[i] = z;
      out.yaw[i] = yaw;
      out.pt[i] = pt;
      g.add(x, z, i);
    }
    var r0 = 0, r1 = R;
    while (out.n < drawn && r0 < 90) {
      var cand = [];
      for (var i = 1; i < f.n; i++) {
        var d = Math.hypot(f.xz[2 * i] - Lx, f.xz[2 * i + 1] - Lz);
        if (d > r0 && d <= r1) cand.push(i);
      }
      shuffle(cand, r);
      for (var k = 0; k < cand.length && out.n < drawn; k++) {
        var p = cand[k], yaw = r() * Math.PI * 2, c = Math.cos(yaw), s = Math.sin(yaw);
        // the point sits just off the sheet's long edge, so its light still shows
        var x = f.xz[2 * p] - c * 0.17, z = f.xz[2 * p + 1] + s * 0.17;
        if (free(x, z)) put(x, z, yaw, p);
      }
      r0 = r1;
      r1 *= 1.3;
    }
    // only if the field has no room left (it has far more than any cap needs): open ground around it
    for (var tries = 0; out.n < drawn; tries++) {
      var a = r() * Math.PI * 2, rr = r1 * Math.sqrt(r()), x2 = Lx + Math.cos(a) * rr, z2 = Lz + Math.sin(a) * rr;
      if (tries > 200 * drawn || free(x2, z2)) put(x2, z2, r() * Math.PI * 2, -1);
    }
    // which sheets carry a letter: scattered, not gathered
    var order = shuffle(Array.from({ length: drawn }, function (_, j) { return j; }), r);
    for (var b = 0; b < Math.min(bright, drawn); b++) out.letter[order[b]] = b;
    out.grid = g;
    return out;
  };

  // the sheet under a point on the ground, or -1
  A.sheetAt = function (lay, x, z) {
    var hit = -1, best = 1e9;
    lay.grid.near(x, z, function (j) {
      var dx = x - lay.x[j], dz = z - lay.z[j], c = Math.cos(lay.yaw[j]), s = Math.sin(lay.yaw[j]);
      var lx = c * dx - s * dz, lz = s * dx + c * dz;
      if (Math.abs(lx) <= SW / 2 + 0.03 && Math.abs(lz) <= SH / 2 + 0.03) {
        var d = dx * dx + dz * dz;
        if (d < best) {
          best = d;
          hit = j;
        }
      }
    });
    return hit;
  };

  // the four corners of a sheet on the ground, for the ring around it
  A.corners = function (x, z, yaw) {
    var c = Math.cos(yaw), s = Math.sin(yaw), o = [];
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k) {
      var lx = (k[0] * SW) / 2, lz = (k[1] * SH) / 2;
      o.push([x + c * lx + s * lz, 0.02, z - s * lx + c * lz]);
    });
    return o;
  };

  // ── the drop: when and where each sheet leaves the ramp. Everything here is a function of the drop's
  //    clock τ (seconds; js/archive/beats.js makes τ from the scroll), so scrolling back plays it in reverse. ──
  // The aircraft flies up the S12 screen (-z) along x = L.x, the ramp's lip at height H0, at V units a second:
  // lip(τ) = (L.x, H0, zRel − Vτ). Sheets wait in bundles on the hold's floor (A.slots), the top one of each
  // showing; a sheet glides to the lip over G seconds, leaves it as the lip passes its place in a ribbon 2r long
  // (in order of landing z, the far edge first), and falls at about 1.6 units a second. The visitor's own
  // sheet lies on the floor ahead of the bundles and leaves last.
  var H0 = 12, V = 6, G = 0.4, GM = 1, THICK = 0.00055, FALL = 1.6, TAU = 0.5;
  A.DROP = { H0: H0, V: V, G: G, thick: THICK };
  // o: { x: L.x, z: zRel, r (half the ribbon), mine (the visitor's own sheet is on board), phone }
  A.schedule = function (lay, o) {
    var n = lay.n, order = Array.from({ length: n }, function (_, j) { return j; }), r = rng(77 + n);
    order.sort(function (a, b) { return lay.z[b] - lay.z[a]; });
    var Dr = n > 1 ? (2 * o.r) / V : 0, slots = A.slots(o.phone), B = Math.min(slots.length, Math.max(1, Math.ceil(n / 1000))), per = Math.max(1, Math.ceil(n / B));
    var rel = new Float32Array((n + 1) * 4), stack = new Float32Array((n + 1) * 4), land = new Float64Array(n), last = 0, prev = -1e9;
    var bundles = [];
    for (var b = 0; b < B; b++) bundles.push({ t: [] });
    for (var k = 0; k < n; k++) {
      var i = order[k], t = n > 1 ? (Dr * k) / (n - 1) : 0, v = FALL * (1 + 0.1 * (2 * r() - 1)), jx = (r() - 0.5) * 0.7;
      rel[4 * i] = t;
      rel[4 * i + 1] = o.x + jx;
      rel[4 * i + 2] = o.z - V * t;
      rel[4 * i + 3] = v;
      land[k] = t + (H0 + v * TAU) / v;
      last = Math.max(last, land[k]);
      // its bundle: the first sheets out are the tops of the first (aft) bundle
      var bi = Math.floor(k / per), top = k === bi * per, end = Math.min(n, (bi + 1) * per), sl = slots[bi];
      stack[4 * i] = sl[0];
      stack[4 * i + 1] = (end - k) * THICK;
      stack[4 * i + 2] = sl[1];
      stack[4 * i + 3] = top ? -1e9 : prev;
      bundles[bi].t.push(t);
      prev = t;
    }
    land.sort();
    var sch = { rel: rel, stack: stack, land: land, bundles: bundles, Dr: Dr, dropEnd: n ? last + 0.3 : 0, push: -0.6 * V, mineAt: null, mineLand: null };
    sch.end = sch.dropEnd;
    if (o.mine) {
      // the visitor's own sheet: last out, 0.6 s after the ribbon, on a gentler wind into its clear spot
      var tm = Dr + 0.6, vm = FALL;
      rel[4 * n] = tm;
      rel[4 * n + 1] = o.x;
      rel[4 * n + 2] = o.z - V * tm;
      rel[4 * n + 3] = vm;
      stack[4 * n] = 0;
      stack[4 * n + 1] = 0.002;
      stack[4 * n + 2] = slots[slots.length - 1][1] - 0.45;
      stack[4 * n + 3] = -1e9;
      sch.mineAt = tm;
      sch.mineLand = tm + (H0 + vm * TAU) / vm;
      sch.end = Math.max(sch.end, sch.mineLand + 0.3);
    }
    return sch;
  };
  // how high each bundle stands at τ (the sheets not yet gliding out)
  A.stackAt = function (sch, tau) {
    return sch.bundles.map(function (b) {
      var t = b.t, lo = 0, hi = t.length;
      while (lo < hi) {
        var m = (lo + hi) >> 1;
        if (t[m] - G <= tau) lo = m + 1;
        else hi = m;
      }
      return (t.length - lo) * THICK;
    });
  };
  // where the visitor's sheet is t seconds after it left the lip: the shader's own sums for it (its fixed values,
  // no push, the gentler wind), so its tag can ride with it
  var MINE_SEED = 0.5, WIND = 0.7;
  function wind(t, s) {
    return [Math.sin(0.21 * t + s * 6.2832) + 0.6 * Math.sin(0.53 * t + 1.7 + s * 3.1) + 0.3 * Math.sin(1.31 * t + 4.2 * s), 0.6 * (Math.sin(0.17 * t + 2.1 + s * 5.3) + 0.5 * Math.sin(0.61 * t + 0.4 + s * 2.3))];
  }
  A.minePos = function (sch, lay, t) {
    var n = lay.n, t0 = sch.rel[4 * n], v = sch.rel[4 * n + 3], r0 = [sch.rel[4 * n + 1], sch.rel[4 * n + 2]], L = [lay.mine.x, lay.mine.z];
    var T = (H0 + v * TAU) / v, tt = Math.min(t, T), s = MINE_SEED, wk = 0.45, a = 0.3 * 6.2832, wl = 1.6 + 1.4 * 0.5, ph = 0.2 * 6.2832;
    var sd = [Math.cos(a), Math.sin(a)], trav = [L[0] - r0[0], L[1] - r0[1]], tl = Math.max(Math.hypot(trav[0], trav[1]), 1e-3), slide = [(0.12 * trav[0]) / tl, (0.12 * trav[1]) / tl];
    function drift(x) {
      var w1 = wind(t0 + x, s), w0 = wind(t0, s), k = 0.25 * (Math.cos(ph) - Math.cos(wl * x + ph));
      return [wk * (WIND * (w1[0] - w0[0]) + sd[0] * k), wk * (WIND * (w1[1] - w0[1]) + sd[1] * k)];
    }
    var dT = drift(T), d = drift(tt), u = tt / T, e = u * u * (3 - 2 * u), lu = Math.max(0, Math.min(1, (t - T) / 0.3)), le = 1 - (1 - lu) * (1 - lu);
    return {
      x: r0[0] + d[0] + (L[0] - slide[0] - r0[0] - dT[0]) * e + slide[0] * le,
      y: 0.02 + Math.max(0, H0 - v * tt + v * TAU * (1 - Math.exp(-tt / TAU))),
      z: r0[1] + d[1] + (L[1] - slide[1] - r0[1] - dT[1]) * e + slide[1] * le,
    };
  };
  // put a schedule (or "at rest, no drop" with null) into the mesh
  A.setDrop = function (mesh, sch) {
    var a = mesh.geometry.getAttribute("aRel"), b = mesh.geometry.getAttribute("aStack");
    if (sch) {
      a.array.set(sch.rel);
      b.array.set(sch.stack);
    } else {
      a.array.fill(0);
      b.array.fill(0);
    }
    a.needsUpdate = b.needsUpdate = true;
    mesh.material.uniforms.uPush.value.set(0, sch ? sch.push : 0);
  };

  var VERT = [
    "attribute vec3 aLand;", // x, z, yaw at rest
    "attribute vec4 aInfo;", // bright, mine (0 not, 1 with a letter, 2 without, -1 hidden), filter match, curl
    "attribute float aSeed;",
    "attribute vec4 aRel;", // release time, release x, release z, fall speed (0: no drop, simply at rest)
    "attribute vec4 aStack;", // its place in the hold (x, y, z from the lip) and when the sheet above it leaves
    "uniform float uTime, uWobble, uFog, uFall, uH0, uWind, uKeep, uPass;",
    "uniform vec2 uPush; uniform vec3 uAir; uniform vec4 uLens;",
    "varying vec2 vUv; varying vec4 vInfo; varying float vFog; varying float vSeed; varying float vShade; varying float vNear; varying float vLit;",
    "float h1(float n) { return fract(sin(n) * 43758.5453); }",
    "vec3 rot(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }",
    // three slow winds shared by every sheet (by the drop's own clock), a little different for each
    "vec2 wind(float t, float s) { return vec2(sin(0.21 * t + s * 6.2832) + 0.6 * sin(0.53 * t + 1.7 + s * 3.1) + 0.3 * sin(1.31 * t + 4.2 * s), 0.6 * (sin(0.17 * t + 2.1 + s * 5.3) + 0.5 * sin(0.61 * t + 0.4 + s * 2.3))); }",
    "void main() {",
    "  vInfo = aInfo; vSeed = aSeed; vUv = uv; vNear = 1.0; vLit = 1.0;",
    "  float t = uFall - aRel.x, gl = aInfo.y > 0.5 ? " + GM.toFixed(1) + " : " + G.toFixed(1) + ";",
    // hidden: no own sheet; or in the hold under another sheet (only the top of each bundle shows)
    "  if (aInfo.y < -0.5 || (aRel.w > 0.0 && t < -gl && uFall < aStack.w - " + G.toFixed(1) + ")) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); vFog = 0.0; vShade = 0.0; return; }",
    "  vec2 L = aLand.xy;",
    "  vec3 pos = vec3(L.x, 0.02, L.y), ax = vec3(1.0, 0.0, 0.0), tax = vec3(1.0, 0.0, 0.0);",
    "  float yaw = aLand.z, f = 0.0, th = 0.0, rest = 1.0, held = 0.0;",
    "  if (aRel.w > 0.0) {",
    "    float v = aRel.w, T = (uH0 + v * 0.5) / v, tt = clamp(t, 0.0, T);",
    "    float hA = h1(aSeed * 17.3), hB = h1(aSeed * 29.1), hC = h1(aSeed * 41.7), hD = h1(aSeed * 53.9);",
    // the visitor's own sheet takes fixed values, so js/archive/sheets.js (A.minePos) can follow it exactly
    "    if (aInfo.y > 0.5) { hA = 0.3; hB = 0.5; hC = 0.2; hD = 0.4; }",
    "    vec2 sd = vec2(cos(hA * 6.2832), sin(hA * 6.2832));", // the side-slip's direction
    "    float wl = 1.6 + 1.4 * hB, ph = hC * 6.2832;",
    "    vec2 r0 = aRel.yz, trav = L - r0, slide = 0.12 * trav / max(length(trav), 1e-3);",
    // the drift: the aircraft's push (damped), the winds, the leaf's side-slip; at tt and at touchdown
    // (the visitor's own sheet: no push, and a gentler wind)
    // (each sheet is thrown a little to the side as it leaves, so the stream opens into a fan, not a rope)
    "    bool own = aInfo.y > 0.5; vec2 push = own ? vec2(0.0) : uPush + vec2((hA - 0.5) * 3.2, (hD - 0.5) * 1.6); float wk = own ? 0.45 : 1.0;",
    "    vec2 dT = push * 0.5 * (1.0 - exp(-T / 0.5)) + wk * (uWind * (wind(aRel.x + T, aSeed) - wind(aRel.x, aSeed)) + sd * 0.25 * (cos(ph) - cos(wl * T + ph)));",
    "    vec2 d = push * 0.5 * (1.0 - exp(-tt / 0.5)) + wk * (uWind * (wind(aRel.x + tt, aSeed) - wind(aRel.x, aSeed)) + sd * 0.25 * (cos(ph) - cos(wl * tt + ph)));",
    "    float u = tt / T, e = u * u * (3.0 - 2.0 * u);",
    // steered so that it touches down exactly where it will slide to rest
    "    vec2 xz = r0 + d + (L - slide - r0 - dT) * e;",
    "    float lu = clamp((t - T) / 0.3, 0.0, 1.0), le = 1.0 - (1.0 - lu) * (1.0 - lu);",
    "    xz += slide * le;",
    "    pos = vec3(xz.x, 0.02 + max(0.0, uH0 - v * tt + v * 0.5 * (1.0 - exp(-tt / 0.5))), xz.y);",
    // flutter about a random axis (0.6 to 1.8 rad/s), the leaf's tilt with its slip; both lie flat on landing
    "    float k = 1.0 - le, A = 0.5 + 0.6 * hD, rate = 0.6 + 1.2 * h1(aSeed * 67.1);",
    "    ax = normalize(vec3(h1(aSeed * 71.3) - 0.5, h1(aSeed * 83.9) - 0.5, h1(aSeed * 97.1) - 0.5) + vec3(1e-4));",
    "    f = k * A * sin(rate / A * tt + ph * 1.3);",
    "    th = k * 0.35 * sin(wl * tt + ph);",
    "    tax = vec3(-sd.y, 0.0, sd.x);",
    "    yaw = aLand.z + (hB - 0.5) * 0.8 * (tt - T);",
    "    rest = lu;",
    // in the hold every bundle's top shows dim, so it never flickers as sheets leave; a bright one brightens once lifted
    "    vLit = smoothstep(-gl, 0.5, t);",
    "    if (t < 0.0) {",
    // in the hold, on its bundle, then gliding aft to the lip (lifting a little), turning into its first pose
    "      float g = clamp((t + gl) / gl, 0.0, 1.0), ge = g * g * (3.0 - 2.0 * g);",
    "      pos = mix(uAir + aStack.xyz, vec3(aRel.y, uAir.y + 0.02, uAir.z), ge) + vec3(0.0, 0.12 * sin(3.1416 * ge), 0.0);",
    "      yaw *= ge; f *= ge; th *= ge; rest = 0.0; held = g > 0.0 ? 0.0 : 1.0;",
    "    }",
    "  }",
    "  vec3 p = position;",
    // a slight curl across the sheet (4 to 8 degrees at the edges), and at rest the faintest stir at the corners (under 0.5 degrees)
    "  p.z = p.x * p.x * aInfo.w;",
    "  p.z += rest * uWobble * sin(uTime * (0.6 + 0.5 * aSeed) + aSeed * 6.2832) * 0.0087 * max(abs(p.x), abs(p.y));",
    "  vec3 q = vec3(p.x, p.z, -p.y), n = vec3(0.0, 1.0, 0.0);",
    "  q = rot(q, ax, f); n = rot(n, ax, f);",
    "  float c = cos(yaw), s = sin(yaw);",
    "  q = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z); n = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z);",
    "  q = rot(q, tax, th) + pos; n = rot(n, tax, th);",
    "  vec4 mv = viewMatrix * vec4(q, 1.0);",
    "  float dd = length((viewMatrix * vec4(pos, 1.0)).xyz);",
    // near the lens a sheet in the air fades and, closer still, is not drawn at all, so nothing clips or flashes;
    // beyond the lens budget (uKeep) it fades from further out. Sheets lying still never fade. The fading ones are
    // drawn only in the see-through second pass (uPass 1), the rest only in the first.
    "  if (held < 0.5 && rest < 1.0) {",
    "    vec2 band = h1(aSeed * 113.1) < uKeep ? uLens.xy : uLens.zw;",
    "    vNear = mix(smoothstep(band.y, band.x, dd), 1.0, rest);",
    "  }",
    "  if (vNear <= 0.0 || (vNear < 1.0) != (uPass > 0.5)) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); vFog = 0.0; vShade = 0.0; return; }",
    "  gl_Position = projectionMatrix * mv;",
    "  vFog = exp(-uFog * uFog * dd * dd);",
    // a soft key light from far above: a tilted sheet catches less of it
    "  vShade = (0.94 + 0.06 * fract(aSeed * 13.7)) * mix(0.72, 1.0, abs(n.y));",
    "}",
  ].join("\n");
  var FRAG = [
    "uniform vec3 uGround, uPaper, uBlue;",
    "uniform float uFade;",
    "varying vec2 vUv; varying vec4 vInfo; varying float vFog; varying float vSeed; varying float vShade; varying float vNear; varying float vLit;",
    "float hash(float n) { return fract(sin(n) * 43758.5453); }",
    "void main() {",
    "  float bright = vInfo.x, mine = vInfo.y, match = vInfo.z;",
    "  vec3 col = uPaper * (bright > 0.5 ? mix(0.35, 1.0, vLit) : 0.35);",
    "  if (bright > 0.5 && match > 0.5) {",
    // lines of writing, far too small to read: this sheet carries a letter
    "    float fy = (1.0 - vUv.y) * 18.0, row = floor(fy), fr = fract(fy);",
    "    float len = 0.45 + 0.4 * hash(row * 7.13 + vSeed * 91.7);",
    "    float band = smoothstep(0.38, 0.46, fr) * (1.0 - smoothstep(0.54, 0.62, fr));",
    "    float on = step(0.14, vUv.x) * step(vUv.x, 0.14 + len * 0.72) * step(2.0, row) * step(row, 15.5);",
    "    float aa = clamp(1.6 - fwidth(fy) * 2.2, 0.0, 1.0);",
    "    col *= 1.0 - 0.2 * band * on * aa * vLit;",
    "    col += vec3(0.018, 0.010, 0.0);", // a warm-neutral lift, from the field's light under it
    "  }",
    "  if (match < 0.5) col = uPaper * 0.15;",
    "  col *= vShade;",
    "  if (mine > 0.5) {",
    "    col = uPaper * (mine > 1.5 ? 0.35 : 1.0);",
    "    float e = min(min(vUv.x, 1.0 - vUv.x) * 0.24, min(vUv.y, 1.0 - vUv.y) * 0.34);",
    "    if (mine < 1.5 && e < 0.009) col = vec3(1.0);",
    "    if (vUv.x * 0.24 < 0.045 && (1.0 - vUv.y) * 0.34 < 0.045) col = uBlue;",
    "  }",
    "  gl_FragColor = vec4(mix(uGround, col, vFog * uFade * vNear), 1.0);",
    "}",
  ].join("\n");

  // The mesh. lay from A.layout; mine: 0 (no own sheet), 1 (with a letter), 2 (without)
  A.sheetMesh = function (THREE, lay, mine) {
    var drawn = lay.n, n = drawn + 1;
    var geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(SW, SH, 2, 1));
    var land = new Float32Array(n * 3), info = new Float32Array(n * 4), seed = new Float32Array(n), r = rng(911);
    for (var i = 0; i < n; i++) {
      var own = i === drawn;
      land[3 * i] = own ? lay.mine.x : lay.x[i];
      land[3 * i + 1] = own ? lay.mine.z : lay.z[i];
      land[3 * i + 2] = own ? lay.mine.yaw : lay.yaw[i];
      info[4 * i] = !own && lay.letter[i] >= 0 ? 1 : 0;
      info[4 * i + 1] = own ? (mine ? mine : -1) : 0;
      info[4 * i + 2] = 1;
      info[4 * i + 3] = Math.tan(((4 + 4 * r()) * Math.PI) / 180) / (SW / 2) / 2; // edge lift for a 4–8° curl
      seed[i] = own ? MINE_SEED : r();
    }
    geo.setAttribute("aLand", new THREE.InstancedBufferAttribute(land, 3));
    geo.setAttribute("aInfo", new THREE.InstancedBufferAttribute(info, 4));
    geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 1));
    geo.setAttribute("aRel", new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    geo.setAttribute("aStack", new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    geo.instanceCount = n;
    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWobble: { value: 1 },
        uFog: { value: 0.022 },
        uFall: { value: 1e5 },
        uFade: { value: 1 },
        uH0: { value: H0 },
        uWind: { value: 0.7 },
        uPush: { value: new THREE.Vector2(0, 0) },
        uAir: { value: new THREE.Vector3(0, H0, 1e4) },
        // the near-lens fade: shown beyond x, not drawn within y; beyond the lens budget z, w (laptop; phones further out)
        uLens: { value: new THREE.Vector4(1.6, 0.7, 3.0, 2.2) },
        uKeep: { value: 1 },
        uPass: { value: 0 },
        uGround: { value: new THREE.Color(0x0a0a0a) },
        uPaper: { value: new THREE.Color(0xe9e6df) },
        uBlue: { value: new THREE.Color(0x3c8fde) },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: THREE.DoubleSide,
      extensions: { derivatives: true },
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    // the second pass: only the fading sheets, over the rest (same geometry, same uniforms), each faded toward the ground
    // and laid over the picture by the lighter of the two, so it never cuts a darker shape out of a sheet behind it
    var u2 = Object.assign({}, mat.uniforms, { uPass: { value: 1 } });
    mesh.fade = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u2, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, extensions: { derivatives: true }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation }));
    mesh.fade.frustumCulled = false;
    mesh.fade.renderOrder = 2.5;
    mesh.fade.visible = false;
    mesh.add(mesh.fade);
    return mesh;
  };
  // show or hide the visitor's sheet, and which kind it is
  A.setMine = function (mesh, mine) {
    var a = mesh.geometry.getAttribute("aInfo"), i = mesh.geometry.instanceCount - 1;
    a.array[4 * i + 1] = mine ? mine : -1;
    a.needsUpdate = true;
  };
  // filters: a sheet that does not match is dimmed to 15%
  A.setMatch = function (mesh, lay, fn) {
    var a = mesh.geometry.getAttribute("aInfo");
    for (var i = 0; i < lay.n; i++) a.array[4 * i + 2] = fn(i) ? 1 : 0;
    a.needsUpdate = true;
  };

  // A soft beam from above onto the visitor's sheet (only when it carries their letter). It turns to
  // face the camera about the upright, and is brightest where it meets the paper.
  A.beamMesh = function (THREE, at) {
    var geo = new THREE.PlaneGeometry(1, 1, 1, 1);
    geo.translate(0, 0.5, 0);
    var mat = new THREE.ShaderMaterial({
      uniforms: { uAt: { value: new THREE.Vector3(at.x, 0.02, at.z) }, uOn: { value: 1 } },
      vertexShader: [
        "uniform vec3 uAt; varying vec2 vUv;",
        "void main() {",
        "  vec3 t = cameraPosition - uAt; t.y = 0.0;",
        "  vec3 side = normalize(vec3(t.z, 0.0, -t.x) + vec3(1e-5, 0.0, 0.0));",
        "  float w = mix(0.5, 0.14, position.y);",
        "  vec3 p = uAt + side * position.x * w + vec3(0.0, position.y * 3.4, 0.0);",
        "  vUv = vec2(position.x + 0.5, position.y);",
        "  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);",
        "}",
      ].join("\n"),
      fragmentShader: [
        "uniform float uOn; varying vec2 vUv;",
        "void main() {",
        "  float x = abs(vUv.x * 2.0 - 1.0);",
        "  float a = uOn * 0.2 * pow(1.0 - vUv.y, 1.6) * (1.0 - x * x) * smoothstep(0.0, 0.04, vUv.y);",
        "  gl_FragColor = vec4(vec3(1.0), a);",
        "}",
      ].join("\n"),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    var m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.renderOrder = 3;
    return m;
  };
})();
