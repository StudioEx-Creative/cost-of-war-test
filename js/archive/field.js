/* The Archive · the field. Loaded on demand by js/room.js (see the honesty rules there).

   The ground of the Archive is S12's field ("The Human Impact", js/story/scenes.js): one faint point
   for each person killed in armed conflict in a year, and one brighter point. This file repeats S12's
   generator step for step (the same xorshift numbers from seed 2447, drawn in the same order, the same
   cloud term, mask and brightness), so the points fall where S12 put them on this screen. js/story is
   read only, so the generator lives here twice: if S12's changes, this one must change with it.
   The count is never typed here: it is DEATHS_PER_YEAR from js/data.js, the figure S12 prints.

   World units: S12's screen seen straight down from a height of 40 through a 50° lens, so one pixel
   of S12 is 2·40·tan 25° / H units. The field lies on the ground (y = 0); the points ARE the ground. */
(function () {
  "use strict";
  var A = (window.__archive = window.__archive || {});
  function sm(e0, e1, x) {
    var t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  // the deaths figure, from js/data.js through the story (or straight from js/data.js without it)
  A.deaths = function () {
    try {
      if (window.Story && Story.get) return Number(Story.get("DEATHS_PER_YEAR")) || 0;
    } catch (e) {}
    /* global DEATHS_PER_YEAR */
    return typeof DEATHS_PER_YEAR === "number" ? DEATHS_PER_YEAR : 0;
  };

  // S12's viewport: the story's own, or the story's rules worked out here when it is not on the page
  A.storyView = function () {
    var v = null;
    try {
      v = window.Story && Story.debug && Story.debug.vp();
    } catch (e) {}
    if (v && v.W && v.H) return { W: v.W, H: v.H, phone: !!v.phone, k: v.k };
    var W = window.innerWidth, H = window.innerHeight, ph = W < 768 || (W <= 1024 && H > W), kt = ph ? W / 375 : Math.min(W / 1440, H / 900);
    return { W: W, H: H, phone: ph, k: ph ? Math.min(kt, (H - 312 * kt) / 500) : kt };
  };

  // The generator. run(m) makes up to m more tries and says whether it has finished, so it can run
  // in slices while the reader scrolls. Vertex 0 is the one brighter point (alpha -1 marks it).
  A.field = function (v, N) {
    var ph = v.phone, W = v.W, H = v.H * (ph ? 0.79 : 1), q = ph || W * H < 5e5 ? 2 : 1, u = 1 / (ph ? 120 : 260) / v.k,
      ox = (W * 2) / 3, oy = v.H * (ph ? 0.29 : 1 / 3), a = 2447, n = 1, t = 0,
      w = Math.ceil(W * q), used = new Uint8Array(w * Math.ceil(H * q)),
      s = (2 * 40 * Math.tan((25 * Math.PI) / 180)) / v.H,
      xz = new Float32Array(N * 2), al = new Float32Array(N);
    function r() {
      a ^= a << 13;
      a ^= a >>> 17;
      a ^= a << 5;
      return (a >>> 0) / 4294967296;
    }
    xz[0] = (ox - W / 2) * s;
    xz[1] = (oy - v.H / 2) * s;
    al[0] = -1;
    var f = {
      xz: xz, al: al, s: s, q: q, N: N, phone: ph,
      glow: (ph ? 170 : 300) * v.k * s, // S12's glow around the one point, in world units
      rect: [(-W / 2) * s, (-v.H / 2) * s, (W / 2) * s, (H - v.H / 2) * s], // the field's edges on the ground (x0, z0, x1, z1)
      n: 1,
      done: N < 1,
      run: function (m) {
        var x, y, X, Y, c, i, px, py;
        for (m += t; n < N && t < 2e7 && t < m; t++) {
          x = r() * W;
          y = r() * H;
          X = x / W;
          Y = y / v.H;
          px = (x * q) | 0;
          py = (y * q) | 0;
          i = py * w + px;
          c = Math.sin(2.4 * x * u + 2 * Math.sin(1.7 * y * u)) + Math.sin(2.2 * y * u + 2 * Math.sin(1.9 * x * u));
          if (
            !used[i] &&
            Math.hypot(x - ox, y - oy) > 10 &&
            r() < (0.9 + 0.05 * c) * (ph ? sm(0.78, 0.52, Y + 0.1 - 0.1 * X) : sm(0.74, 0.3, Y - 0.42 * X) * sm(0.55, 1.3, Math.hypot(3.13 * X - 0.98, 5.45 * Y - 4.34)))
          ) {
            used[i] = 1;
            // S12 keeps this value in a byte, so it is whole: the same here
            al[n] = Math.floor(20 + 220 * Math.pow(r(), 4.6) * (0.65 + 0.175 * c)) / 255;
            xz[2 * n] = ((px + 0.5) / q - W / 2) * s;
            xz[2 * n + 1] = ((py + 0.5) / q - v.H / 2) * s;
            n++;
          }
        }
        f.n = n;
        f.done = n >= N || t >= 2e7;
        if (f.done) used = null;
        return f.done;
      },
    };
    return f;
  };

  // The points: one draw call, a small sprite each, added onto the ground colour (on #0A0A0A that is
  // S12's white at the same alpha), no depth writing. Fog is worked out here so the far field fades.
  A.fieldMesh = function (THREE, f, dpr) {
    var n = f.n, pos = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      pos[3 * i] = f.xz[2 * i];
      pos[3 * i + 2] = f.xz[2 * i + 1];
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aA", new THREE.BufferAttribute(f.al.subarray(0, n).slice(), 1));
    var k = dpr / f.q;
    var m = new THREE.ShaderMaterial({
      uniforms: {
        uPx: { value: Math.max(1, k) },
        uGain: { value: k < 1 ? k * k : 1 },
        uOne: { value: 39 * dpr }, // S12: an 11 px point with a 14 px soft shadow
        uFog: { value: 0.022 },
        uFade: { value: 1 },
        // seen from straight above (S12's frame) the field's edges are the screen's; once the camera tilts
        // they would show as a hard-edged shape, so the points fade out over this many units toward them
        uEdge: { value: 9 },
        uRect: { value: new THREE.Vector4(f.rect[0], f.rect[1], f.rect[2], f.rect[3]) },
      },
      vertexShader: [
        "attribute float aA;",
        "uniform float uPx, uGain, uOne, uFog, uFade, uEdge;",
        "uniform vec4 uRect;",
        "varying float vA; varying float vOne;",
        "void main() {",
        "  vec4 mv = modelViewMatrix * vec4(position, 1.0);",
        "  gl_Position = projectionMatrix * mv;",
        "  float d = length(mv.xyz);",
        "  vOne = aA < 0.0 ? 1.0 : 0.0;",
        "  float e = min(min(position.x - uRect.x, uRect.z - position.x), min(position.z - uRect.y, uRect.w - position.z));",
        "  float edge = uEdge > 0.0 ? smoothstep(0.0, uEdge, e) : 1.0;",
        "  vA = (aA < 0.0 ? 1.0 : min(1.0, aA * uGain) * edge) * exp(-uFog * uFog * d * d) * uFade;",
        "  gl_PointSize = aA < 0.0 ? uOne : uPx;",
        "}",
      ].join("\n"),
      fragmentShader: [
        "varying float vA; varying float vOne;",
        "void main() {",
        "  float a = vA;",
        "  if (vOne > 0.5) {",
        "    float r = length(gl_PointCoord * 2.0 - 1.0);",
        "    a *= r < 0.28 ? 1.0 : 0.55 * exp(-pow((r - 0.28) / 0.26, 2.0));",
        "  }",
        "  gl_FragColor = vec4(vec3(245.0 / 255.0), a);",
        "}",
      ].join("\n"),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    var p = new THREE.Points(g, m);
    p.frustumCulled = false;
    p.renderOrder = 2;
    return p;
  };
})();
