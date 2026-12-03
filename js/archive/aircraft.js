/* The Archive · the aircraft. Loaded on demand by js/room.js (see the honesty rules there).

   Two drawings in the language of S05's drawings (js/story-assets/s05-drawings.js): white lines, no colour, no
   lights, never realistic, never a thermal look, never a reticle, never firing.

   · A.lines: the AC-130J in 3D for the shot (js/archive/beats.js), a technical drawing with its hold, its ramp
     and upper door and the bundles of paper inside, worked out here from published dimensions (sources in
     js/archive/README.md; no model files, nothing traced), in one draw call.
   · A.drawAircraft: the flat side view, for the 2D still drawn without 3D (js/archive/still.js) only.

   ARCHIVE_AIRCRAFT (js/room.js): 'ac130' (the default) adds the side guns (on the true port side), the two
   sensor turrets, the longer left sponson and the satellite dome; 'c130' leaves them out. Neither is ever drawn
   firing. (The flat drawing shows the gun side flying left to right, which a real left-to-right pass would not:
   design D3.) */
(function () {
  "use strict";
  var A = (window.__archive = window.__archive || {});
  var DW = 300, DH = 100; // the drawing's own units; each frame is DW × DH
  // where the sheets leave the open ramp, in drawing units (x 22.1 m, the floor; see draw below)
  var RAMP = { x: 111.3, y: 86.1 };
  A.AIR = { aspect: DW / DH, ramp: { x: RAMP.x / DW - 0.5, y: 0.5 - RAMP.y / DH }, DW: DW, DH: DH };

  // the flat drawing: the left side, nose to the right, 7 units a metre, from the same tables as the 3D drawing (the
  // ramp and door open by frame/3). Each part is filled with the ground colour, far parts first, so what is behind it
  // is hidden; three weights: outline, breaks (doors, seams, hinges), panel lines.
  function draw(g, kind, frame) {
    var lw = g.lineWidth, a0 = g.globalAlpha, op = (frame || 0) / 3, gun = kind !== "c130";
    var T = { f: 1 }, B = { w: 0.7, a: 0.7 }, N = { w: 0.6, a: 0.45 };
    function sh(pts, o) {
      g.beginPath();
      pts.forEach(function (p, i) {
        var x = 266 - 7 * p[0], y = 92 - 7 * (p[1] - 0.2);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      });
      if (o.f || o.c) g.closePath();
      if (o.f) {
        g.globalAlpha = 1;
        g.fillStyle = "#0A0A0A";
        g.fill();
      }
      g.globalAlpha = a0 * (o.a || 1);
      g.setLineDash(o.d || []);
      g.lineWidth = lw * (o.w || 1);
      g.stroke();
      g.globalAlpha = a0;
    }
    function rng(a, b, n, f) {
      for (var o = [], i = 0; i <= n; i++) o.push(f(a + ((b - a) * i) / n));
      return o;
    }
    function rot(c, a) {
      return function (p) {
        var dx = p[0] - c[0], dz = p[1] - c[1];
        return [c[0] + dx * Math.cos(a) - dz * Math.sin(a), c[1] + dx * Math.sin(a) + dz * Math.cos(a)];
      };
    }
    function xz(p) {
      return [p[0], p[2]];
    }
    function bot(x) {
      return [x, HC[1](x)];
    }
    function rect(x0, x1, z0, z1, o) {
      sh([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], Object.assign({ c: 1 }, o));
    }
    function sec(le, c, t, z, cam) {
      return foil(XC0, le, c, t, cam, function (x, d) {
        return [x, z + d];
      });
    }
    // the fin and its dorsal fillet, the rudder's hinge
    sh([[19.6, 4.47]].concat(rng(0.25, 1, 3, function (u) {
      return [19.6 + 3.1 * u, 4.47 + 0.35 * u * u + 0.18 * u];
    }), [[26, 11.84], [28.5, 11.84], [28.91, 4.6]]), T);
    sh([[26.9, 4.9], [27.6, 11.6]], B);
    // the fuselage above the opening's edge; the ramp and the upper door, turned open by frame/3
    var XF = [0, 0.04, 0.1, 0.18, 0.28, 0.4, 0.55, 0.75, 1, 1.3, 1.6, 1.95, 2.3, 2.6, 2.9, 3.3, 3.8, 4.4].concat(rng(5, 29.5, 49, Number), [29.79]);
    sh(XF.map(function (x) {
      return [x, HC[0](x)];
    }).concat(rng(29.79, 25.5, 8, bot), rng(25.5, 19, 13, function (x) {
      return [x, ZC(x)];
    }), XF.filter(function (x) {
      return x <= 19;
    }).reverse().map(bot)), T);
    [[19, 22.1, rot([19, ZF], -RS * op)], [22.1, 25.5, rot([25.5, 4.3], -DO * op)]].forEach(function (r) {
      var lo = rng(r[1], r[0], 8, bot).map(r[2]);
      sh(rng(r[0], r[1], 8, function (x) {
        return [x, ZC(x)];
      }).map(r[2]).concat(lo), { f: 1, w: B.w, a: B.a });
      sh(lo, {});
    });
    // the radome's seam, the windows, the doors, panel lines along the shoulder and the belly
    sh([bot(1.95), [1.95, HC[0](1.95)]], N);
    GL.forEach(function (w) {
      sh([[w[0], w[2]], [w[1], w[2]], [w[1], w[3]], [w[0], w[3]]].map(function (c) {
        return xz(P(H(c[0]), PI / 2 + c[1]));
      }), B);
    });
    rect(5.3, 6.2, 0.85, 2.6, B);
    rect(17.55, 18.45, 1.1, 2.95, B);
    [PI / 2 + 0.55, 1.5 * PI - 0.45].forEach(function (t, i) {
      sh(rng(3.6, i ? 18.9 : 28, 24, function (x) {
        return xz(P(H(x), t));
      }), N);
    });
    if (gun) {
      // the guns end-on in their ports, pointing out and down (never firing); the sensor turrets; the dome
      [[7.6, 2.2, 0.55, 0.45, 1], [16.95, 1.9, 0.95, 0.75, 1.6]].forEach(function (p) {
        rect(p[0] - p[2] / 2, p[0] + p[2] / 2, p[1] - p[3] / 2, p[1] + p[3] / 2, B);
        var e = p[1] - p[4] * Math.sin(20 * D2R);
        sh([[p[0], p[1]], [p[0], e]], B);
        sh(rng(0, 2 * PI, 12, function (a) {
          return [p[0] + 0.07 * p[4] * Math.cos(a), e + 0.07 * p[4] * Math.sin(a)];
        }), B);
      });
      [[4.9, 0.45], [10.6, 0.35]].forEach(function (c) {
        sh(rng(0, 2 * PI, 16, function (a) {
          return [c[0] + 0.25 * Math.cos(a), c[1] + 0.25 * Math.sin(a)];
        }), T);
      });
      sh(rng(0, PI, 10, function (a) {
        return [7 + 0.6 * Math.cos(a), 4.45 + 0.25 * Math.sin(a)];
      }), T);
    }
    // the left sponson, the left tailplane, the wing's root, the two left engines and the tank between them, the tip
    var x0 = gun ? 10.2 : 11.2;
    sh(rng(x0, 16.8, 24, function (x) {
      return [x, 2.1 - 1.55 * spon(x, x0)];
    }), T);
    sh([[13.6, 0.62], [13.6, 2.0]], N);
    sh(sec(25.2, 3.85, 0.11, 4.7, 0), T);
    // the wing edge-on: its root's lower side and its tip's upper side (the tip sits higher: the dihedral)
    var wr = sec(10.6, 4.88, 0.18, 4.55, 0.02), wt = sec(12.15, 2.57, 0.12, 5.21, 0.02);
    sh(wr.slice(8).concat([wr[0]], wt.slice(0, 9)), T);
    [-5, -7.5, -10].forEach(function (yc) {
      var le = wing(yc).le, dz = wing(yc).z - 4.55;
      if (yc === -7.5) {
        sh(rng(9.6, 16.6, 20, function (x) {
          return [x, 3.45 + tank(x)];
        }).concat(rng(16.6, 9.6, 20, function (x) {
          return [x, 3.45 - tank(x)];
        })), T);
        return;
      }
      sh(rng(-2.65, 4.6, 16, function (d) {
        return [le + d, NC[0](d) + dz];
      }).concat(rng(4.6, -2.65, 16, function (d) {
        return [le + d, NC[1](d) + dz];
      })), T);
      sh(rng(-PI / 2, PI / 2, 10, function (a) {
        return [le - 2.65 - 1.1 * Math.cos(a), 3.95 + dz + 0.475 * Math.sin(a)];
      }), T);
      sh([[le - 3.05, 1.9 + dz], [le - 3.05, 6 + dz]], { w: N.w, a: N.a, d: [2, 3] });
    });
  }
  // the drawing itself, for the still picture without 3D (js/archive/still.js): one frame, in drawing units
  A.drawAircraft = draw;

  // ── The aircraft in 3D, for the shot (js/archive/beats.js): a technical drawing of the AC-130J in white line art,
  //    worked out here from the reference figures (js/archive/README.md, "The aircraft"; no model files, nothing
  //    traced). Every surface is built from small tables (metres, x aft from the nose tip, y to starboard, z up from
  //    the ground) and drawn three ways in one instanced draw call:
  //    · hiding patches (kind 2), drawn first in the ground colour: they hide the lines behind the body, as on a
  //      drawing (FILL: see 'Archive aircraft' in flags.js);
  //    · outline patches (kind 1): each finds, on the graphics card, where its bit of surface turns away from the
  //      eye, so the true outline is drawn from any angle;
  //    · lines (kind 0): edges, seams, hinge lines, panel lines, the hold's frames and rails.
  //    Three weights, as in S05: outline 1.5 px bright, breaks and hinges thinner and dimmer, panel lines and small
  //    details dimmer still. Groups: 0 fixed, 1 the ramp (hinged at the floor), 2 the upper door (hinged at its back
  //    edge, up into the tail), 3 to 10 the bundles of paper (their height set each frame). ──
  var K = 0.37, XL = 22.1, ZF = 1.04, W = 1.525, PI = Math.PI, D2R = PI / 180; // units a metre; the open ramp's lip; the floor; the hold's half-width
  function M(p) {
    return [p[1] * K, (p[2] - ZF) * K, (p[0] - XL) * K];
  }
  var HINGE = (19 - XL) * K, RS = 25 * D2R, DO = 30 * D2R, DY = (4.3 - ZF) * K, DZ = (25.5 - XL) * K;
  A.HOLD = { hinge: HINGE, front: (6.6 - XL) * K };
  var FILL = 1; // the hiding patches: 1 the ground colour (the field and paper behind the body are hidden too), 0 unseen
  // line weights by class (outline, breaks, panel lines, small details): width (of 1.5 CSS px) and brightness
  var CW = [1, 0.8, 0.7, 0.7], CA = [0.8, 0.5, 0.3, 0.2];
  // the body's stations (ac130-reference.md 3.1, the radome a little blunter than its estimate, as in the photos; two
  // more for the radome's round tip and two for the windscreen's step): x, top, bottom, half-width, squareness
  var ST = [[0, 2.55, 2.55, 0, 2], [0.15, 2.88, 2.24, 0.36, 2], [0.35, 3.03, 2.07, 0.52, 2], [0.6, 3.15, 1.92, 0.68, 2], [1.3, 3.45, 1.45, 1.05, 2], [1.95, 3.62, 1.1, 1.38, 2.1], [2.3, 3.72, 1.0, 1.55, 2.15], [2.85, 4.22, 0.82, 1.8, 2.3], [3.6, 4.4, 0.7, 1.95, 2.4], [5, 4.45, 0.62, 2.05, 2.6], [16.8, 4.45, 0.62, 2.05, 2.6], [19, 4.48, 0.7, 2.02, 2.6], [20.6, 4.55, 1.4, 1.95, 2.5], [22.1, 4.62, 2.1, 1.8, 2.4], [24, 4.72, 2.85, 1.45, 2.2], [25.5, 4.8, 3.4, 1.08, 2.1], [27, 4.85, 3.85, 0.72, 2], [28.6, 4.8, 4.2, 0.38, 2], [29.79, 4.55, 4.55, 0, 2]];
  // a smooth curve through a column of a table (Hermite, its slopes the harmonic mean: no overshoot)
  function curve(T, c) {
    var n = T.length, d = [], m = [];
    for (var i = 0; i + 1 < n; i++) d.push((T[i + 1][c] - T[i][c]) / (T[i + 1][0] - T[i][0]));
    for (i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] > 0 ? (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]) : 0);
    return function (x) {
      for (var k = 0; k < n - 2 && x > T[k + 1][0]; k++);
      var h = T[k + 1][0] - T[k][0], t = Math.max(0, Math.min(1, (x - T[k][0]) / h)), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * T[k][c] + (t3 - 2 * t2 + t) * h * m[k] + (3 * t2 - 2 * t3) * T[k + 1][c] + (t3 - t2) * h * m[k + 1];
    };
  }
  var HC = [1, 2, 3, 4].map(function (c) {
    return curve(ST, c);
  });
  function H(x) {
    var t = HC[0](x), b = HC[1](x);
    return { x: x, zc: (t + b) / 2, hh: Math.max(0, (t - b) / 2), hw: Math.max(0, HC[2](x)), n: HC[3](x) };
  }
  function pw(v, e) {
    return Math.sign(v) * Math.pow(Math.abs(v), e);
  }
  // a point of a section at angle t (0 starboard, π/2 the top); the same on its side at height z (s: +1 starboard)
  function P(h, t) {
    return [h.x, h.hw * pw(Math.cos(t), 2 / h.n), h.zc + h.hh * pw(Math.sin(t), 2 / h.n)];
  }
  function side(x, z, s) {
    var h = H(x);
    return [x, s * h.hw * Math.pow(Math.max(0, 1 - Math.pow(Math.abs((z - h.zc) / h.hh), h.n)), 1 / h.n), z];
  }
  // the edge of the opening: the ramp below it from the hinge (x 19) to its lip (22.1), the upper door to 25.5
  function ZC(x) {
    return x < 19 ? ZF : x < 22.1 ? ZF + ((x - 19) * (2.6 - ZF)) / 3.1 : x < 25.5 ? 2.6 + ((x - 22.1) * 1.35) / 3.4 : 3.95;
  }
  function TC(h) {
    var v = h.hh < 1e-6 ? -1 : Math.max(-1, Math.min(1, (ZC(h.x) - h.zc) / h.hh));
    return Math.asin(pw(v, h.n / 2));
  }
  function arc(h, a, b, m) {
    for (var o = [], j = 0; j <= m; j++) o.push(P(h, a + ((b - a) * j) / m));
    return o;
  }
  function ell(c, r1, r2, m, ax, a0, a1) {
    // a ring of m segments round c, in the plane across axis ax (0 x, 1 y, 2 z), from angle a0 to a1
    for (var o = [], j = 0; j <= m; j++) {
      var a = (a0 || 0) + (((a1 === undefined ? 2 * PI : a1) - (a0 || 0)) * j) / m, u = r1 * Math.cos(a), v = r2 * Math.sin(a);
      o.push(ax === 0 ? [c[0], c[1] + u, c[2] + v] : ax === 1 ? [c[0] + u, c[1], c[2] + v] : [c[0] + u, c[1] + v, c[2]]);
    }
    return o;
  }
  // an airfoil (a closed loop from the trailing edge over the top to the nose and back), thickness t of chord c
  function yt(u, t) {
    return 5 * t * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u * u * u - 0.1036 * u * u * u * u);
  }
  function foil(xc, le, c, t, cam, at) {
    var z0 = xc.indexOf(0);
    return xc.map(function (u, j) {
      return at(le + c * u, c * (cam * 4 * u * (1 - u) + (j > z0 ? -1 : 1) * yt(u, t)));
    });
  }
  function sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function unit(a) {
    var l = Math.hypot(a[0], a[1], a[2]);
    return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0];
  }
  function lerp(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function step(x, a, b, c, d) {
    return x <= a || x >= d ? 0 : x < b ? (x - a) / (b - a) : x > c ? (d - x) / (d - c) : 1;
  }

  // the wing at y (3.3): leading edge, chord, height of its chord line, thickness; the nacelles' side outline and
  // half-width against the local leading edge (3.4); the tanks' radius (3.6); the sponsons' depth (3.5), 0 to 1
  function wing(y) {
    var o = Math.max(0, Math.abs(y) - 5) / 15.2;
    return { le: 10.6 + 1.55 * o, c: 4.88 - 2.31 * o, z: 4.55 + Math.max(0, Math.abs(y) - 5) * Math.tan(2.5 * D2R), t: 0.18 - 0.06 * o };
  }
  var XC0 = [1, 0.8, 0.6, 0.4, 0.25, 0.12, 0.05, 0.012, 0, 0.012, 0.05, 0.12, 0.25, 0.4, 0.6, 0.8];
  var NC = [1, 2, 3].map(function (c) {
    return curve([[-2.65, 4.35, 3.25, 0.5], [-2.55, 4.45, 3.12, 0.575], [-1.8, 4.52, 2.98, 0.6], [-1, 4.52, 2.95, 0.6], [0, 4.55, 3, 0.56], [1.5, 4.55, 3.25, 0.5], [3, 4.5, 3.6, 0.4], [4, 4.45, 3.88, 0.3], [4.6, 4.2, 4.1, 0.03]], c);
  });
  function tank(x) {
    return x < 11.4 ? 0.55 * Math.sqrt(Math.max(0, 1 - Math.pow((11.4 - x) / 1.8, 2))) : x > 15 ? 0.55 * (1 - (0.85 * (x - 15)) / 1.6) : 0.55;
  }
  function spon(x, x0) {
    return x < x0 + 1 ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - (x - x0), 2))) : x > 16 ? (16.8 - x) / 0.8 : 1;
  }
  // the flight deck's windows (3.2): x from, to, angle from the top from, to, weight: the windscreen's five panes and
  // the side window, the eyebrow panes, the chin windows
  var GL = [[2.33, 2.8, 0.03, 0.36, 1], [2.38, 2.95, 0.4, 0.78, 1], [2.62, 3.25, 0.84, 1.15, 1], [3.35, 3.85, 0.84, 1.15, 1], [2.92, 3.28, 0.06, 0.3, 2], [2.94, 3.3, 0.34, 0.6, 2], [2.98, 3.34, 0.64, 0.88, 2], [2.4, 2.9, PI / 2 + 0.15, PI / 2 + 0.5, 2]];

  function build(kind, phone) {
    var O = [], S = [], L = []; // hiding patches, outline patches, lines: { p: 12 numbers, n: 12 numbers, k: [kind, class, group] }
    var gun = kind !== "c130", Z12 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    function seg(a, b, c, g, u) {
      L.push({ p: (u ? a : M(a)).concat(u ? b : M(b), 0, 0, 0, 0, 0, 0), n: Z12, k: [0, c, g || 0] });
    }
    function pl(pts, c, g, closed, u) {
      for (var i = 0; i + 1 < pts.length; i++) seg(pts[i], pts[i + 1], c, g, u);
      if (closed) seg(pts[pts.length - 1], pts[0], c, g, u);
    }
    function quad(P4, g, u) {
      O.push({ p: [].concat.apply([], u ? P4 : P4.map(M)), n: Z12, k: [2, 0, g || 0] });
    }
    // a surface from rows of points: hiding patches, and outline patches unless c < 0. o.wrap: the rows are closed
    // loops; o.ctr(i): a point inside row i (the normals point away from it); o.g: the group of the band after row i
    function grid(R, c, o) {
      var nu = R.length, nv = R[0].length, U = R.map(function (r) {
        return r.map(M);
      }), N = [];
      for (var i = 0; i < nu; i++) {
        N.push([]);
        for (var j = 0; j < nv; j++) {
          var du = sub(U[Math.min(nu - 1, i + 1)][j], U[Math.max(0, i - 1)][j]), dv = o.wrap ? sub(U[i][(j + 1) % nv], U[i][(j + nv - 1) % nv]) : sub(U[i][Math.min(nv - 1, j + 1)], U[i][Math.max(0, j - 1)]);
          N[i].push(unit(cross(du, dv)));
        }
      }
      for (i = 0; i < nu; i++)
        for (j = 0; j < nv; j++) {
          var n = N[i][j];
          // a pointed end looks along the axis; a row shrunk to a point takes its nearest neighbour's
          if (!dot(n, n) && (i === 0 || i === nu - 1)) n = unit(i ? sub(U[i][j], U[i - 1][j]) : sub(U[0][j], U[1][j]));
          for (var k = 1; k < nu && !dot(n, n); k++) n = dot(N[Math.min(nu - 1, i + k)][j], N[Math.min(nu - 1, i + k)][j]) ? N[Math.min(nu - 1, i + k)][j] : N[Math.max(0, i - k)][j];
          if (dot(n, sub(U[i][j], M(o.ctr(i)))) < 0) n = [-n[0], -n[1], -n[2]];
          N[i][j] = n;
        }
      for (i = 0; i + 1 < nu; i++)
        for (j = 0; j < (o.wrap ? nv : nv - 1); j++) {
          var j1 = (j + 1) % nv, g = typeof o.g === "function" ? o.g(i) : o.g || 0, Q = [U[i][j], U[i + 1][j], U[i + 1][j1], U[i][j1]];
          O.push({ p: [].concat.apply([], Q), n: Z12, k: [2, 0, g] });
          if (c >= 0) S.push({ p: [].concat.apply([], Q), n: [].concat(N[i][j], N[i + 1][j], N[i + 1][j1], N[i][j1]), k: [1, c, g] });
        }
    }
    // closing a loop: pairs across it, or a fan to its middle
    function cap(r, g) {
      for (var j = 0, n = r.length; j < n / 2 - 1; j++) quad([r[j], r[j + 1], r[n - 2 - j], r[n - 1 - j]], g);
    }
    function fan(r, c) {
      for (var j = 0; j < r.length; j++) quad([c, r[j], r[(j + 1) % r.length], c]);
    }
    // a body round an axis along x: rows of rings (r(x) → [centre, half-width, half-height]), its two ends capped
    function body(xs, f, nv, c, sq) {
      var R = xs.map(function (x) {
        var s = f(x), h = { x: x, zc: s[0][2], hh: s[2], hw: s[1], n: sq || 2 }, o = [];
        for (var j = 0; j < nv; j++) {
          var p = P(h, (2 * PI * j) / nv);
          o.push([x, p[1] + s[0][1], p[2]]);
        }
        return o;
      });
      grid(R, c, { wrap: 1, ctr: function (i) {
        return f(xs[i])[0];
      } });
      return R;
    }

    // ── the fuselage: the upper part, and below the edge of the opening the belly, the ramp and the upper door ──
    var XS = phone ? [0, 0.1, 0.28, 0.55, 1, 1.6, 1.95, 2.3, 2.85, 3.6, 5, 6.6, 10.6, 16.8, 19, 20.6, 22.1, 23.1, 24, 25.5, 26.3, 27, 27.8, 28.6, 29.3, 29.79] : [0, 0.04, 0.1, 0.18, 0.28, 0.4, 0.55, 0.75, 1, 1.3, 1.6, 1.95, 2.3, 2.55, 2.85, 3.2, 3.6, 4.3, 5, 6.6, 10.6, 13.6, 16.8, 17.9, 19, 19.5, 20, 20.6, 21.1, 21.6, 22.1, 22.6, 23.1, 23.6, 24, 24.5, 25, 25.5, 26, 26.5, 27, 27.5, 28, 28.6, 29.1, 29.5, 29.79];
    var MU = phone ? 20 : 36, ML = phone ? 8 : 14, HS = XS.map(H), ctr = function (i) {
      return [XS[i], 0, HS[i].zc];
    };
    var UP = HS.map(function (h) {
      var t = TC(h);
      return arc(h, t, PI - t, MU);
    }), LO = HS.map(function (h) {
      var t = TC(h);
      return arc(h, PI - t, 2 * PI + t, ML);
    });
    grid(UP, 0, { ctr: ctr });
    grid(LO, 0, { ctr: ctr, g: function (i) {
      var x = (XS[i] + XS[i + 1]) / 2;
      return x > 19 && x < 22.1 ? 1 : x > 22.1 && x < 25.5 ? 2 : 0;
    } });
    var at = function (x) {
      return XS.indexOf(x);
    };
    // the opening's edges: fixed (the hinge, the rim) and moving (the ramp's sides and lip, the door's edges)
    pl(LO[at(19)], 1);
    [[19, 22.1, 1], [22.1, 25.5, 2]].forEach(function (r) {
      [0, ML].forEach(function (j) {
        var e = XS.filter(function (x) {
          return x >= r[0] && x <= r[1];
        }).map(function (x) {
          return LO[at(x)][j];
        });
        pl(e, 1, r[2]);
        pl(e, 2);
      });
      pl(LO[at(r[1])], 1, r[2]);
    });
    pl(LO[at(22.1)], 1, 2);
    pl(LO[at(25.5)], 2);
    // seams: the radome, the flight deck's bulkhead; panel lines along the shoulders and the belly
    [[1.95, 1], [6.6, 3]].forEach(function (s) {
      pl(arc(H(s[0]), 0, 2 * PI, phone ? 24 : 48), s[1]);
    });
    (phone ? [PI / 2 + 0.55, PI / 2 - 0.55] : [PI / 2 + 0.55, PI / 2 - 0.55, 1.5 * PI + 0.45, 1.5 * PI - 0.45]).forEach(function (t, i) {
      pl(XS.filter(function (x) {
        return x >= 3.6 && x <= (i < 2 ? 28 : 18.9);
      }).map(function (x) {
        return P(H(x), t);
      }), 2);
    });
    // a closed outline on the skin, its edges following the surface: by (x, angle) on the nose, by (x, z) on a side
    function onSkin(c, cls, f) {
      var o = [];
      c.forEach(function (a, i) {
        var b = c[(i + 1) % c.length];
        for (var k = 0; k < 3; k++) o.push(f(a[0] + ((b[0] - a[0]) * k) / 3, a[1] + ((b[1] - a[1]) * k) / 3));
      });
      pl(o, cls, 0, true);
    }
    function rr(x0, x1, z0, z1, s, cls) {
      var r = Math.min(0.08, (x1 - x0) / 4);
      onSkin([[x0 + r, z0], [x1 - r, z0], [x1, z0 + r], [x1, z1 - r], [x1 - r, z1], [x0 + r, z1], [x0, z1 - r], [x0, z0 + r]], cls, function (x, z) {
        return side(x, z, s);
      });
    }
    // the flight deck's windows (3.2): the windscreen's five panes and the side window, the eyebrow panes, the chin
    // windows, each a pane on the skin by (x, angle from the top), mirrored
    (phone ? GL.slice(0, 3) : GL).forEach(function (w) {
      [1, -1].forEach(function (s) {
        onSkin([[w[0], w[2]], [w[1], w[2]], [w[1], w[3]], [w[0], w[3]]], w[4], function (x, a) {
          return P(H(x), PI / 2 - s * a);
        });
      });
    });
    // doors: the crew door (left) with its window and its hinge along the bottom, a paratroop door each side
    rr(5.3, 6.2, 0.85, 2.6, -1, 1);
    seg(side(5.38, 0.95, -1), side(6.12, 0.95, -1), 2);
    if (!phone)
      onSkin(ell([5.75, 2.05, 0], 0.12, 0.12, 8, 2).slice(0, 8), 2, function (x, z) {
        return side(x, z, -1);
      });
    rr(17.55, 18.45, 1.1, 2.95, -1, 1);
    rr(17.4, 18.3, 1.1, 2.95, 1, 1);
    // the nose gear's doors, under the flight deck
    [-0.45, 0.45].forEach(function (y) {
      var f = function (x) {
        var h = H(x);
        return [x, y, h.zc - h.hh * Math.pow(1 - Math.pow(Math.abs(y / h.hw), h.n), 1 / h.n)];
      };
      pl([f(3), f(3.8), f(4.6)], 2);
    });

    // ── the wing (3.3): straight across the centre, tapered and with dihedral outboard, the NACA thicknesses ──
    var XC = phone ? [1, 0.6, 0.3, 0.1, 0.02, 0, 0.02, 0.1, 0.3, 0.6] : XC0;
    function wpt(y, u, lo) {
      var w = wing(y);
      return [w.le + w.c * u, y, w.z + w.c * (0.08 * u * (1 - u) + (lo ? -1 : 1) * yt(u, w.t))];
    }
    var WY = phone ? [-20.2, -13.6, -10, -5, 0, 5, 10, 13.6, 20.2] : [-20.2, -17, -13.6, -10, -7.5, -5, -2.05, 0, 2.05, 5, 7.5, 10, 13.6, 17, 20.2];
    var WR = WY.map(function (y) {
      var w = wing(y);
      return foil(XC, w.le, w.c, w.t, 0.02, function (x, z) {
        return [x, y, w.z + z];
      });
    });
    grid(WR, 0, { wrap: 1, ctr: function (i) {
      var w = wing(WY[i]);
      return [w.le + 0.3 * w.c, WY[i], w.z];
    } });
    pl(WR.map(function (r) {
      return r[0];
    }), 0);
    [WR[0], WR[WR.length - 1]].forEach(function (r) {
      cap(r.concat([r[0]]));
      pl(r, 0, 0, true);
    });
    // its lines on the top: the flaps' hinge (70% of the chord) in four panels a side, the aileron's (75%) and its
    // trim tab, the front spar (faint)
    [1, -1].forEach(function (s) {
      function span(u, a, b, c) {
        pl([a].concat(WY.filter(function (y) {
          return y > a && y < b;
        }), [b]).map(function (y) {
          return wpt(s * y, u);
        }), c);
      }
      span(0.7, 2.05, 13.6, 1);
      span(0.75, 13.6, 19.6, 1);
      if (!phone) span(0.12, 2.05, 19.9, 3);
      [2.05, 5, 10, 13.6, 19.6].forEach(function (y) {
        seg(wpt(s * y, y > 19 ? 0.75 : 0.7), wpt(s * y, 1), 1);
      });
      if (!phone) pl([wpt(s * 13.8, 1), wpt(s * 13.8, 0.92), wpt(s * 14.6, 0.92), wpt(s * 14.6, 1)], 2);
    });

    // ── the tail (3.7): the fin with its dorsal fillet and rudder, the tailplane with its elevators ──
    var FX = phone ? [1, 0.5, 0.15, 0, 0.15, 0.5] : XC.filter(function (u, j) {
      return j % 2 === 0 || u === 0;
    });
    function fin(z) {
      var le = 22.4 + ((z - 4.85) * 3.6) / 6.99, te = 28.9 - ((z - 4.85) * 0.4) / 6.99;
      return foil(FX, le, te - le, 0.12 - (0.02 * (z - 4.6)) / 7.24, 0, function (x, y) {
        return [x, y, z];
      });
    }
    var FR = [fin(4.6), fin(11.84)];
    grid(FR, 0, { wrap: 1, ctr: function (i) {
      return [26, 0, i ? 11.84 : 4.6];
    } });
    cap(FR[1].concat([FR[1][0]]));
    pl(FR[1], 0, 0, true);
    seg(FR[0][0], FR[1][0], 0);
    // the dorsal fillet: a thin blade from the roof up into the fin's leading edge
    var DF = [];
    for (var k = 0; k <= (phone ? 4 : 8); k++) {
      var u = k / (phone ? 4 : 8), x = 19.6 + 3.1 * u;
      DF.push([x, 0, 4.47 + 0.35 * u * u + 0.18 * u]);
    }
    pl(DF, 0);
    DF.forEach(function (p, i) {
      if (i) quad([DF[i - 1], p, [p[0], 0, 4.4], [DF[i - 1][0], 0, 4.4]]);
    });
    // the rudder's hinge line and its two tabs, on both faces
    [1, -1].forEach(function (s) {
      function fp(x, z) {
        var le = 22.4 + ((z - 4.85) * 3.6) / 6.99, te = 28.9 - ((z - 4.85) * 0.4) / 6.99, u = (x - le) / (te - le), t = 0.12 - (0.02 * (z - 4.6)) / 7.24;
        return [x, s * (te - le) * yt(u, t), z];
      }
      pl([fp(26.9, 4.9), fp(27.25, 8.25), fp(27.6, 11.6)], 1);
      if (!phone)
        [[5.4, 6.4], [6.6, 7.6]].forEach(function (z) {
          var te = function (z) {
            return 28.9 - ((z - 4.85) * 0.4) / 6.99 - 0.01;
          };
          pl([fp(te(z[0]), z[0]), fp(te(z[0]) - 0.4, z[0]), fp(te(z[1]) - 0.4, z[1]), fp(te(z[1]), z[1])], 2);
        });
    });
    function tp(y) {
      var o = Math.max(0, Math.abs(y) - 0.75) / 7.28, le = 25.2 + 1.3 * o, te = 29.05 - 0.5 * o;
      return { le: le, c: te - le, t: 0.11 - 0.02 * o };
    }
    var TY = phone ? [-8.03, 0, 8.03] : [-8.03, -0.75, 0.75, 8.03];
    var TR = TY.map(function (y) {
      var w = tp(y);
      return foil(FX, w.le, w.c, w.t, 0, function (x, z) {
        return [x, y, 4.7 + z];
      });
    });
    grid(TR, 0, { wrap: 1, ctr: function (i) {
      return [27, TY[i], 4.7];
    } });
    pl(TR.map(function (r) {
      return r[0];
    }), 0);
    [TR[0], TR[TR.length - 1]].forEach(function (r) {
      cap(r.concat([r[0]]));
      pl(r, 0, 0, true);
    });
    [1, -1].forEach(function (s) {
      var e = function (y, u) {
        var w = tp(y);
        return [w.le + w.c * u, s * y, 4.7 + w.c * yt(u, w.t)];
      };
      pl([e(0.75, 0.68), e(7.6, 0.68)], 1);
      seg(e(7.6, 0.68), e(7.6, 1), 1);
      if (!phone) pl([e(1.1, 1), e(1.1, 0.88), e(2.6, 0.88), e(2.6, 1)], 2);
    });

    // ── four nacelles (3.4): the cowling with its intake under the spinner, the exhaust, the propeller's disc ──
    var NX = phone ? [-2.65, -1.8, 0, 2, 3.6, 4.6] : [-2.65, -2.55, -1.8, -1, 0, 1.5, 3, 4, 4.6];
    [-10, -5, 5, 10].forEach(function (yc) {
      var le = wing(yc).le, s = Math.sign(yc), dz = wing(yc).z - 4.55; // (each nacelle hangs from the wing, dihedral too)
      var R = body(NX.map(function (d) {
        return le + d;
      }), function (x) {
        var d = x - le, t = NC[0](d), b = NC[1](d);
        return [[x, yc, (t + b) / 2 + dz], NC[2](d), (t - b) / 2];
      }, phone ? 10 : 16, 0, 2.2);
      fan(R[0], [le - 2.65, yc, 3.8 + dz]);
      // the spinner, and the propeller's disc dashed (its six blades turn too fast to see)
      var sx = phone ? [-3.75, -3.4, -3, -2.65] : [-3.75, -3.6, -3.4, -3.15, -2.9, -2.65];
      var R2 = body(sx.map(function (d) {
        return le + d;
      }), function (x) {
        var u = (x - le + 2.65) / 1.1;
        return [[x, yc, 3.95 + dz], 0.475 * Math.sqrt(Math.max(0, 1 - u * u)), 0.475 * Math.sqrt(Math.max(0, 1 - u * u))];
      }, phone ? 8 : 12, 1);
      fan(R2[R2.length - 1], [le - 2.65, yc, 3.95 + dz]);
      var d = ell([le - 3.05, yc, 3.95 + dz], 2.055, 2.055, phone ? 32 : 64, 0);
      for (var j = 0; j + 1 < d.length; j += 2) seg(d[j], d[j + 1], 3);
      pl(ell([le - 2.67, yc, 3.37 + dz], 0.3, 0.09, phone ? 8 : 12, 0), 1);
      if (!phone) {
        var ex = ell([le + 2, yc + s * 0.5, 4 + dz], 0.13, 0.18, 8, 0);
        pl(ex, 2);
        seg([le + 1.4, yc + s * 0.52, 4.18 + dz], ex[2], 2);
        seg([le + 1.4, yc + s * 0.52, 3.82 + dz], ex[6], 2);
      }
    });
    // two fuel tanks under the wing between the engines (3.6), on pylons; a weapons pylon outboard, empty
    [-7.5, 7.5].forEach(function (yc) {
      var f = function (x) {
        return [[x, yc, 3.45], tank(x), tank(x)];
      };
      body(phone ? [9.6, 10, 10.6, 11.4, 15, 16.6] : [9.6, 9.75, 10.1, 10.6, 11.4, 13.1, 15, 16, 16.6], f, phone ? 8 : 12, 0);
      if (!phone) pl(ell([13.1, yc, 3.45], 0.55, 0.55, 12, 0), 2);
      var wl = function (x) {
        return wpt(yc, (x - wing(yc).le) / wing(yc).c, 1)[2];
      };
      pl([[11.1, yc, 4], [11.3, yc, wl(11.3)]], 1);
      pl([[14.9, yc, 4], [15.2, yc, wl(15.2)]], 1);
    });
    [-12, 12].forEach(function (y) {
      var w = wing(y), z = function (u) {
        return wpt(y, u, 1)[2];
      };
      pl([[w.le + 0.15 * w.c, y, z(0.15)], [w.le + 0.25 * w.c, y, z(0.15) - 0.3], [w.le + 0.6 * w.c, y, z(0.15) - 0.3], [w.le + 0.65 * w.c, y, z(0.65)]], 2);
    });

    // ── the sponsons over the main wheels (3.5): the left one longer at the front, carrying a sensor turret ──
    [-1, 1].forEach(function (s) {
      var x0 = gun && s < 0 ? 10.2 : 11.2, x1 = 16.8, f = function (x) {
        var e = spon(x, x0);
        return [[x, s * 2.2, 2.1 - 0.775 * e], 0.36 * Math.sqrt(e), 0.775 * e];
      };
      body(phone ? [x0, x0 + 0.3, x0 + 1, x1 - 0.8, x1 - 0.3, x1] : [x0, x0 + 0.08, x0 + 0.25, x0 + 0.5, x0 + 1, 13.6, x1 - 0.8, x1 - 0.5, x1 - 0.2, x1], f, phone ? 10 : 16, 0, 2.6);
      var sp = function (x, z) {
        var q = f(x), v = (z - q[0][2]) / q[2];
        return [x, s * (2.2 + q[1] * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 2.6)), 1 / 2.6)), z];
      };
      pl([sp(13.6, 0.62), sp(13.6, 1.3), sp(13.6, 2.0)], 2);
      if (!phone) pl([sp(11.9, 0.85), sp(13.6, 0.85), sp(15.6, 0.85)], 2);
    });

    // ── the gunship's side (4), all on the left: the 30 mm gun behind the flight deck, the 105 mm aft, two sensor
    //    turrets, a satellite dome; never firing, nothing on the pylons ──
    function ball(c, r, ry, rz, cls) {
      var rows = [], m = phone ? 4 : 6;
      for (var i = 0; i <= m; i++) {
        var a = -PI / 2 + (PI * i) / m;
        rows.push(c[0] + r * Math.sin(a));
      }
      body(rows, function (x) {
        var e = Math.sqrt(Math.max(0, 1 - Math.pow((x - c[0]) / r, 2)));
        return [c, ry * e, rz * e];
      }, phone ? 8 : 12, cls);
    }
    if (gun) {
      [[7.6, 2.2, 0.55, 0.45, 1, 0.07], [16.95, 1.9, 0.95, 0.75, 1.6, 0.1]].forEach(function (g, i) {
        rr(g[0] - g[2] / 2, g[0] + g[2] / 2, g[1] - g[3] / 2, g[1] + g[3] / 2, -1, 1);
        if (i && !phone) rr(g[0] - g[2] / 2 - 0.12, g[0] + g[2] / 2 + 0.12, g[1] - g[3] / 2 - 0.1, g[1] + g[3] / 2 + 0.1, -1, 2);
        var p = side(g[0], g[1], -1), e = [g[0], p[1] - g[4] * Math.cos(20 * D2R), g[1] - g[4] * Math.sin(20 * D2R)];
        [-1, 1].forEach(function (o) {
          seg([p[0], p[1], p[2] + o * g[5] * 0.5], [e[0], e[1], e[2] + o * g[5] * 0.5], 1);
        });
        // the muzzle's sleeve or brake: a short box at the end
        var m = lerp(p, e, 1 - (i ? 0.3 : 0.25) / g[4]), r = i ? 0.1 : 0.07;
        pl([[m[0], m[1], m[2] - r], [m[0], m[1], m[2] + r], [e[0], e[1], e[2] + r], [e[0], e[1], e[2] - r]], 1, 0, true);
      });
      ball([4.9, -1.1, 0.45], 0.25, 0.25, 0.25, 1);
      ball([10.6, -2.3, 0.35], 0.25, 0.25, 0.25, 1);
      [[4.9, -1.1, 0.45], [10.6, -2.3, 0.35]].forEach(function (c) {
        pl(ell([c[0] - 0.02, c[1], c[2]], 0.255, 0.255, 8, 0, PI * 0.95, PI * 1.6), 2);
      });
      if (!phone) ball([7, 0, 4.47], 0.6, 0.4, 0.25, 1);
    }
    // blade aerials on the roof and under the belly
    if (!phone)
      [[8, 4.45, 1], [18, 4.47, 1], [9, 0.62, -1], [17.5, 0.62, -1]].forEach(function (a) {
        pl([[a[0], 0, a[1]], [a[0] + 0.25, 0, a[1] + a[2] * 0.35], [a[0] + 0.42, 0, a[1] + a[2] * 0.35], [a[0] + 0.35, 0, a[1]]], 3);
      });

    // ── the hold (5): floor, side walls with the wheel-well steps, the arched roof, the flat wall at the front;
    //    U-shaped frames that stop at the floor, rails along the walls and the floor, cable runs along the roof ──
    function prof(x, m) {
      var b = 0.25 * step(x, 11, 11.2, 16.8, 17), hr = 1.18 - 0.15 * step(x, 10.4, 10.6, 15.5, 15.7), z0 = x > 19 ? ZC(x) : ZF, o = [[W - b, ZF], [W - b, 2.1], [W, 2.1], [W, 2.6]];
      for (var k = 1; k < m; k++) o.push([W * Math.cos((PI * k) / m), 2.6 + hr * Math.sin((PI * k) / m)]);
      o.push([-W, 2.6], [-W, 2.1], [-W + b, 2.1], [-W + b, ZF]);
      return o.map(function (p) {
        return [x, p[0], Math.max(z0, p[1])];
      });
    }
    var IX = [6.6, 8.6, 10.4, 10.6, 11, 11.2, 13.6, 15.5, 15.7, 16.8, 17, 19, 20, 21, 22.1], AM = phone ? 8 : 12;
    grid(IX.map(function (x) {
      return prof(x, AM);
    }), -1, { ctr: function (i) {
      return [IX[i], 0, 2.4];
    } });
    var F0 = prof(6.6, AM);
    cap(F0);
    quad([[6.6, -W, ZF], [19, -W, ZF], [19, W, ZF], [6.6, W, ZF]]);
    pl(F0, 1, 0, true);
    for (var fx = 7.62; fx < 19; fx += phone ? 2.04 : 1.02) pl(prof(fx, AM), 3);
    // the lengthwise lines: the floor's edges and its two roller tracks (on along the ramp), the troop-seat and
    // logistics rails, two cable runs under the roof
    var RX = [6.6, 11, 11.2, 16.8, 17, 19];
    [1, -1].forEach(function (s) {
      [ZF + 0.005, 1.45, 1.9].forEach(function (z, i) {
        if (phone && i === 1) return;
        pl(RX.map(function (x) {
          return [x, s * (W - 0.25 * step(x, 11, 11.2, 16.8, 17) - 0.01), z];
        }), 2);
      });
      pl(IX.filter(function (x) {
        return x !== 10.4 && x !== 15.7;
      }).map(function (x) {
        var hr = 1.18 - 0.15 * step(x, 10.4, 10.6, 15.5, 15.7);
        return [x, s * 0.45, 2.6 + hr * Math.sqrt(1 - Math.pow(0.45 / W, 2)) - 0.05];
      }), 3);
      (phone ? [0.7] : [0.58, 0.83]).forEach(function (y) {
        seg([6.6, s * y, ZF + 0.005], [19, s * y, ZF + 0.005], 2);
      });
      // inside the paratroop doors
      if (!phone) pl([[17.4, s * (W - 0.01), 1.1], [18.3, s * (W - 0.01), 1.1], [18.3, s * (W - 0.01), 2.5], [17.4, s * (W - 0.01), 2.5]], 3, 0, true);
    });
    // the front wall: its door (right) and the ladder up to the flight deck (left)
    pl([[6.61, 0.25, ZF], [6.61, 0.25, 2.9], [6.61, 1.05, 2.9], [6.61, 1.05, ZF]], 2);
    if (!phone) {
      seg([6.61, -0.95, ZF], [6.61, -0.95, 3.4], 3);
      seg([6.61, -0.55, ZF], [6.61, -0.55, 3.4], 3);
      for (var r = 1; r <= 5; r++) seg([6.61, -0.95, ZF + r * 0.42], [6.61, -0.55, ZF + r * 0.42], 3);
    }
    // the ramp (group 1, drawn shut: its floor rises 25° from the hinge to its lip), its edges and roller tracks
    var lip = 19 + 3.1 * Math.cos(RS), lz = ZF + 3.1 * Math.sin(RS), RP = [[19, -W, ZF], [lip, -W, lz], [lip, W, lz], [19, W, ZF]];
    quad(RP, 1);
    pl(RP, 1, 1);
    (phone ? [-0.7, 0.7] : [-0.83, -0.58, 0.58, 0.83]).forEach(function (y) {
      seg([19, y, ZF + 0.005], [lip, y, lz + 0.005], 2, 1);
    });

    // ── the bundles of paper (groups 3 …): a box each, its height a uniform (y here is 0 or 1; units, not metres) ──
    var slots = A.slots(phone), bw = 0.12, bl = 0.17;
    slots.forEach(function (s, b) {
      var g = 3 + b, c = [[-bw, -bl], [bw, -bl], [bw, bl], [-bw, bl]].map(function (o) {
        return [s[0] + o[0], s[1] + o[1]];
      });
      [0, 1].forEach(function (y) {
        pl(c.map(function (o) {
          return [o[0], y, o[1]];
        }), 1, g, true, 1);
      });
      c.forEach(function (o, i) {
        var q = c[(i + 1) % 4];
        seg([o[0], 0, o[1]], [o[0], 1, o[1]], 1, g, 1);
        quad([[o[0], 0, o[1]], [q[0], 0, q[1]], [q[0], 1, q[1]], [o[0], 1, o[1]]], g, 1);
      });
    });
    return O.concat(S, L);
  }
  // where the bundles stand on the hold's floor (x, z), the first out first: two by four on a laptop, two on a phone
  A.slots = function (phone) {
    var o = [];
    (phone ? [-1.9] : [-1.85, -2.3, -2.75, -3.2]).forEach(function (z) {
      o.push([-0.17, z], [0.17, z]);
    });
    return o;
  };
  // a point (h 1) or a direction (h 0) of the drawing as it is placed: the same sums as the shader below
  function place(p, g, U, h) {
    var x = p[0], y = p[1], z = p[2];
    if (g === 1 || g === 2) {
      var cy = (g === 1 ? 0 : DY) * h, cz = (g === 1 ? HINGE : DZ) * h, a = g === 1 ? (U.ramp - 1) * RS : (U.door - 1) * DO;
      var dy = y - cy, dz = z - cz, c = Math.cos(a), s = Math.sin(a);
      y = cy + dy * c + dz * s;
      z = cz - dy * s + dz * c;
    } else if (g >= 3) y *= U.bh[g - 3] || 0;
    return h ? [U.at.x + x, U.at.y + y, U.at.z + z] : [x, y, z];
  }
  // the bit of an outline patch drawn for an eye at e: where the surface turns away (null if none)
  function rim(I, g, U, e) {
    var C = [], d = [], o = [];
    for (var i = 0; i < 4; i++) {
      C.push(place(I.p.slice(3 * i, 3 * i + 3), g, U, 1));
      d.push(dot(place(I.n.slice(3 * i, 3 * i + 3), g, U, 0), sub(C[i], e)));
    }
    for (i = 0; i < 4; i++) {
      var j = (i + 1) % 4;
      if (d[i] * d[j] < 0 && o.length < 2) o.push(lerp(C[i], C[j], d[i] / (d[i] - d[j])));
    }
    return o.length === 2 ? o : null;
  }

  A.lines = function (THREE, kind, phone) {
    var I = build(kind, phone), n = I.length, at = {}, names = ["aA", "aB", "aC", "aD", "aNA", "aNB", "aNC", "aND", "aK"];
    names.forEach(function (k) {
      at[k] = new Float32Array(n * 3);
    });
    I.forEach(function (it, i) {
      for (var c = 0; c < 4; c++) {
        at[names[c]].set(it.p.slice(3 * c, 3 * c + 3), 3 * i);
        at[names[4 + c]].set(it.n.slice(3 * c, 3 * c + 3), 3 * i);
      }
      at.aK.set(it.k, 3 * i);
    });
    var geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    names.forEach(function (k) {
      geo.setAttribute(k, new THREE.InstancedBufferAttribute(at[k], 3));
    });
    geo.instanceCount = n;
    var U = { uAt: { value: new THREE.Vector3() }, uRamp: { value: 1 }, uDoor: { value: 1 }, uBH: { value: [0, 0, 0, 0, 0, 0, 0, 0] }, uOp: { value: 0 }, uFill: { value: FILL }, uRes: { value: new THREE.Vector2(1, 1) }, uW: { value: 1.5 }, uFog: { value: 0 }, uCW: { value: CW }, uCA: { value: CA } };
    var f = function (v) {
      return v.toFixed(5);
    };
    var mat = new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: [
        "attribute vec3 aA, aB, aC, aD, aNA, aNB, aNC, aND, aK;",
        "uniform vec3 uAt; uniform float uRamp, uDoor, uBH[8], uW, uFog, uCW[4], uCA[4]; uniform vec2 uRes;",
        "varying float vS; varying float vK;",
        "float G;",
        // the ramp and the door turn about their hinges; a bundle is as tall as its stack
        "vec3 rt(vec3 p, float h) {",
        "  if (G > 0.5 && G < 2.5) {",
        "    vec2 c = (G < 1.5 ? vec2(0.0, " + f(HINGE) + ") : vec2(" + f(DY) + ", " + f(DZ) + ")) * h;",
        "    float a = G < 1.5 ? (uRamp - 1.0) * " + f(RS) + " : (uDoor - 1.0) * " + f(DO) + ", cs = cos(a), sn = sin(a);",
        "    vec2 d = p.yz - c;",
        "    p.yz = c + vec2(d.x * cs + d.y * sn, -d.x * sn + d.y * cs);",
        "  } else if (G > 2.5) p.y *= uBH[int(G - 2.5)];",
        "  return p;",
        "}",
        "vec3 tf(vec3 p) { return uAt + rt(p, 1.0); }",
        "float dn(vec3 p, vec3 n) { return dot(rt(n, 0.0), tf(p) - cameraPosition); }",
        "void cr(vec3 a, vec3 b, float da, float db, inout float c, inout vec3 e0, inout vec3 e1) {",
        "  if (da * db < 0.0) { vec3 p = mix(a, b, da / (da - db)); if (c < 0.5) e0 = p; else if (c < 1.5) e1 = p; c += 1.0; }",
        "}",
        "void main() {",
        "  G = aK.z; vS = 0.0; vK = 0.0;",
        "  if (G > 2.5 && uBH[int(G - 2.5)] <= 0.0) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); return; }",
        // a hiding patch: the patch itself, in the ground colour
        "  if (aK.x > 1.5) {",
        "    vec3 p = position.y < 0.0 ? (position.x < 0.5 ? aA : aB) : (position.x < 0.5 ? aD : aC);",
        "    gl_Position = projectionMatrix * viewMatrix * vec4(tf(p), 1.0); vK = -1.0; return;",
        "  }",
        // an outline patch: the line across it where the surface turns away from the eye, if it does there
        "  vec3 pa = aA, pb = aB;",
        "  if (aK.x > 0.5) {",
        "    float da = dn(aA, aNA), db = dn(aB, aNB), dc = dn(aC, aNC), dd = dn(aD, aND), c = 0.0;",
        "    cr(aA, aB, da, db, c, pa, pb); cr(aB, aC, db, dc, c, pa, pb); cr(aC, aD, dc, dd, c, pa, pb); cr(aD, aA, dd, da, c, pa, pb);",
        "    if (c < 1.5) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); return; }",
        "  }",
        "  vec4 a = viewMatrix * vec4(tf(pa), 1.0), b = viewMatrix * vec4(tf(pb), 1.0);",
        // the part of the edge behind the lens is cut off at the near plane
        "  float n = -0.11;",
        "  if (a.z > n && b.z > n) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); return; }",
        "  if (a.z > n) a = mix(b, a, (b.z - n) / (b.z - a.z));",
        "  if (b.z > n) b = mix(a, b, (a.z - n) / (a.z - b.z));",
        // a little toward the eye, so a line on a surface is not hidden by that surface
        "  a.xyz *= 0.997; b.xyz *= 0.997;",
        "  vec4 ca = projectionMatrix * a, cb = projectionMatrix * b;",
        "  vec2 sa = ca.xy / ca.w * uRes, sb = cb.xy / cb.w * uRes, d = sb - sa;",
        "  d = length(d) > 1e-5 ? normalize(d) : vec2(1.0, 0.0);",
        "  vec4 c = position.x < 0.5 ? ca : cb;",
        "  int k = int(aK.y + 0.5);",
        "  c.xy += vec2(-d.y, d.x) * position.y * uW * uCW[k] / uRes * c.w;",
        "  gl_Position = c;",
        "  vS = position.y;",
        // an edge within 0.35 of the lens fades away; far off, the air's haze as on the field
        "  float dd = length((position.x < 0.5 ? a : b).xyz);",
        "  vK = uCA[k] * smoothstep(0.35, 0.6, dd) * exp(-uFog * uFog * dd * dd);",
        "}",
      ].join("\n"),
      fragmentShader: [
        "uniform float uOp, uFill; varying float vS; varying float vK;",
        "void main() {",
        "  if (vK < 0.0) { gl_FragColor = vec4(0.03922, 0.03922, 0.03922, uFill * uOp); return; }",
        "  float e = uOp * vK * (1.0 - smoothstep(0.35, 1.0, abs(vS)));",
        "  if (e < 0.004) discard;",
        "  gl_FragColor = vec4(1.0, 1.0, 1.0, e);",
        "}",
      ].join("\n"),
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    // after the field (2), before the near sheets' pass (2.5): the body hides what is behind it, never a sheet in front
    mesh.renderOrder = 2.2;
    mesh.visible = false;
    var now = { at: { x: 0, y: 0, z: 0 }, ramp: 1, door: 1, bh: [] };
    var api = {
      mesh: mesh,
      n: n,
      // where it is (the ramp's lip, world units), the ramp and door (0 open … 1 shut), the bundles' heights,
      // how strong (0–1), the haze; px: the stage in CSS pixels and the pixel ratio
      set: function (o, px, dpr) {
        now = o;
        U.uAt.value.set(o.at.x, o.at.y, o.at.z);
        U.uRamp.value = o.ramp;
        U.uDoor.value = o.door;
        for (var i = 0; i < 8; i++) U.uBH.value[i] = o.bh[i] || 0;
        U.uOp.value = o.op;
        U.uFog.value = o.fog || 0;
        // half the drawing buffer in pixels, so the outline is 1.5 CSS px across (a little more for the soft edge)
        U.uRes.value.set((px.w * dpr) / 2, (px.h * dpr) / 2);
        U.uW.value = 1.25 * dpr;
        mesh.visible = o.op > 0;
      },
      // how near the lens comes to any line drawn (for the checks): the smallest distance from the point p, the
      // outline worked out for an eye at p as the graphics card does
      near: function (p, o) {
        var best = 1e9, e = [p.x, p.y, p.z];
        o = o || now;
        for (var i = 0; i < n; i++) {
          var it = I[i], g = it.k[2];
          if (it.k[0] > 1.5 || (g >= 3 && !(o.bh[g - 3] > 0))) continue;
          var s = it.k[0] > 0.5 ? rim(it, g, o, e) : [place(it.p.slice(0, 3), g, o, 1), place(it.p.slice(3, 6), g, o, 1)];
          if (!s) continue;
          var d = sub(s[1], s[0]), w = sub(e, s[0]), L2 = dot(d, d), t = L2 > 0 ? Math.max(0, Math.min(1, dot(w, d) / L2)) : 0;
          best = Math.min(best, Math.hypot(w[0] - t * d[0], w[1] - t * d[1], w[2] - t * d[2]));
        }
        return best;
      },
      // the outline as drawn for an eye at p (for the checks): its pieces, each two points
      outline: function (p, o) {
        var r = [];
        o = o || now;
        I.forEach(function (it) {
          var s = it.k[0] === 1 && rim(it, it.k[2], o, [p.x, p.y, p.z]);
          if (s) r.push(s);
        });
        return r;
      },
      // what it is made of (for the checks): pieces of each kind, numbers that are not whole, bytes on the card
      stats: function () {
        var bad = 0, c = [0, 0, 0];
        names.forEach(function (k) {
          for (var i = 0; i < at[k].length; i++) if (!isFinite(at[k][i])) bad++;
        });
        I.forEach(function (it) {
          c[it.k[0]]++;
        });
        return { n: n, lines: c[0], sil: c[1], occ: c[2], bad: bad, bytes: n * 27 * 4 };
      },
      dispose: function () {
        geo.dispose();
        mat.dispose();
      },
    };
    A._air = api;
    return api;
  };
})();
