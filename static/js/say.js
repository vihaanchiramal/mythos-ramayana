(function () {
  const A = window.MythosApp;
  if (A) { document.querySelectorAll(".say").forEach(b => b.onclick = () => A.speak(b.dataset.hi, b.dataset.en)); return; }
  const S = window.speechSynthesis, bs = document.querySelectorAll(".say");
  if (!S || !window.SpeechSynthesisUtterance) { bs.forEach(b => b.hidden = true); return; }
  S.getVoices();
  bs.forEach(b => b.onclick = () => {
    const vs = S.getVoices(), hi = vs.find(v => /^hi/i.test(v.lang)), inn = vs.find(v => /^en[-_]IN/i.test(v.lang));
    const u = new SpeechSynthesisUtterance(hi || !vs.length ? b.dataset.hi : b.dataset.en);
    if (hi || inn) u.voice = hi || inn; u.lang = hi || !vs.length ? "hi-IN" : "en-IN"; u.rate = .75;
    S.cancel(); S.speak(u);
  });
})();
