/* The search box in the header. The list of pages is fetched only when someone opens it. */
(function () {
  const b = document.querySelector(".seek"); if (!b) return;
  const o = b.dataset, title = b.querySelector("span").textContent; let list;
  const el = (t, p, ...k) => { const x = Object.assign(document.createElement(t), p || {}); x.append(...k); return x; };
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u093c]/g, "").replace(/ँ/g, "ं").replace(/['’]/g, "");
  const load = () => list || (list = fetch(o.src).then(r => { if (!r.ok) throw Error(); return r.json(); }).then(a => a.map(([u, n, k, w, t]) => ({ u, n, k, t, a: norm(n), b: norm(k + " " + w), c: norm(t) }))).catch(e => { list = null; throw e; }));
  function rank(r, ws) { let s = 0; for (const w of ws) { const v = r.a === w ? 100 : r.a.startsWith(w) ? 60 : (" " + r.a).includes(" " + w) ? 45 : (" " + r.b).includes(" " + w) ? 30 : r.a.includes(w) || r.b.includes(w) ? 15 : (" " + r.c).includes(" " + w) ? 6 : r.c.includes(w) ? 2 : 0; if (!v) return 0; s += v; } return s; }
  function bit(r, w) { const i = r.t.toLowerCase().indexOf(w); if (i < 0) return r.t.slice(0, 115).replace(/\s+\S*$/, "") + " ..."; const a = Math.max(0, r.t.lastIndexOf(" ", Math.max(0, i - 45)) + 1); return (a ? "... " : "") + r.t.slice(a, a + 125).replace(/\s+\S*$/, "") + " ..."; }
  function open() {
    const d = el("dialog", { className: "seekbox" }), q = el("input", { type: "search", placeholder: title, autocomplete: "off", enterKeyHint: "search" }), out = el("div", { className: "found" }), x = el("button", { type: "button", className: "btn quiet", textContent: o.close });
    q.setAttribute("aria-label", title); out.setAttribute("aria-live", "polite"); let n = 0;
    q.oninput = async () => {
      const my = ++n, raw = q.value.trim(), ws = norm(raw).split(/\s+/).filter(Boolean); if (!ws.length) return out.replaceChildren();
      let l; try { l = await load(); } catch (e) { if (my === n) out.replaceChildren(el("p", { textContent: o.off })); return; }
      if (my !== n) return;
      const hit = l.map(r => [rank(r, ws), r]).filter(h => h[0]).sort((p, r) => r[0] - p[0]).slice(0, 12);
      out.replaceChildren(...(hit.length ? hit.map(([, r]) => { const m = /^cards\/(.+)\.html$/.exec(r.u), im = m ? el("img", { src: `${o.root}img/s/${m[1]}.webp`, alt: "", width: 72, height: 48 }) : el("i"); return el("a", { href: o.pre + r.u, onclick: () => { d.close(); d.remove(); } }, im, el("div", {}, el("b", { textContent: r.n }), el("small", { textContent: r.k }), r.t ? el("p", { textContent: bit(r, raw.toLowerCase().split(/\s+/)[0]) }) : "")); }) : [el("p", { textContent: o.none })]));
    };
    q.onkeydown = e => { if (e.key === "Enter") { const a = out.querySelector("a"); if (a) { e.preventDefault(); a.click(); } } };
    x.onclick = () => { d.close(); d.remove(); }; d.oncancel = () => setTimeout(() => d.remove()); d.onclick = e => { if (e.target === d) x.onclick(); };
    d.append(el("div", { className: "seekrow" }, q, x), out); document.body.append(d); d.showModal(); q.focus(); load().catch(() => {});
  }
  b.setAttribute("aria-label", title); b.onclick = open;
  addEventListener("keydown", e => { if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.querySelector("dialog[open]") && !document.body.classList.contains("ingame")) { e.preventDefault(); open(); } });
})();
