/* The Archive · reading mode. Loaded on demand by js/room.js (see the honesty rules there).

   The reader stands among the sheets at eye height (1.6 units) and walks a path through the bright
   sheets, nearest first from where they arrive (with no bright sheet, a loop around the one point).
   The camera always faces into the field, the way the descent leaves it, and stands 2.4 units back
   from the sheet it has stopped at, looking a little down, so that sheet lies at the reader's feet in
   the middle of the screen. Every move sets a goal and the camera glides to it (at once with reduced
   motion). The page's own scroll is never taken: a sideways scroll or swipe, ↑ ↓ and W S walk the path;
   ← → and a drag look around (35° either way); Previous, Next and Random step between letters. */
(function () {
  "use strict";
  var A = (window.__archive = window.__archive || {});
  var EYE = 1.6, D = 2.4, LOOK = 0.61, TILT = [-0.42, 0.3];

  function cr(p0, p1, p2, p3, t) {
    var t2 = t * t, t3 = t2 * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }

  // X: { lay, L (the one point), match(i), changed(), reduce, phone }
  A.reading = function (X) {
    // on an upright phone the reader looks further down, so the sheet sits above the bar
    var PITCH = X.phone ? -0.5 : -0.36;
    var stops = [], u = 0, goal = null, cur = null, look = { y: 0, p: 0 }, lookGoal = { y: 0, p: 0 }, at = -1, free = false;
    var R = {};

    function stand(s) {
      return { x: s.tx + Math.sin(s.h) * s.d, z: s.tz + Math.cos(s.h) * s.d, h: s.h };
    }
    // the path: the bright sheets that match the filter, nearest first from where the reader arrives
    R.route = function (glide) {
      var lay = X.lay, idx = [], i;
      if (lay) for (i = 0; i < lay.n; i++) if (lay.letter[i] >= 0 && X.match(i)) idx.push(i);
      stops = [];
      if (idx.length) {
        var ex = lay.L.x, ez = lay.L.z + lay.R + 3, left = idx.slice();
        while (left.length) {
          var best = 0, bd = 1e18;
          for (i = 0; i < left.length; i++) {
            var d = (lay.x[left[i]] - ex) * (lay.x[left[i]] - ex) + (lay.z[left[i]] - ez) * (lay.z[left[i]] - ez);
            if (d < bd) {
              bd = d;
              best = i;
            }
          }
          var j = left.splice(best, 1)[0];
          stops.push({ i: j, tx: lay.x[j], tz: lay.z[j], h: 0, d: D });
          ex = lay.x[j];
          ez = lay.z[j];
        }
      } else {
        var L = lay ? lay.L : X.L, rr = Math.max(3.2, lay ? lay.R * 0.8 : 3.2);
        for (i = 0; i < 8; i++) stops.push({ i: -1, tx: L.x, tz: L.z, h: (i * Math.PI) / 4, d: rr });
      }
      R.loop = !idx.length;
      // keep the reader where they are: go on from the stop nearest them
      if (cur) u = nearest(cur.x, cur.z);
      else u = 0;
      free = false;
      setGoal(path(u), !glide);
      return stops.length;
    };
    // back to where a reader arrives (the first stop), as when the sheets have just been laid
    R.reset = function () {
      cur = null;
      look.y = look.p = lookGoal.y = lookGoal.p = 0;
    };
    function nearest(x, z) {
      var b = 0, bd = 1e18;
      stops.forEach(function (s, k) {
        var p = stand(s), d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
        if (d < bd) {
          bd = d;
          b = k;
        }
      });
      return b;
    }
    // the pose at a place along the path (a smooth curve through the stops' standing points)
    function path(v) {
      var n = stops.length;
      if (!n) return { x: 0, z: 0, h: 0 };
      var k = Math.floor(v), t = v - k, P = [];
      for (var o = -1; o <= 2; o++) {
        var q = R.loop ? ((k + o) % n + n) % n : Math.max(0, Math.min(n - 1, k + o));
        var s = stand(stops[q]);
        P.push(s);
      }
      // headings without a jump across a full turn
      for (var m = 1; m < 4; m++) while (P[m].h - P[m - 1].h > Math.PI) P[m].h -= 2 * Math.PI;
      for (m = 1; m < 4; m++) while (P[m].h - P[m - 1].h < -Math.PI) P[m].h += 2 * Math.PI;
      return { x: cr(P[0].x, P[1].x, P[2].x, P[3].x, t), z: cr(P[0].z, P[1].z, P[2].z, P[3].z, t), h: cr(P[0].h, P[1].h, P[2].h, P[3].h, t) };
    }
    function setGoal(g, jump) {
      goal = g;
      if (!cur || jump || X.reduce) cur = { x: g.x, z: g.z, h: g.h };
      X.changed();
    }
    function clampU(v) {
      var n = stops.length;
      if (!n) return 0;
      return R.loop ? ((v % n) + n) % n : Math.max(0, Math.min(n - 1, v));
    }

    // ── moves ──
    R.walk = function (dv) {
      if (!stops.length) return;
      if (free) {
        u = nearest(cur.x, cur.z);
        free = false;
      }
      u = clampU(u + dv);
      setGoal(path(u));
    };
    R.step = function (dir) {
      var n = stops.length;
      if (!n) return;
      // after Find mine: back onto the path at the stop nearest the reader
      if (free) return R.go(nearest(cur.x, cur.z), false);
      var k = Math.round(u) + dir;
      // past either end of the path, round to the other end (a cut, not a long glide back)
      if (k < 0 || k >= n) return R.go(((k % n) + n) % n, true);
      R.go(k, false);
    };
    R.go = function (k, jump) {
      u = k;
      free = false;
      lookGoal.y = lookGoal.p = 0;
      setGoal(path(u), jump);
    };
    R.random = function () {
      var n = stops.length;
      if (n < 2) return R.go(0, false);
      var k = Math.round(u);
      while (k === Math.round(u)) k = Math.floor(Math.random() * n);
      R.go(k, false);
    };
    R.findMine = function () {
      var m = X.lay && X.lay.mine;
      if (!m) return;
      free = true;
      lookGoal.y = lookGoal.p = 0;
      setGoal(stand({ tx: m.x, tz: m.z, h: 0, d: D }));
    };
    R.look = function (dy, dp) {
      lookGoal.y = Math.max(-LOOK, Math.min(LOOK, lookGoal.y + dy));
      lookGoal.p = Math.max(TILT[0], Math.min(TILT[1], lookGoal.p + dp));
      if (X.reduce) {
        look.y = lookGoal.y;
        look.p = lookGoal.p;
      }
      X.changed();
    };
    // a drag is held by the hand: no glide
    R.lookNow = function (dy, dp) {
      R.look(dy, dp);
      look.y = lookGoal.y;
      look.p = lookGoal.p;
    };

    // ease toward the goal; true while still moving
    R.tick = function (dt) {
      if (!goal) return false;
      var k = 1 - Math.exp(-dt * 6.5), moving = false;
      ["x", "z", "h"].forEach(function (c) {
        var d = goal[c] - cur[c];
        if (Math.abs(d) > 1e-4) {
          cur[c] += d * k;
          moving = true;
        } else cur[c] = goal[c];
      });
      ["y", "p"].forEach(function (c) {
        var d = lookGoal[c] - look[c];
        if (Math.abs(d) > 1e-4) {
          look[c] += d * k;
          moving = true;
        } else look[c] = lookGoal[c];
      });
      return moving;
    };
    // where the reader's eye is now (the descent of B7 ends exactly here)
    R.cam = function () {
      return cur ? { x: cur.x, y: EYE, z: cur.z, yaw: cur.h + look.y, pitch: PITCH + look.p } : null;
    };
    R.apply = function (cam) {
      var c = R.cam();
      if (c) A.setCam(cam, c);
    };
    // where on the screen the stop's sheet sits when the reader is not looking away (the aim point)
    R.aimY = function (H, fov) {
      var off = Math.atan(EYE / D) + PITCH;
      return H / 2 + ((H / 2) * Math.tan(off)) / Math.tan(((fov / 2) * Math.PI) / 180);
    };
    R.stops = function () {
      return stops.length;
    };
    R.at = function () {
      return free ? -1 : Math.round(u);
    };
    R.stopSheet = function () {
      var s = stops[Math.round(u)];
      return !free && s ? s.i : -1;
    };
    R.pose = function () {
      return cur ? { x: cur.x, z: cur.z, h: cur.h, ly: look.y, lp: look.p, u: u, free: free } : null;
    };
    return R;
  };

  // a camera from a pose { x, y, z, yaw, pitch } (yaw 0 faces into the field; pitch -90° looks straight down)
  A.setCam = function (cam, c) {
    cam.rotation.order = "YXZ";
    cam.rotation.y = c.yaw;
    cam.rotation.x = c.pitch;
    cam.rotation.z = 0;
    cam.position.set(c.x, c.y, c.z);
    cam.updateMatrixWorld();
  };

  // ── the reader's hands: keys, drag, a sideways scroll, a swipe, a tap ──
  // H: { stage, R, open(), pick(event), aim(), phone, reduce, active(), enter(), still(), move(fn) }
  // While the drop is still being told (active() false) the field is not yet walkable: Enter takes the
  // reader straight to reading mode, every other key and gesture is the page's own. In the still viewer
  // (still() true: reduced motion, ?static=1) nothing glides or turns: the arrow keys, W and S and a
  // swipe step from letter to letter, each step a cross-fade (move), and a drag does nothing.
  A.bindReading = function (H) {
    var stage = H.stage, R = H.R;
    var still = H.still || function () {
      return false;
    };
    var move = H.move || function (f) {
      f();
    };
    function stepBy(dir) {
      move(function () {
        R.step(dir);
        H.aim(true);
      });
    }
    stage.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var k = e.key;
      if (!H.active()) {
        if (k === "Enter") {
          e.preventDefault();
          H.enter();
        }
        return;
      }
      if (k === "Enter" || k === " ") {
        e.preventDefault();
        H.open();
        return;
      }
      if (still()) {
        if (k === "ArrowUp" || k === "ArrowRight" || k === "w" || k === "W") stepBy(1);
        else if (k === "ArrowDown" || k === "ArrowLeft" || k === "s" || k === "S") stepBy(-1);
        else return;
        e.preventDefault();
        return;
      }
      if (k === "ArrowUp" || k === "w" || k === "W") R.walk(0.5);
      else if (k === "ArrowDown" || k === "s" || k === "S") R.walk(-0.5);
      else if (k === "ArrowLeft") R.look(0.2, 0);
      else if (k === "ArrowRight") R.look(-0.2, 0);
      else return;
      e.preventDefault();
      H.aim(true);
    });
    var down = null;
    stage.addEventListener("pointerdown", function (e) {
      if (!H.active()) return;
      down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0, touch: e.pointerType === "touch" };
      try {
        stage.setPointerCapture(e.pointerId);
      } catch (er) {}
    });
    stage.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - down.lx, dy = e.clientY - down.ly;
      down.lx = e.clientX;
      down.ly = e.clientY;
      down.moved += Math.abs(dx) + Math.abs(dy);
      // phones: no drag-to-look, a swipe steps between letters instead
      if (!down.touch && !H.phone && !still()) {
        R.lookNow(-dx * 0.0032, -dy * 0.0026);
        H.aim(false);
      }
    });
    function up(e) {
      if (!down) return;
      var d = down;
      down = null;
      var dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (d.moved < 8) return H.pick(e);
      if ((d.touch || H.phone || still()) && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) stepBy(dx < 0 ? 1 : -1);
      else if (!d.touch && !H.phone) H.aim(true);
    }
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", function () {
      down = null;
    });
    // a sideways scroll walks; an up-and-down one is the page's and passes straight through
    stage.addEventListener(
      "wheel",
      function (e) {
        if (!H.active() || still() || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 1) return;
        e.preventDefault();
        R.walk(e.deltaX / (e.deltaMode === 1 ? 12 : 360));
        H.aim(true);
      },
      { passive: false },
    );
  };
})();
