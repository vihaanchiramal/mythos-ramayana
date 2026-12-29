/* Dark and light mode, and the installable app that also works without internet. */
(function () {
  const page = document.documentElement, mode = document.querySelector(".mode"), bar = document.querySelector("meta[name=theme-color]");
  if (mode) {
    const tell = () => mode.setAttribute("aria-pressed", page.dataset.mode === "light"); tell();
    mode.onclick = () => { const l = page.dataset.mode !== "light"; if (l) page.dataset.mode = "light"; else delete page.dataset.mode; bar.content = l ? "#f6eedd" : "#000000"; try { localStorage.setItem("mythos-mode", l ? "light" : "dark"); } catch (e) { /* private window */ } tell(); };
  }
  const get = document.querySelector(".get");
  if (window.MythosApp) { // inside the Android app: no internet, so no install box or online form
    document.querySelectorAll('#app, .get, a[href$="feedback.html"]').forEach((x) => { x.hidden = true; });
    return;
  }
  const root = new URL("../", document.currentScript.src);
  if ("serviceWorker" in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register(new URL("sw.js", root)).catch(() => {});
  const box = document.getElementById("app"), b = document.getElementById("install"), hide = () => [box, get].forEach((x) => { if (x) x.hidden = true; });
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) return hide();
  let ask;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e; if (b) b.hidden = false; });
  const go = async (e) => { if (!ask) return; e.preventDefault(); const a = ask; ask = null; a.prompt(); const r = await a.userChoice; if (r.outcome === "accepted") hide(); else if (b) b.hidden = true; };
  if (b) b.addEventListener("click", go);
  if (get) get.addEventListener("click", go); // installs at once where the browser allows it, otherwise opens the steps
  addEventListener("appinstalled", hide);
})();
