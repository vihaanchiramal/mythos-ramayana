(function () {
  const D = MYTHOS_DATA, box = document.getElementById("quiz");
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const el = (t, p, ...k) => { const x = Object.assign(document.createElement(t), p || {}); x.append(...k); return x; };
  const people = D.cards.filter(c => c.kind === "char" && c.family !== "vahanas"), fam = Object.fromEntries(D.families.map(f => [f.id, f.name]));
  // Pictures that clearly show the one person asked about.
  const faces = ["shree-rama", "hanuman", "ravana", "sampati", "valmiki", "narada", "parashurama", "jambavan", "maricha", "kumbhakarna", "jatayu", "shabari", "garuda", "airavata", "kabandha"].map(s => D.cards.find(c => c.slug === s));
  function make() {
    const a = mix(D.quiz).slice(0, 6).map(q => ({ q: q[0], a: q[1], o: mix([q[1], ...q[2]]), why: q[3], link: q[4] }));
    mix(people).slice(0, 2).forEach(c => a.push({ q: tt`Which family does ${c.name} belong to in MYTHOS?`, a: fam[c.family], o: mix([fam[c.family], ...mix(D.families.filter(f => f.id !== c.family && f.id !== "vahanas")).slice(0, 3).map(f => f.name)]), why: tt`${c.name} is in the ${fam[c.family]} family.`, link: c.slug }));
    mix(faces).slice(0, 2).forEach(c => a.push({ q: tt`Whose card is this?`, pic: c.slug, a: c.name, o: mix([c.name, ...mix(faces.filter(x => x !== c)).slice(0, 3).map(x => x.name)]), why: tt`This is ${c.name}.`, link: c.slug }));
    return mix(a);
  }
  let qs, i, score;
  function start() { qs = make(); i = score = 0; show(); }
  function show() {
    const q = qs[i], why = el("div", { className: "why" }); why.setAttribute("aria-live", "polite");
    const m = el("div", { className: "meter" }, el("i")); m.firstChild.style.width = i * 10 + "%";
    const ans = el("div", { className: "ans" });
    q.o.forEach(o => { const b = el("button", { type: "button", textContent: o }); b.onclick = () => {
      [...ans.children].forEach(x => { x.disabled = true; if (x.textContent === q.a) x.classList.add("good"); });
      const ok = o === q.a; if (ok) score++; else b.classList.add("bad");
      const n = el("button", { className: "btn", textContent: i === 9 ? tt`See your score` : tt`Next question` }); n.onclick = () => { i++; i < 10 ? show() : end(); };
      const l = el("a", { href: `cards/${q.link}.html`, textContent: tt`Read the full story`, target: "_blank", rel: "noopener" });
      why.append(el("p", {}, el("b", { textContent: ok ? tt`Correct. ` : tt`Not this time. ` }), q.why + " ", l), n); n.focus(); }; ans.append(b); });
    const h = el("h2", { className: "q", textContent: q.q, tabIndex: -1 });
    box.replaceChildren(m, el("p", { className: "sub", textContent: tt`Question ${i + 1} of 10` }), h);
    if (q.pic) box.append(el("div", { className: "pic" }, el("img", { src: `${MYTHOS_DATA.base}img/${q.pic}.webp`, alt: tt`A card picture. Who is it?`, width: 900, height: 600 })));
    box.append(ans, why); if (i) h.focus();
  }
  function end() {
    const t = score === 10 ? tt`Perfect. Narada himself could not do better.` : score >= 7 ? tt`Very good. You know your epic well.` : score >= 4 ? tt`A good start. The card stories will fill in the rest.` : tt`The journey starts here. Read a few cards and try again.`;
    const b = el("button", { className: "btn", textContent: tt`Play again` }); b.onclick = start;
    box.replaceChildren(el("h2", { className: "q", textContent: tt`You scored ${score} out of 10`, tabIndex: -1 }), el("p", { className: "lead", textContent: t }), el("p", { className: "acts" }, b, el("a", { className: "btn quiet", href: "cards.html", textContent: tt`Read the cards` })));
    box.firstChild.focus();
  }
  document.getElementById("go").onclick = start;
})();
