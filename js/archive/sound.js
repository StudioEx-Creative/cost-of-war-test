/* The Archive · sound. Loaded by js/room.js only after the visitor presses "Sound" (it is off by default,
   and nothing here runs, downloads or makes an audio context until then). See the honesty rules there.

   Everything is made in the browser (Web Audio), from noise and a few slow oscillators. No sound files.
     · a low wind bed, always under the scene while the sound is on;
     · the engine, by how near the aircraft is: muffled far off, in the hold ≤ 4 dB louder and clearer (700 Hz),
       silent from K8, back when the reader scrolls back up to it;
     · the wind: a 3 dB gust at the open ramp, rising with the camera's speed (≤ 8 dB over its bed);
     · paper: a small grain of filtered noise as sheets touch down going forward, at most 12 a second.
   Every level moves over at least 0.25 s.
   Never weapons, never alarms: no sharp attacks, no sirens (the engine's pitch moves by at most 0.3%),
   nothing louder than a quiet room.

   It respects mute: on Apple devices the page asks to be "ambient" sound, so the silent switch silences it
   and it never interrupts the visitor's own music. It fades out and its audio context is suspended when the
   Archive leaves the screen, when the tab is hidden, and when "Sound" is pressed again.

   A.sound(ctx) → { set(wanted), update(state, dt), debug() }
     state: { air: how far off the aircraft is, signed by side (null: not heard), close: 0–1 deep in the hold,
              gust: 0–1 the open ramp near, fall: the camera's speed, landed: sheets down so far (fewer: no grains) } */
