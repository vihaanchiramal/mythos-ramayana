/* MYTHOS rules engine. Runs in the browser and in Node for testing. */
(function (root) {
"use strict";
const tt = typeof module !== "undefined" ? require("./i18n.js") : root.tt;
const HAND_LIMIT = 7, START = 5, NEED = 3;
const RECOVER = new Set(["narayanastra", "satyavanta", "satyakirti", "indras-boon-to-hanuman"]);
const REACT = new Set(["varunastra", "pratiharataram"]);

class Game {
  constructor(players, data, rng) {
    this.rng = rng || Math.random; this.data = data; this.fam = {};
    data.families.forEach(f => this.fam[f.id] = f);
    this.deck = []; this.discard = []; this.over = null; this.round = 1; this.turn = 0; this.resume = null; // resume: plays left in a saved turn
    let id = 0;
    const add = (c, n) => { for (let i = 0; i < n; i++) this.deck.push(Object.assign({ id: id++ }, c)); };
    data.cards.forEach(c => add(c, c.copies));
    this.shuffle(this.deck);
    this.players = players.map((p, i) => ({ i, name: p.name, ai: !!p.ai, hand: [], circles: {}, next: {}, now: {}, safe: false }));
    this.first = Math.floor(this.rng() * players.length);
    this.players.forEach(p => { p.hand = this.deck.splice(0, START); });
    this.cur = this.first;
  }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
  circle(p, f) { return p.circles[f] || { chars: [], relic: null }; }
  size(p, f) { const c = this.circle(p, f); return c.chars.length + (c.relic ? 1 : 0); }
  done(p, f) { const c = this.circle(p, f); return c.chars.length >= 2 && this.size(p, f) >= this.fam[f].need; }
  score(p) { return this.data.families.filter(f => this.done(p, f.id)).length; }
  open(p) { return Object.keys(p.circles).filter(f => p.circles[f].chars.length && !this.done(p, f)); }
  others(p) { return this.players.filter(q => q !== p); }
  draw(p, n) {
    let k = 0;
    for (; k < n; k++) {
      if (!this.deck.length) { if (!this.discard.length) break; this.deck = this.discard; this.discard = []; this.shuffle(this.deck); this.say(tt`The draw pile ran out, so the discard pile was shuffled.`); }
      p.hand.push(this.deck.pop());
    }
    return k;
  }
  take(list, id) { const i = list.findIndex(c => c.id === id); return i < 0 ? null : list.splice(i, 1)[0]; }
  say(text) { this.io.event({ type: "log", text }); }
  relicFamilies(p, c) { return c.works.filter(f => this.fam[f].need === 3 && !this.done(p, f) && this.circle(p, f).chars.length && !this.circle(p, f).relic); }
  exposed(p) { return p.safe ? [] : this.open(p); }
  why(p, c) { // empty string means the card can be played
    if (c.locked === this.turn) return tt`You can play this from your next turn.`;
    if (c.kind === "char") return p.now.noChar ? tt`Gautama's curse stops you playing Character Cards this turn.` : this.done(p, c.family) ? tt`You have already completed this family.` : "";
    if (c.kind === "relic") {
      if (p.now.noRelic) return tt`Gautama's curse stops you playing Divine Relics this turn.`;
      return this.relicFamilies(p, c).length ? "" : tt`Start a matching Story Circle that needs 3 cards first.`;
    }
    const O = this.others(p);
    switch (c.slug) {
      case "varunastra": return tt`Keep this. You can use it when someone plays a Power Card against you.`;
      case "pratiharataram": return tt`Keep this. You can use it when someone tries to remove one of your cards.`;
      case "agneyastra": case "brahmastra": case "vajra": case "the-burning-of-lanka": return O.some(q => q.hand.length) ? "" : tt`No opponent has any cards in hand.`;
      case "vayavyastra": case "sages-curse-on-hanuman": return O.some(q => this.exposed(q).length) ? "" : tt`No opponent has an unprotected, incomplete Story Circle.`;
      case "narayanastra": return this.discard.length ? "" : tt`The discard pile is empty.`;
      case "satyavanta": return this.discard.some(x => x.kind === "char") ? "" : tt`There are no Character Cards in the discard pile.`;
      case "satyakirti": return this.discard.some(x => x.kind === "power") ? "" : tt`There are no Power Cards in the discard pile.`;
      case "indras-boon-to-hanuman": return this.boon(p).length ? "" : tt`There is no Power Card in the discard pile that you could play now.`;
      case "jatayus-last-stand": return "";
      case "rama-setu": return p.now.noChar ? tt`Gautama's curse stops you playing Character Cards this turn.` : this.laying(p).length ? "" : tt`You have no Character Cards to lay.`;
    }
    return "";
  }
  laying(p) { return p.hand.filter(c => c.kind === "char" && !this.done(p, c.family)); }
  boon(p) { return this.discard.filter(c => c.kind === "power" && !REACT.has(c.slug) && !RECOVER.has(c.slug) && !this.why(p, Object.assign({}, c, { locked: -1 }))); }
  ask(p, req) { return p.ai ? Promise.resolve(AI.answer(this, p, req)) : this.io.ask(p, req); }
  lay(p, c, f) { const o = p.circles[f] || (p.circles[f] = { chars: [], relic: null }); if (c.kind === "relic") o.relic = c; else o.chars.push(c); }
  async check(p, f, before) { if (!before && this.done(p, f)) { this.say(tt`${p.name} completed the ${this.fam[f].name} circle!`); await this.io.event({ type: "circle", player: p, family: f }); } }
  lost(v, cards, how, by) { return cards.length ? this.io.event({ type: "lose", player: v, cards, how, by }) : null; }
  // Gives the victim a chance to cancel. Returns true if the attack was stopped.
  async react(v, a, card, ctx, removal) {
    const opts = v.hand.filter(c => c.slug === "varunastra" || (removal && c.slug === "pratiharataram"));
    if (!opts.length && v.ai) return false;
    const id = await this.ask(v, { t: "react", attacker: a, card, options: opts });
    if (id == null) return false;
    const r = this.take(v.hand, id); this.discard.push(r);
    if (r.slug === "pratiharataram" && !ctx.taken) { ctx.taken = true; v.hand.push(card); this.say(tt`${v.name} used Pratiharataram and took ${card.name}.`); }
    else this.say(tt`${v.name} used ${r.name} and cancelled ${card.name}.`);
    await this.io.event({ type: "cancel", player: v, by: r, card, attacker: a, took: r.slug === "pratiharataram" && v.hand.includes(card) });
    return true;
  }
  drop(v, f, id) { const c = this.take(v.circles[f].chars, id); this.discard.push(c); return c; }
  async pickOne(p, options, title, extra) { const r = await this.ask(p, Object.assign({ t: "cards", options, title, min: 1, max: 1 }, extra)); return r && r.length ? r[0] : null; }

  // Plays a card. Returns false if the player changed their mind before committing.
  async play(p, c, from) {
    const src = from || p.hand;
    if (c.kind === "char") { const b = this.done(p, c.family); this.take(src, c.id); this.lay(p, c, c.family); this.say(tt`${p.name} played ${c.name} (${this.fam[c.family].name}).`); await this.io.event({ type: "lay", player: p, card: c, family: c.family }); await this.check(p, c.family, b); return true; }
    if (c.kind === "relic") {
      const fs = this.relicFamilies(p, c); const f = fs.length === 1 ? fs[0] : await this.ask(p, { t: "family", card: c, options: fs });
      if (!f) return false;
      this.take(src, c.id); this.lay(p, c, f); this.say(tt`${p.name} used ${c.name} in ${this.fam[f].name}.`); await this.io.event({ type: "lay", player: p, card: c, family: f }); await this.check(p, f, false); return true;
    }
    const ctx = {}, s = c.slug; let t = null, pick = null;
    const need = { agneyastra: q => q.hand.length, brahmastra: q => q.hand.length, vajra: q => q.hand.length, vayavyastra: q => this.exposed(q).length, "sages-curse-on-hanuman": q => this.exposed(q).length, "gautamas-curse-on-indra": () => 1, "gautamas-curse-on-ahalya": () => 1 }[s];
    if (need) {
      const o = this.others(p).filter(need); const r = o.length === 1 && p.ai ? o[0].i : await this.ask(p, { t: "target", card: c, options: o.map(q => q.i) });
      if (r == null) return false; t = this.players[r];
      if (s === "vayavyastra") { const opts = this.exposed(t).flatMap(f => t.circles[f].chars); pick = await this.pickOne(p, opts, tt`Choose a character to blow away from ${t.name}`, { cancel: true, purpose: "harm", victim: t }); if (pick == null) return false; }
    }
    const pool = s === "narayanastra" ? this.discard.slice() : s === "satyavanta" ? this.discard.filter(x => x.kind === "char") : s === "satyakirti" ? this.discard.filter(x => x.kind === "power") : s === "indras-boon-to-hanuman" ? this.boon(p) : null;
    if (pool) { pick = await this.pickOne(p, pool, s === "indras-boon-to-hanuman" ? tt`Choose a Power Card to play now` : tt`Choose a card to take`, { cancel: true, purpose: s === "indras-boon-to-hanuman" ? "boon" : "take" }); if (pick == null) return false; }
    let setu = null;
    if (s === "rama-setu") { setu = await this.ask(p, { t: "cards", options: this.laying(p), title: tt`Choose up to 2 characters to lay`, min: 1, max: 2, cancel: true, purpose: "lay" }); if (!setu || !setu.length) return false; }

    this.take(src, c.id);
    this.say(t ? tt`${p.name} played ${c.name} on ${t.name}.` : tt`${p.name} played ${c.name}.`);
    await this.io.event({ type: "power", player: p, card: c, target: t });
    switch (s) {
      case "agneyastra": if (!await this.react(t, p, c, ctx, true)) { const n = Math.min(2, t.hand.length), lost = []; for (let i = 0; i < n; i++) { const x = t.hand.splice(Math.floor(this.rng() * t.hand.length), 1)[0]; this.discard.push(x); lost.push(x); } if (lost.length) this.say(tt`${t.name} discarded ${lost.map(x => x.name).join(", ")}.`); await this.lost(t, lost, "hand", p); } break;
      case "brahmastra": if (!await this.react(t, p, c, ctx, true)) { const o = t.hand.filter(x => x.kind === "char"); if (!o.length) this.say(tt`${t.name} has no Character Cards to discard.`); else { const id = await this.pickOne(t, o, tt`Choose a Character Card to discard`, { purpose: "lose" }); const x = this.take(t.hand, id); this.discard.push(x); this.say(tt`${t.name} discarded ${x.name}.`); await this.lost(t, [x], "hand", p); } } break;
      case "vajra": if (!await this.react(t, p, c, ctx, true) && t.hand.length) { const x = t.hand.splice(Math.floor(this.rng() * t.hand.length), 1)[0]; p.hand.push(x); this.say(tt`${p.name} stole a card from ${t.name}.`); await this.lost(t, [x], "steal", p); } break;
      case "vayavyastra": if (!await this.react(t, p, c, ctx, true)) { const f = Object.keys(t.circles).find(k => t.circles[k].chars.some(x => x.id === pick)); const x = this.drop(t, f, pick); this.say(tt`${x.name} was blown out of ${t.name}'s circle.`); await this.lost(t, [x], "blown", p); } break;
      case "sages-curse-on-hanuman": if (!await this.react(t, p, c, ctx, true)) { const o = this.exposed(t).flatMap(f => t.circles[f].chars); const id = await this.pickOne(t, o, tt`Choose a character to discard from your circles`, { purpose: "losetable" }); const f = Object.keys(t.circles).find(k => t.circles[k].chars.some(x => x.id === id)); const x = this.drop(t, f, id); this.say(tt`${t.name} discarded ${x.name}.`); await this.lost(t, [x], "table", p); } break;
      case "the-burning-of-lanka":
        for (let k = 1; k < this.players.length; k++) { const v = this.players[(p.i + k) % this.players.length]; if (!v.hand.length) continue; if (await this.react(v, p, c, ctx, true)) continue; if (!v.hand.length) continue; const id = await this.pickOne(v, v.hand.slice(), tt`Choose a card to discard`, { purpose: "lose" }); const x = this.take(v.hand, id); this.discard.push(x); this.say(tt`${v.name} discarded ${x.name}.`); await this.lost(v, [x], "hand", p); } break;
      case "gautamas-curse-on-indra": if (!await this.react(t, p, c, ctx, false)) { t.next.one = t.next.noRelic = true; this.draw(p, 1); this.say(tt`${t.name} may play only 1 card next turn, and no Divine Relics.`); } break;
      case "gautamas-curse-on-ahalya": if (!await this.react(t, p, c, ctx, false)) { t.next.noChar = true; this.draw(p, 1); this.say(tt`${t.name} cannot play Character Cards next turn.`); } break;
      case "jatayus-last-stand": p.safe = true; this.draw(p, 1); this.say(tt`${p.name}'s Story Circles are protected.`); break;
      case "suryas-boon-to-hanuman": this.draw(p, 1); break;
      case "kaikeyis-two-boons": { this.draw(p, 2); const o = this.others(p); const r = o.length === 1 ? o[0].i : await this.ask(p, { t: "target", card: c, options: o.map(q => q.i), gift: true }); this.draw(this.players[r], 1); this.say(tt`${this.players[r].name} drew 1 card.`); break; }
      case "narayanastra": case "satyavanta": case "satyakirti": { const x = this.take(this.discard, pick); p.hand.push(x); if (s === "satyakirti") { x.locked = this.turn; this.draw(p, 1); } this.say(tt`${p.name} took ${x.name} from the discard pile.`); break; }
      case "rama-setu": for (const id of setu) { const x = p.hand.find(h => h.id === id); if (!x || this.done(p, x.family)) continue; await this.play(p, x); } break;
      case "indras-boon-to-hanuman": { const x = this.discard.find(d => d.id === pick); let ok = await this.play(p, x, this.discard); if (!ok) this.say(tt`${p.name} chose not to use ${x.name}.`); break; }
    }
    if (!ctx.taken) this.discard.push(c);
    return true;
  }
  async run(io, maxTurns) {
    this.io = io;
    if (this.resume == null) { this.turn = 1; this.say(tt`${this.players[this.first].name} goes first and may play only 1 card this turn.`); }
    for (; !maxTurns || this.turn <= maxTurns; this.turn++) {
      const p = this.players[this.cur]; this.round = Math.floor((this.turn - 1) / this.players.length) + 1;
      let left = this.resume; this.resume = null;
      if (left == null) { p.safe = false; p.now = p.next; p.next = {}; this.draw(p, 2); left = this.turn === 1 || p.now.one ? 1 : 2; }
      await io.event({ type: "turn", player: p, left });
      while (left > 0) {
        const id = await this.ask(p, { t: "play", left });
        if (id == null) break;
        const c = p.hand.find(x => x.id === id);
        if (!c || this.why(p, c)) continue;
        this.left = left - 1;
        if (!await this.play(p, c)) continue;
        left--; await io.event({ type: "played", player: p, card: c, left });
        if (this.score(p) >= NEED) { this.over = p; this.say(tt`${p.name} completed 3 Story Circles and wins!`); await io.event({ type: "win", player: p }); return p; }
      }
      if (p.hand.length > HAND_LIMIT) {
        const n = p.hand.length - HAND_LIMIT;
        const ids = await this.ask(p, { t: "cards", options: p.hand.slice(), title: tt`Discard ${n} card${n > 1 ? "s" : ""} to get down to 7`, min: n, max: n, purpose: "lose" });
        const x = ids.map(i => this.take(p.hand, i)); this.discard.push(...x); this.say(tt`${p.name} discarded ${n} extra card${n > 1 ? "s" : ""}.`); await this.lost(p, x, "limit", p);
      }
      p.now = {}; await io.event({ type: "end", player: p });
      this.cur = (this.cur + 1) % this.players.length;
    }
    return null;
  }
}

/* Computer player. It uses only what it could fairly see: its own hand, the table and the discard pile. */
const BASE = { "kaikeyis-two-boons": 5, "rama-setu": 3, vayavyastra: 4.4, narayanastra: 4, satyavanta: 3.8, "sages-curse-on-hanuman": 3.2, "the-burning-of-lanka": 3, agneyastra: 3.6, vajra: 3.9, "suryas-boon-to-hanuman": 3.3, satyakirti: 3.3, "jatayus-last-stand": 3.1, "gautamas-curse-on-ahalya": 3.7, "gautamas-curse-on-indra": 3.4, brahmastra: 2.8, varunastra: 4.5, pratiharataram: 4.4, "indras-boon-to-hanuman": 3.2 };
const AI = {
  charValue(g, p, c) {
    if (g.done(p, c.family)) return -1;
    const T = g.fam[c.family].need, have = g.size(p, c.family), ch = g.circle(p, c.family).chars.length;
    if (have + 1 >= T && ch + 1 >= 2) return 100;
    const inHand = p.hand.filter(x => x.family === c.family && x.kind === "char").length;
    return 2 + 3 * (have + 1) / T + (have + inHand >= T ? 1.5 : 0);
  },
  relicValue(g, p, c) { const f = g.relicFamilies(p, c); return f.length ? Math.max(...f.map(k => g.circle(p, k).chars.length >= 2 ? 100 : 3.6)) : 0; },
  keep(g, p, c) { return c.kind === "char" ? AI.charValue(g, p, c) : c.kind === "relic" ? (c.works.some(f => g.fam[f].need === 3 && !g.done(p, f)) ? Math.max(4.6, AI.relicValue(g, p, c)) : 0) : BASE[c.slug]; },
  threat(g, q) { return g.score(q) * 10 + g.open(q).reduce((s, f) => s + g.size(q, f), 0) + q.hand.length * .2; },
  value(g, p, c) {
    if (c.kind === "char") return AI.charValue(g, p, c);
    if (c.kind === "relic") return AI.relicValue(g, p, c);
    let v = BASE[c.slug]; const top = Math.max(...g.others(p).map(q => g.score(q)));
    if (["vayavyastra", "sages-curse-on-hanuman", "gautamas-curse-on-ahalya", "agneyastra"].includes(c.slug) && top >= 2) v += 2.5;
    if (["narayanastra", "satyavanta"].includes(c.slug)) { const b = Math.max(...g.discard.filter(x => c.slug !== "satyavanta" || x.kind === "char").map(x => AI.keep(g, p, x))); if (b < 3) return 0; if (b >= 100) v += 6; }
    if (c.slug === "rama-setu") { const vs = g.laying(p).map(x => AI.charValue(g, p, x)).sort((a, b) => b - a); const pair = {}; g.laying(p).forEach(x => pair[x.family] = (pair[x.family] || 0) + 1); if (Object.keys(pair).some(f => Math.min(2, pair[f]) + g.size(p, f) >= g.fam[f].need && g.size(p, f) + 1 < g.fam[f].need)) return 60; return vs.length > 1 ? v + 1.6 : 0; }
    if (c.slug === "indras-boon-to-hanuman") v = Math.max(...g.boon(p).map(x => AI.value(g, p, x)));
    if (c.slug === "jatayus-last-stand" && !g.open(p).length) v = 2.4;
    return v;
  },
  answer(g, p, r) {
    const max = (a, f) => a.reduce((b, x) => (b == null || f(x) > f(b) ? x : b), null);
    if (r.t === "play") { const o = p.hand.filter(c => !g.why(p, c)); const b = max(o, c => AI.value(g, p, c)); return b && AI.value(g, p, b) > 0 ? b.id : null; }
    if (r.t === "target") { const f = i => AI.threat(g, g.players[i]) + g.rng() * .5; const s = r.options.map(i => [i, f(i)]); s.sort((a, b) => r.gift ? a[1] - b[1] : b[1] - a[1]); return s[0][0]; }
    if (r.t === "family") return max(r.options, f => g.circle(p, f).chars.length);
    if (r.t === "react") { if (!r.options.length) return null; const mild = ["the-burning-of-lanka", "brahmastra"].includes(r.card.slug) && p.hand.some(c => AI.keep(g, p, c) < 2); if (mild) return null; return (r.options.find(c => c.slug === "pratiharataram") || r.options[0]).id; }
    if (r.t === "cards") {
      const s = r.options.slice();
      if (r.purpose === "lose") s.sort((a, b) => AI.keep(g, p, a) - AI.keep(g, p, b));
      else if (r.purpose === "losetable") s.sort((a, b) => g.size(p, a.family) / g.fam[a.family].need - g.size(p, b.family) / g.fam[b.family].need);
      else if (r.purpose === "harm") s.sort((a, b) => g.size(r.victim, b.family) / g.fam[b.family].need - g.size(r.victim, a.family) / g.fam[a.family].need);
      else if (r.purpose === "lay") { const cnt = {}; s.forEach(c => cnt[c.family] = (cnt[c.family] || 0) + 1); const v = c => AI.charValue(g, p, c) + (Math.min(2, cnt[c.family]) + g.size(p, c.family) >= g.fam[c.family].need ? 50 : 0); s.sort((a, b) => v(b) - v(a)); return s.slice(0, r.max).map(c => c.id); }
      else if (r.purpose === "boon") s.sort((a, b) => AI.value(g, p, b) - AI.value(g, p, a));
      else s.sort((a, b) => AI.keep(g, p, b) - AI.keep(g, p, a));
      return s.slice(0, r.min).map(c => c.id);
    }
    return null;
  }
};
const api = { Game, AI };
if (typeof module !== "undefined") module.exports = api; else root.Mythos = api;
})(this);
