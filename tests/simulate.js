const {Game}=require('../dist/js/engine.js'),D=require('../dist/js/data.js');
let s=1;const rng=()=>{s=(s*1664525+1013904223)>>>0;s^=s>>>13;return(s>>>0)/4294967296};
(async()=>{for(let n=2;n<=6;n++){const N=1500;let seats=Array(n).fill(0),r=[],st=0,use={};
for(let i=0;i<N;i++){const g=new Game(Array.from({length:n},(_,k)=>({name:'P'+k,ai:true})),D,rng);
const w=await g.run({event(e){if(e.type==='power')use[e.card.slug]=(use[e.card.slug]||0)+1;
 if(e.type==='turn'||e.type==='end'){let c=g.deck.length+g.discard.length;const ids=new Set([...g.deck,...g.discard].map(x=>x.id));for(const p of g.players){for(const h of p.hand){c++;ids.add(h.id)}for(const f in p.circles){const o=p.circles[f];o.chars.forEach(x=>{c++;ids.add(x.id)});if(o.relic){c++;ids.add(o.relic.id)}}}
 if(c!==102||ids.size!==102)throw Error('cards '+c+' '+ids.size);if(e.type==='end'&&e.player.hand.length>7)throw Error('hand')}},ask(){throw Error('asked')}},n*150);
if(!w)st++;else{seats[(w.i-g.first+n)%n]++;r.push(g.round)}}
r.sort((a,b)=>a-b);console.log(n+'p','median rounds',r[r.length>>1],'p90',r[r.length*.9|0],'unfinished',st,'seats',seats.map(x=>Math.round(100*x/N)),n==3?JSON.stringify(use):'')}})().catch(e=>{console.error(e);process.exit(1)})
