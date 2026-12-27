(function () {
  const chips = [...document.querySelectorAll(".chips button")], find = document.getElementById("find"), groups = [...document.querySelectorAll(".group")], none = document.getElementById("none");
  let f = "";
  function run() {
    const q = find.value.trim().toLowerCase(); let any = 0;
    groups.forEach(g => { let n = 0; g.querySelectorAll(".card").forEach(c => { const ok = (!f || g.id === f) && (!q || c.dataset.s.includes(q)); c.hidden = !ok; c.style.display = ok ? "" : "none"; if (ok) n++; }); g.hidden = !n; any += n; });
    none.hidden = any > 0; chips.forEach(b => { b.classList.toggle("on", b.dataset.f === f); b.setAttribute("aria-pressed", b.dataset.f === f); });
  }
  chips.forEach(b => b.onclick = () => { f = b.dataset.f; run(); }); find.oninput = run; run();
})();
