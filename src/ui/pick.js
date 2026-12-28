// Choosing things between rounds: an item, Slow Sal's shop, Uncle Finley's deals. One family of screens: a small stage, big cards, one big button.
import { TIERS, charmInfo } from '../charms.js';
import { COMBOS, joins } from '../items/index.js';
import { el, $, $$, fmt, anim, wait, esc, calm, roll, SPRING, IN, OUT } from './dom.js';
import { I } from './icons.js';
import { charmSVG } from './charmart.js';
import { traderArt } from './traders.js';
import { star } from './mascot.js';

const GUARD = 380; // a thumb that was still fighting does nothing for this long, whatever else is ready
/** the ribbon under the text: what it goes together with. Red: it finishes something. Teal: one step closer */
const ribbon = (id, set) => {
  const j = joins(set, id), c = COMBOS[j.combos[0]], f = j.forms[0], pics = j.with.map(i => `<i>${charmSVG(i)}</i>`).join('');
  if (c) return `<span class="pk-j done"><b>${c.form ? 'New form' : 'Combo'}</b>${pics}<em>${esc(c.name)}</em></span>`;
  return f ? `<span class="pk-j"><b>${f.have} of ${f.n}</b>${pics}<em>${esc(COMBOS[f.id].name)}</em></span>` : '';
};
const card = (q, set) => {
  const it = q.it || charmInfo(q.id), T = TIERS[it.tier], cost = q.price != null ? `<span class="pk-p num">${I.chip}<b>${fmt(q.price)}</b></span>` : '';
  return el(`<button type="button" class="pk-c t${it.tier} ${q.deal ? 'dl' : ''}" aria-pressed="false" style="--c:${T.color}"><span class="pk-in"><span class="pk-a"><span class="pk-ray"></span><span class="pk-e">${q.svg || charmSVG(q.id)}</span><span class="pk-st" role="img" aria-label="${T.name}">${star(T.color).repeat(it.tier)}</span></span>
    <span class="pk-t"><b class="pk-n">${esc(it.name)}</b><span class="pk-d">${esc(it.desc)}</span>${q.id ? ribbon(q.id, set) : ''}${q.deal ? `<span class="pk-w">${esc(q.deal.say)}</span>` : ''}</span>${cost}</span><span class="pk-back">${star('#f3e3bf')}</span></button>`);
};
const own = ids => { const L = ids.slice(-40); return `<div class="pk-own" aria-label="Items you have">${L.map(id => `<i data-i="${id}">${charmSVG(id)}</i>`).join('')}</div>`; };

