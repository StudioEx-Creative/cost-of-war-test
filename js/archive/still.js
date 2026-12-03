/* The Archive · the still without 3D. Loaded on demand by js/room.js (see the honesty rules there), only
   when the browser has no 3D (no WebGL, or three.js not there within 15 s).

   The same composed still as the reduced-motion one, drawn in 2D: S12's field (the same points from the
   same generator, js/archive/field.js) seen from the camera of the drop's middle beats (height 28,
   tilted 50°, A.flight), the sheets at rest where js/archive/sheets.js lays them (one for every person
   who has joined, up to the device's cap; bright with a letter, dim without), the visitor's own sheet
   with its white border, blue corner, beam and tag (only in their own browser), and the aircraft faint
   and stationary high in frame. Drawn live with the true numbers, never a fixed picture. Nothing moves.
   Colours: the ground, the paper, white and the brand blue for the visitor's own sheet only. No red. */
(function () {
  "use strict";
  var A = (window.__archive = window.__archive || {});
  var D2R = Math.PI / 180, FOG = 0.022, EDGE = 9;
  var GROUND = [10, 10, 10], PAPER = [233, 230, 223];

  // a camera pose { x, y, z, yaw, pitch } (as A.setCam) seen through a 50° lens on a W × H picture
  function projector(c, W, H) {
    var cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), f = H / 2 / Math.tan(25 * D2R);
    var P = function (x, y, z, o) {
      var dx = x - c.x, dy = y - c.y, dz = z - c.z;
      var x1 = dx * cy - dz * sy, z1 = dx * sy + dz * cy;
      var y2 = dy * cp + z1 * sp, z2 = -dy * sp + z1 * cp;
      if (z2 > -0.05) return false;
      o.x = W / 2 + (x1 / -z2) * f;
      o.y = H / 2 - (y2 / -z2) * f;
      o.z = -z2;
      o.d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      return true;
    };
    P.f = f;
    return P;
  }
  function fog(d) {
    return Math.exp(-FOG * FOG * d * d);
  }
  function mix(c, k) {
    return "rgb(" + [0, 1, 2].map(function (i) {
      return Math.round(GROUND[i] + (c[i] - GROUND[i]) * k);
    }).join(",") + ")";
  }

  // cv: the canvas (sized here to its own box); o: { f, lay, mine (0, 1 with a letter, 2 without), tag,
  // kind ('ac130' | 'c130'), phone, dpr }. Returns what it drew, for checks.
  A.still2d = function (cv, o) {
    var dpr = o.dpr || 1, cw = Math.max(1, cv.clientWidth), ch = Math.max(1, cv.clientHeight);
    var W = Math.round(cw * dpr), H = Math.round(ch * dpr);
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
    }
    var g = cv.getContext("2d");
    if (!g) return null;
    var f = o.f, lay = o.lay, L = [f.xz[0], f.xz[1]];
    var fl = A.flight(L, cw / ch, o.phone), P = projector(fl.K1, W, H), q = {};

    // the field: every point added onto the ground, as the 3D field does (fog, and the edge fade of the tilted view)
    var img = g.createImageData(W, H), px = img.data, i;
    for (i = 0; i < px.length; i += 4) {
      px[i] = px[i + 1] = px[i + 2] = GROUND[0];
      px[i + 3] = 255;
    }
    var k = dpr / f.q, size = Math.max(1, Math.round(k)), gain = k < 1 ? k * k : 1, rc = f.rect, lit = 0;
    var under = new Uint8Array(f.n); // the points beside a letter shine 15% brighter
    if (lay) for (i = 0; i < lay.n; i++) if (lay.letter[i] >= 0 && lay.pt[i] > 0) under[lay.pt[i]] = 1;
    for (i = 1; i < f.n; i++) {
      var x = f.xz[2 * i], z = f.xz[2 * i + 1];
      if (!P(x, 0, z, q)) continue;
      var sx = Math.floor(q.x), sy = Math.floor(q.y);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      var e = Math.min(x - rc[0], rc[2] - x, z - rc[1], rc[3] - z), edge = e <= 0 ? 0 : e >= EDGE ? 1 : (function (t) {
        return t * t * (3 - 2 * t);
      })(e / EDGE);
      var a = Math.min(1, f.al[i] * (under[i] ? 1.15 : 1) * gain) * edge * fog(q.d);
      if (a <= 0.002) continue;
      var add = 245 * a;
      lit++;
      for (var yy = sy; yy < Math.min(H, sy + size); yy++)
        for (var xx = sx; xx < Math.min(W, sx + size); xx++) {
          var j = (yy * W + xx) * 4;
          px[j] = Math.min(255, px[j] + add);
          px[j + 1] = Math.min(255, px[j + 1] + add);
          px[j + 2] = Math.min(255, px[j + 2] + add);
        }
    }
    g.putImageData(img, 0, 0);

    // the one brighter point, with S12's soft light round it
    if (P(L[0], 0, L[1], q)) {
      var c0 = { x: q.x, y: q.y }, fo = fog(q.d), qa = {}, qb = {};
      if (P(L[0] + f.glow, 0, L[1], qa) && P(L[0], 0, L[1] + f.glow, qb)) {
        var rx = Math.abs(qa.x - c0.x), ry = Math.max(2, Math.abs(qb.y - c0.y));
        g.save();
        g.translate(c0.x, c0.y);
        g.scale(1, ry / rx);
        var gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        gr.addColorStop(0, "rgba(255,255,255,0.085)");
        gr.addColorStop(0.2, "rgba(255,255,255,0.03)");
        gr.addColorStop(0.7, "rgba(255,255,255,0)");
        g.fillStyle = gr;
        g.fillRect(-rx, -rx, 2 * rx, 2 * rx);
        g.restore();
      }
      var r1 = 5.5 * dpr, halo = g.createRadialGradient(c0.x, c0.y, r1, c0.x, c0.y, 19.5 * dpr);
      halo.addColorStop(0, "rgba(245,245,245," + 0.55 * fo + ")");
      halo.addColorStop(1, "rgba(245,245,245,0)");
      g.fillStyle = halo;
      g.beginPath();
      g.arc(c0.x, c0.y, 19.5 * dpr, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(245,245,245," + fo + ")";
      g.beginPath();
      g.arc(c0.x, c0.y, r1, 0, Math.PI * 2);
      g.fill();
    }

    // the sheets at rest, the farthest first; the visitor's own last of all at its depth
    var list = [], n = lay ? lay.n : 0, drawn = 0, bright = 0;
    for (i = 0; i < n; i++) list.push(i);
    if (lay && o.mine) list.push(-1);
    var quads = [];
    list.forEach(function (s) {
      var m = s < 0, sx0 = m ? lay.mine.x : lay.x[s], sz0 = m ? lay.mine.z : lay.z[s], yaw = m ? lay.mine.yaw : lay.yaw[s];
      var pts = [], ok = true, dsum = 0;
      A.corners(sx0, sz0, yaw).forEach(function (k3) {
        var r = {};
        if (!P(k3[0], k3[1], k3[2], r)) ok = false;
        pts.push(r);
        dsum += r.d || 0;
      });
      if (ok) quads.push({ s: s, pts: pts, d: dsum / 4 });
    });
    quads.sort(function (a, b) {
      return b.d - a.d;
    });
    var mineAt = null;
    quads.forEach(function (Q) {
      var m = Q.s < 0, lettered = !m && lay.letter[Q.s] >= 0, fo = fog(Q.d), shade = m ? 1 : lettered ? 0.95 : 0.35 * 0.95;
      if (m) shade = o.mine === 2 ? 0.35 : 1;
      g.beginPath();
      Q.pts.forEach(function (p, k2) {
        k2 ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y);
      });
      g.closePath();
      g.fillStyle = mix([PAPER[0] * shade, PAPER[1] * shade, PAPER[2] * shade], fo);
      g.fill();
      if (m) {
        mineAt = Q;
        if (o.mine === 1) {
          g.lineWidth = Math.max(1, dpr);
          g.strokeStyle = "#FFFFFF";
          g.stroke();
        }
        // the blue corner square: a small quad at the sheet's first corner
        var a0 = Q.pts[0], a1 = Q.pts[1], a3 = Q.pts[3], u = 0.045 / A.SHEET.w, v = 0.045 / A.SHEET.h;
        g.beginPath();
        g.moveTo(a0.x, a0.y);
        g.lineTo(a0.x + (a1.x - a0.x) * u, a0.y + (a1.y - a0.y) * u);
        g.lineTo(a0.x + (a1.x - a0.x) * u + (a3.x - a0.x) * v, a0.y + (a1.y - a0.y) * u + (a3.y - a0.y) * v);
        g.lineTo(a0.x + (a3.x - a0.x) * v, a0.y + (a3.y - a0.y) * v);
        g.closePath();
        g.fillStyle = "#3C8FDE";
        g.fill();
      } else {
        drawn++;
        if (lettered) bright++;
      }
    });

    // the visitor's own sheet: the soft beam from above (with their letter) and the tag on its thread
    if (mineAt) {
      var top = Infinity, cx = 0;
      mineAt.pts.forEach(function (p) {
        top = Math.min(top, p.y);
        cx += p.x / 4;
      });
      var base = {}, high = {};
      if (o.mine === 1 && P(lay.mine.x, 0.02, lay.mine.z, base) && P(lay.mine.x, 3.4, lay.mine.z, high)) {
        var bw = (0.5 * P.f) / base.z, beam = g.createLinearGradient(0, base.y, 0, high.y);
        beam.addColorStop(0, "rgba(255,255,255,0.2)");
        beam.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = beam;
        g.beginPath();
        g.moveTo(base.x - bw / 2, base.y);
        g.lineTo(base.x + bw / 2, base.y);
        g.lineTo(high.x + (bw * 0.14) / 2, high.y);
        g.lineTo(high.x - (bw * 0.14) / 2, high.y);
        g.closePath();
        g.fill();
      }
      g.fillStyle = "#3C8FDE";
      g.fillRect(Math.round(cx), Math.round(top - 40 * dpr), Math.max(1, Math.round(dpr)), 32 * dpr);
      var label = String(o.tag || "").toUpperCase();
      g.font = "500 " + 11 * dpr + "px 'IBM Plex Mono', Menlo, monospace";
      var tw = g.measureText(label).width, bx = cx - tw / 2 - 8 * dpr, by = top - 40 * dpr - 22 * dpr;
      bx = Math.max(4 * dpr, Math.min(W - tw - 20 * dpr, bx));
      g.fillStyle = "#0A0A0A";
      g.fillRect(bx, by, tw + 16 * dpr, 22 * dpr);
      g.strokeStyle = "#3C8FDE";
      g.lineWidth = dpr;
      g.strokeRect(bx + 0.5 * dpr, by + 0.5 * dpr, tw + 15 * dpr, 21 * dpr);
      g.fillStyle = "#3C8FDE";
      g.textBaseline = "middle";
      g.fillText(label, bx + 8 * dpr, by + 11.5 * dpr);
    }

    // the aircraft, faint (half its usual 40%) and still, right of the middle, high in frame
    var air = {};
    if (A.drawAircraft && P(fl.cStill, fl.y, fl.z, air)) {
      var wpx = (fl.len * P.f) / air.z, kk = wpx / A.AIR.DW;
      g.save();
      g.globalAlpha = 0.2;
      g.strokeStyle = "#FFFFFF";
      g.lineJoin = "round";
      g.lineCap = "round";
      g.setTransform(kk, 0, 0, kk, air.x - wpx / 2, air.y - (A.AIR.DH * kk) / 2);
      g.lineWidth = (1.5 * dpr) / kk;
      A.drawAircraft(g, o.kind, 0);
      g.restore();
    }
    var laidBright = 0;
    for (i = 0; i < n; i++) if (lay.letter[i] >= 0) laidBright++;
    // laid: every sheet placed on the field; sheets and bright: those in this frame (at the cap some lie behind the camera)
    return { laid: n, laidBright: laidBright, sheets: drawn, bright: bright, mine: !!mineAt, points: lit, w: W, h: H };
  };
})();
