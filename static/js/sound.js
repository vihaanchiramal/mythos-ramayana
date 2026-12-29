/* Music and sounds for the game. Music starts off, sounds start on, and the choice is remembered. */
(function () {
  const base = MYTHOS_DATA.base + "sound/", Ctx = window.AudioContext || window.webkitAudioContext;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } };
  const on = { music: get("mythos-music") === "1", sound: get("mythos-sound") !== "0" }, files = {};
  let ctx, loud, soft, now = null, tune = null, turn = 0, playing = false;
  function open() { // browsers allow sound only after a tap
    if (!Ctx) return;
    if (!ctx) { ctx = new Ctx(); loud = ctx.createGain(); loud.gain.value = .85; loud.connect(ctx.destination); soft = ctx.createGain(); soft.gain.value = .32; soft.connect(ctx.destination); }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    if (playing) music();
  }
  const load = n => files[n] || (files[n] = fetch(`${base}${n}.mp3`).then(r => { if (!r.ok) throw Error(n); return r.arrayBuffer(); }).then(b => new Promise((y, x) => ctx.decodeAudioData(b, y, x))).catch(() => { delete files[n]; return null; }));
  function hush(x, s) { if (!x) return; try { x.g.gain.setTargetAtTime(0, ctx.currentTime, s / 3); x.n.stop(ctx.currentTime + s * 2); } catch (e) { /* already over */ } }
  function run(buf, out, loop) { const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = buf; n.loop = !!loop; n.connect(g); g.connect(out); n.start(); return { n, g, at: ctx.currentTime }; }
  const duck = v => soft && soft.gain.setTargetAtTime(v, ctx.currentTime, .15);
  async function play(name) { // a new sound cuts off the old one. Gives back a clock, so that pictures can follow the sound
    const my = ++turn; if (ctx) hush(now, .12); now = null;
    if (!on.sound || !ctx || ctx.state !== "running") return null;
    const b = await load(name); if (!b || my !== turn || !on.sound) return null;
    const x = now = run(b, loud); duck(.1); x.n.onended = () => { if (now === x) { now = null; duck(.32); } };
    return () => ctx.currentTime - x.at;
  }
  function stop() { turn++; if (ctx) { hush(now, .2); duck(.32); } now = null; }
  async function music() {
    if (!on.music || !playing) { hush(tune, .6); tune = null; return; }
    if (!ctx || tune) return; const t = tune = {}; const b = await load("playing");
    if (tune !== t) return; tune = b && on.music && playing ? run(b, soft, true) : null;
  }
  ["pointerdown", "keydown"].forEach(e => addEventListener(e, open, true));
  document.addEventListener("visibilitychange", () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume().catch(() => {}); });
  window.MythosSound = { on, play, stop, ready() { if (ctx && on.sound) ["astra", "circle", "win"].forEach(load); },
    game(v) { playing = v; if (ctx) { if (!v) stop(); music(); } },
    flip(k) { on[k] = !on[k]; set("mythos-" + k, on[k] ? "1" : "0"); open(); if (k === "music") music(); else if (!on.sound) stop(); return on[k]; } };
})();