/** the stage they all share. Answers the parts and a guard that says whether a tap may count */
function stage(ctx, d, cls, keys, off) {
  const n = el(`<div class="screen between pk ${cls}" role="dialog" aria-label="${esc(d.title)}"><div class="pk-bg"></div><div class="pk-beam"></div>
    <header class="pk-top">${d.host ? `<div class="pk-host">${traderArt(d.host)}</div><p class="pk-say" aria-live="polite">${esc(d.say)}</p>` : `<h2 class="b-q">${esc(d.title)}</h2>`}<span class="pill pk-pot">${I.chip}<b class="num">${fmt(d.pot)}</b></span></header>
    <div class="pk-cards"></div><footer class="pk-foot">${own(d.own)}<div class="pk-acts"><button type="button" class="btn wine sm pk-no"><span></span></button><button type="button" class="btn go pk-yes" disabled><span></span></button></div></footer><i class="pk-cur l"></i><i class="pk-cur r"></i></div>`);
  const q = s => $(n, s), s = { n, q, sel: -1, busy: true, done: false, t0: performance.now(), row: q('.pk-cards'), yes: q('.pk-yes'), no: q('.pk-no'), alive: () => n.isConnected && !s.done, may: () => !s.busy && performance.now() - s.t0 > GUARD };
  s.label = (y, no) => { if (y != null) s.yes.firstElementChild.textContent = y; if (no != null) s.no.firstElementChild.textContent = no; };
  s.say = t => { const e = q('.pk-say'); if (!e || e.textContent === t) return; e.textContent = t; anim(e, [{ transform: 'scale(.86) rotate(-2deg)' }, { transform: 'none' }], 260, { easing: SPRING }); };
  s.room = () => { const o = q('.pk-own'); o.classList.toggle('many', o.children.length > 9); };
  s.mark = () => { const c = s.els[s.sel], j = c && !c.gone && c.q.id ? joins(new Set(d.own), c.q.id).with : []; $$(n, '.pk-own i').forEach(i => { const on = j.includes(i.dataset.i); if (on && !i.classList.contains('on')) { i.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); anim(i, [{ transform: 'translateY(-14px) scale(1.25)' }, { transform: 'none' }], 380, { easing: SPRING }); } i.classList.toggle('on', on); }); };
  s.put = L => { s.row.innerHTML = ''; s.row.className = 'pk-cards n' + L.length; s.els = L.map((x, i) => { const c = card(x, new Set(d.own)); c.q = x; c.onclick = () => keys.pick(i); s.row.append(c); return c; }); fit(s.els); };
  /** the curtain opens and the cards turn, the plain ones first and gold last */
  s.reveal = async () => {
    const f = calm() ? 0 : 1, { play } = ctx; for (const c of s.els) c.classList.add('shut'); play('boss_curtain', { vol: .7, pitch: 1.35 }); for (const [k, x] of [['.l', -1], ['.r', 1]]) { const c = q('.pk-cur' + k); if (f) anim(c, [{ transform: 'none' }, { transform: `translateX(${x * 14}px)`, offset: .2 }, { transform: `translateX(${x * 103}%)` }], 560, { easing: 'cubic-bezier(.6,0,.3,1)' }); c.style.transform = `translateX(${x * 103}%)`; }
    s.els.forEach((c, i) => anim(c, [{ transform: `translateY(34px) rotate(${i % 2 ? 3 : -3}deg)` }, { transform: 'none' }], 420, { easing: SPRING, delay: 60 * i * f, fill: 'backwards' })); await wait(330 * f);
    const L = s.els.map((c, i) => [c, i]).sort((a, b) => tier(a[0]) - tier(b[0]) || a[1] - b[1]); for (const [c, i] of L) { if (!s.alive()) return; const t = tier(c); if (t === 3 && f) { play('w_drum'); anim(c, [0, -4, 4, -5, 5, 0].map(x => ({ transform: `translateX(${x}px) rotate(${x * .3}deg)` })), 260, { easing: 'linear' }); await wait(240); if (!s.alive()) return; } c.classList.remove('shut'); if (f) anim(c, [{ transform: 'perspective(900px) rotateY(80deg) scale(1.05)' }, { transform: t === 3 ? 'perspective(900px) scale(1.09)' : 'perspective(900px) scale(1.03)', offset: .55 }, { transform: 'none' }], t === 3 ? 420 : 280); play(t === 3 ? 'dip_legend' : t === 2 ? 'dip_reveal' : 'card_flip', { pitch: 1 + i * .06 }); if (t === 3) q('.pk-beam').classList.add('gold'); await wait(105 * f); }
    s.busy = false;
  };
  ctx.mount(n, e => {
    const k = e.key, L = s.els.length; if (k >= '1' && k <= '4' && +k <= L) { keys.pick(+k - 1); return true; } const a = document.activeElement, btn = n.contains(a) && a.tagName === 'BUTTON' && !a.disabled;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) { let i = s.sel; for (let j = 0; j < L; j++) { i = i < 0 ? 0 : (i + (k === 'ArrowRight' || k === 'ArrowDown' ? 1 : L - 1)) % L; if (!s.els[i].gone) break; } keys.pick(i); s.els[i].focus({ preventScroll: true }); return true; }
    if (k === 'Escape') { if (!e.repeat) keys.no(); return true; } if (k === 'Enter' || k === ' ') { if (e.repeat) return true; if (btn && !a.classList.contains('sel') && a !== s.yes) return false; keys.yes(); return true; } return false;
  }, off); s.yes.onclick = () => keys.yes(); s.no.onclick = () => keys.no(); s.room(); return s;
}
const tier = c => (c.q.it || charmInfo(c.q.id)).tier;
/** long names get smaller until they fit on their line, long texts too */
function fit(els) { for (const c of els) { const t = $(c, '.pk-n'), d = $(c, '.pk-d'), b = $(c, '.pk-t'); for (let s = parseFloat(getComputedStyle(t).fontSize), i = 0; i < 9 && t.scrollWidth > t.clientWidth + 1; i++) t.style.fontSize = (s -= 1.2) + 'px'; for (let s = parseFloat(getComputedStyle(d).fontSize), i = 0; i < 5 && b.scrollHeight > b.clientHeight + 1; i++) d.style.fontSize = (s -= .7) + 'px'; const j = $(c, '.pk-j'), e = j && $(j, 'em'); for (let s = 15, i = 0; e && i < 5 && e.scrollWidth > e.clientWidth; i++) j.style.fontSize = (s -= .9) + 'px'; } }
const nope = b => anim(b, [0, -7, 7, -5, 5, 0].map(x => ({ transform: `translateX(${x}px)` })), 300, { easing: 'linear' });

