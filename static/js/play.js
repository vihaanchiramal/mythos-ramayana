(function () {
  const D = MYTHOS_DATA, { Game } = Mythos, root = document.getElementById("game"), FAM = Object.fromEntries(D.families.map(f => [f.id, f]));
  const fast = /[?&]fast/.test(location.search);
  const el = (t, p, ...k) => { const x = Object.assign(document.createElement(t), p || {}); x.append(...k.filter(y => y != null)); return x; };
  const wait = ms => new Promise(r => setTimeout(r, fast ? 0 : ms));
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
  function circles(p) {
    const b = el("div", { className: "circ" }); const fs = D.families.filter(f => p.circles[f.id] && g.size(p, f.id));
    if (!fs.length) b.append(el("span", { className: "empty", textContent: tt`No characters laid yet` }));
    fs.forEach(f => { const n = Math.min(g.size(p, f.id), f.need), ok = g.done(p, f.id); const x = el("button", { type: "button", className: ok ? "done" : "", textContent: f.name }, el("em", { textContent: ok ? tt`complete` : tt`${n} of ${f.need}` })); x.style.setProperty("--c", f.color); x.onclick = () => showCircle(p, f); b.append(x); });
    return b;
  }
  const showCircle = (p, f) => { const o = p.circles[f.id]; const k = el("div", { className: "picks" }, ...o.chars.concat(o.relic || []).map(c => card(c, "div"))); open((d, done) => d.append(el("h2", { textContent: tt`${p.name}: ${f.name}` }), k, btn(tt`Close`, () => done(), true)), true); };
  function tags(p) { const t = []; if (p.safe) t.push(tt`Protected by Jatayu`); if (p.next.noChar || p.now.noChar) t.push(tt`Cannot play characters`); if (p.next.one || p.now.one) t.push(tt`Only 1 play, no relics`); return t.length ? el("div", { className: "tag", textContent: t.join(", ") }) : null; }
  function draw() {
    const step = teach && act ? teach.steps[teach.i] : null; const cur = g.players[g.cur], me = view || (humans().length === 1 ? humans()[0] : null);
    const foes = el("div", { className: "foes" }, ...g.players.filter(p => p !== me).map(p => el("div", { className: "foe" + (p === cur ? " turn" : "") }, el("div", { className: "who" }, el("b", { textContent: p.name }), el("span", { textContent: tt`${p.hand.length} in hand, ${g.score(p)} of 3 circles` })), circles(p), tags(p))));
    const top = g.discard[g.discard.length - 1];
    const dp = el("button", { type: "button", className: "pile", onclick: () => open((d, done) => d.append(el("h2", { textContent: tt`Discard pile` }), g.discard.length ? el("div", { className: "picks" }, ...g.discard.slice().reverse().map(c => card(c, "div"))) : el("p", { textContent: tt`Nothing has been discarded yet.` }), btn(tt`Close`, () => done(), true)), true) }, el("b", { textContent: g.discard.length }), el("span", { textContent: top ? tt`discarded. Top: ${top.name}` : tt`discarded` }));
    const lg = el("div", { className: "log", tabIndex: 0 }, ...logs.slice(-60).map(t => el("p", { textContent: t }))); lg.setAttribute("aria-live", "polite"); lg.setAttribute("aria-label", tt`What has happened`);
    const mid = el("div", { className: "mid" }, el("div", { className: "piles" }, el("div", { className: "pile" }, el("b", { textContent: g.deck.length }), el("span", { textContent: tt`to draw` })), dp), lg);
    const parts = [foes, mid]; if (step) { const k = el("div", { className: "coach" }, el("b", { textContent: tt`Step ${teach.i + 1} of ${teach.steps.length}` }), el("p", { textContent: step[1] })); k.setAttribute("aria-live", "polite"); parts.push(k); }
    if (me) {
      const my = act && act.p === me;
      const st = el("div", { className: "status" }, el("p", { textContent: my ? tt`${me.name}, you can play ${act.left} more card${act.left > 1 ? "s" : ""}. Choose one from your hand.` : g.over ? tt`${g.over.name} won in ${g.round} rounds.` : tt`${cur.name} is playing.` }));
      if (my && !teach) st.append(btn(tt`End my turn`, () => { const a = act; act = null; a.res(null); }, true));
      parts.push(el("div", { className: "mine" + (me === cur ? " turn" : "") }, el("div", { className: "who" }, el("b", { textContent: me.name }), el("span", { textContent: tt`${g.score(me)} of 3 circles complete` })), circles(me), tags(me)), st,
        el("div", { className: "hand" }, ...me.hand.slice().sort((a, b) => (a.kind + (a.family || "") + a.name).localeCompare(b.kind + (b.family || "") + b.name)).map(c => { const x = card(c), w = my ? why(me, c) : ""; if (my && w) x.classList.add("no"); if (step && c.slug === step[0]) x.classList.add("glow"); x.onclick = () => inspect(me, c); return x; })));
    }
    root.replaceChildren(...parts); lg.scrollTop = lg.scrollHeight;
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
      const v = await open((d, done) => d.append(el("h2", { textContent: tt`${r.attacker.name} played ${r.card.name} against you` }), el("p", { textContent: r.card.rule }), el("div", { className: "opts" }, teach ? el("p", { className: "coach", textContent: tt`You are under attack! Varunastra is a Reactive card, so you can use it now, even though it is not your turn.` }) : null, ...r.options.map(c => btn(tt`Use ${c.name}`, () => done({ id: c.id }))), teach ? null : btn(r.options.length ? tt`Let it happen` : tt`Continue (you have no Reactive card)`, () => done({ id: null }), true))));
      await giveBack(back); return v.id;
    }
    if (view !== p) await passTo(p);
    let out;
    if (r.t === "target") out = await open((d, done) => { d.append(el("h2", { textContent: r.gift ? tt`Who draws 1 card?` : tt`${r.card.name}: choose an opponent` }), el("div", { className: "opts" }, ...r.options.map(i => btn(tt`${g.players[i].name} (${g.players[i].hand.length} in hand, ${g.score(g.players[i])} of 3 circles)`, () => done(i))))); if (!r.gift) d.append(btn(tt`Go back`, () => done(null), true)); }, !r.gift);
    else if (r.t === "family") out = await open((d, done) => d.append(el("h2", { textContent: tt`Where should ${r.card.name} go?` }), el("div", { className: "opts" }, ...r.options.map(f => btn(tt`${FAM[f].name} (${g.size(p, f)} of ${FAM[f].need})`, () => done(f)))), btn(tt`Go back`, () => done(null), true)), true);
    else out = await open((d, done) => {
      const sel = new Set(), ok = btn(tt`Confirm`, () => done([...sel])); ok.disabled = true;
      const pk = el("div", { className: "picks" }, ...r.options.map(c => { const x = card(c); x.setAttribute("aria-pressed", "false"); x.onclick = () => { if (sel.has(c.id)) { sel.delete(c.id); x.setAttribute("aria-pressed", "false"); } else { if (sel.size >= r.max) { if (r.max > 1) return; sel.clear(); pk.querySelectorAll("[aria-pressed=true]").forEach(y => y.setAttribute("aria-pressed", "false")); } sel.add(c.id); x.setAttribute("aria-pressed", "true"); } ok.disabled = sel.size < r.min; ok.textContent = r.max > 1 ? tt`Confirm (${sel.size} chosen)` : tt`Confirm`; }; return x; }));
      const a = el("p", { className: "acts" }, ok); if (r.cancel) a.append(btn(tt`Go back`, () => done(null), true)); d.append(el("h2", { textContent: r.title }), pk, a); }, r.cancel);
    await giveBack(back); return out;
  }
  async function giveBack(p) { const c = g.players[g.cur]; if (humans().length > 1 && view !== p) { if (!c.ai && p === c) await passTo(c); else { view = null; draw(); } } }
  async function event(e) {
    if (e.type === "log") { logs.push(e.text); return; }
    if (e.type === "turn" && humans().length > 1 && e.player.ai) view = null;
    if (teach && e.type === "played" && !e.player.ai) teach.i++;
    draw();
    if ((e.type === "turn" || e.type === "played") && e.player.ai) await wait(e.type === "turn" ? 700 : 1100);
    if (e.type === "win" && teach) { act = null; draw(); const r = await open((d, done) => d.append(el("h2", { textContent: tt`You won your first game!` }), el("p", { textContent: tt`You have laid characters, used a Divine Relic, stopped an attack, made one of your own and completed 3 Story Circles. One more rule for real games: if you end your turn with more than 7 cards, discard down to 7.` }), el("p", { className: "acts" }, btn(tt`Play a real game`, () => done(1)), btn(tt`Do the lesson again`, () => done(2), true)))); teach = null; r === 1 ? setup() : lesson(); return; }
    if (e.type === "win") { act = null; const r = await open((d, done) => d.append(el("h2", { textContent: tt`${e.player.name} wins!` }), el("p", { textContent: tt`Three Story Circles completed in ${g.round} rounds: ${D.families.filter(f => g.done(e.player, f.id)).map(f => f.name).join(", ")}.` }), el("div", { className: "picks" }, ...D.families.filter(f => g.done(e.player, f.id)).flatMap(f => e.player.circles[f.id].chars.slice(0, 1)).map(c => card(c, "div"))), el("p", { className: "acts" }, btn(tt`Play again`, () => done(1)), btn(tt`Look at the table`, () => done(), true)), el("p", {}, el("a", { href: "feedback.html", textContent: tt`Tell us what you thought of the game` }))), true); if (r) setup(); else root.append(el("p", { className: "acts" }, btn(tt`Play again`, setup))); }
  }

  // ---------- set up ----------
  let seats = [{ name: tt`Player ${1}`, ai: false }, { name: tt`Hermit`, ai: true }, { name: tt`Archer`, ai: true }, { name: tt`Charioteer`, ai: true }, { name: tt`Poet`, ai: true }, { name: tt`Minister`, ai: true }], n = 2;
  function setup() {
    g = null; teach = null; onbeforeunload = null;
    const nums = el("div", { className: "num" }, ...[2, 3, 4, 5, 6].map(k => { const b = el("button", { type: "button", textContent: k, className: k === n ? "on" : "", onclick: () => { n = k; setup(); } }); b.setAttribute("aria-label", tt`${k} players`); b.setAttribute("aria-pressed", k === n); return b; }));
    const list = seats.slice(0, n).map((s, i) => { const nm = el("input", { value: s.name, maxLength: 14, oninput: e => s.name = e.target.value }); nm.setAttribute("aria-label", tt`Name of player ${i + 1}`); const ty = el("select", { onchange: e => s.ai = e.target.value === "c" }, el("option", { value: "p", textContent: tt`Person` }), el("option", { value: "c", textContent: tt`Computer` })); ty.value = s.ai ? "c" : "p"; ty.setAttribute("aria-label", tt`Player ${i + 1} is a`); return el("div", { className: "seat" }, nm, ty); });
    root.replaceChildren(el("div", { className: "setup" }, el("h1", { textContent: tt`Set up a game` }), el("p", { className: "lead", textContent: tt`Play against the computer, or share this device with friends. When more than one person plays, the game hides each hand between turns.` }), el("h2", { textContent: tt`How many players?` }), nums, ...list, el("p", { className: "acts" }, btn(tt`Deal the cards`, begin), btn(tt`Teach me to play`, lesson, true), el("a", { className: "btn quiet", href: "rules.html", textContent: tt`Read the rules first` }))));
  }
  function begin() {
    const used = {}; const ps = seats.slice(0, n).map((s, i) => { let nm = s.name.trim() || tt`Player ${i + 1}`; if (used[nm]) nm += " " + (i + 1); used[nm] = 1; return { name: nm, ai: s.ai }; });
    logs = []; act = null; view = null; g = new Game(ps, D); window.mythosGame = g; const h = humans(); if (h.length === 1) view = h[0];
    onbeforeunload = e => { if (g && !g.over) e.preventDefault(); };
    draw(); scrollTo(0, 0); g.run({ ask, event });
  }
  function lesson() {
    logs = []; act = null; onbeforeunload = null;
    g = new Game([{ name: tt`Learner`, ai: false }, { name: tt`Hermit`, ai: true }], D); window.mythosGame = g; view = g.players[0]; g.first = g.cur = 0;
    const pool = g.deck.concat(...g.players.map(p => p.hand)), get = s => pool.splice(pool.findIndex(c => c.slug === s), 1)[0];
    g.players[0].hand = ["shree-rama", "lakshmana", "akshaya-tunira", "varunastra", "shabari"].map(get);
    g.players[1].hand = ["agneyastra", "ravana", "kumbhakarna", "sugriva", "mandavi"].map(get);
    const next = ["jatayu", "valmiki", "tara", "sumitra", "vayavyastra", "narada", "guha", "atri", "lava", "rama-setu", "urmila", "khara", "hanuman", "kaikeyis-two-boons"].map(get);
    g.deck = pool.concat(next.reverse());
    const plan = ["agneyastra", "ravana", "kumbhakarna", "sugriva", "mandavi", null], ask0 = g.ask.bind(g);
    g.ask = (p, r) => { if (p.ai && r.t === "play") { const c = p.hand.find(x => x.slug === plan[0]); plan.shift(); return Promise.resolve(c ? c.id : null); } return ask0(p, r); };
    teach = { i: 0, steps: [
      ["shree-rama", tt`Welcome! These are your cards. You start with 5 and draw 2 at the start of every turn. Shree Rama belongs to the Ayodhya family, which needs 3 cards. Choose him and play him. Because you go first, you may play only 1 card this turn.`],
      ["lakshmana", tt`Well blocked. From now on you may play 2 cards in a turn. Lakshmana is also from Ayodhya, so lay him beside Rama.`],
      ["akshaya-tunira", tt`Ayodhya now has 2 of 3 cards. A Divine Relic can take the place of one missing character. Play Akshaya Tunira to finish the family.`],
      ["vayavyastra", tt`Your first Story Circle is complete, and no card can break it. But Hermit has 2 of 3 Lanka cards! Use Vayavyastra to blow one of them away.`],
      ["shabari", tt`Good. Now start a new family. Forest Helpers needs only 2 cards. Lay Shabari.`],
      ["jatayu", tt`Jatayu is a Forest Helper too. Lay him to complete your second circle.`],
      ["rama-setu", tt`One more circle to win. You are holding Lava and Valmiki, and Legacy needs only 2 cards. Rama Setu lays 2 characters at once. Play it and choose them both.`]] };
    draw(); scrollTo(0, 0); g.run({ ask, event });
  }
  /[?&]teach/.test(location.search) ? lesson() : setup();
})();
