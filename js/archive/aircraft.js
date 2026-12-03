/* The Archive · the aircraft. Loaded on demand by js/room.js (see the honesty rules there).

   Two drawings in the language of S05's drawings (js/story-assets/s05-drawings.js): white hairlines,
   no fill, no lights, never realistic, never a thermal look, never a reticle, never firing.

   · A.lines: the aircraft in 3D for the shot (js/archive/beats.js), with its hold, its ramp and upper
     door, and the bundles of paper inside, built here from simple shapes (no model files) and drawn as
     soft 1.5 px ribbons in one draw call.
   · A.drawAircraft: the flat side view, for the 2D still drawn without 3D (js/archive/still.js) only.

   ARCHIVE_AIRCRAFT (js/room.js): 'ac130' (the default) adds the side guns (in 3D on its true port side,
   in the flat drawing seen end-on in their ports) and the sensor ball under the nose; 'c130' leaves them
   out. Neither is ever drawn firing. (The flat drawing shows the gun side flying left to right, which a
   real left-to-right pass would not: design D3.) */
(function () {
  "use strict";
  var A = (window.__archive = window.__archive || {});
  var DW = 300, DH = 100; // the drawing's own units; each frame is DW × DH
  // where the sheets leave the open ramp, in drawing units
  var RAMP = { x: 100, y: 79 };
  A.AIR = { aspect: DW / DH, ramp: { x: RAMP.x / DW - 0.5, y: 0.5 - RAMP.y / DH }, DW: DW, DH: DH };

  function draw(g, kind, frame) {
    var open = frame / 3; // 0 closed … 1 open
    function line(pts, dash) {
      g.setLineDash(dash || []);
      g.beginPath();
      g.moveTo(pts[0], pts[1]);
      for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      g.stroke();
    }
    function ring(x, y, rx, ry, dash) {
      g.setLineDash(dash || []);
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.setLineDash([]);
    // the fuselage: top line, the blunt nose, the belly to the ramp's hinge
    g.beginPath();
    g.moveTo(44, 41);
    g.lineTo(250, 40);
    g.bezierCurveTo(267, 40, 281, 44, 287, 51);
    g.bezierCurveTo(292, 57, 290, 64, 282, 68);
    g.bezierCurveTo(272, 72, 262, 72, 250, 72);
    g.lineTo(120, 72);
    g.stroke();
    // the upswept tail cone, above the ramp
    line([44, 41, 34, 45, 38, 49, 72, 57]);
    // the ramp, hinged at the belly (120, 72); it swings down as it opens
    var a = (open * 28 * Math.PI) / 180, hx = 120, hy = 72, dx = 72 - hx, dy = 57 - hy;
    var ex = hx + dx * Math.cos(a) - dy * Math.sin(a), ey = hy + dx * Math.sin(a) + dy * Math.cos(a);
    line([hx, hy, ex, ey]);
    if (frame > 0) line([72, 57, ex, ey], [3, 4]); // the opening: dashed
    // cockpit glazing and the crew door
    line([258, 44, 268, 45, 276, 49]);
    line([236, 48, 236, 62, 244, 62, 244, 48, 236, 48]);
    // the fin and the tailplane, edge-on
    line([46, 41, 26, 6, 40, 6, 82, 40]);
    line([12, 39, 66, 38, 66, 41, 12, 41, 12, 39]);
    // the high wing, edge-on (an airfoil), across the fuselage top
    g.setLineDash([]);
    g.beginPath();
    g.moveTo(128, 40);
    g.bezierCurveTo(136, 33, 172, 32, 194, 38);
    g.lineTo(128, 41);
    g.stroke();
    // four nacelles under the wing, staggered: the near pair solid with their propeller discs dashed,
    // the far pair dashed (hidden lines)
    [[-14, 2, [2, 3]], [-2, 3, [2, 3]], [0, 0, null], [14, 3, null]].forEach(function (o) {
      var x = 146 + o[0], y = 41 + o[1];
      line([x, y, x + 40, y, x + 46, y + 3, x + 46, y + 8, x + 40, y + 10, x + 4, y + 10, x, y + 7], o[2]);
      if (!o[2]) ring(x + 48, y + 5, 2, 17, [2, 3]);
    });
    if (kind !== "c130") {
      // the side guns: barrels out of their ports, pointing down and out (never firing), and the sensor
      // ball under the nose
      [[104, 61, 3.2], [146, 62, 2.2], [222, 63, 1.6]].forEach(function (gn) {
        ring(gn[0], gn[1], gn[2], gn[2]);
        line([gn[0] - gn[2] * 0.7, gn[1] + gn[2] * 0.7, gn[0] - gn[2] * 0.7 - 7, gn[1] + gn[2] * 0.7 + 5]);
      });
      line([262, 72, 262, 75]);
      ring(262, 79, 4, 4);
    }
  }

  // the drawing itself, for the still picture without 3D (js/archive/still.js): one frame, in drawing units
  A.drawAircraft = draw;

  // ── The aircraft in 3D, for the shot (js/archive/beats.js): white line art in the same language, built here
  //    from simple shapes. Units are the field's; the origin is the open ramp's lip (where the sheets leave),
  //    the nose points to -z, up is +y. About 8 long and 10 across; the hold is 3.3 × 0.8 × 0.72.
  //    Every edge is a soft ribbon 1.5 CSS px wide drawn in screen space (one instanced draw call), white at
  //    40%, no fill, no lights; depth-tested against the paper. Groups: 0 fixed, 1 the ramp (hinged at the
  //    floor), 2 the upper door (hinged up), 3 to 10 the bundles of paper (their height set each frame). ──
  var HINGE = -0.8, AXY = 0.45, RX = 0.62, RY = 0.66;
  A.HOLD = { hinge: HINGE, front: -4.1 };
  function build(kind, phone) {
    var S = [];
    function seg(a, b, g) {
      S.push(a[0], a[1], a[2], b[0], b[1], b[2], g || 0);
    }
    function poly(pts, g, closed) {
      for (var i = 0; i + 1 < pts.length; i++) seg(pts[i], pts[i + 1], g);
      if (closed) seg(pts[pts.length - 1], pts[0], g);
    }
    function ring(c, rx, ry, n, a0, a1, dash, plane) {
      var pts = [];
      for (var i = 0; i <= n; i++) {
        var a = a0 + ((a1 - a0) * i) / n, u = Math.cos(a), v = Math.sin(a);
        pts.push(plane === "xz" ? [c[0] + rx * u, c[1], c[2] + ry * v] : plane === "yz" ? [c[0], c[1] + ry * v, c[2] + rx * u] : [c[0] + rx * u, c[1] + ry * v, c[2]]);
      }
      for (i = 0; i < n; i++) if (!dash || i % 2 === 0) seg(pts[i], pts[i + 1]);
      return pts;
    }
    var T = Math.PI * 2;
    // the fuselage: frame rings (16-gons, the hold's ribs) from the hinge to the cockpit, then the blunt nose
    var zs = phone ? [HINGE, -2.0, -3.2, -4.6, -6.0] : [HINGE, -1.55, -2.3, -3.05, -3.8, -4.55, -5.3, -6.0], last = zs[zs.length - 1];
    zs.forEach(function (z) {
      ring([0, AXY, z], RX, RY, 16, 0, T);
    });
    ring([0, AXY + 0.08, -6.6], RX * 0.72, RY * 0.68, 12, 0, T);
    var nose = [0, AXY + 0.02, -7.05];
    // six stringers along it, to the nose
    for (var k = 0; k < 6; k++) {
      var a = (k * T) / 6 + T / 12, u = Math.cos(a), v = Math.sin(a);
      seg([RX * u, AXY + RY * v, HINGE], [RX * u, AXY + RY * v, last]);
      seg([RX * u, AXY + RY * v, last], [RX * 0.72 * u, AXY + 0.08 + RY * 0.68 * v, -6.6]);
      seg([RX * 0.72 * u, AXY + 0.08 + RY * 0.68 * v, -6.6], nose);
    }
    // the cockpit glazing: a short line across the nose's upper side
    seg([-0.3, AXY + 0.5, -6.2], [0.3, AXY + 0.5, -6.2]);
    // the upswept tail cone above the ramp: open below, closing to a point
    [[-0.2, 0.95, 0.5, 0.3], [0.6, 1.02, 0.34, 0.2]].forEach(function (r) {
      ring([0, r[1], r[0]], r[2], r[3], 8, 0, Math.PI);
    });
    ring([0, 1.1, 1.4], 0.18, 0.1, 8, 0, T);
    var tip = [0, 1.15, 1.75];
    [[RX, AXY], [-RX, AXY]].forEach(function (s) {
      poly([[s[0], s[1], HINGE], [Math.sign(s[0]) * 0.5, 0.95, -0.2], [Math.sign(s[0]) * 0.34, 1.02, 0.6], [Math.sign(s[0]) * 0.18, 1.1, 1.4], tip]);
    });
    poly([[0, AXY + RY, HINGE], [0, 1.25, -0.2], [0, 1.22, 0.6], [0, 1.2, 1.4], tip]);
    // the fin and the tailplane
    poly([[0, 1.24, 0.1], [0, 2.9, 1.25], [0, 2.9, 1.8], [0, 1.18, 1.72]]);
    [1, -1].forEach(function (sx) {
      poly([[sx * 0.15, 1.2, 0.95], [sx * 1.9, 1.2, 1.35], [sx * 1.9, 1.2, 1.75], [sx * 0.15, 1.2, 1.72]]);
      // the high wing: one outline each side
      poly([[sx * 0.55, 1.13, -4.35], [sx * 5, 1.15, -4.05], [sx * 5, 1.15, -3.35], [sx * 0.55, 1.13, -3.0]]);
      // two engines under each wing, their propeller discs dashed
      [1.65, 3.3].forEach(function (x) {
        var c = [sx * x, 0.98, 0], f = ring([c[0], c[1], -4.95], 0.17, 0.17, 8, 0, T), b = ring([c[0], c[1], -3.25], 0.12, 0.12, 8, 0, T);
        for (var j = 0; j < 8; j += 2) seg(f[j], b[j]);
        ring([c[0], c[1], -5.05], 0.55, 0.55, 16, 0, T, true);
      });
    });
    // the hold: the floor's outline and (on a laptop) the two roller tracks
    poly([[-0.42, 0, HINGE], [0.42, 0, HINGE], [0.42, 0, -4.1], [-0.42, 0, -4.1]], 0, true);
    if (!phone)
      [-0.2, 0.2].forEach(function (x) {
        seg([x, 0.004, HINGE], [x, 0.004, -4.1]);
      });
    // the ramp (group 1, hinged at the floor: level when open) and the upper door (group 2, hinged up)
    poly([[-0.42, 0, HINGE], [-0.42, 0, 0], [0.42, 0, 0], [0.42, 0, HINGE]], 1);
    seg([0, 0, HINGE], [0, 0, 0], 1);
    poly([[-0.42, 0.66, -0.34], [-0.42, 0.95, 0.3], [0.42, 0.95, 0.3], [0.42, 0.66, -0.34]], 2, true);
    if (kind !== "c130") {
      // the side guns on the port side (-x), pointing out and down, never firing, and the sensor ball under the nose
      [-2.0, -2.6, -4.7].forEach(function (z, i) {
        seg([-0.6, 0.35, z], [-0.98 + 0.1 * i, 0.18, z]);
      });
      ring([-0.25, -0.2, -5.7], 0.12, 0.12, 8, 0, T);
      ring([-0.25, -0.2, -5.7], 0.12, 0.12, 8, 0, T, false, "yz");
    }
    // the bundles of paper (groups 3 …): a box each, its height a uniform (y here is 0 or 1)
    var slots = A.slots(phone), w = 0.12, l = 0.17;
    slots.forEach(function (s, b) {
      var g = 3 + b, c = [[-w, -l], [w, -l], [w, l], [-w, l]].map(function (o) {
        return [s[0] + o[0], s[1] + o[1]];
      });
      [0, 1].forEach(function (y) {
        poly(c.map(function (o) {
          return [o[0], y, o[1]];
        }), g, true);
      });
      c.forEach(function (o) {
        seg([o[0], 0, o[1]], [o[0], 1, o[1]], g);
      });
    });
    return new Float32Array(S);
  }
  // where the bundles stand on the hold's floor (x, z), the first out first: two by four on a laptop, two on a phone
  A.slots = function (phone) {
    var o = [];
    (phone ? [-1.9] : [-1.85, -2.3, -2.75, -3.2]).forEach(function (z) {
      o.push([-0.17, z], [0.17, z]);
    });
    return o;
  };
  // the ramp's lip swings up 55° to shut; the upper door (drawn shut) swings up 40° into the tail to open
  var RAMP_SHUT = (55 * Math.PI) / 180, DOOR_OPEN = (40 * Math.PI) / 180;
  // a point of the drawing as it is placed (the same sums as the shader below)
  function place(x, y, z, g, U) {
    if (g === 1 || g === 2) {
      var hy = g === 1 ? 0 : 0.95, hz = g === 1 ? HINGE : 0.3, a = g === 1 ? U.ramp * RAMP_SHUT : -(1 - U.door) * DOOR_OPEN;
      var dy = y - hy, dz = z - hz, c = Math.cos(a), s = Math.sin(a);
      y = hy + dy * c + dz * s;
      z = hz - dy * s + dz * c;
    } else if (g >= 3) y *= U.bh[g - 3] || 0;
    return [U.at.x + x, U.at.y + y, U.at.z + z];
  }

  A.lines = function (THREE, kind, phone) {
    var S = build(kind, phone), n = S.length / 7, a = new Float32Array(n * 3), b = new Float32Array(n * 3), g = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      a.set(S.subarray(7 * i, 7 * i + 3), 3 * i);
      b.set(S.subarray(7 * i + 3, 7 * i + 6), 3 * i);
      g[i] = S[7 * i + 6];
    }
    var geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.setAttribute("aA", new THREE.InstancedBufferAttribute(a, 3));
    geo.setAttribute("aB", new THREE.InstancedBufferAttribute(b, 3));
    geo.setAttribute("aG", new THREE.InstancedBufferAttribute(g, 1));
    geo.instanceCount = n;
    var U = { uAt: { value: new THREE.Vector3() }, uRamp: { value: 1 }, uDoor: { value: 1 }, uBH: { value: [0, 0, 0, 0, 0, 0, 0, 0] }, uOp: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uW: { value: 1.5 }, uFog: { value: 0 } };
    var mat = new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: [
        "attribute vec3 aA, aB; attribute float aG;",
        "uniform vec3 uAt; uniform float uRamp, uDoor, uBH[8], uW, uFog; uniform vec2 uRes;",
        "varying float vS; varying float vK;",
        "vec3 tf(vec3 p) {",
        "  if (aG > 0.5 && aG < 2.5) {",
        "    float hy = aG < 1.5 ? 0.0 : 0.95, hz = aG < 1.5 ? " + HINGE.toFixed(2) + " : 0.3, a = aG < 1.5 ? uRamp * " + RAMP_SHUT.toFixed(4) + " : (uDoor - 1.0) * " + DOOR_OPEN.toFixed(4) + ";",
        "    float dy = p.y - hy, dz = p.z - hz, c = cos(a), s = sin(a);",
        "    p.y = hy + dy * c + dz * s; p.z = hz - dy * s + dz * c;",
        "  } else if (aG > 2.5) p.y *= uBH[int(aG - 2.5)];",
        "  return uAt + p;",
        "}",
        "void main() {",
        "  vec4 a = viewMatrix * vec4(tf(aA), 1.0), b = viewMatrix * vec4(tf(aB), 1.0);",
        // the part of the edge behind the lens is cut off at the near plane
        "  float n = -0.11;",
        "  if ((a.z > n && b.z > n) || (aG > 2.5 && uBH[int(aG - 2.5)] <= 0.0)) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); vK = 0.0; vS = 0.0; return; }",
        "  if (a.z > n) a = mix(b, a, (b.z - n) / (b.z - a.z));",
        "  if (b.z > n) b = mix(a, b, (a.z - n) / (a.z - b.z));",
        "  vec4 ca = projectionMatrix * a, cb = projectionMatrix * b;",
        "  vec2 sa = ca.xy / ca.w * uRes, sb = cb.xy / cb.w * uRes, d = sb - sa;",
        "  d = length(d) > 1e-5 ? normalize(d) : vec2(1.0, 0.0);",
        "  vec4 c = position.x < 0.5 ? ca : cb;",
        "  c.xy += vec2(-d.y, d.x) * position.y * uW / uRes * c.w;",
        "  gl_Position = c;",
        "  vS = position.y;",
        // an edge within 0.35 of the lens fades away; far off, the air's haze as on the field
        "  float dd = length((position.x < 0.5 ? a : b).xyz);",
        "  vK = smoothstep(0.35, 0.6, dd) * exp(-uFog * uFog * dd * dd);",
        "}",
      ].join("\n"),
      fragmentShader: [
        "uniform float uOp; varying float vS; varying float vK;",
        "void main() {",
        "  float e = 1.0 - smoothstep(0.35, 1.0, abs(vS));",
        "  gl_FragColor = vec4(1.0, 1.0, 1.0, uOp * vK * e);",
        "}",
      ].join("\n"),
      transparent: true,
      depthWrite: false,
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    mesh.visible = false;
    var now = { at: { x: 0, y: 0, z: 0 }, ramp: 1, door: 1, bh: [] };
    return {
      mesh: mesh,
      n: n,
      // where it is (the ramp's lip, world units), the ramp and door (0 open … 1 shut), the bundles' heights,
      // how strong (0–1 of its 40%), the haze; px: the stage in CSS pixels and the pixel ratio
      set: function (o, px, dpr) {
        now = o;
        U.uAt.value.set(o.at.x, o.at.y, o.at.z);
        U.uRamp.value = o.ramp;
        U.uDoor.value = o.door;
        for (var i = 0; i < 8; i++) U.uBH.value[i] = o.bh[i] || 0;
        U.uOp.value = 0.4 * o.op;
        U.uFog.value = o.fog || 0;
        // half the drawing buffer in pixels, so a ribbon is 1.5 CSS px across (a little more for the soft edge)
        U.uRes.value.set((px.w * dpr) / 2, (px.h * dpr) / 2);
        U.uW.value = 1.25 * dpr;
        mesh.visible = o.op > 0;
      },
      // how near the lens comes to any edge (for the checks): the smallest distance from the point p
      near: function (p, o) {
        var best = 1e9;
        o = o || now;
        for (var i = 0; i < n; i++) {
          var G = S[7 * i + 6];
          if (G >= 3 && !(o.bh[G - 3] > 0)) continue;
          var A0 = place(S[7 * i], S[7 * i + 1], S[7 * i + 2], G, o), B0 = place(S[7 * i + 3], S[7 * i + 4], S[7 * i + 5], G, o);
          var d = [B0[0] - A0[0], B0[1] - A0[1], B0[2] - A0[2]], w = [p.x - A0[0], p.y - A0[1], p.z - A0[2]], L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
          var t = L2 > 0 ? Math.max(0, Math.min(1, (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / L2)) : 0;
          best = Math.min(best, Math.hypot(w[0] - t * d[0], w[1] - t * d[1], w[2] - t * d[2]));
        }
        return best;
      },
      dispose: function () {
        geo.dispose();
        mat.dispose();
      },
    };
  };
})();