/** take one of some items. d: { title, ids, picks, skip: chips for leaving it, own: [ids], pot }. Resolves with { take: [ids] } */
export function pickItem(ctx, d) {
  return new Promise(res => {
    const { play } = ctx, set = new Set(), picks = Math.min(d.picks || 1, d.ids.length), end = r => { if (s.done) return; s.done = true; ctx.close(s.n); res(r); };
    const keys = {
      pick(i) { if (!s.may() || !s.els[i]) return; if (set.has(i)) { if (picks > 1) set.delete(i); } else { if (set.size >= picks) set.delete([...set].at(-1)); set.add(i); } s.sel = set.has(i) ? i : [...set].at(-1) ?? -1; play('card_pick', { pitch: 1 + i * .08 }); draw(); s.mark(); },
      no() { if (!s.may()) return; s.busy = true; play('chip_burst'); s.els.forEach((c, i) => away(c, i)); roll(s.q('.pk-pot b'), d.pot, d.pot + d.skip, 320); setTimeout(() => end({ take: [] }), calm() ? 60 : 460); },
      yes() { if (!s.may() || set.size < picks) return; s.busy = true; take(); } };
    const s = stage(ctx, { ...d, title: picks > 1 ? `Take ${picks}` : d.title }, 'pk-item', keys), draw = () => { s.els.forEach((c, i) => { c.classList.toggle('sel', set.has(i)); c.classList.toggle('dim', set.size > 0 && !set.has(i) && picks === 1); c.setAttribute('aria-pressed', set.has(i)); }); s.yes.disabled = set.size < picks; s.label(picks > 1 ? set.size < picks ? `Pick ${picks - set.size}${set.size ? ' more' : ''}` : 'Take both' : 'Take it', `Skip +${fmt(d.skip)}`); };
    const away = (c, i) => anim(c, [{ transform: 'none', opacity: 1 }, { transform: `translateY(${innerHeight}px) rotate(${i % 2 ? 14 : -14}deg)`, opacity: 1 }], 380, { easing: IN, fill: 'forwards', delay: i * 30 });
    // the rest falls through the floor, yours jumps up and lands with your other things
    async function take() {
      const o = s.q('.pk-own'), f = calm() ? 0 : 1; play('buy'); s.els.forEach((c, i) => set.has(i) || away(c, i)); s.yes.disabled = true; let k = 0;
      for (const i of set) { const c = s.els[i], id = d.ids[i], e = $(c, '.pk-e'), g = el(`<i data-i="${id}" class="on">${charmSVG(id)}</i>`); o.append(g); s.room(); o.scrollLeft = 1e6; if (!f) continue; g.style.visibility = 'hidden'; const a = e.getBoundingClientRect(), b = g.getBoundingClientRect(), S = s.n.getBoundingClientRect(), z = el(`<div class="pk-fly t${tier(c)}" style="--c:${TIERS[tier(c)].color};left:${a.left - S.left}px;top:${a.top - S.top}px;width:${a.width}px;height:${a.height}px"><span class="pk-ray"></span>${charmSVG(id)}</div>`), mx = innerWidth / 2 - a.left - a.width / 2, my = innerHeight * .44 - a.top - a.height / 2, big = Math.min(2.2, innerHeight * .38 / a.height);
        s.n.append(z); e.style.visibility = 'hidden'; anim(c, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.9)' }], 200, { fill: 'forwards' }); anim(z, [{ transform: 'none' }, { transform: `translate(${mx}px,${my}px) scale(${big}) rotate(-8deg)`, offset: .3, easing: 'ease-in-out' }, { transform: `translate(${mx}px,${my}px) scale(${big * 1.06}) rotate(5deg)`, offset: .62, easing: IN }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${b.width / a.width}) rotate(0deg)` }], 640, { delay: k * 260, fill: 'both' }); play('card_deal', { pitch: 1.2 }); const T = 630 + k++ * 260; setTimeout(() => { if (!s.alive()) return; z.remove(); g.style.visibility = ''; anim(g, [{ transform: 'scale(1.9)' }, { transform: 'none' }], 320, { easing: SPRING }); play('mag_ready', { pitch: 1.1 }); if (tier(c) === 3) play('hand_up'); }, T); }
      await wait(f ? 850 + (k - 1) * 260 : 120); end({ take: [...set].map(i => d.ids[i]) });
    }
    s.put(d.ids.map(id => ({ id }))); draw(); s.reveal();
  });
}

/** Sal's shop and Finley's deals. d: { host, title, say, goods: [{ id | it + svg, price | deal }], pot, own, buy(i) }. buy answers { goods, pot, own, say, end } or null. Resolves when you leave */
export function trader(ctx, d0) {
  return new Promise(res => {
    let d = d0; const { play } = ctx, shop = d.host === 'sal', end = () => { if (s.done) return; s.done = true; ctx.close(s.n); res(); }, short = q => q.price != null && q.price > d.pot;
    const keys = {
      pick(i) { const c = s.els[i]; if (!s.may() || !c || c.gone || s.sel === i) return; s.sel = i; play('card_pick', { pitch: 1 + i * .08 }); draw(); s.mark(); },
      no() { if (!s.may()) return; s.busy = true; play('ui_back'); setTimeout(end, 60); },
      yes() { const c = s.els[s.sel]; if (!s.may() || !c || c.gone) return; if (short(c.q)) { play('deny'); nope(c); return s.say(`That one is ${fmt(c.q.price)} chips`); } buy(c, s.sel); } };
    const s = stage(ctx, d, 'pk-trade ' + d.host, keys), draw = () => { const c = s.els[s.sel], q = c?.q; s.els.forEach((e, i) => { e.classList.toggle('sel', i === s.sel); e.classList.toggle('dim', !!c && i !== s.sel && !e.gone); e.classList.toggle('short', short(e.q)); e.setAttribute('aria-pressed', i === s.sel); }); s.yes.disabled = !q || short(q); s.label(!q ? shop ? 'Pick one' : 'Pick a deal' : short(q) ? `${fmt(q.price - d.pot)} short` : shop ? `Buy for ${fmt(q.price)}` : 'Shake on it', shop ? 'Leave' : 'No deal'); };
    async function buy(c, i) {
      s.busy = true; const was = d.pot, old = d.goods, r = d.buy(i); if (!r) { s.busy = false; play('deny'); return nope(c); } play('buy'); c.gone = true; c.classList.add('gone'); c.append(el(`<span class="pk-sold">${shop ? 'Sold' : 'Deal'}</span>`)); anim(c.lastElementChild, [{ transform: 'rotate(8deg) scale(2.4)', opacity: 0 }, { transform: 'rotate(-9deg) scale(1)', opacity: 1 }], 240, { easing: OUT }); anim(s.q('.pk-host'), [{ transform: 'none' }, { transform: 'translateY(-14px) rotate(-3deg)', offset: .4 }, { transform: 'none' }], 420);
      if (c.q.id) { const o = s.q('.pk-own'); o.append(el(`<i data-i="${c.q.id}">${charmSVG(c.q.id)}</i>`)); s.room(); o.scrollLeft = 1e6; anim(o.lastElementChild, [{ transform: 'translateY(-60px) scale(2)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420, { easing: SPRING }); } d = { ...d, ...r }; roll(s.q('.pk-pot b'), was, d.pot, 380); if (r.say) s.say(r.say); if (!shop) play('foe_haha', { pitch: .75 });
      s.els.forEach((e, k) => { const q = d.goods[k]; if (e.gone || !q) return; e.q = q; const p = $(e, '.pk-p b'), a = old[k].price; if (p && a !== q.price) { roll(p, a, q.price, 450); anim(p.parentNode, [{ transform: 'scale(1.35)' }, { transform: 'none' }], 460, { easing: SPRING }); } const j = $(e, '.pk-j'), h = q.id ? ribbon(q.id, new Set(d.own)) : ''; j?.remove(); if (h) $(e, '.pk-t').append(el(h)); }); s.sel = -1; draw(); s.mark(); if (r.end || s.els.every(e => e.gone)) { s.label('Thank you'); await wait(calm() ? 200 : 900); return end(); } await wait(200); s.busy = false;
    }
    s.put(d.goods); draw(); play(shop ? 'foe_ding' : 'foe_bad', shop ? {} : { pitch: 1.4 }); s.reveal();
  });
}
