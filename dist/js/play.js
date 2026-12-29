(function () {
  const D = MYTHOS_DATA, SND = window.MythosSound, { Game } = Mythos, root = document.getElementById("game"), FAM = Object.fromEntries(D.families.map(f => [f.id, f]));
  const fast = /[?&]fast/.test(location.search);
  const el = (t, p, ...k) => { const x = Object.assign(document.createElement(t), p || {}); x.append(...k.filter(y => y != null)); return x; };
  let teach = null, g, view = null, act = null, logs, dlg, run = 0;

  // ---------- card faces ----------
  function face(c) {
    const art = el("div", { className: "art" + (c.art ? "" : " none") }); art.append(c.art ? el("img", { src: `${D.base}img/s/${c.slug}.webp`, alt: "" }) : el("span", { textContent: tt`Artwork coming soon` }));
    const f = el("span", { className: "foot", textContent: c.kind === "char" ? FAM[c.family].name : c.type });
    if (c.kind === "char") f.append(el("small", { textContent: tt`Collect ${FAM[c.family].need}` })); else if (c.react) f.append(el("small", { textContent: tt`Reactive` }));
    return [el("span", { className: "plate" + (c.name.length > 17 ? " long" : ""), textContent: c.name }), art, el("span", { className: "line", textContent: c.kind === "char" ? c.title : c.short }), f];
  }
  function card(c, tag) { const x = el(tag || "button", { className: "card" }, ...face(c)); if (!tag) x.type = "button"; x.style.setProperty("--c", c.color); return x; }

  // ---------- dialogs ----------
  function open(build, canClose) {
    return new Promise(res => {
      const d = el("dialog"); dlg = d; let val = null, ok = false;
      const done = v => { if (ok) return; ok = true; val = v; d.close(); d.remove(); res(v); };
      build(d, done); d.oncancel = e => { e.preventDefault(); if (canClose) done(null); };
      if (canClose) d.onclick = e => { if (e.target === d) done(null); };
      document.body.append(d); d.showModal();
    });
  }
  const btn = (t, fn, quiet) => el("button", { type: "button", className: "btn" + (quiet ? " quiet" : ""), textContent: t, onclick: fn });
  const humans = () => g.players.filter(p => !p.ai);
  async function passTo(p, why) { // hide the hands when several people share one device
    if (humans().length < 2 || view === p) { view = p; return draw(); }
    view = null; draw();
    await open((d, done) => d.append(el("h2", { textContent: tt`Pass the device to ${p.name}` }), el("p", { textContent: why || tt`Everyone else, please look away.` }), btn(tt`I am ${p.name}`, () => done(1))));
    view = p; draw();
  }

  const why = (p, c) => teach && c.slug !== teach.steps[teach.i][0] ? tt`In this lesson, play the glowing card first.` : g.why(p, c);

  // ---------- table ----------
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* private window: play on without saving */ } } };
  const PACE = { slow: 1.7, normal: 1, quick: .45 };
  let pace = PACE[store.get("mythos-pace")] ? store.get("mythos-pace") : "normal", skip = null;
  let last = null, note = "", hide = null, shine = null, recent = [], known = {}, shown = new Set();
  const never = new Promise(() => {});
  function wait(ms) { const my = run; return new Promise(r => { const go = () => { clearTimeout(t); if (skip === go) skip = null; if (my === run) r(); }; const t = setTimeout(go, fast ? 0 : ms * PACE[pace]); skip = go; }); }
  const rect = q => { const e = typeof q === "string" ? root.querySelector(q) : q, b = e && e.getBoundingClientRect(); return b && b.width ? b : null; }; // nothing for hidden parts
  const at = id => rect(`[data-id="${id}"]`), seat = p => rect(`[data-p="${p.i}"] .backs`) || (p === view && rect(".hand")) || rect(`[data-p="${p.i}"]`);
  const back = () => el("div", { className: "back" });
  async function fly(x, a, b, ms) { // slides a card from one place to another
    if (fast || calm || !a || !b) return; const my = run, w = 116; // drawn at one size, then scaled, so it stays readable
    x.classList.add("fly"); x.style.width = w + "px"; document.body.append(x); const h = x.offsetHeight;
    const pose = r => `translate(${r.left + r.width / 2 - w / 2}px,${r.top + r.height / 2 - h / 2}px) scale(${Math.min(1.25, Math.max(.3, Math.min(r.width, 150) / w))})`;
    const an = x.animate([{ transform: pose(a) }, { transform: pose(b) }], { duration: ms * PACE[pace], easing: "cubic-bezier(.3,.7,.3,1)" });
    try { await an.finished; } catch (e) { /* skipped */ } x.remove(); if (my !== run) await never;
  }
  function thumb(c) { const t = el("i", { className: "thumb" + (c.kind === "relic" ? " relic" : "") + (c.id === hide ? " away" : ""), title: c.name }); t.dataset.id = c.id; t.style.setProperty("--c", c.color); t.style.backgroundImage = `url("${D.base}img/s/${c.slug}.webp")`; t.append(el("b", { textContent: c.name })); return t; }
  function circles(p) {
    const b = el("div", { className: "circ" }), fs = D.families.filter(f => p.circles[f.id] && g.size(p, f.id));
    if (!fs.length) b.append(el("span", { className: "empty", textContent: tt`No characters laid yet` }));
    fs.forEach(f => {
      const o = p.circles[f.id], cs = o.chars.concat(o.relic || []), ok = g.done(p, f.id), gaps = Math.max(0, f.need - cs.length);
      const x = el("button", { type: "button", className: "stack" + (ok ? " done" : "") + (shine && shine.p === p && shine.f === f.id ? " shine" : ""), onclick: () => showCircle(p, f) },
        el("span", { className: "row" }, ...cs.map(thumb), ...Array.from({ length: gaps }, () => el("i", { className: "thumb gap" }))), el("span", { className: "fam", textContent: f.name }));
      x.setAttribute("aria-label", `${f.name}: ${ok ? tt`complete` : tt`${cs.length} of ${f.need}`}. ${cs.map(c => c.name).join(", ")}`); x.style.setProperty("--c", f.color); b.append(x);
    });
    b.style.setProperty("--k", fs.length <= 2 ? 1 : fs.length <= 3 ? .86 : fs.length <= 5 ? .72 : .6); // more families, slightly smaller cards
    return b;
  }
  // the full rule of the card that was tapped last, so that nobody has to choose blindly
  const about = c => c.kind === "char" ? [el("b", { textContent: `${c.name}, ${FAM[c.family].name}` }), el("p", { textContent: tt`${c.title}. Known for: ${c.known}` })] : [el("b", { textContent: `${c.name}, ${c.type}` }), el("p", { textContent: c.rule })];
  const tell = () => { const x = el("div", { className: "tell-me" }, el("p", { className: "hint", textContent: tt`Tap a card to see what it does.` })); x.setAttribute("aria-live", "polite"); return x; };
  function look2(cs) { const box = tell(), pk = el("div", { className: "picks" }, ...cs.map(c => { const x = card(c); x.onclick = () => { pk.querySelectorAll(".seen").forEach(y => y.classList.remove("seen")); x.classList.add("seen"); box.replaceChildren(...about(c)); }; return x; })); if (cs.length === 1) box.replaceChildren(...about(cs[0])); return [pk, box]; }
  const foot = (...k) => el("div", { className: "dfoot" }, ...k);
  const showCircle = (p, f) => { const o = p.circles[f.id], [pk, box] = look2(o.chars.concat(o.relic || [])); open((d, done) => d.append(el("h2", { textContent: tt`${p.name}: ${f.name}` }), pk, foot(box, btn(tt`Close`, () => done(), true))), true); };
  const showCards = (h, cs, none) => { const [pk, box] = look2(cs); open((d, done) => d.append(el("h2", { textContent: h }), cs.length ? pk : el("p", { textContent: none }), foot(cs.length ? box : null, btn(tt`Close`, () => done(), true))), true); };
  const showPlayer = p => { const fs = D.families.filter(f => p.circles[f.id] && g.size(p, f.id)), box = tell(); open((d, done) => {
    d.append(el("h2", { textContent: tt`${p.name}'s table` }), el("p", { textContent: tt`${p.hand.length} in hand, ${g.score(p)} of 3 circles` }), ...(tags(p) ? [tags(p)] : []));
    if (!fs.length) d.append(el("p", { textContent: tt`No characters laid yet` }));
    fs.forEach(f => { const o = p.circles[f.id], cs = o.chars.concat(o.relic || []); d.append(el("h3", { textContent: `${f.name}: ${g.done(p, f.id) ? tt`complete` : tt`${cs.length} of ${f.need}`}` }), el("div", { className: "picks" }, ...cs.map(c => { const x = card(c); x.onclick = () => { d.querySelectorAll(".seen").forEach(y => y.classList.remove("seen")); x.classList.add("seen"); box.replaceChildren(...about(c)); }; return x; }))); });
    d.append(foot(fs.length ? box : null, btn(tt`Close`, () => done(), true))); }, true); };
  const showRules = () => open((d, done) => { d.classList.add("rulebox"); d.append(el("h2", { textContent: tt`The four rule cards` }), el("div", { className: "rulecards", tabIndex: 0 }, ...D.ruleCards.map(c => el("section", { className: "rulecard" }, el("h3", { textContent: c.t }), el("p", { className: "sub", textContent: c.s }), el("div", { innerHTML: c.h })))), foot(btn(tt`Back to the game`, () => done()))); }, true);
  const ICON = { music: '<path d="M9 18V5l11-2v12.500"/><circle cx="6.500" cy="18" r="2.600"/><circle cx="17.500" cy="15.500" r="2.600"/>', sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500Z"/><path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>' };
  function flip(k) { // music and sounds each have their own switch
    const b = el("button", { type: "button", className: "flip " + k, innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}<path class="off" d="M3.500 3.500l17 17"/></svg>` }), t = el("span"); b.append(t);
    const say = () => { const v = SND.on[k]; b.setAttribute("aria-pressed", v); t.textContent = k === "music" ? (v ? tt`Music on` : tt`Music off`) : (v ? tt`Sounds on` : tt`Sounds off`); b.setAttribute("aria-label", t.textContent); }; say();
    b.onclick = () => { SND.flip(k); say(); }; return b;
  }
  const showLog = () => open((d, done) => { const l = logBox(); d.append(el("h2", { textContent: tt`What has happened` }), l, btn(tt`Close`, () => done(), true)); requestAnimationFrame(() => l.scrollTop = l.scrollHeight); }, true);
  const logBox = () => el("div", { className: "log", tabIndex: 0 }, ...logs.slice(-80).map(t => el("p", { textContent: t })));
  async function menu() {
    const r = await open((d, done) => {
      const sp = el("div", { className: "speeds" }, ...[["slow", tt`Slow`], ["normal", tt`Normal`], ["quick", tt`Quick`]].map(([k, t]) => { const x = btn(t, () => { pace = k; store.set("mythos-pace", k); sp.querySelectorAll("button").forEach(y => y.setAttribute("aria-pressed", y === x)); }, true); x.setAttribute("aria-pressed", k === pace); return x; }));
      const lang = document.querySelector(".lang");
      d.append(el("h2", { textContent: tt`Menu` }), el("h3", { textContent: tt`Speed of the cards` }), sp, el("div", { className: "opts" }, btn(tt`History`, () => { done(); showLog(); }, true), el("a", { className: "btn quiet", href: "rules.html", target: "_blank", rel: "noopener", textContent: tt`Read the rules (opens a new tab)` }), lang && !teach ? el("a", { className: "btn quiet", href: lang.href, textContent: tt`Continue in ${lang.textContent.trim()}` }) : null, btn(teach ? tt`Leave the lesson` : tt`Leave the game (it is saved)`, () => done(1), true)), btn(tt`Go back`, () => done()));
    }, true);
    if (r) setup();
  }
  function tags(p) { const t = []; if (p.safe) t.push(tt`Protected by Jatayu`); if (p.next.noChar || p.now.noChar) t.push(tt`Cannot play characters`); if (p.next.one || p.now.one) t.push(tt`Only 1 play, no relics`); return t.length ? el("div", { className: "tag", textContent: t.join(", ") }) : null; }
  const said = l => l.t ? tt`${l.p.name} played ${l.c.name} on ${l.t.name}.` : tt`${l.p.name} played ${l.c.name}.`;
  function draw() {
    if (!g) return;
    const slid = root.querySelector(".hand") ? root.querySelector(".hand").scrollLeft : 0;
    const step = teach && act ? teach.steps[teach.i] : null, cur = g.players[g.cur], me = view || (humans().length === 1 ? humans()[0] : null);
    const bar = el("div", { className: "bar" }, el("a", { href: "index.html", className: "logo", textContent: "MYTHOS" }), el("span", { textContent: teach ? tt`Lesson` : tt`Round ${g.round}` }), btn(tt`Rules`, showRules, true), flip("music"), flip("sound"), btn(tt`Menu`, menu, true));
    const at0 = me ? g.players.indexOf(me) : g.players.length - 1, others = g.players.map((_, i) => g.players[(at0 + 1 + i) % g.players.length]).filter(p => p !== me); // clockwise: left, top, right
    const place = i => others.length === 1 ? "top" : i === 0 ? "left" : i === others.length - 1 ? "right" : "top";
    const foe = (p, i) => {
      const n = p.hand.length, who = el("button", { type: "button", className: "who", onclick: () => showPlayer(p) }, el("b", { textContent: p.name }), el("span", { className: "backs" }, ...p.hand.slice(0, 9).map(() => el("i"))), el("span", { className: "long", textContent: tt`${n} in hand, ${g.score(p)} of 3 circles` }), el("span", { className: "pills" }, ...D.families.filter(f => p.circles[f.id] && g.size(p, f.id)).map(f => { const x = el("i", { className: g.done(p, f.id) ? "full" : "", title: f.name }); x.style.setProperty("--c", f.color); x.style.setProperty("--p", Math.min(100, g.size(p, f.id) / f.need * 100) + "%"); return x; })), el("span", { className: "short", textContent: n === 1 ? tt`1 card` : tt`${n} cards` }));
      who.setAttribute("aria-label", tt`${p.name}: ${n} in hand, ${g.score(p)} of 3 circles. See the table.`);
      const x = el("div", { className: "foe" + (p === cur ? " turn" : "") }, who, circles(p), tags(p)); x.dataset.p = p.i; return x;
    };
    const side = w => el("div", { className: "seats at-" + w }, ...others.filter((_, i) => place(i) === w).map(foe));
    const top = g.discard[g.discard.length - 1];
    const deck = el("div", { className: "pile deck" }, back(), el("span", { textContent: tt`${g.deck.length} to draw` }));
    const disc = el("button", { type: "button", className: "pile disc", onclick: () => showCards(tt`Discard pile`, g.discard.slice().reverse(), tt`Nothing has been discarded yet.`) }, top ? thumb(top) : el("i", { className: "thumb gap" }), el("span", { textContent: tt`${g.discard.length} discarded` }));
    const spot = el("div", { className: "spot" }, last ? card(last.c, "div") : el("p", { textContent: tt`The last card played will appear here.` }));
    const news = el("p", { className: "news", textContent: note }); news.setAttribute("aria-live", "polite");
    const mid = el("div", { className: "mid" }, el("div", { className: "centre", onclick: e => { if (skip && !e.target.closest("button")) skip(); } }, el("p", { className: "cap", textContent: last ? said(last) : "" }), deck, spot, disc, news));
    if (recent.length && act) mid.append(el("div", { className: "side" }, el("h3", { textContent: tt`Played since your last turn` }), el("div", { className: "recent" }, ...recent.slice(-10).map(r => { const x = el("button", { type: "button", onclick: () => showCards(said(r), [r.c]) }, thumb(Object.assign({}, r.c, { id: "r" })), el("span", { textContent: r.p.name })); x.setAttribute("aria-label", said(r)); return x; }))));
    root.classList.toggle("many", others.length > 3); root.dataset.foes = others.length; const parts = [bar, side("left"), side("top"), side("right"), mid];
    if (step) { const k = el("div", { className: "coach" }, el("b", { textContent: tt`Step ${teach.i + 1} of ${teach.steps.length}` }), el("p", { textContent: step[1] })); k.setAttribute("aria-live", "polite"); parts.push(k); }
    if (me) {
      const my = act && act.p === me, mine = el("div", { className: "mine" + (me === cur ? " turn" : "") }, el("div", { className: "who" }, el("b", { textContent: me.name }), el("span", { textContent: tt`${g.score(me)} of 3 circles complete` })), circles(me), tags(me)); mine.dataset.p = me.i;
      const st = el("div", { className: "status" }, el("p", { textContent: my ? tt`Your turn! Tap a card to play it. Plays left: ${act.left}.`.replace(/ ([^.!।]+[.।])$/, (_, m) => " " + m.replace(/ /g, "\u00a0")) : g.over ? tt`${g.over.name} won in ${g.round} rounds.` : tt`${cur.name} is playing.` }));
      if (my && !teach) st.append(btn(tt`End my turn`, () => { const a = act; act = null; a.res(null); }, true));
      const fresh = known[me.i], hand = el("div", { className: "hand" }, ...me.hand.slice().sort((a, b) => (a.kind + (a.family || "") + a.name).localeCompare(b.kind + (b.family || "") + b.name)).map(c => {
        const x = card(c), w = my ? why(me, c) : ""; x.dataset.id = c.id; if (my && w) x.classList.add("no"); if (step && c.slug === step[0]) x.classList.add("glow");
        if (fresh && !fresh.has(c.id)) { x.append(el("em", { className: "new", textContent: tt`new` })); if (!shown.has(c.id)) { shown.add(c.id); x.classList.add("deal"); } }
        x.onclick = () => inspect(me, c); return x;
      }));
      parts.push(el("div", { className: "you" }, mine, el("div", { className: "dock" }, st, hand)));
    } else parts.push(el("div", { className: "you" }, el("div", { className: "dock" }, el("div", { className: "wait" }, el("p", { textContent: tt`${cur.name} is playing.` })))));
    root.replaceChildren(...parts);
    const h = root.querySelector(".hand"), glow = h && h.querySelector(".glow"); if (h) { h.scrollLeft = slid; if (glow) h.scrollLeft = glow.offsetLeft - h.offsetLeft - 60; }
  }
  const look = p => { const e = root.querySelector(`[data-p="${p.i}"]`); if (e && !fast) e.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" }); return e; };

  // ---------- saving ----------
  const pc = c => [c.id, c.slug, c.locked || 0], pl = l => l && { c: pc(l.c), p: l.p.i, t: l.t ? l.t.i : -1 };
  function save(left) {
    if (teach || !g) return;
    store.set("mythos-game", JSON.stringify({ v: 1, lang: document.documentElement.lang, left, turn: g.turn, round: g.round, first: g.first, cur: g.cur, deck: g.deck.map(pc), discard: g.discard.map(pc), logs: logs.slice(-60), last: pl(last), recent: recent.slice(-10).map(pl),
      players: g.players.map(p => ({ name: p.name, ai: p.ai, hand: p.hand.map(pc), next: p.next, now: p.now, safe: p.safe, circles: Object.fromEntries(Object.entries(p.circles).map(([f, o]) => [f, { chars: o.chars.map(pc), relic: o.relic ? pc(o.relic) : null }])) })) }));
  }
  function saved() {
    try {
      const s = JSON.parse(store.get("mythos-game")); if (!s || s.v !== 1) return null;
      const by = Object.fromEntries(D.cards.map(c => [c.slug, c])), un = a => { if (!by[a[1]]) throw Error("card"); return Object.assign({}, by[a[1]], { id: a[0] }, a[2] ? { locked: a[2] } : {}); };
      const x = new Game(s.players, D); Object.assign(x, { turn: s.turn, round: s.round, first: s.first, cur: s.cur, deck: s.deck.map(un), discard: s.discard.map(un), resume: s.left });
      x.players.forEach((p, i) => { const q = s.players[i]; Object.assign(p, { hand: q.hand.map(un), next: q.next, now: q.now, safe: q.safe, circles: Object.fromEntries(Object.entries(q.circles).map(([f, o]) => [f, { chars: o.chars.map(un), relic: o.relic ? un(o.relic) : null }])) }); });
      const ul = l => l && { c: un(l.c), p: x.players[l.p], t: x.players[l.t] };
      return { game: x, last: ul(s.last), recent: s.recent.map(ul), logs: s.lang === document.documentElement.lang ? s.logs : [] };
    } catch (e) { return null; }
  }

  async function inspect(p, c) {
    const my = act && act.p === p, w = my ? why(p, c) : "";
    const r = await open((d, done) => { const t = el("div", {}, el("h2", { textContent: c.name }), el("p", { textContent: c.kind === "char" ? tt`${c.title}. Known for: ${c.known}` : c.rule }));
      if (c.kind === "char") t.append(el("p", { textContent: tt`${FAM[c.family].name}: you have laid ${g.size(p, c.family)} of ${FAM[c.family].need}.` }));
      if (w) t.append(el("p", { className: "tag", textContent: w })); if (!my) t.append(el("p", { className: "tag", textContent: tt`Wait for your turn to play it.` }));
      const a = el("p", { className: "acts" }); if (my && !w) a.append(btn(tt`Play this card`, () => done(1))); a.append(btn(tt`Keep it`, () => done(), true)); t.append(a, el("p", {}, el("a", { href: `cards/${c.slug}.html`, target: "_blank", rel: "noopener", textContent: tt`Read its full story (opens a new tab)` })));
      d.append(el("div", { className: "show" }, card(c, "div"), t)); }, true);
    if (r && act && act.p === p) { const a = act; act = null; a.res(c.id); }
  }

  // ---------- questions from the engine ----------
  async function ask(p, r) {
    if (r.t === "play") { if (view !== p) await passTo(p); return new Promise(res => { act = { p, left: r.left, res }; draw(); }); }
    const back = view;
    if (teach && r.purpose === "lay") { r.options = r.options.filter(c => c.family === "legacy"); r.min = 2; }
    if (r.t === "react") {
      if (humans().length < 2 && !r.options.length) return null;
      await passTo(p, tt`${r.attacker.name} played ${r.card.name} against ${p.name}.`);
      const v = await open((d, done) => d.append(el("h2", { textContent: tt`${r.attacker.name} played ${r.card.name} against you` }), el("div", { className: "duel" }, card(r.card, "div"), el("p", { textContent: r.card.rule })), el("div", { className: "opts" }, teach ? el("p", { className: "coach", textContent: tt`You are under attack! Varunastra is a Reactive card, so you can use it now, even though it is not your turn.` }) : null, ...r.options.map(c => btn(tt`Use ${c.name}`, () => done({ id: c.id }))), teach ? null : btn(r.options.length ? tt`Let it happen` : tt`Continue (you have no Reactive card)`, () => done({ id: null }), true))));
      await giveBack(back); return v.id;
    }
    if (view !== p) await passTo(p);
    let out;
    if (r.t === "target") out = await open((d, done) => { d.append(el("h2", { textContent: r.gift ? tt`Who draws 1 card?` : tt`${r.card.name}: choose an opponent` }), el("div", { className: "opts" }, ...r.options.map(i => btn(tt`${g.players[i].name} (${g.players[i].hand.length} in hand, ${g.score(g.players[i])} of 3 circles)`, () => done(i))))); if (!r.gift) d.append(btn(tt`Go back`, () => done(null), true)); }, !r.gift);
    else if (r.t === "family") out = await open((d, done) => d.append(el("h2", { textContent: tt`Where should ${r.card.name} go?` }), el("div", { className: "opts" }, ...r.options.map(f => btn(tt`${FAM[f].name} (${g.size(p, f)} of ${FAM[f].need})`, () => done(f)))), btn(tt`Go back`, () => done(null), true)), true);
    else out = await open((d, done) => {
      const box = tell(), sel = new Set(), ok = btn(tt`Confirm`, () => done([...sel])); ok.disabled = true;
      if (r.options.length === 1 && r.max === 1) requestAnimationFrame(() => pk.firstChild.click()); // nothing to choose between
      const pk = el("div", { className: "picks" }, ...r.options.map(c => { const x = card(c); x.setAttribute("aria-pressed", "false"); x.onclick = () => { box.replaceChildren(...about(c)); if (sel.has(c.id)) { sel.delete(c.id); x.setAttribute("aria-pressed", "false"); } else { if (sel.size >= r.max) { if (r.max > 1) return; sel.clear(); pk.querySelectorAll("[aria-pressed=true]").forEach(y => y.setAttribute("aria-pressed", "false")); } sel.add(c.id); x.setAttribute("aria-pressed", "true"); } ok.disabled = sel.size < r.min; ok.textContent = r.max > 1 ? tt`Confirm (${sel.size} chosen)` : tt`Confirm`; }; return x; }));
      const a = el("p", { className: "acts" }, ok); if (r.cancel) a.append(btn(tt`Go back`, () => done(null), true)); d.append(el("h2", { textContent: r.title }), pk, foot(box, a)); }, r.cancel);
    await giveBack(back); return out;
  }
  async function giveBack(p) { const c = g.players[g.cur]; if (humans().length > 1 && view !== p) { if (!c.ai && p === c) await passTo(c); else { view = null; draw(); } } }
  const hear = c => { if (!fast && (c.tid === "astra" || c.tid === "shastra")) SND.play("astra"); };
  async function event(e) {
    if (e.type === "log") { logs.push(e.text); return; }
    const p = e.player, slow = p.ai ? 1 : .55;
    if (e.type === "turn") {
      if (humans().length > 1 && p.ai) view = null;
      note = p.ai ? tt`${p.name}'s turn` : ""; save(e.left); draw(); look(p); if (p.ai) await wait(650); return;
    }
    if (e.type === "end") { if (!p.ai) { recent = []; } known[p.i] = new Set(p.hand.map(c => c.id)); note = ""; draw(); return; }
    if (e.type === "power") {
      const a = at(e.card.id) || seat(p); last = { c: e.card, p, t: e.target }; if (p !== view) recent.push(last); note = ""; look(e.target || p); draw(); hear(e.card);
      const s = root.querySelector(".spot"), x = s.firstChild; if (!fast && !calm) x.style.visibility = "hidden"; await fly(card(e.card, "div"), a, rect(s), 420); x.style.visibility = "";
      if (e.target) { const v = root.querySelector(`[data-p="${e.target.i}"]`); if (v) v.classList.add("aim"); } await wait(1300 * slow); return;
    }
    if (e.type === "lay") {
      const a = p.ai ? null : at(e.card.id); last = { c: e.card, p }; if (p !== view) recent.push(last); note = ""; hide = fast ? null : e.card.id; draw(); look(p);
      if (p.ai) { root.querySelector(".spot").classList.add("pop"); await wait(800); }
      const slot = root.querySelector(`.circ [data-id="${e.card.id}"]`); hide = null; await fly(card(e.card, "div"), a || rect(".spot"), rect(slot) || rect(`[data-p="${p.i}"] .pills`), 480); draw(); if (p.ai) await wait(250); return;
    }
    if (e.type === "lose") {
      const src = e.cards.map(c => at(c.id) || seat(p)), names = e.cards.map(c => c.name).join(", "), solo = humans().length === 1, sees = e.how !== "steal" || (solo && (!p.ai || !e.by.ai));
      note = e.how === "steal" ? (sees ? (p.ai ? tt`You stole ${names} from ${p.name}.` : tt`${e.by.name} stole ${names} from you.`) : tt`${e.by.name} stole a card from ${p.name}.`) : e.how === "blown" ? tt`${names} was blown out of ${p.name}'s circle.` : tt`${p.name} discarded ${names}.`;
      draw(); const v = look(p); if (v) v.classList.add("hit"); const to = e.how === "steal" ? seat(e.by) : rect(".disc .thumb");
      await Promise.all(e.cards.map((c, i) => fly(sees ? card(c, "div") : back(), src[i], to, 650))); await wait(1100 * (e.how === "limit" ? .5 : 1)); return;
    }
    if (e.type === "cancel") { hear(e.by); last = { c: e.by, p }; if (p !== view) recent.push(last); note = e.took ? tt`${p.name} used Pratiharataram and took ${e.card.name}.` : tt`${p.name} used ${e.by.name} and cancelled ${e.card.name}.`; draw(); root.querySelector(".spot").classList.add("pop"); await wait(1500); return; }
    if (e.type === "circle") { if (!fast) SND.play("circle"); shine = { p, f: e.family }; note = tt`${p.name} completed the ${FAM[e.family].name} circle!`; draw(); look(p); await wait(1100); shine = null; return; }
    if (e.type === "played") { if (teach && !p.ai) teach.i++; save(e.left); draw(); return; }
    act = null; store.set("mythos-game", teach ? store.get("mythos-game") : null); draw();
    if (e.type !== "win") return;
    const w = e.player, fs = D.families.filter(f => g.done(w, f.id)), was = teach; if (!fast) await wait(500);
    const clock = fast ? null : await SND.play("win");
    const r = await open((d, done) => {
      d.classList.add("victory"); const sky = el("canvas"); sky.setAttribute("aria-hidden", "true");
      const won = el("div", { className: "won" }, ...fs.map(f => { const o = w.circles[f.id], x = el("div", {}, el("span", { className: "row" }, ...o.chars.concat(o.relic || []).map(thumb)), el("b", { textContent: f.name })); x.style.setProperty("--c", f.color); return x; }));
      const text = was ? tt`You have laid characters, used a Divine Relic, stopped an attack, made one of your own and completed 3 Story Circles. One more rule for real games: if you end your turn with more than 7 cards, discard down to 7.` : tt`Three Story Circles completed in ${g.round} rounds: ${fs.map(f => f.name).join(", ")}.`;
      d.append(sky, el("div", { className: "inner" }, el("h2", { textContent: was ? tt`You won your first game!` : tt`${w.name} wins!` }), el("p", { textContent: text }), won, el("p", { className: "acts" }, ...(was ? [btn(tt`Play a real game`, () => done(1)), btn(tt`Do the lesson again`, () => done(2), true)] : [btn(tt`Play again`, () => done(1)), btn(tt`Look at the table`, () => done(), true)])), was ? null : el("p", {}, el("a", { href: "feedback.html", textContent: tt`Tell us what you thought of the game` }))));
      if (!fast) requestAnimationFrame(() => MythosFire(sky, fs.map(f => f.color), clock));
    }, !was);
    SND.stop();
    if (was) { teach = null; r === 1 ? setup() : lesson(); } else if (r) setup(); else root.append(el("p", { className: "acts" }, btn(tt`Play again`, setup)));
  }

  // ---------- set up ----------
  let seats = [{ name: tt`Player ${1}`, ai: false }, { name: tt`Hermit`, ai: true }, { name: tt`Archer`, ai: true }, { name: tt`Charioteer`, ai: true }, { name: tt`Poet`, ai: true }, { name: tt`Minister`, ai: true }], n = 2;
  const hold = my => ({ ask: (p, r) => my === run ? ask(p, r) : never, event: e => my === run ? event(e) : never }); // a game that was left stops here
  function start(game, l, old) {
    g = game; window.mythosGame = g; logs = l; act = null; last = old ? old.last : null; note = ""; hide = shine = null; recent = old ? old.recent : []; known = {}; shown = new Set(); const h = humans(); view = h.length === 1 ? h[0] : null;
    g.players.forEach(p => known[p.i] = new Set(p.hand.map(c => c.id))); document.body.classList.add("ingame"); SND.game(true); SND.ready(); draw(); scrollTo(0, 0); g.run(hold(++run));
  }
  function setup() {
    run++; g = null; teach = null; document.body.classList.remove("ingame"); SND.game(false);
    const old = saved(), keep = old && el("div", { className: "resume" }, el("div", {}, el("b", { textContent: tt`You have a game in progress` }), el("p", { textContent: `${tt`Round ${old.game.round}`}: ${old.game.players.map(p => p.name).join(", ")}` })), btn(tt`Continue`, () => start(old.game, old.logs, old)));
    const nums = el("div", { className: "num" }, ...[2, 3, 4, 5, 6].map(k => { const b = el("button", { type: "button", textContent: k, className: k === n ? "on" : "", onclick: () => { n = k; setup(); } }); b.setAttribute("aria-label", tt`${k} players`); b.setAttribute("aria-pressed", k === n); return b; }));
    const list = seats.slice(0, n).map((s, i) => { const nm = el("input", { value: s.name, maxLength: 14, oninput: e => s.name = e.target.value }); nm.setAttribute("aria-label", tt`Name of player ${i + 1}`); const ty = el("select", { onchange: e => s.ai = e.target.value === "c" }, el("option", { value: "p", textContent: tt`Person` }), el("option", { value: "c", textContent: tt`Computer` })); ty.value = s.ai ? "c" : "p"; ty.setAttribute("aria-label", tt`Player ${i + 1} is a`); return el("div", { className: "seat" }, nm, ty); });
    root.replaceChildren(el("div", { className: "setup" }, keep, el("h1", { textContent: tt`Set up a game` }), el("p", { className: "lead", textContent: tt`Play against the computer, or share this device with friends. When more than one person plays, the game hides each hand between turns.` }), el("h2", { textContent: tt`How many players?` }), nums, ...list, el("p", { className: "acts" }, btn(tt`Deal the cards`, begin), btn(tt`Teach me to play`, lesson, true), el("a", { className: "btn quiet", href: "rules.html", textContent: tt`Read the rules first` }))));
  }
  function begin() {
    const used = {}; const ps = seats.slice(0, n).map((s, i) => { let nm = s.name.trim() || tt`Player ${i + 1}`; if (used[nm]) nm += " " + (i + 1); used[nm] = 1; return { name: nm, ai: s.ai }; });
    start(new Game(ps, D), []);
  }
  function lesson() {
    const g = new Game([{ name: tt`Learner`, ai: false }, { name: tt`Hermit`, ai: true }], D); g.first = g.cur = 0;
    const pool = g.deck.concat(...g.players.map(p => p.hand)), get = s => pool.splice(pool.findIndex(c => c.slug === s), 1)[0];
    g.players[0].hand = ["shree-rama", "lakshmana", "akshaya-tunira", "varunastra", "shabari"].map(get);
    g.players[1].hand = ["agneyastra", "ravana", "kumbhakarna", "sugriva", "mandavi"].map(get);
    const next = ["jatayu", "valmiki", "tara", "sumitra", "vayavyastra", "narada", "guha", "atri", "lava", "rama-setu", "urmila", "khara", "hanuman", "kaikeyis-two-boons"].map(get);
    g.deck = pool.concat(next.reverse());
    const plan = ["agneyastra", "ravana", "kumbhakarna", "sugriva", "mandavi", null], ask0 = g.ask.bind(g);
    g.ask = (p, r) => { if (p.ai && r.t === "play") { const c = p.hand.find(x => x.slug === plan[0]); plan.shift(); return Promise.resolve(c ? c.id : null); } return ask0(p, r); };
    teach = { i: 0, steps: [
      ["shree-rama", tt`Welcome! These are your cards. You start with 5 and draw 2 at the start of every turn. Shree Rama belongs to the Ayodhya family, which needs 3 cards. Tap him, then play him. Because you go first, you may play only 1 card this turn.`],
      ["lakshmana", tt`Well blocked. From now on you may play 2 cards in a turn. Lakshmana is also from Ayodhya, so lay him beside Rama.`],
      ["akshaya-tunira", tt`Ayodhya now has 2 of 3 cards. A Divine Relic can take the place of one missing character. Play Akshaya Tunira to finish the family.`],
      ["vayavyastra", tt`Your first Story Circle is complete, and no card can break it. But Hermit has 2 of 3 Lanka cards! Use Vayavyastra to blow one of them away.`],
      ["shabari", tt`Good. Now start a new family. Forest Helpers needs only 2 cards. Lay Shabari.`],
      ["jatayu", tt`Jatayu is a Forest Helper too. Lay him to complete your second circle.`],
      ["rama-setu", tt`One more circle to win. You are holding Lava and Valmiki, and Legacy needs only 2 cards. Rama Setu lays 2 characters at once. Play it and choose them both.`]] };
    start(g, []);
  }
  /[?&]teach/.test(location.search) ? lesson() : setup();
})();
