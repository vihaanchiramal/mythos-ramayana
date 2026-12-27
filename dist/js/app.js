/* Makes the site an installable app that also works without internet. */
(function () {
  const root = new URL("../", document.currentScript.src);
  if ("serviceWorker" in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register(new URL("sw.js", root)).catch(() => {});
  const box = document.getElementById("app"), b = document.getElementById("install");
  if (!box) return;
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) { box.hidden = true; return; }
  let ask;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e; b.hidden = false; });
  b.addEventListener("click", async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; b.hidden = true; });
  addEventListener("appinstalled", () => { box.hidden = true; });
})();