(function () {
  "use strict";
  var A = (window.__archive = window.__archive || {});
  var WIND = 0.1, ENGINE = 0.34, GRAIN = 0.07, PER_SECOND = 12, FADE = 0.35;

  A.sound = function (ctx) {
    var now = function () {
      return ctx.currentTime;
    };
    var R = ctx.sampleRate;
    // two noises, made once: a deep (brown) one for the wind and the engine's rumble, a white one for paper
    function noise(seconds, brown) {
      var b = ctx.createBuffer(1, Math.round(R * seconds), R), d = b.getChannelData(0), last = 0, peak = 0, i;
      for (i = 0; i < d.length; i++) {
        var w = Math.random() * 2 - 1;
        d[i] = brown ? (last = (last + 0.02 * w) / 1.02) : w;
        peak = Math.max(peak, Math.abs(d[i]));
      }
      for (i = 0; i < d.length; i++) d[i] /= peak || 1;
      // the loop's two ends meet without a click
      var k = Math.round(R * 0.05);
      for (i = 0; i < k; i++) {
        var m = i / k;
        d[i] = d[i] * m + d[d.length - k + i] * (1 - m);
      }
      return b;
    }
    var deep = noise(6, true), white = noise(1, false);
    function loop(buf, at) {
      var s = ctx.createBufferSource();
      s.buffer = buf;
      s.loop = true;
      s.start(0, at || 0);
      return s;
    }
    function pan(v) {
      if (ctx.createStereoPanner) {
        var p = ctx.createStereoPanner();
        p.pan.value = v;
        return p;
      }
      return ctx.createGain(); // no panning in this browser: straight through
    }
    function filter(type, f, q) {
      var b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      return b;
    }
    function gain(v) {
      var g = ctx.createGain();
      g.gain.value = v;
      return g;
    }
    function lfo(hz, depth, into) {
      var o = ctx.createOscillator(), g = gain(depth);
      o.frequency.value = hz;
      o.connect(g).connect(into);
      o.start();
    }

    var master = gain(0);
    master.connect(ctx.destination);

    // the wind: the deep noise, low-passed, in two slowly breathing halves, left and right
    var wind = gain(WIND), windLp = [];
    wind.connect(master);
    [[-0.5, 0, 0.07], [0.5, 2.7, 0.11]].forEach(function (w) {
      var lp = filter("lowpass", 340, 0.4), p = pan(w[0]), g = gain(0.5);
      windLp.push(lp);
      loop(deep, w[1]).connect(lp).connect(g).connect(p).connect(wind);
      lfo(w[2], 140, lp.frequency); // gusts: the filter opens and closes over 9 to 14 s
      lfo(w[2] * 0.7, 0.22, g.gain);
    });

    // the engine: four propellers far off, heard through air and cloud. A low hum (two close saws and a
    // sub tone), a rumble of deep noise, all under a low-pass; a slow thrum of the blades on top.
    var eng = gain(0), engPan = pan(0), engLp = filter("lowpass", 170, 0.5), thrum = gain(0.8);
    engLp.connect(thrum).connect(eng).connect(engPan).connect(master);
    lfo(15.5, 0.18, thrum.gain);
    var hum = [];
    [[62, "sawtooth", 0.22], [62.6, "sawtooth", 0.22], [31, "triangle", 0.5]].forEach(function (h) {
      var o = ctx.createOscillator(), g = gain(h[2]);
      o.type = h[1];
      o.frequency.value = h[0];
      o.connect(g).connect(engLp);
      o.start();
      hum.push(o);
    });
    loop(deep, 1.3).connect(filter("bandpass", 110, 0.8)).connect(gain(0.9)).connect(engLp);

    // paper: a grain is two or three tiny soft ticks of band-passed white noise, 50 to 90 ms in all
    var grains = 0, tokens = 1, backlog = 0, lastLanded = 0, stamps = [];
    function grain() {
      var t = now() + 0.01, s = ctx.createBufferSource(), bp = filter("bandpass", 1700 + Math.random() * 2300, 0.9), g = gain(0), p = pan(Math.random() * 1.0 - 0.5);
      s.buffer = white;
      s.connect(bp).connect(g).connect(p).connect(master);
      var a = GRAIN * (0.55 + 0.45 * Math.random()), ticks = 2 + (Math.random() < 0.5 ? 1 : 0), at = t;
      for (var k = 0; k < ticks; k++) {
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(a, at + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0005, at + 0.022);
        a *= 0.55;
        at += 0.024 + Math.random() * 0.012;
      }
      s.start(t, Math.random() * 0.8, at - t + 0.02);
      s.onended = function () {
        s.disconnect();
        p.disconnect();
      };
      grains++;
      stamps.push(performance.now());
      if (stamps.length > 40) stamps.shift();
    }

    var wanted = false, on = false, sleepT = 0, engLevel = 0;
    function apply() {
      var go = wanted && !document.hidden;
      if (go === on) return;
      on = go;
      clearTimeout(sleepT);
      var t = now();
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      if (go) {
        if (ctx.state !== "running" && ctx.resume) ctx.resume();
        master.gain.setTargetAtTime(1, t, FADE);
      } else {
        master.gain.setTargetAtTime(0, t, FADE / 3);
        // once faded, the audio context sleeps: no sound is made or worked out while it is off
        sleepT = setTimeout(function () {
          if (!on && ctx.state === "running" && ctx.suspend) ctx.suspend();
        }, 700);
      }
    }
    document.addEventListener("visibilitychange", apply);

    return {
      set: function (w) {
        wanted = !!w;
        apply();
      },
      update: function (st, dt) {
        var n = st.landed || 0;
        if (!on) {
          // while it is off, landings pass unheard (turning it on mid-drop starts no burst)
          lastLanded = n;
          backlog = 0;
          return;
        }
        var t = now(), x = st.air, close = st.close || 0, open = Math.max(0.5 * (st.gust || 0), Math.min(1, (st.fall || 0) / 6));
        // the engine: loudest near; in the hold ≤ 4 dB louder and clearer
        engLevel = x === null || x === undefined ? 0 : Math.exp(-(x * x) / 1.6) * (1 + 0.58 * close);
        eng.gain.setTargetAtTime(ENGINE * engLevel, t, 0.25);
        // the wind: a gust at the open ramp, louder with speed (≤ 2.5×: 8 dB)
        wind.gain.setTargetAtTime(WIND * Math.min(2.5, (1 + 0.4 * (st.gust || 0)) * (1 + 1.5 * Math.min(1, (st.fall || 0) / 6))), t, 0.25);
        windLp.forEach(function (lp) {
          lp.frequency.setTargetAtTime(340 + 360 * open, t, 0.3);
        });
        if (x !== null && x !== undefined) {
          var c = Math.max(-1, Math.min(1, x / 1.6));
          if (engPan.pan) engPan.pan.setTargetAtTime(0.85 * c * (1 - close), t, 0.25);
          engLp.frequency.setTargetAtTime(150 + 90 * Math.min(1, engLevel) + 460 * close, t, 0.3);
          // a little higher coming in, a little lower going away (at most 5 cents: never a siren)
          hum.forEach(function (o) {
            o.detune.setTargetAtTime(-5 * c, t, 0.4);
          });
        }
        // paper: one grain for each sheet that touches down, at most 12 a second, a short queue at most
        if (n < lastLanded) lastLanded = n; // a new drop
        backlog = Math.min(6, backlog + (n - lastLanded));
        lastLanded = n;
        tokens = Math.min(1, tokens + dt * PER_SECOND);
        while (backlog > 0 && tokens >= 1) {
          tokens -= 1;
          backlog--;
          grain();
        }
      },
      debug: function () {
        var s = stamps, w = 0;
        // the most grains in any one second so far (from the last 40)
        for (var i = 0, j = 0; i < s.length; i++) {
          while (s[i] - s[j] >= 1000) j++;
          w = Math.max(w, i - j + 1);
        }
        return { on: on, state: ctx.state, master: Math.round(master.gain.value * 100) / 100, wind: Math.round(wind.gain.value * 1000) / 1000, engine: Math.round(ENGINE * engLevel * 1000) / 1000, grains: grains, grainsPerSecondMax: w };
      },
    };
  };
})();
