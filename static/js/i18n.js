/* Turns tt`Hello ${name}` into the chosen language, using MYTHOS_DICT. */
(function (r) {
  const tt = (s, ...v) => { const k = s.join("{}").replace(/\s+/g, " "), d = (r.MYTHOS_DICT || {})[k]; if (d == null) { if (r.MYTHOS_DICT) (r.MYTHOS_MISSING = r.MYTHOS_MISSING || new Set()).add(k); return s.reduce((a, x, i) => a + v[i - 1] + x); } return d.replace(/\{(\d)\}/g, (_, i) => v[i]); };
  if (typeof module !== "undefined") module.exports = tt; else r.tt = tt;
})(typeof globalThis !== "undefined" ? globalThis : this);
